import fs from 'node:fs/promises';
import path from 'node:path';
import { initializeApp, getApps, cert, type App } from 'firebase-admin/app';
import { getAppCheck } from 'firebase-admin/app-check';
import { getDatabase, ServerValue, type Database } from 'firebase-admin/database';

export interface DownloadStatsNode {
  baseline: number;
  actualDownloads: number;
  displayedCount: number;
  lastUpdated: number | string;
}

interface DownloadEventRecord {
  platform: 'android';
  timestamp: number | object;
}

interface ApiRequest {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
}

interface ApiResponse {
  statusCode: number;
  setHeader: (name: string, value: string) => void;
  end: (chunk?: string) => void;
}

const APK_BASELINE = 6000;
const APK_MULTIPLIER = 2;

const RATE_WINDOW_MS = 60_000;
const MAX_POSTS_PER_WINDOW = 30;
const ipPostTimestamps = new Map<string, number[]>();

// ---------------------------------------------------------------------------
// 1. Firebase Admin SDK Initialization (Free Spark Plan Compatible)
// ---------------------------------------------------------------------------
let cachedAdminApp: App | null = null;

function getFirebaseCredentials() {
  const databaseURL = (
    process.env.FIREBASE_DATABASE_URL ??
    process.env.VITE_FIREBASE_DATABASE_URL ??
    ''
  ).trim();

  if (!databaseURL) return null;

  const serviceAccountRaw = (process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? '').trim();
  if (serviceAccountRaw) {
    try {
      const parsed = JSON.parse(serviceAccountRaw) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (parsed.project_id && parsed.client_email && parsed.private_key) {
        return {
          databaseURL,
          projectId: parsed.project_id,
          clientEmail: parsed.client_email,
          privateKey: parsed.private_key.replace(/\\n/g, '\n'),
        };
      }
    } catch {
      return null;
    }
  }

  const projectId = (
    process.env.FIREBASE_PROJECT_ID ??
    process.env.VITE_FIREBASE_PROJECT_ID ??
    ''
  ).trim();
  const clientEmail = (process.env.FIREBASE_CLIENT_EMAIL ?? '').trim();
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY ?? '')
    .trim()
    .replace(/\\n/g, '\n');

  if (!projectId || !clientEmail || !privateKey) return null;

  return { databaseURL, projectId, clientEmail, privateKey };
}

function getFirebaseAdminDb(): { app: App; db: Database } | null {
  const creds = getFirebaseCredentials();
  if (!creds) return null;

  if (!cachedAdminApp) {
    const existing = getApps();
    cachedAdminApp =
      existing.length > 0
        ? existing[0]
        : initializeApp({
            credential: cert({
              projectId: creds.projectId,
              clientEmail: creds.clientEmail,
              privateKey: creds.privateKey,
            }),
            databaseURL: creds.databaseURL,
          });
  }

  return { app: cachedAdminApp, db: getDatabase(cachedAdminApp) };
}

function normalizeStats(raw: Partial<DownloadStatsNode> | null | undefined): DownloadStatsNode {
  const baseline =
    typeof raw?.baseline === 'number' && raw.baseline >= APK_BASELINE
      ? raw.baseline
      : APK_BASELINE;
  const actual =
    typeof raw?.actualDownloads === 'number' && raw.actualDownloads >= 0
      ? Math.floor(raw.actualDownloads)
      : 0;
  return {
    baseline,
    actualDownloads: actual,
    displayedCount: baseline + actual * APK_MULTIPLIER,
    lastUpdated: raw?.lastUpdated ?? Date.now(),
  };
}

async function readFirebaseStats(db: Database): Promise<DownloadStatsNode> {
  const statsRef = db.ref('downloadStats');
  const snap = await statsRef.get();
  if (snap.exists()) {
    return normalizeStats(snap.val() as Partial<DownloadStatsNode>);
  }

  // Initialize baseline 6000 atomically once if node does not exist yet
  const txResult = await statsRef.transaction((current) => {
    if (current !== null) return current;
    return {
      baseline: APK_BASELINE,
      actualDownloads: 0,
      displayedCount: APK_BASELINE,
      lastUpdated: ServerValue.TIMESTAMP,
    };
  });

  return normalizeStats(txResult.snapshot.val() as Partial<DownloadStatsNode>);
}

