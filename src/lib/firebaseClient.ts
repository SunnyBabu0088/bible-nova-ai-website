import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getDatabase, type Database } from 'firebase/database';
import {
  initializeAppCheck,
  getToken,
  ReCaptchaV3Provider,
  type AppCheck,
} from 'firebase/app-check';

let cachedApp: FirebaseApp | null = null;
let cachedDb: Database | null = null;
let cachedAppCheck: AppCheck | null = null;

function cleanEnv(value: string | undefined): string {
  return (value ?? '').trim();
}

export function isFirebaseClientConfigured(): boolean {
  return Boolean(
    cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY) &&
      cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID) &&
      cleanEnv(import.meta.env.VITE_FIREBASE_DATABASE_URL)
  );
}

/**
 * Public read-only Firebase Web SDK client for Realtime Database listeners on `/downloadStats`.
 * Uses ONLY public `VITE_FIREBASE_*` configuration values — never Admin SDK credentials.
 */
export function getFirebaseClient(): { app: FirebaseApp; db: Database } | null {
  if (cachedApp && cachedDb) {
    return { app: cachedApp, db: cachedDb };
  }

  const apiKey = cleanEnv(import.meta.env.VITE_FIREBASE_API_KEY);
  const authDomain = cleanEnv(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN);
  const databaseURL = cleanEnv(import.meta.env.VITE_FIREBASE_DATABASE_URL);
  const projectId = cleanEnv(import.meta.env.VITE_FIREBASE_PROJECT_ID);
  const storageBucket = cleanEnv(import.meta.env.VITE_FIREBASE_STORAGE_BUCKET);
  const messagingSenderId = cleanEnv(import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID);
  const appId = cleanEnv(import.meta.env.VITE_FIREBASE_APP_ID);

  if (!apiKey || !projectId || !databaseURL) {
    return null;
  }

  const existing = getApps();
  cachedApp =
    existing.length > 0
      ? existing[0]
      : initializeApp({
          apiKey,
          authDomain: authDomain || `${projectId}.firebaseapp.com`,
          databaseURL,
          projectId,
          storageBucket: storageBucket || undefined,
          messagingSenderId: messagingSenderId || undefined,
          appId: appId || undefined,
        });

  cachedDb = getDatabase(cachedApp);

  const recaptchaSiteKey = cleanEnv(import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY);
  if (recaptchaSiteKey && !cachedAppCheck && typeof window !== 'undefined') {
    try {
      cachedAppCheck = initializeAppCheck(cachedApp, {
        provider: new ReCaptchaV3Provider(recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch {
      // App Check initialization is optional; ignore if already initialized
    }
  }

  return { app: cachedApp, db: cachedDb };
}

export async function getOptionalAppCheckToken(): Promise<string | null> {
  if (!cachedAppCheck) return null;
  try {
    const result = await getToken(cachedAppCheck, false);
    return result.token || null;
  } catch {
    return null;
  }
}
