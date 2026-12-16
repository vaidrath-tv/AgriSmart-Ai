import { auth } from '../lib/firebase';
import {
  IrrigationDecisionResult,
  LanguageCode,
  RegisteredDevice,
  WeatherData,
} from '../types';

const DEFAULT_TIMEOUT_MS = 15_000;
const AI_TIMEOUT_MS = 35_000;
const DEMO_SESSION_STORAGE_KEY = 'agrismart_demo_session_v1';

interface StoredDemoSession {
  token: string;
  sandboxId: string;
  expiresAtMs: number;
}

let inMemoryDemoSession: StoredDemoSession | null = null;
let demoSessionPromise: Promise<StoredDemoSession> | null = null;

function getApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!configured) return '';

  // Never allow a public HTTPS client (e.g. Android phone on mobile data) to call localhost
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    const isClientPublic = host !== 'localhost' && host !== '127.0.0.1';
    if (isClientPublic && /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?/i.test(configured)) {
      return '';
    }
  }
  return configured;
}

export function resolveApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}

function readStoredDemoSession(): StoredDemoSession | null {
  const now = Date.now();
  // Require at least 60 seconds remaining before expiry
  if (inMemoryDemoSession && inMemoryDemoSession.expiresAtMs - now > 60_000) {
    return inMemoryDemoSession;
  }
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const raw = window.sessionStorage.getItem(DEMO_SESSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StoredDemoSession;
        if (
          typeof parsed?.token === 'string' &&
          typeof parsed?.sandboxId === 'string' &&
          typeof parsed?.expiresAtMs === 'number' &&
          parsed.expiresAtMs - now > 60_000
        ) {
          inMemoryDemoSession = parsed;
          return parsed;
        }
      }
    }
  } catch {
    // sessionStorage unavailable (e.g. private mode or restricted iframe); fall back to in-memory
  }
  return null;
}

function writeStoredDemoSession(session: StoredDemoSession): void {
  inMemoryDemoSession = session;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem(DEMO_SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage write errors
  }
}

export function clearDemoSession(): void {
  inMemoryDemoSession = null;
  demoSessionPromise = null;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.removeItem(DEMO_SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage removal errors
  }
}

export async function getOrCreateDemoSession(forceRefresh = false): Promise<StoredDemoSession> {
  if (!forceRefresh) {
    const existing = readStoredDemoSession();
    if (existing) return existing;
  } else {
    clearDemoSession();
  }

  if (!demoSessionPromise) {
    demoSessionPromise = apiFetchJson<{ token: string; sandboxId: string; expiresAt: string }>(
      '/api/demo/session',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      },
      DEFAULT_TIMEOUT_MS,
      'Failed to start demo session.'
    )
      .then((res) => {
        const parsedExp = Date.parse(res.expiresAt);
        const session: StoredDemoSession = {
          token: res.token,
          sandboxId: res.sandboxId,
          expiresAtMs: Number.isFinite(parsedExp) ? parsedExp : Date.now() + 2 * 60 * 60 * 1000,
        };
        writeStoredDemoSession(session);
        return session;
      })
      .finally(() => {
        demoSessionPromise = null;
      });
  }

  return demoSessionPromise;
}

async function getAuthHeaders(isDemoSandbox: boolean, forceRefreshDemo = false): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (isDemoSandbox) {
    const session = await getOrCreateDemoSession(forceRefreshDemo);
    headers['X-Demo-Session'] = session.token;
    return headers;
  }
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

class ApiHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
  }
}