async function recordFirebaseApkDownload(
  db: Database,
  requestId: string
): Promise<{ stats: DownloadStatsNode; deduplicated: boolean }> {
  // 1. Atomic duplicate-event guard on /downloadEvents/<requestId>
  const eventRef = db.ref(`downloadEvents/${requestId}`);
  const eventTx = await eventRef.transaction((current) => {
    if (current !== null) {
      // Abort transaction — this unique requestId was already recorded
      return;
    }
    const record: DownloadEventRecord = {
      platform: 'android',
      timestamp: ServerValue.TIMESTAMP,
    };
    return record;
  });

  if (!eventTx.committed) {
    const existingStats = await readFirebaseStats(db);
    return { stats: existingStats, deduplicated: true };
  }

  // 2. Atomic increment on /downloadStats
  const statsRef = db.ref('downloadStats');
  const statsTx = await statsRef.transaction((current) => {
    const prev = (current ?? {}) as Partial<DownloadStatsNode>;
    const baseline =
      typeof prev.baseline === 'number' && prev.baseline >= APK_BASELINE
        ? prev.baseline
        : APK_BASELINE;
    const nextActual =
      (typeof prev.actualDownloads === 'number' && prev.actualDownloads >= 0
        ? Math.floor(prev.actualDownloads)
        : 0) + 1;

    return {
      baseline,
      actualDownloads: nextActual,
      displayedCount: baseline + nextActual * APK_MULTIPLIER,
      lastUpdated: ServerValue.TIMESTAMP,
    };
  });

  return {
    stats: normalizeStats(statsTx.snapshot.val() as Partial<DownloadStatsNode>),
    deduplicated: false,
  };
}

// ---------------------------------------------------------------------------
// 2. Local File Persistent Store (Strictly Local Dev when Firebase Admin env not set)
// ---------------------------------------------------------------------------
interface LocalStoreFile {
  downloadStats: DownloadStatsNode;
  downloadEvents: Record<string, { platform: 'android'; timestamp: number }>;
}

const LOCAL_STORE_PATH = path.resolve(process.cwd(), '.data/firebase-download-stats.json');
let localMutex: Promise<void> = Promise.resolve();

function withLocalLock<T>(task: () => Promise<T>): Promise<T> {
  const next = localMutex.then(task, task);
  localMutex = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function readOrInitLocalStore(): Promise<LocalStoreFile> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as LocalStoreFile;
    if (parsed?.downloadStats && typeof parsed.downloadStats.actualDownloads === 'number') {
      return {
        downloadStats: normalizeStats(parsed.downloadStats),
        downloadEvents: parsed.downloadEvents ?? {},
      };
    }
  } catch {
    // Initialize local store at baseline 6000 on first run
  }

  const initial: LocalStoreFile = {
    downloadStats: {
      baseline: APK_BASELINE,
      actualDownloads: 0,
      displayedCount: APK_BASELINE,
      lastUpdated: Date.now(),
    },
    downloadEvents: {},
  };
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
  return initial;
}

async function readLocalStats(): Promise<DownloadStatsNode> {
  return withLocalLock(async () => (await readOrInitLocalStore()).downloadStats);
}

async function recordLocalApkDownload(
  requestId: string
): Promise<{ stats: DownloadStatsNode; deduplicated: boolean }> {
  return withLocalLock(async () => {
    const store = await readOrInitLocalStore();
    if (store.downloadEvents[requestId]) {
      return { stats: store.downloadStats, deduplicated: true };
    }

    const now = Date.now();
    store.downloadEvents[requestId] = { platform: 'android', timestamp: now };
    const nextActual = store.downloadStats.actualDownloads + 1;
    store.downloadStats = {
      baseline: APK_BASELINE,
      actualDownloads: nextActual,
      displayedCount: APK_BASELINE + nextActual * APK_MULTIPLIER,
      lastUpdated: now,
    };

    const tempPath = `${LOCAL_STORE_PATH}.${now}.tmp`;
    await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    await fs.writeFile(tempPath, JSON.stringify(store, null, 2), 'utf8');
    await fs.rename(tempPath, LOCAL_STORE_PATH);
    return { stats: store.downloadStats, deduplicated: false };
  });
}

function isProductionWithoutFirebase(): boolean {
  return Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
}

// ---------------------------------------------------------------------------
// Request Helpers & Handler
// ---------------------------------------------------------------------------
function setCorsHeaders(res: ApiResponse) {
  const allowedOrigin = (process.env.ALLOWED_CORS_ORIGIN ?? '*').trim() || '*';
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Firebase-AppCheck');
}

