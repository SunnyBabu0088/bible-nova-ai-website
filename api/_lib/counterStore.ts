import fs from 'node:fs/promises';
import path from 'node:path';

export type CounterType = 'apk' | 'pwa';

export interface CounterRecord {
  id: string;
  counter_type: CounterType;
  initial_count: number;
  current_count: number;
  updated_at: string;
}

export interface CountersSnapshot {
  backend: 'supabase' | 'upstash-redis' | 'local-file-dev';
  apk: CounterRecord;
  pwa: CounterRecord;
}

export const INCREMENT_STEP = 2;
export const APK_INITIAL_BASELINE = 1000;
export const PWA_INITIAL_BASELINE = 0;

function makeDefaultSnapshot(backend: CountersSnapshot['backend']): CountersSnapshot {
  const now = new Date().toISOString();
  return {
    backend,
    apk: {
      id: 'android-apk',
      counter_type: 'apk',
      initial_count: APK_INITIAL_BASELINE,
      current_count: APK_INITIAL_BASELINE,
      updated_at: now,
    },
    pwa: {
      id: 'pwa-install',
      counter_type: 'pwa',
      initial_count: PWA_INITIAL_BASELINE,
      current_count: PWA_INITIAL_BASELINE,
      updated_at: now,
    },
  };
}

// ---------------------------------------------------------------------------
// 1. Supabase PostgreSQL Backend (Primary Production Store)
// ---------------------------------------------------------------------------
function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey };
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
    const body = await response.text().catch(() => '');
    throw new Error(`Supabase error (${response.status}): ${body || response.statusText}`);
  }

  return response.json();
}

async function readSupabaseCounters(cfg: {
  url: string;
  serviceRoleKey: string;
}): Promise<CountersSnapshot> {
  const rows = (await supabaseFetch(
    cfg,
    '/rest/v1/download_counters?select=id,counter_type,initial_count,current_count,updated_at'
  )) as CounterRecord[];

  let apk = rows.find((r) => r.counter_type === 'apk');
  let pwa = rows.find((r) => r.counter_type === 'pwa');

  // Seed missing rows once without overwriting existing rows
  if (!apk || !pwa) {
    const defaults = makeDefaultSnapshot('supabase');
    const missing = [!apk ? defaults.apk : null, !pwa ? defaults.pwa : null].filter(Boolean);
    if (missing.length > 0) {
      await supabaseFetch(cfg, '/rest/v1/download_counters?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=ignore-duplicates,return=representation' },
        body: JSON.stringify(missing),
      });
      const refreshed = (await supabaseFetch(
        cfg,
        '/rest/v1/download_counters?select=id,counter_type,initial_count,current_count,updated_at'
      )) as CounterRecord[];
      apk = refreshed.find((r) => r.counter_type === 'apk') ?? defaults.apk;
      pwa = refreshed.find((r) => r.counter_type === 'pwa') ?? defaults.pwa;
    }
  }

  return {
    backend: 'supabase',
    apk: apk!,
    pwa: pwa!,
  };
}

async function incrementSupabaseCounter(
  cfg: { url: string; serviceRoleKey: string },
  type: CounterType
): Promise<CountersSnapshot> {
  const updatedRows = (await supabaseFetch(cfg, '/rest/v1/rpc/increment_download_counter', {
    method: 'POST',
    body: JSON.stringify({
      target_counter_type: type,
      step_amount: INCREMENT_STEP,
    }),
  })) as CounterRecord[];

  const snapshot = await readSupabaseCounters(cfg);
  const updated = updatedRows[0];
  if (updated) {
    if (updated.counter_type === 'apk') snapshot.apk = updated;
    if (updated.counter_type === 'pwa') snapshot.pwa = updated;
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

const REDIS_APK_KEY = 'biblenova:downloads:apk';
const REDIS_PWA_KEY = 'biblenova:downloads:pwa';

async function ensureRedisSeeded(cfg: { url: string; token: string }) {
  await Promise.all([
    redisCommand(cfg, ['SETNX', REDIS_APK_KEY, APK_INITIAL_BASELINE]),
    redisCommand(cfg, ['SETNX', REDIS_PWA_KEY, PWA_INITIAL_BASELINE]),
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
      initial_count: APK_INITIAL_BASELINE,
      current_count: Number(apkRaw ?? APK_INITIAL_BASELINE),
      updated_at: now,
    },
    pwa: {
      id: 'pwa-install',
      counter_type: 'pwa',
      initial_count: PWA_INITIAL_BASELINE,
      current_count: Number(pwaRaw ?? PWA_INITIAL_BASELINE),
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
const LOCAL_STORE_PATH = path.resolve(process.cwd(), '.data/download-counters.json');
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
      typeof parsed.apk.current_count === 'number' &&
      parsed?.pwa &&
      typeof parsed.pwa.current_count === 'number'
    ) {
      return { ...parsed, backend: 'local-file-dev' };
    }
  } catch {
    // Initialize file on first run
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
    target.current_count += INCREMENT_STEP;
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
    throw new Error(
      'Persistent database not configured. Set SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY (or UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN).'
    );
  }

  return readLocalCounters();
}

export async function incrementCounter(type: CounterType): Promise<CountersSnapshot> {
  const supabase = getSupabaseConfig();
  if (supabase) return incrementSupabaseCounter(supabase, type);

  const redis = getRedisConfig();
  if (redis) return incrementRedisCounter(redis, type);

  if (isProductionWithoutDb()) {
    throw new Error(
      'Persistent database not configured. Set SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY (or UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN).'
    );
  }

  return incrementLocalCounter(type);
}
