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

export interface LatestDownloaderInfo {
  is_anonymous: boolean;
  display_name: string;
  avatar_url: string | null;
  downloaded_at: string | null;
}

export interface CountersSnapshot {
  backend: 'supabase' | 'upstash-redis' | 'local-file-dev';
  apk: CounterRecord;
  pwa: CounterRecord;
  latestDownloader: LatestDownloaderInfo | null;
}

export interface VerifiedUserIdentity {
  userId: string;
  isPublic: boolean;
  displayName: string;
  avatarUrl: string | null;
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
    latestDownloader: null,
  };
}

function sanitizeDisplayName(raw: string | undefined | null): string {
  const cleaned = (raw ?? '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Bible Nova Reader';
  return cleaned.slice(0, 60);
}

function sanitizeAvatarUrl(raw: string | undefined | null): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || !/^https:\/\//i.test(trimmed)) return null;
  return trimmed.slice(0, 512);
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

interface SupabaseLatestRow {
  id: string;
  is_anonymous: boolean;
  display_name: string;
  avatar_url: string | null;
  downloaded_at: string;
}

interface SupabaseProfileRow {
  id: string;
  display_name: string;
  avatar_url: string | null;
  show_public_download_activity: boolean;
}

interface RecordEventRpcRow {
  total_downloads: number;
  latest_is_anonymous: boolean;
  latest_display_name: string;
  latest_avatar_url: string | null;
  latest_downloaded_at: string;
  was_duplicate: boolean;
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
  if (!headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${cfg.serviceRoleKey}`);
  }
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

export async function verifySupabaseUserFromToken(
  accessToken: string | undefined
): Promise<VerifiedUserIdentity | null> {
  if (!accessToken) return null;
  const cfg = getSupabaseConfig();
  if (!cfg) return null;

  try {
    const authUser = (await supabaseFetch(cfg, '/auth/v1/user', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    })) as {
      id?: string;
      user_metadata?: { full_name?: string; name?: string; avatar_url?: string; picture?: string };
    };

    if (!authUser?.id) return null;

    const profiles = (await supabaseFetch(
      cfg,
      `/rest/v1/profiles?id=eq.${encodeURIComponent(
        authUser.id
      )}&select=id,display_name,avatar_url,show_public_download_activity`
    )) as SupabaseProfileRow[];

    const profile = profiles[0];
    if (!profile) {
      return {
        userId: authUser.id,
        isPublic: false,
        displayName: 'Anonymous Downloader',
        avatarUrl: null,
      };
    }

    const isPublic = profile.show_public_download_activity === true;
    return {
      userId: authUser.id,
      isPublic,
      displayName: isPublic ? sanitizeDisplayName(profile.display_name) : 'Anonymous Downloader',
      avatarUrl: isPublic ? sanitizeAvatarUrl(profile.avatar_url) : null,
    };
  } catch {
    return null;
  }
}

export async function updateSupabaseProfileVisibility(
  accessToken: string,
  showPublic: boolean,
  customDisplayName?: string
): Promise<{
  ok: boolean;
  profile?: {
    display_name: string;
    avatar_url: string | null;
    show_public_download_activity: boolean;
  };
  latestDownloader?: LatestDownloaderInfo | null;
}> {
  const cfg = getSupabaseConfig();
  if (!cfg) return { ok: false };

  const authUser = (await supabaseFetch(cfg, '/auth/v1/user', {
    method: 'GET',
    headers: { Authorization: `Bearer ${accessToken}` },
  })) as {
    id?: string;
    user_metadata?: { full_name?: string; name?: string; avatar_url?: string; picture?: string };
  };

  if (!authUser?.id) return { ok: false };

  const fallbackName = sanitizeDisplayName(
    customDisplayName || authUser.user_metadata?.full_name || authUser.user_metadata?.name
  );
  const avatarUrl = sanitizeAvatarUrl(
    authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture
  );
  const now = new Date().toISOString();

  const updatedProfiles = (await supabaseFetch(cfg, '/rest/v1/profiles?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
    body: JSON.stringify({
      id: authUser.id,
      display_name: fallbackName,
      avatar_url: avatarUrl,
      show_public_download_activity: showPublic,
      updated_at: now,
    }),
  })) as SupabaseProfileRow[];

  // If user revoked public visibility and they were the most recent public downloader, anonymize snapshot
  if (!showPublic) {
    const recentUserEvents = (await supabaseFetch(
      cfg,
      `/rest/v1/download_events?platform=eq.android-apk&order=downloaded_at.desc&limit=1&select=user_id,is_public`
    )) as { user_id: string | null; is_public: boolean }[];

    if (recentUserEvents[0]?.user_id === authUser.id) {
      await supabaseFetch(cfg, '/rest/v1/download_events?user_id=eq.' + encodeURIComponent(authUser.id), {
        method: 'PATCH',
        body: JSON.stringify({ is_public: false }),
      });
      await supabaseFetch(cfg, '/rest/v1/public_latest_downloader?id=eq.android-apk', {
        method: 'PATCH',
        body: JSON.stringify({
          is_anonymous: true,
          display_name: 'Anonymous Downloader',
          avatar_url: null,
          updated_at: now,
        }),
      });
    }
  }

  const snapshot = await readSupabaseCounters(cfg);
  const saved = updatedProfiles[0];
  return {
    ok: true,
    profile: saved
      ? {
          display_name: saved.display_name,
          avatar_url: saved.avatar_url,
          show_public_download_activity: saved.show_public_download_activity,
        }
      : {
          display_name: fallbackName,
          avatar_url: avatarUrl,
          show_public_download_activity: showPublic,
        },
    latestDownloader: snapshot.latestDownloader,
  };
}

async function readSupabaseCounters(cfg: {
  url: string;
  serviceRoleKey: string;
}): Promise<CountersSnapshot> {
  const [rows, latestRows] = (await Promise.all([
    supabaseFetch(
      cfg,
      '/rest/v1/download_stats?select=id,total_downloads,created_at,updated_at'
    ),
    supabaseFetch(
      cfg,
      '/rest/v1/public_latest_downloader?id=eq.android-apk&select=id,is_anonymous,display_name,avatar_url,downloaded_at'
    ).catch(() => []),
  ])) as [SupabaseStatsRow[], SupabaseLatestRow[]];

  let apkRow = rows.find((r) => r.id === 'android-apk');
  let pwaRow = rows.find((r) => r.id === 'pwa-install');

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
  const latest = latestRows[0];
  return {
    backend: 'supabase',
    apk: apkRow ? mapSupabaseRow(apkRow, 'apk') : defaults.apk,
    pwa: pwaRow ? mapSupabaseRow(pwaRow, 'pwa') : defaults.pwa,
    latestDownloader: latest
      ? {
          is_anonymous: latest.is_anonymous,
          display_name: latest.is_anonymous
            ? 'Anonymous Downloader'
            : sanitizeDisplayName(latest.display_name),
          avatar_url: latest.is_anonymous ? null : sanitizeAvatarUrl(latest.avatar_url),
          downloaded_at: latest.downloaded_at,
        }
      : null,
  };
}

async function incrementSupabaseCounter(
  cfg: { url: string; serviceRoleKey: string },
  type: CounterType,
  requestId: string,
  identity: VerifiedUserIdentity | null
): Promise<CountersSnapshot> {
  const platform = type === 'apk' ? 'android-apk' : 'pwa';
  const rpcRows = (await supabaseFetch(cfg, '/rest/v1/rpc/record_download_event', {
    method: 'POST',
    body: JSON.stringify({
      p_platform: platform,
      p_request_id: requestId,
      p_user_id: identity?.userId ?? null,
      p_is_public: Boolean(identity?.isPublic),
      p_display_name: identity?.isPublic ? identity.displayName : 'Anonymous Downloader',
      p_avatar_url: identity?.isPublic ? identity.avatarUrl : null,
    }),
  })) as RecordEventRpcRow[];

  const snapshot = await readSupabaseCounters(cfg);
  const rpc = rpcRows[0];
  if (rpc) {
    if (type === 'apk') {
      snapshot.apk.total_downloads = Number(rpc.total_downloads ?? snapshot.apk.total_downloads);
      snapshot.latestDownloader = {
        is_anonymous: rpc.latest_is_anonymous,
        display_name: rpc.latest_is_anonymous
          ? 'Anonymous Downloader'
          : sanitizeDisplayName(rpc.latest_display_name),
        avatar_url: rpc.latest_is_anonymous ? null : sanitizeAvatarUrl(rpc.latest_avatar_url),
        downloaded_at: rpc.latest_downloaded_at,
      };
    } else {
      snapshot.pwa.total_downloads = Number(rpc.total_downloads ?? snapshot.pwa.total_downloads);
    }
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
const REDIS_LATEST_KEY = 'biblenova:download_stats:latest-apk-downloader';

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
  const [apkRaw, pwaRaw, latestRaw] = await Promise.all([
    redisCommand(cfg, ['GET', REDIS_APK_KEY]),
    redisCommand(cfg, ['GET', REDIS_PWA_KEY]),
    redisCommand(cfg, ['GET', REDIS_LATEST_KEY]),
  ]);
  const now = new Date().toISOString();
  let latestDownloader: LatestDownloaderInfo | null = null;
  if (typeof latestRaw === 'string' && latestRaw) {
    try {
      latestDownloader = JSON.parse(latestRaw) as LatestDownloaderInfo;
    } catch {
      latestDownloader = null;
    }
  }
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
    latestDownloader,
  };
}

async function incrementRedisCounter(
  cfg: { url: string; token: string },
  type: CounterType,
  identity: VerifiedUserIdentity | null
): Promise<CountersSnapshot> {
  await ensureRedisSeeded(cfg);
  const key = type === 'apk' ? REDIS_APK_KEY : REDIS_PWA_KEY;
  await redisCommand(cfg, ['INCRBY', key, INCREMENT_STEP]);
  if (type === 'apk') {
    const isAnon = !identity?.isPublic;
    const latest: LatestDownloaderInfo = {
      is_anonymous: isAnon,
      display_name: isAnon ? 'Anonymous Downloader' : identity.displayName,
      avatar_url: isAnon ? null : identity.avatarUrl,
      downloaded_at: new Date().toISOString(),
    };
    await redisCommand(cfg, ['SET', REDIS_LATEST_KEY, JSON.stringify(latest)]);
  }
  return readRedisCounters(cfg);
}

// ---------------------------------------------------------------------------
// 3. Local File Persistent Store (Strictly for Local Dev / Testing when no DB env set)
// ---------------------------------------------------------------------------
interface LocalDevPersistedState extends CountersSnapshot {
  processedRequestIds?: string[];
}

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

async function readOrInitLocalFile(): Promise<LocalDevPersistedState> {
  try {
    const raw = await fs.readFile(LOCAL_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as LocalDevPersistedState;
    if (
      parsed?.apk &&
      typeof parsed.apk.total_downloads === 'number' &&
      parsed?.pwa &&
      typeof parsed.pwa.total_downloads === 'number'
    ) {
      return {
        ...parsed,
        backend: 'local-file-dev',
        latestDownloader: parsed.latestDownloader ?? null,
        processedRequestIds: Array.isArray(parsed.processedRequestIds)
          ? parsed.processedRequestIds
          : [],
      };
    }
  } catch {
    // Initialize file at 0 on first run
  }
  const initial: LocalDevPersistedState = {
    ...makeDefaultSnapshot('local-file-dev'),
    processedRequestIds: [],
  };
  await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
  await fs.writeFile(LOCAL_STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
  return initial;
}

async function readLocalCounters(): Promise<CountersSnapshot> {
  return withLocalLock(async () => {
    const data = await readOrInitLocalFile();
    return {
      backend: 'local-file-dev',
      apk: data.apk,
      pwa: data.pwa,
      latestDownloader: data.latestDownloader ?? null,
    };
  });
}

async function incrementLocalCounter(
  type: CounterType,
  requestId: string,
  identity: VerifiedUserIdentity | null
): Promise<CountersSnapshot> {
  return withLocalLock(async () => {
    const snapshot = await readOrInitLocalFile();
    const seen = new Set(snapshot.processedRequestIds ?? []);
    if (seen.has(`${type}:${requestId}`)) {
      return {
        backend: 'local-file-dev',
        apk: snapshot.apk,
        pwa: snapshot.pwa,
        latestDownloader: snapshot.latestDownloader ?? null,
      };
    }

    seen.add(`${type}:${requestId}`);
    snapshot.processedRequestIds = Array.from(seen).slice(-500);

    const now = new Date().toISOString();
    const target = type === 'apk' ? snapshot.apk : snapshot.pwa;
    target.total_downloads += INCREMENT_STEP;
    target.updated_at = now;

    if (type === 'apk') {
      const isAnon = !identity?.isPublic;
      snapshot.latestDownloader = {
        is_anonymous: isAnon,
        display_name: isAnon ? 'Anonymous Downloader' : identity.displayName,
        avatar_url: isAnon ? null : identity.avatarUrl,
        downloaded_at: now,
      };
    }

    const tempPath = `${LOCAL_STORE_PATH}.${Date.now()}.tmp`;
    await fs.mkdir(path.dirname(LOCAL_STORE_PATH), { recursive: true });
    await fs.writeFile(tempPath, JSON.stringify(snapshot, null, 2), 'utf8');
    await fs.rename(tempPath, LOCAL_STORE_PATH);
    return {
      backend: 'local-file-dev',
      apk: snapshot.apk,
      pwa: snapshot.pwa,
      latestDownloader: snapshot.latestDownloader ?? null,
    };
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

export async function incrementCounter(
  type: CounterType,
  requestId: string,
  identity: VerifiedUserIdentity | null
): Promise<CountersSnapshot> {
  const supabase = getSupabaseConfig();
  if (supabase) return incrementSupabaseCounter(supabase, type, requestId, identity);

  const redis = getRedisConfig();
  if (redis) return incrementRedisCounter(redis, type, identity);

  if (isProductionWithoutDb()) {
    throw new Error('Database connection unavailable.');
  }

  return incrementLocalCounter(type, requestId, identity);
}