async function apiFetchJson<T = any>(
  path: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fallbackError = 'Request failed. Please check your internet connection and try again.'
): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('You appear to be offline. Please check your mobile data or Wi-Fi connection.');
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(resolveApiUrl(path), {
      ...options,
      signal: controller.signal,
    });

    const rawText = await res.text();
    let data: any = {};
    if (rawText) {
      try {
        data = JSON.parse(rawText);
      } catch {
        if (!res.ok) {
          throw new ApiHttpError(
            res.status >= 500
              ? `Server is temporarily unavailable (HTTP ${res.status}). Please try again shortly.`
              : `Unexpected server response (HTTP ${res.status}).`,
            res.status
          );
        }
        throw new Error('Server returned an unexpected response format. Please refresh and try again.');
      }
    }

    if (!res.ok) {
      const detailsMsg = Array.isArray(data?.details) ? data.details.join(' ') : '';
      throw new ApiHttpError(
        detailsMsg || data?.error || `${fallbackError} (HTTP ${res.status})`,
        res.status
      );
    }

    return data as T;
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new Error(
        'The request timed out on your current network. Please check your connection and retry.'
      );
    }
    if (err instanceof TypeError && /fetch|network/i.test(err.message)) {
      throw new Error(
        'Unable to reach the AgriSmart AI server. Check your mobile data or Wi-Fi connection.'
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

async function authedApiFetchJson<T = any>(
  isDemoSandbox: boolean,
  path: string,
  options: Omit<RequestInit, 'headers'> & { headers?: Record<string, string> },
  timeoutMs = DEFAULT_TIMEOUT_MS,
  fallbackError = 'Request failed.'
): Promise<T> {
  const headers = await getAuthHeaders(isDemoSandbox, false);
  try {
    return await apiFetchJson<T>(
      path,
      { ...options, headers: { ...headers, ...(options.headers || {}) } },
      timeoutMs,
      fallbackError
    );
  } catch (err: any) {
    // If a signed demo session expired or server restarted with a new per-boot secret, refresh once
    if (isDemoSandbox && err instanceof ApiHttpError && err.status === 401) {
      const refreshedHeaders = await getAuthHeaders(true, true);
      return apiFetchJson<T>(
        path,
        { ...options, headers: { ...refreshedHeaders, ...(options.headers || {}) } },
        timeoutMs,
        fallbackError
      );
    }
    throw err;
  }
}

export async function fetchWeatherForLocation(location: string): Promise<WeatherData> {
  return apiFetchJson<WeatherData>(
    `/api/weather?location=${encodeURIComponent(location)}`,
    { method: 'GET' },
    12_000,
    'Weather API request failed.'
  );
}

export function getSampleFallbackWeather(locationName: string): WeatherData {
  const today = new Date();
  const daily = Array.from({ length: 5 }, (_, idx) => {
    const d = new Date(today.getTime() + idx * 86400_000);
    return {
      date: d.toISOString().slice(0, 10),
      weatherCode: idx === 2 ? 61 : idx === 3 ? 3 : 1,
      tempMax: 32 - (idx === 2 ? 3 : 0),
      tempMin: 21,
      precipitationSumMm: idx === 2 ? 8.4 : idx === 3 ? 1.2 : 0,
      precipitationProbabilityMax: idx === 2 ? 75 : idx === 3 ? 35 : 15,
      windSpeedMaxKmh: 12 + idx * 2,
    };
  });

  return {
    source: 'SAMPLE_FALLBACK',
    locationName: `${locationName || 'Mysuru, Karnataka'} (Sample Fallback)`,
    latitude: 12.2958,
    longitude: 76.6394,
    fetchedAt: new Date().toISOString(),
    current: {
      temperatureC: 30.2,
      humidityPct: 58,
      precipitationMm: 0,
      windSpeedKmh: 11.4,
      weatherCode: 1,
      precipitationProbabilityPct: 20,
    },
    daily,
  };
}

export async function fetchAiDecisionExplanation(params: {
  isDemoSandbox: boolean;
  decision: IrrigationDecisionResult;
  language: LanguageCode;
  field: Record<string, unknown>;
  sensor: Record<string, unknown>;
  weather: Record<string, unknown> | null;
}): Promise<{ explanation: string; model: string }> {
  return authedApiFetchJson<{ explanation: string; model: string }>(
    params.isDemoSandbox,
    '/api/ai/explain',
    {
      method: 'POST',
      body: JSON.stringify({
        decision: params.decision,
        language: params.language,
        field: params.field,
        sensor: params.sensor,
        weather: params.weather,
      }),
    },
    AI_TIMEOUT_MS,
    'AI explanation service failed.'
  );
}

export async function sendAgriAssistantMessage(params: {
  isDemoSandbox: boolean;
  message: string;
  history: Array<{ role: 'user' | 'model'; text: string }>;
  language: LanguageCode;
  farmContext: Record<string, unknown> | null;
}): Promise<{ reply: string }> {
  return authedApiFetchJson<{ reply: string }>(
    params.isDemoSandbox,
    '/api/ai/chat',
    {
      method: 'POST',
      body: JSON.stringify({
        message: params.message,
        history: params.history,
        language: params.language,
        farmContext: params.farmContext,
      }),
    },
    AI_TIMEOUT_MS,
    'Krishi Mitra request failed.'
  );
}

export async function registerEsp32Device(
  isDemoSandbox: boolean,
  payload: {
    deviceName: string;
    farmId: string;
    fieldId: string;
    hardwareModel: string;
    firmwareVersion: string;
    pollingIntervalSec: number;
    heartbeatTimeoutSec: number;
    targetMoistureMin: number;
    targetMoistureMax: number;
  }
) {
  return authedApiFetchJson<{
    device: RegisteredDevice;
    credentials: { deviceId: string; deviceToken: string; tokenPrefix: string };
    notice: string;
  }>(
    isDemoSandbox,
    '/api/iot/devices/register',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    DEFAULT_TIMEOUT_MS,
    'Failed to register ESP32 device.'
  );
}

export async function fetchServerDevices(isDemoSandbox: boolean): Promise<RegisteredDevice[]> {
  const data = await authedApiFetchJson<{ devices?: RegisteredDevice[] }>(
    isDemoSandbox,
    '/api/iot/devices',
    { method: 'GET' },
    DEFAULT_TIMEOUT_MS,
    'Failed to load devices.'
  );
  return data.devices || [];
}

export async function deleteServerDevice(isDemoSandbox: boolean, deviceId: string): Promise<void> {
  try {
    await authedApiFetchJson(
      isDemoSandbox,
      `/api/iot/devices/${encodeURIComponent(deviceId)}`,
      { method: 'DELETE' },
      DEFAULT_TIMEOUT_MS,
      'Failed to delete device.'
    );
  } catch (err: any) {
    if (err instanceof ApiHttpError && err.status === 404) {
      return;
    }
    throw err;
  }
}

export async function rotateServerDeviceToken(isDemoSandbox: boolean, deviceId: string) {
  return authedApiFetchJson<{ deviceId: string; deviceToken: string; tokenPrefix: string }>(
    isDemoSandbox,
    `/api/iot/devices/${encodeURIComponent(deviceId)}/rotate-token`,
    { method: 'POST' },
    DEFAULT_TIMEOUT_MS,
    'Failed to rotate device token.'
  );
}

export async function updateServerDeviceConfig(
  isDemoSandbox: boolean,
  deviceId: string,
  config: {
    pollingIntervalSec: number;
    heartbeatTimeoutSec: number;
    moistureCalibrationDry: number;
    moistureCalibrationWet: number;
    autoControlEnabled: boolean;
  }
) {
  return authedApiFetchJson(
    isDemoSandbox,
    `/api/iot/devices/${encodeURIComponent(deviceId)}/config`,
    {
      method: 'PUT',
      body: JSON.stringify(config),
    },
    DEFAULT_TIMEOUT_MS,
    'Failed to update device config.'
  );
}

export async function sendTestEsp32Reading(params: {
  deviceId: string;
  deviceToken: string;
  soilMoisture: number;
  soilTemperature: number;
  airTemperature: number;
  airHumidity: number;
  waterTankLevel: number;
  waterFlowRate: number;
  sensors: {
    soilSensorOk: boolean;
    dhtSensorOk: boolean;
    tankSensorOk: boolean;
    flowSensorOk: boolean;
  };
}) {
  return apiFetchJson(
    '/api/iot/sensors',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Id': params.deviceId,
        Authorization: `Bearer ${params.deviceToken}`,
      },
      body: JSON.stringify({
        deviceId: params.deviceId,
        soilMoisture: params.sensors.soilSensorOk ? params.soilMoisture : null,
        soilTemperature: params.soilTemperature,
        airTemperature: params.sensors.dhtSensorOk ? params.airTemperature : null,
        airHumidity: params.sensors.dhtSensorOk ? params.airHumidity : null,
        waterTankLevel: params.sensors.tankSensorOk ? params.waterTankLevel : null,
        waterFlowRate: params.sensors.flowSensorOk ? params.waterFlowRate : 0,
        sensors: params.sensors,
        deviceTimestamp: new Date().toISOString(),
      }),
    },
    DEFAULT_TIMEOUT_MS,
    'Sensor submission rejected.'
  );
}

