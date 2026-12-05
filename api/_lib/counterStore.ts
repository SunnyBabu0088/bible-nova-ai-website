import fs from 'node:fs/promises';
import path from 'node:path';

export type CounterType = 'apk' | 'pwa';
export type CounterRecordId = 'android-apk' | 'pwa-install';

export interface CounterRecord {
  id: CounterRecordId;
  counter_type: CounterType;
  total_downloads: number;
  created_at: string;
  updated_at: string;
}

export interface CountersSnapshot {
  backend: 'supabase' | 'upstash-redis' | 'local-file-dev';
  apk: CounterRecord;
  pwa: CounterRecord;
}

export const INCREMENT_STEP = 1;
export const INITIAL_DOWNLOADS = 0;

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
      total_downloads: INITIAL_DOWNLOADS,
      created_at: now,
      updated_at: now,
    },
    pwa: {
      id: 'pwa-install',
      counter_type: 'pwa',
      total_downloads: INITIAL_DOWNLOADS,
      created_at: now,
      updated_at: now,
    },
  };
}

// ---------------------------------------------------------------------------
// 1. Supabase PostgreSQL Backend (Primary Production Store)
// ---------------------------------------------------------------------------
function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? '')
    .trim()
    .replace(/\/+$/, '');
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
}

interface SupabaseStatsRow {
  id: string;
  total_downloads: number;
  created_at: string;
  updated_at: string;
}

function mapSupabaseRow(row: SupabaseStatsRow, type: CounterType): CounterRecord {
  return {
    id: toRecordId(type),
    counter_type: type,
    total_downloads: Number(row.total_downloads ?? 0),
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
  headers.set('Authorization', `Bearer ${cfg.serviceRoleKey}`);
  headers.set('Content-Type', 'application/json');

  const response = await fetch(`${cfg.url}${endpoint}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    throw new Error(`Supabase request failed (${response.status})`);
  }

  return response.json();
}

async function readSupabaseCounters(cfg: {
  url: string;
  serviceRoleKey: string;
}): Promise<CountersSnapshot> {
  const rows = (await supabaseFetch(
    cfg,
    '/rest/v1/download_stats?select=id,total_downloads,created_at,updated_at'
  )) as SupabaseStatsRow[];

  let apkRow = rows.find((r) => r.id === 'android-apk');
  let pwaRow = rows.find((r) => r.id === 'pwa-install');

  // Seed missing rows at 0 once without overwriting existing counts
  if (!apkRow || !pwaRow) {
    const missing = [
      !apkRow ? { id: 'android-apk', total_downloads: INITIAL_DOWNLOADS } : null,
      !pwaRow ? { id: 'pwa-install', total_downloads: INITIAL_DOWNLOADS } : null,
    ].filter(Boolean);

    if (missing.length > 0) {
      await supabaseFetch(cfg, '/rest/v1/download_stats?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify(missing),
      });
      const refreshed = (await supabaseFetch(
        cfg,
        '/rest/v1/download_stats?select=id,total_downloads,created_at,updated_at'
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
  type: CounterType
): Promise<CountersSnapshot> {
  const targetId = toRecordId(type);
  const updatedRows = (await supabaseFetch(cfg, '/rest/v1/rpc/increment_download_stats', {
    method: 'POST',
    body: JSON.stringify({ target_id: targetId }),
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
// 2. Upstash Redis / Vercel KV Backend (Alternative Atomic Store)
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

const REDIS_APK_KEY = 'biblenova:download_stats:android-apk';
const REDIS_PWA_KEY = 'biblenova:download_stats:pwa-install';

async function ensureRedisSeeded(cfg: { url: string; token: string }) {
  await Promise.all([
    redisCommand(cfg, ['SETNX', REDIS_APK_KEY, INITIAL_DOWNLOADS]),
    redisCommand(cfg, ['SETNX', REDIS_PWA_KEY, INITIAL_DOWNLOADS]),
  ]);
}

async function readRedisCounters(cfg: {
  url: string;
  token: string;
}): Promise<CountersSnapshot> {
  await ensureRedisSeeded(cfg);
  const [apkRaw, pwaRaw] = await Promise.all([
    redisCommand(cfg, ['GET', REDIS_APK_KEY]),
    redisCommand(cfg, ['GET', REDIS_PWA_KEY]),
  ]);
  const now = new Date().toISOString();
  return {
    backend: 'upstash-redis',
    apk: {
      id: 'android-apk',
      counter_type: 'apk',
      total_downloads: Number(apkRaw ?? INITIAL_DOWNLOADS),
      created_at: now,
      updated_at: now,
    },
    pwa: {
      id: 'pwa-install',
      counter_type: 'pwa',
      total_downloads: Number(pwaRaw ?? INITIAL_DOWNLOADS),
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
  const key = type === 'apk' ? REDIS_APK_KEY : REDIS_PWA_KEY;
  await redisCommand(cfg, ['INCRBY', key, INCREMENT_STEP]);
  return readRedisCounters(cfg);
}

// ---------------------------------------------------------------------------
// 3. Local File Persistent Store (Strictly for Local Dev / Testing when no DB env set)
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
      typeof parsed.apk.total_downloads === 'number' &&
      parsed?.pwa &&
      typeof parsed.pwa.total_downloads === 'number'
    ) {
      return { ...parsed, backend: 'local-file-dev' };
    }
  } catch {
    // Initialize file at 0 on first run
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
    target.total_downloads += INCREMENT_STEP;
    target.updated_at = new Date().toISOString();

    const tempPath = `${LOCAL_STORE_PATH}.${Date.now()}.tmp`;
    await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    await fs.writeFile(tempPath, JSON.stringify(snapshot, null, 2), 'utf8');
    await fs.rename(tempPath, LOCAL_STORE_PATH);
    return snapshot;
  });
}

// ---------------------------------------------------------------------------
// Public Store Facade
// ---------------------------------------------------------------------------
function isProductionWithoutDb(): boolean {
  return Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');
}

export async function getCounters(): Promise<CountersSnapshot> {
  const supabase = getSupabaseConfig();
  if (supabase) return readSupabaseCounters(supabase);

  const redis = getRedisConfig();
  if (redis) return readRedisCounters(redis);

  if (isProductionWithoutDb()) {
    throw new Error('Database connection unavailable.');
  }

  return readLocalCounters();
}

export async function incrementCounter(type: CounterType): Promise<CountersSnapshot> {
  const supabase = getSupabaseConfig();
  if (supabase) return incrementSupabaseCounter(supabase, type);

  const redis = getRedisConfig();
  if (redis) return incrementRedisCounter(redis, type);

  if (isProductionWithoutDb()) {
    throw new Error('Database connection unavailable.');
  }

  return incrementLocalCounter(type);
}
