import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, type Firestore } from 'firebase/firestore';
import { getStorage, connectStorageEmulator, type FirebaseStorage } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator, type Functions } from 'firebase/functions';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY?.trim() || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim() || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim() || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim() || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID?.trim() || '',
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID?.trim() || undefined,
};

const REQUIRED_KEYS: Array<keyof typeof firebaseConfig> = [
  'apiKey',
  'authDomain',
  'projectId',
  'storageBucket',
  'messagingSenderId',
  'appId',
];

export const missingFirebaseKeys = REQUIRED_KEYS.filter((key) => !firebaseConfig[key]);
export const isFirebaseConfigured = missingFirebaseKeys.length === 0;
export const isFcmConfigured =
  isFirebaseConfigured && Boolean(import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim());
export const functionsRegion = import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION?.trim() || 'us-central1';

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;
let functionsInstance: Functions | null = null;
let emulatorsConnected = false;

if (isFirebaseConfigured) {
  appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
  authInstance = getAuth(appInstance);
  dbInstance = getFirestore(appInstance);
  storageInstance = getStorage(appInstance);
  functionsInstance = getFunctions(appInstance, functionsRegion);

  const shouldUseEmulators = import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true';
  if (shouldUseEmulators && !emulatorsConnected && typeof window !== 'undefined') {
    connectAuthEmulator(authInstance, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(dbInstance, '127.0.0.1', 8080);
    connectStorageEmulator(storageInstance, '127.0.0.1', 9199);
    connectFunctionsEmulator(functionsInstance, '127.0.0.1', 5001);
    emulatorsConnected = true;
  }
}

export const firebaseApp = appInstance;
export const auth = authInstance;
export const db = dbInstance;
export const storage = storageInstance;
export const functions = functionsInstance;
export const fcmVapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY?.trim() || '';
export const publicFirebaseConfig = {
  apiKey: firebaseConfig.apiKey,
  projectId: firebaseConfig.projectId,
  messagingSenderId: firebaseConfig.messagingSenderId,
  appId: firebaseConfig.appId,
};

export function assertFirebaseConfigured(): void {
  if (!isFirebaseConfigured || !auth || !db || !storage || !functions) {
    throw new Error(
      'Firebase backend is not configured yet. Copy .env.example to .env and add your real Firebase project credentials.'
    );
  }
}

export function getFirebaseErrorMessage(error: unknown, fallback = 'An unexpected error occurred.'): string {
  if (!error || typeof error !== 'object') {
    return fallback;
  }
  const code = 'code' in error ? String((error as { code?: unknown }).code) : '';
  const map: Record<string, string> = {
    'auth/email-already-in-use': 'An account with this email already exists.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/user-not-found': 'No account found for this email address.',
    'auth/wrong-password': 'Incorrect email or password.',
    'auth/weak-password': 'Password is too weak. Use at least 8 characters with letters and numbers.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/network-request-failed': 'Network error. Please check your internet connection.',
    'auth/user-disabled': 'This account has been disabled by an administrator.',
    'permission-denied': 'You do not have permission to perform this action.',
    'unauthenticated': 'Please sign in to continue.',
    'storage/unauthorized': 'You do not have permission to upload this file.',
    'storage/canceled': 'Image upload was cancelled.',
    'functions/not-found': 'Backend AI service is not deployed yet. Deploy Firebase Cloud Functions (Phase 5).',
    'functions/unauthenticated': 'Please sign in to run AI image analysis.',
    'functions/unavailable': 'The backend service is temporarily unavailable. Please try again.',
    'functions/failed-precondition': 'Server-side Gemini API key is not configured yet.',
  };
  if (code && map[code]) {
    return map[code];
  }
  if (error instanceof Error && error.message) {
    // Avoid leaking internal stack details
    return error.message.length > 220 ? fallback : error.message;
  }
  return fallback;
}