function sendJson(res: ApiResponse, statusCode: number, body: unknown) {
  setCorsHeaders(res);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.end(JSON.stringify(body));
}

function getClientIp(req: ApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (first) return first.split(',')[0].trim();
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp) return realIp.trim();
  return req.socket?.remoteAddress ?? 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (ipPostTimestamps.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (timestamps.length >= MAX_POSTS_PER_WINDOW) {
    ipPostTimestamps.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  ipPostTimestamps.set(ip, timestamps);
  return false;
}

function parseBody(rawBody: unknown): { type?: unknown; requestId?: unknown } {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody) as { type?: unknown; requestId?: unknown };
    } catch {
      return {};
    }
  }
  if (typeof rawBody === 'object') {
    return rawBody as { type?: unknown; requestId?: unknown };
  }
  return {};
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  try {
    const method = (req.method ?? 'GET').toUpperCase();

    if (method === 'OPTIONS') {
      setCorsHeaders(res);
      res.statusCode = 204;
      res.end();
      return;
    }

    const admin = getFirebaseAdminDb();

    if (method === 'GET') {
      try {
        if (admin) {
          const stats = await readFirebaseStats(admin.db);
          return sendJson(res, 200, {
            ok: true,
            backend: 'firebase-rtdb',
            stats,
          });
        }

        if (isProductionWithoutFirebase()) {
          return sendJson(res, 503, {
            ok: false,
            code: 'missing_firebase_env',
            error: 'Firebase database configuration is not active yet.',
          });
        }

        const stats = await readLocalStats();
        return sendJson(res, 200, {
          ok: true,
          backend: 'local-file-dev',
          stats,
        });
      } catch {
        return sendJson(res, 503, {
          ok: false,
          code: 'firebase_read_error',
          error: 'Unable to retrieve live download statistics right now.',
        });
      }
    }

    if (method === 'POST') {
      const parsed = parseBody(req.body);
      if (parsed.type !== 'apk') {
        return sendJson(res, 400, {
          ok: false,
          error: 'Only valid Android APK download requests are counted.',
        });
      }

      const rawId = typeof parsed.requestId === 'string' ? parsed.requestId.trim() : '';
      if (!/^[A-Za-z0-9_-]{8,80}$/.test(rawId)) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Invalid download tracking identifier.',
        });
      }

      const clientIp = getClientIp(req);
      if (isRateLimited(clientIp)) {
        return sendJson(res, 429, {
          ok: false,
          error: 'Too many download requests. Please wait a moment.',
        });
      }

      // Optional Firebase App Check verification when explicitly enabled
      if (admin && process.env.FIREBASE_ENFORCE_APP_CHECK === 'true') {
        const appCheckToken = req.headers['x-firebase-appcheck'];
        const tokenStr = Array.isArray(appCheckToken) ? appCheckToken[0] : appCheckToken;
        if (!tokenStr) {
          return sendJson(res, 401, {
            ok: false,
            code: 'app_check_required',
            error: 'Missing App Check verification token.',
          });
        }
        try {
          await getAppCheck(admin.app).verifyToken(tokenStr);
        } catch {
          return sendJson(res, 401, {
            ok: false,
            code: 'app_check_invalid',
            error: 'Invalid App Check verification token.',
          });
        }
      }

      try {
        if (admin) {
          const { stats, deduplicated } = await recordFirebaseApkDownload(admin.db, rawId);
          return sendJson(res, 200, {
            ok: true,
            backend: 'firebase-rtdb',
            deduplicated,
            stats,
          });
        }

        if (isProductionWithoutFirebase()) {
          return sendJson(res, 503, {
            ok: false,
            code: 'missing_firebase_env',
            error: 'Firebase database configuration is not active yet.',
          });
        }

        const { stats, deduplicated } = await recordLocalApkDownload(rawId);
        return sendJson(res, 200, {
          ok: true,
          backend: 'local-file-dev',
          deduplicated,
          stats,
        });
      } catch {
        return sendJson(res, 503, {
          ok: false,
          code: 'firebase_write_error',
          error: 'Unable to record download event right now.',
        });
      }
    }

    res.setHeader('Allow', 'GET, POST, OPTIONS');
    return sendJson(res, 405, {
      ok: false,
      error: `Method ${method} not allowed.`,
    });
  } catch {
    return sendJson(res, 500, {
      ok: false,
      error: 'Unexpected server error.',
    });
  }
}