export async function sendTestEsp32Heartbeat(params: {
  deviceId: string;
  deviceToken: string;
  wifiRssi: number;
  ipAddress: string;
  uptimeSec: number;
}) {
  return apiFetchJson(
    '/api/iot/heartbeat',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Id': params.deviceId,
        Authorization: `Bearer ${params.deviceToken}`,
      },
      body: JSON.stringify({
        deviceId: params.deviceId,
        wifiRssi: params.wifiRssi,
        ipAddress: params.ipAddress,
        uptimeSec: params.uptimeSec,
        firmwareVersion: '1.2.0',
        sensors: {
          soilSensorOk: true,
          dhtSensorOk: true,
          tankSensorOk: true,
          flowSensorOk: false,
        },
      }),
    },
    DEFAULT_TIMEOUT_MS,
    'Heartbeat failed.'
  );
}

export async function submitValidatedIrrigationCommand(
  isDemoSandbox: boolean,
  payload: {
    farmId: string;
    fieldId: string;
    deviceId?: string;
    action: 'START_PUMP' | 'STOP_PUMP';
    mode: 'MANUAL' | 'AUTOMATIC';
    targetType: 'SIMULATED_PUMP' | 'FUTURE_ESP32_RELAY';
    durationMinutes: number;
    targetMoistureMax: number;
    language?: LanguageCode;
    sensorSnapshot: {
      soilMoisture: number;
      waterTankLevel: number;
      rainfallProbability: number;
      sensorFault: boolean;
      isStale: boolean;
      offline: boolean;
    };
  }
) {
  return authedApiFetchJson(
    isDemoSandbox,
    '/api/iot/irrigation/command',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    DEFAULT_TIMEOUT_MS,
    'Irrigation command rejected by safety validation.'
  );
}

export async function fetchIotDocs() {
  return apiFetchJson('/api/iot/docs', { method: 'GET' }, DEFAULT_TIMEOUT_MS, 'Failed to load IoT API docs.');
}
