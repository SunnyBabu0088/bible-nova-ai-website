import fs from 'node:fs/promises';
import path from 'node:path';

export type CounterType = 'apk' | 'pwa';
export type CounterRecordId = 'android-apk' | 'pwa-install';

interface CounterRecord {
  id: CounterRecordId;
  counter_type: CounterType;
  baseline_count: number;
  actual_downloads: number;
  total_downloads: number;
  created_at: string;
  updated_at: string;
}

interface CountersSnapshot {
  backend: 'supabase' | 'upstash-redis' | 'local-file-dev';
  apk: CounterRecord;
  pwa: CounterRecord;
}

interface SupabaseStatsRow {
  id: string;
  baseline_count?: number;
  actual_downloads?: number;
  total_downloads: number;
  created_at: string;
  updated_at: string;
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

const APK_BASELINE_COUNT = 6000;
const APK_DISPLAY_MULTIPLIER = 2;
const PWA_BASELINE_COUNT = 0;

const RATE_WINDOW_MS = 60_000;
const MAX_POSTS_PER_WINDOW = 30;
const DEDUP_TTL_MS = 60_000;

const ipPostTimestamps = new Map<string, number[]>();
const recentRequests = new Map<string, { timestamp: number; payload: unknown }>();

function computeDisplayedTotal(type: CounterType, actualDownloads: number): number {
  const safeActual = Math.max(0, Math.floor(actualDownloads));
  if (type === 'apk') {
    return APK_BASELINE_COUNT + safeActual * APK_DISPLAY_MULTIPLIER;
  }
  return PWA_BASELINE_COUNT + safeActual;
}

function toRecordId(type: CounterType): CounterRecordId {
  return type === 'apk' ? 'android-apk' : 'pwa-install';
}

function makeDefaultSnapshot(backend: CountersSnapshot['backend']): CountersSnapshot {
  const now = new Date().toISOString();
  return {
    backend,
    apk: {
      id: 'android-apk',
      counter_type: 'apk',
      baseline_count: APK_BASELINE_COUNT,
      actual_downloads: 0,
      total_downloads: APK_BASELINE_COUNT,
      created_at: now,
      updated_at: now,
    },
    pwa: {
      id: 'pwa-install',
      counter_type: 'pwa',
      baseline_count: PWA_BASELINE_COUNT,
      actual_downloads: 0,
      total_downloads: PWA_BASELINE_COUNT,
      created_at: now,
      updated_at: now,
    },
  };
}

// ---------------------------------------------------------------------------
// 1. Supabase PostgreSQL Backend (Primary Production Store)
// ---------------------------------------------------------------------------
function getSupabaseConfig() {
  const url = (
    process.env.SUPABASE_URL ??
    process.env.VITE_SUPABASE_URL ??
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const serviceRoleKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_SECRET_KEY ??
    ''
  ).trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

function mapSupabaseRow(row: SupabaseStatsRow, type: CounterType): CounterRecord {
  const baseline = type === 'apk' ? APK_BASELINE_COUNT : PWA_BASELINE_COUNT;
  const actual = Math.max(0, Number(row.actual_downloads ?? 0));
  return {
    id: toRecordId(type),
    counter_type: type,
    baseline_count: Number(row.baseline_count ?? baseline),
    actual_downloads: actual,
    total_downloads:
      typeof row.actual_downloads === 'number'
        ? computeDisplayedTotal(type, actual)
        : Math.max(baseline, Number(row.total_downloads ?? baseline)),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function supabaseFetch(
  cfg: { url: string; serviceRoleKey: string },
  endpoint: string,
  init: RequestInit = {}
) {
  const headers = new Headers(init.headers);
  headers.set('apikey', cfg.serviceRoleKey);
  if (cfg.serviceRoleKey.startsWith('eyJ')) {
    headers.set('Authorization', `Bearer ${cfg.serviceRoleKey}`);
  }
  headers.set('Content-Type', 'application/json');

  const response = await fetch(`${cfg.url}${endpoint}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    const err = new Error(`supabase_${response.status}`) as Error & { code?: string };
    err.code =
      response.status === 404 && endpoint.includes('/rpc/')
        ? 'supabase_rpc_404'
        : `supabase_${response.status}`;
    throw err;
  }

  return response.json();
}

async function readSupabaseCounters(cfg: {
  url: string;
  serviceRoleKey: string;
}): Promise<CountersSnapshot> {
  const rows = (await supabaseFetch(
    cfg,
    '/rest/v1/download_stats?select=id,baseline_count,actual_downloads,total_downloads,created_at,updated_at'
  )) as SupabaseStatsRow[];

  let apkRow = rows.find((r) => r.id === 'android-apk');
  let pwaRow = rows.find((r) => r.id === 'pwa-install');

  if (!apkRow || !pwaRow) {
    const missing = [
      !apkRow
        ? {
            id: 'android-apk',
            baseline_count: APK_BASELINE_COUNT,
            actual_downloads: 0,
            total_downloads: APK_BASELINE_COUNT,
          }
        : null,
      !pwaRow
        ? {
            id: 'pwa-install',
            baseline_count: PWA_BASELINE_COUNT,
            actual_downloads: 0,
            total_downloads: PWA_BASELINE_COUNT,
          }
        : null,
    ].filter(Boolean);

    if (missing.length > 0) {
      await supabaseFetch(cfg, '/rest/v1/download_stats?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify(missing),
      });
      const refreshed = (await supabaseFetch(
        cfg,
        '/rest/v1/download_stats?select=id,baseline_count,actual_downloads,total_downloads,created_at,updated_at'
      )) as SupabaseStatsRow[];
      apkRow = refreshed.find((r) => r.id === 'android-apk');
      pwaRow = refreshed.find((r) => r.id === 'pwa-install');
    }
  }

  const defaults = makeDefaultSnapshot('supabase');
  return {
    backend: 'supabase',
    apk: apkRow ? mapSupabaseRow(apkRow, 'apk') : defaults.apk,
    pwa: pwaRow ? mapSupabaseRow(pwaRow, 'pwa') : defaults.pwa,
  };
}

async function incrementSupabaseCounter(
  cfg: { url: string; serviceRoleKey: string },
  type: CounterType,
  requestId: string
): Promise<CountersSnapshot> {
  const targetId = toRecordId(type);
  const updatedRows = (await supabaseFetch(cfg, '/rest/v1/rpc/increment_download_stats', {
    method: 'POST',
    body: JSON.stringify({ target_id: targetId, p_request_id: requestId }),
  })) as SupabaseStatsRow[];

  const snapshot = await readSupabaseCounters(cfg);
  const updated = updatedRows[0];
  if (updated) {
    if (updated.id === 'android-apk') snapshot.apk = mapSupabaseRow(updated, 'apk');
    if (updated.id === 'pwa-install') snapshot.pwa = mapSupabaseRow(updated, 'pwa');
  }
  return snapshot;
}

// ---------------------------------------------------------------------------
// 2. Upstash Redis / Vercel KV Backend (Optional Atomic Alternative)
// ---------------------------------------------------------------------------
function getRedisConfig() {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ??
    process.env.KV_REST_API_URL ??
    ''
  )
    .trim()
    .replace(/\/+$/, '');
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ??
    process.env.KV_REST_API_TOKEN ??
    ''
  ).trim();
  if (!url || !token) return null;
  return { url, token };
}

async function redisCommand(
  cfg: { url: string; token: string },
  command: (string | number)[]
): Promise<unknown> {
  const response = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });
  if (!response.ok) {
    throw new Error(`Redis error (${response.status})`);
  }
  const data = (await response.json()) as { result: unknown; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result;
}

const REDIS_APK_ACTUAL_KEY = 'biblenova:download_stats:android-apk:actual';
const REDIS_PWA_ACTUAL_KEY = 'biblenova:download_stats:pwa-install:actual';

async function ensureRedisSeeded(cfg: { url: string; token: string }) {
  await Promise.all([
    redisCommand(cfg, ['SETNX', REDIS_APK_ACTUAL_KEY, 0]),
    redisCommand(cfg, ['SETNX', REDIS_PWA_ACTUAL_KEY, 0]),
  ]);
}

async function readRedisCounters(cfg: {
  url: string;
  token: string;
}): Promise<CountersSnapshot> {
  await ensureRedisSeeded(cfg);
  const [apkRaw, pwaRaw] = await Promise.all([
    redisCommand(cfg, ['GET', REDIS_APK_ACTUAL_KEY]),
    redisCommand(cfg, ['GET', REDIS_PWA_ACTUAL_KEY]),
  ]);
  const apkActual = Math.max(0, Number(apkRaw ?? 0));
  const pwaActual = Math.max(0, Number(pwaRaw ?? 0));
  const now = new Date().toISOString();
  return {
    backend: 'upstash-redis',
    apk: {
      id: 'android-apk',
      counter_type: 'apk',
      baseline_count: APK_BASELINE_COUNT,
      actual_downloads: apkActual,
      total_downloads: computeDisplayedTotal('apk', apkActual),
      created_at: now,
      updated_at: now,
    },
    pwa: {
      id: 'pwa-install',
      counter_type: 'pwa',
      baseline_count: PWA_BASELINE_COUNT,
      actual_downloads: pwaActual,
      total_downloads: computeDisplayedTotal('pwa', pwaActual),
      created_at: now,
      updated_at: now,
    },
  };
}

async function incrementRedisCounter(
  cfg: { url: string; token: string },
  type: CounterType
): Promise<CountersSnapshot> {
  await ensureRedisSeeded(cfg);
  const key = type === 'apk' ? REDIS_APK_ACTUAL_KEY : REDIS_PWA_ACTUAL_KEY;
  await redisCommand(cfg, ['INCR', key]);
  return readRedisCounters(cfg);
}

// ---------------------------------------------------------------------------
// 3. Local File Persistent Store (Strictly Local Dev when no DB env is set)
// ---------------------------------------------------------------------------
const LOCAL_STORE_PATH = path.resolve(process.cwd(), '.data/download-stats.json');
let localMutex: Promise<void> = Promise.resolve();

function withLocalLock<T>(task: () => Promise<T>): Promise<T> {
  const next = localMutex.then(task, task);
  localMutex = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

async function readOrInitLocalFile(): Promise<CountersSnapshot> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as CountersSnapshot;
    if (
      parsed?.apk &&
      typeof parsed.apk.actual_downloads === 'number' &&
      parsed.apk.baseline_count === APK_BASELINE_COUNT &&
      parsed?.pwa &&
      typeof parsed.pwa.actual_downloads === 'number'
    ) {
      return {
        ...parsed,
        backend: 'local-file-dev',
        apk: {
          ...parsed.apk,
          total_downloads: computeDisplayedTotal('apk', parsed.apk.actual_downloads),
        },
        pwa: {
          ...parsed.pwa,
          total_downloads: computeDisplayedTotal('pwa', parsed.pwa.actual_downloads),
        },
      };
    }
  } catch {
    // Initialize file at baseline 6000 (actual 0) on first run
  }
  const initial = makeDefaultSnapshot('local-file-dev');
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
  return initial;
}

async function readLocalCounters(): Promise<CountersSnapshot> {
  return withLocalLock(() => readOrInitLocalFile());
}

async function incrementLocalCounter(type: CounterType): Promise<CountersSnapshot> {
  return withLocalLock(async () => {
    const snapshot = await readOrInitLocalFile();
    const target = type === 'apk' ? snapshot.apk : snapshot.pwa;
    target.actual_downloads += 1;
    target.total_downloads = computeDisplayedTotal(type, target.actual_downloads);
    target.updated_at = new Date().toISOString();

    const tempPath = `${LOCAL_STORE_PATH}.${Date.now()}.tmp`;
    await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    await fs.writeFile(tempPath, JSON.stringify(snapshot, null, 2), 'utf8');
    await fs.rename(tempPath, LOCAL_STORE_PATH);
    return snapshot;
  });
}

function isProductionWithoutDb(): boolean {
  return Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
}

async function getCounters(): Promise<CountersSnapshot> {
  const supabase = getSupabaseConfig();
  if (supabase) return readSupabaseCounters(supabase);

  const redis = getRedisConfig();
  if (redis) return readRedisCounters(redis);

  if (isProductionWithoutDb()) {
    const err = new Error('missing_env') as Error & { code?: string };
    err.code = 'missing_env';
    throw err;
  }

  return readLocalCounters();
}

async function incrementCounter(type: CounterType, requestId: string): Promise<CountersSnapshot> {
  const supabase = getSupabaseConfig();
  if (supabase) return incrementSupabaseCounter(supabase, type, requestId);

  const redis = getRedisConfig();
  if (redis) return incrementRedisCounter(redis, type);

  if (isProductionWithoutDb()) {
    const err = new Error('missing_env') as Error & { code?: string };
    err.code = 'missing_env';
    throw err;
  }

  return incrementLocalCounter(type);
}

// ---------------------------------------------------------------------------
// Request Helpers & Handler
// ---------------------------------------------------------------------------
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

function pruneRecentRequests() {
  const now = Date.now();
  for (const [key, entry] of recentRequests.entries()) {
    if (now - entry.timestamp > DEDUP_TTL_MS) {
      recentRequests.delete(key);
    }
  }
}

function sendJson(res: ApiResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.end(JSON.stringify(body));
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

    if (method === 'GET') {
      try {
        const snapshot = await getCounters();
        return sendJson(res, 200, {
          ok: true,
          backend: snapshot.backend,
          step: APK_DISPLAY_MULTIPLIER,
          apk: snapshot.apk,
          pwa: snapshot.pwa,
        });
      } catch (err) {
        const code = (err as { code?: string } | undefined)?.code ?? 'db_error';
        return sendJson(res, 503, {
          ok: false,
          code,
          error: 'Unable to retrieve download statistics right now.',
        });
      }
    }

    if (method === 'POST') {
      const parsed = parseBody(req.body);
      const type = parsed.type;
      if (type !== 'apk' && type !== 'pwa') {
        return sendJson(res, 400, {
          ok: false,
          error: 'Invalid download type.',
        });
      }

      const requestId =
        typeof parsed.requestId === 'string' ? parsed.requestId.trim().slice(0, 80) : '';
      if (!requestId || requestId.length < 8) {
        return sendJson(res, 400, {
          ok: false,
          error: 'Invalid tracking request identifier.',
        });
      }

      pruneRecentRequests();
      const dedupKey = `${type}:${requestId}`;
      const existing = recentRequests.get(dedupKey);
      if (existing) {
        return sendJson(res, 200, existing.payload);
      }

      const clientIp = getClientIp(req);
      if (isRateLimited(clientIp)) {
        return sendJson(res, 429, {
          ok: false,
          error: 'Too many requests. Please wait a moment.',
        });
      }

      try {
        const snapshot = await incrementCounter(type as CounterType, requestId);
        const responsePayload = {
          ok: true,
          backend: snapshot.backend,
          step: APK_DISPLAY_MULTIPLIER,
          updatedType: type,
          apk: snapshot.apk,
          pwa: snapshot.pwa,
        };
        recentRequests.set(dedupKey, {
          timestamp: Date.now(),
          payload: responsePayload,
        });
        return sendJson(res, 200, responsePayload);
      } catch (err) {
        const code = (err as { code?: string } | undefined)?.code ?? 'db_error';
        return sendJson(res, 503, {
          ok: false,
          code,
          error: 'Unable to update download statistics right now.',
        });
      }
    }

    res.setHeader('Allow', 'GET, POST');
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
