import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, initializeFirestore, Firestore } from 'firebase/firestore';
import bundledAppletConfig from '../../firebase-applet-config.json';

function readEnv(key: string): string {
  const val = (import.meta.env as Record<string, unknown>)[key];
  return typeof val === 'string' ? val.trim() : '';
}

const envApiKey = readEnv('VITE_FIREBASE_API_KEY');
const envProjectId = readEnv('VITE_FIREBASE_PROJECT_ID');
const hasCustomVercelFirebase = Boolean(envApiKey && envProjectId);

const firebaseConfig = hasCustomVercelFirebase
  ? {
      apiKey: envApiKey,
      authDomain: readEnv('VITE_FIREBASE_AUTH_DOMAIN') || `${envProjectId}.firebaseapp.com`,
      projectId: envProjectId,
      storageBucket: readEnv('VITE_FIREBASE_STORAGE_BUCKET') || `${envProjectId}.firebasestorage.app`,
      messagingSenderId: readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
      appId: readEnv('VITE_FIREBASE_APP_ID'),
      measurementId: readEnv('VITE_FIREBASE_MEASUREMENT_ID'),
    }
  : bundledAppletConfig;

// When using custom Vercel Firebase env vars, default to '(default)' unless VITE_FIREBASE_DATABASE_ID is set.
// When using AI Studio's bundled config, keep its explicit firestoreDatabaseId.
const firestoreDatabaseId = hasCustomVercelFirebase
  ? readEnv('VITE_FIREBASE_DATABASE_ID') || '(default)'
  : bundledAppletConfig.firestoreDatabaseId || '(default)';

export const activeFirebaseProjectId = firebaseConfig.projectId;
export const activeFirebaseAuthDomain = firebaseConfig.authDomain;

const app = initializeApp(firebaseConfig);

let firestoreInstance: Firestore;
try {
  // Auto-detect long polling so Firestore stays reliable over 4G/5G carrier NATs and mobile proxies
  firestoreInstance = initializeFirestore(
    app,
    { experimentalAutoDetectLongPolling: true },
    firestoreDatabaseId
  );
} catch {
  firestoreInstance = getFirestore(app, firestoreDatabaseId);
}

export const db = firestoreInstance;
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function getFriendlyFirestoreErrorMessage(
  error: unknown,
  operationType?: OperationType
): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '').toLowerCase()
      : '';
  const raw = error instanceof Error ? error.message : String(error || '');
  const lower = `${code} ${raw}`.toLowerCase();

  if (
    lower.includes('permission-denied') ||
    lower.includes('permission_denied') ||
    lower.includes('insufficient permissions')
  ) {
    return "You don't have permission to complete this action. Please sign out, sign in again, and try again.";
  }
  if (lower.includes('unauthenticated') || lower.includes('please sign in')) {
    return 'Please sign in to save and view your farm data.';
  }
  if (
    lower.includes('offline') ||
    lower.includes('unavailable') ||
    lower.includes('network')
  ) {
    return 'No internet connection right now. Please check your network and try again.';
  }
  if (lower.includes('quota') || lower.includes('resource-exhausted')) {
    return 'Daily database limit reached. Please try again tomorrow.';
  }
  if (operationType === OperationType.LIST || operationType === OperationType.GET) {
    return 'Could not load your saved farm data. Please try again.';
  }
  if (operationType === OperationType.DELETE) {
    return 'Could not delete this item right now. Please try again.';
  }
  return 'Could not save your data right now. Please try again.';
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  console.error('Firestore Error:', {
    operationType,
    path,
    code: code || undefined,
    message: error instanceof Error ? error.message : String(error),
  });
  throw new Error(getFriendlyFirestoreErrorMessage(error, operationType));
}

let connectionTested = false;
export async function testConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

void testConnection();
