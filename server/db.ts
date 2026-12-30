import dotenv from 'dotenv';
import { Pool } from 'pg';

dotenv.config();

export type DbHealthStatus = 'not_configured' | 'connected' | 'error';

export interface AiChatRecordInput {
  userId: string;
  language: 'en' | 'kn';
  question: string;
  answer: string;
}

export interface SensorReadingRecordInput {
  deviceId: string;
  ownerId: string;
  data: Record<string, unknown>;
}

const IS_VERCEL = process.env.VERCEL === '1';

let pool: Pool | null = null;
let poolConnectionString = '';
let schemaInitialized = false;
let schemaInitPromise: Promise<void> | null = null;

function getDatabaseUrl(): string {
  return (process.env.DATABASE_URL || '').trim();
}

function sanitizeDbError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  let raw = err instanceof Error ? err.message : String(err || 'Unknown database error');

  const causeMsg =
    typeof err === 'object' &&
    err !== null &&
    'cause' in err &&
    (err as { cause?: unknown }).cause instanceof Error
      ? ((err as { cause: Error }).cause.message || '')
      : '';
  if (causeMsg && !raw.includes(causeMsg)) {
    raw = `${raw} (${causeMsg})`;
  }

  const dbUrl = getDatabaseUrl();
  if (dbUrl) {
    raw = raw.split(dbUrl).join('[redacted-database-url]');
    try {
      const parsed = new URL(dbUrl);
      if (parsed.password) {
        raw = raw.split(parsed.password).join('[redacted]');
        const decoded = decodeURIComponent(parsed.password);
        if (decoded && decoded !== parsed.password) {
          raw = raw.split(decoded).join('[redacted]');
        }
      }
    } catch {
      // Ignore URL parse failures
    }
  }

  const cleaned = raw
    .replace(/postgres(?:ql)?:\/\/[^\s'"]+/gi, '[redacted-database-url]')
    .replace(/password\s*=\s*[^\s,;]+/gi, 'password=[redacted]')
    .slice(0, 500);

  return code ? `[${code}] ${cleaned}` : cleaned;
}

function shouldUseSsl(connectionString: string): boolean {
  const lower = connectionString.toLowerCase();
  if (lower.includes('sslmode=disable') || lower.includes('ssl=false')) {
    return false;
  }
  if (
    lower.includes('sslmode=require') ||
    lower.includes('sslmode=verify-full') ||
    lower.includes('sslmode=verify-ca') ||
    lower.includes('ssl=true')
  ) {
    return true;
  }
  try {
    const parsed = new URL(connectionString);
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return false;
    }
    return true;
  } catch {
    return process.env.NODE_ENV === 'production' || IS_VERCEL;
  }
}

function normalizeDatabaseUrl(connectionString: string): string {
  try {
    const parsed = new URL(connectionString);
    const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();
    const hasLibpqCompat = parsed.searchParams.get('uselibpqcompat')?.toLowerCase() === 'true';

    // Upgrade deprecated sslmode aliases to explicit verify-full so pg-connection-string
    // does not emit a SECURITY WARNING on startup (Neon & Render Postgres support verify-full).
    if (!hasLibpqCompat && (sslMode === 'prefer' || sslMode === 'require' || sslMode === 'verify-ca')) {
      parsed.searchParams.set('sslmode', 'verify-full');
      return parsed.toString();
    }
    return connectionString;
  } catch {
    return connectionString;
  }
}

