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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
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