function getPool(): Pool | null {
  const rawConnectionString = getDatabaseUrl();
  if (!rawConnectionString) {
    return null;
  }

  const connectionString = normalizeDatabaseUrl(rawConnectionString);

  if (pool && poolConnectionString === connectionString) {
    return pool;
  }

  if (pool) {
    void pool.end().catch(() => {});
    pool = null;
    schemaInitialized = false;
    schemaInitPromise = null;
  }

  const useSsl = shouldUseSsl(connectionString);
  const customCa = process.env.PGSSLROOTCERT?.trim();
  const sslConfig = useSsl
    ? {
        rejectUnauthorized: true,
        ...(customCa ? { ca: customCa.replace(/\\n/g, '\n') } : {}),
      }
    : undefined;

  const nextPool = new Pool({
    connectionString,
    ...(sslConfig ? { ssl: sslConfig } : {}),
    max: IS_VERCEL ? 3 : 10,
    idleTimeoutMillis: IS_VERCEL ? 10_000 : 30_000,
    connectionTimeoutMillis: 10_000,
  });

  nextPool.on('error', (err) => {
    console.error('[AgriSmart DB] Unexpected idle client error:', sanitizeDbError(err));
  });

  pool = nextPool;
  poolConnectionString = connectionString;
  return pool;
}

async function ensureTables(activePool: Pool): Promise<void> {
  if (schemaInitialized) return;
  if (schemaInitPromise) {
    return schemaInitPromise;
  }

  schemaInitPromise = (async () => {
    await activePool.query(`
      CREATE TABLE IF NOT EXISTS ai_chats (
        id BIGSERIAL PRIMARY KEY,
        user_id TEXT NOT NULL,
        language TEXT NOT NULL,
        question TEXT NOT NULL,
        answer TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await activePool.query(`
      CREATE INDEX IF NOT EXISTS idx_ai_chats_user_created
      ON ai_chats (user_id, created_at DESC);
    `);

    await activePool.query(`
      CREATE TABLE IF NOT EXISTS sensor_readings (
        id BIGSERIAL PRIMARY KEY,
        device_id TEXT NOT NULL,
        owner_id TEXT NOT NULL,
        data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await activePool.query(`
      CREATE INDEX IF NOT EXISTS idx_sensor_readings_device_created
      ON sensor_readings (device_id, created_at DESC);
    `);

    schemaInitialized = true;
  })()
    .catch((err) => {
      schemaInitialized = false;
      throw err;
    })
    .finally(() => {
      schemaInitPromise = null;
    });

  return schemaInitPromise;
}

export async function initDb(): Promise<DbHealthStatus> {
  const activePool = getPool();
  if (!activePool) {
    return 'not_configured';
  }
  try {
    await activePool.query('SELECT 1');
    await ensureTables(activePool);
    return 'connected';
  } catch (err) {
    console.error('[AgriSmart DB] Initialization failed:', sanitizeDbError(err));
    return 'error';
  }
}

export async function getDbHealth(): Promise<DbHealthStatus> {
  const activePool = getPool();
  if (!activePool) {
    return 'not_configured';
  }
  try {
    await activePool.query('SELECT 1');
    await ensureTables(activePool);
    return 'connected';
  } catch (err) {
    console.error('[AgriSmart DB] Health check failed:', sanitizeDbError(err));
    return 'error';
  }
}

export async function saveAiChat(record: AiChatRecordInput): Promise<boolean> {
  const activePool = getPool();
  if (!activePool) {
    return false;
  }
  try {
    await ensureTables(activePool);
    await activePool.query(
      `INSERT INTO ai_chats (user_id, language, question, answer)
       VALUES ($1, $2, $3, $4)`,
      [
        record.userId.slice(0, 128),
        record.language,
        record.question.slice(0, 4000),
        record.answer.slice(0, 16000),
      ]
    );
    return true;
  } catch (err) {
    console.error('[AgriSmart DB] Failed to save AI chat:', sanitizeDbError(err));
    return false;
  }
}

export async function saveSensorReading(record: SensorReadingRecordInput): Promise<boolean> {
  const activePool = getPool();
  if (!activePool) {
    return false;
  }
  try {
    await ensureTables(activePool);
    await activePool.query(
      `INSERT INTO sensor_readings (device_id, owner_id, data)
       VALUES ($1, $2, $3::jsonb)`,
      [
        record.deviceId.slice(0, 128),
        record.ownerId.slice(0, 128),
        JSON.stringify(record.data),
      ]
    );
    return true;
  } catch (err) {
    console.error('[AgriSmart DB] Failed to save sensor reading:', sanitizeDbError(err));
    return false;
  }
}
