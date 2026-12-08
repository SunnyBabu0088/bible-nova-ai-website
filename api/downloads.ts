import {
  getCounters,
  incrementCounter,
  INCREMENT_STEP,
  updateSupabaseProfileVisibility,
  verifySupabaseUserFromToken,
  type CounterType,
} from './_lib/counterStore';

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

const RATE_WINDOW_MS = 60_000;
const MAX_POSTS_PER_WINDOW = 30;
const DEDUP_TTL_MS = 60_000;

const ipPostTimestamps = new Map<string, number[]>();
const recentRequests = new Map<string, { timestamp: number; payload: unknown }>();

function getClientIp(req: ApiRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  if (first) return first.split(',')[0].trim();
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp) return realIp.trim();
  return req.socket?.remoteAddress ?? 'unknown';
}

function extractBearerToken(req: ApiRequest): string | undefined {
  const authHeader = req.headers.authorization ?? req.headers.Authorization;
  const raw = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  if (!raw || typeof raw !== 'string') return undefined;
  const match = raw.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim();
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

function parseBody(rawBody: unknown): Record<string, unknown> {
  if (!rawBody) return {};
  if (typeof rawBody === 'string') {
    try {
      return JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof rawBody === 'object') {
    return rawBody as Record<string, unknown>;
  }
  return {};
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const method = (req.method ?? 'GET').toUpperCase();

  if (method === 'GET') {
    try {
      const snapshot = await getCounters();
      return sendJson(res, 200, {
        ok: true,
        backend: snapshot.backend,
        step: INCREMENT_STEP,
        apk: snapshot.apk,
        pwa: snapshot.pwa,
        latestDownloader: snapshot.latestDownloader,
      });
    } catch {
      return sendJson(res, 503, {
        ok: false,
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
      const token = extractBearerToken(req);
      const verifiedIdentity = await verifySupabaseUserFromToken(token);
      const snapshot = await incrementCounter(type as CounterType, requestId, verifiedIdentity);
      const responsePayload = {
        ok: true,
        backend: snapshot.backend,
        step: INCREMENT_STEP,
        updatedType: type,
        apk: snapshot.apk,
        pwa: snapshot.pwa,
        latestDownloader: snapshot.latestDownloader,
      };
      recentRequests.set(dedupKey, {
        timestamp: Date.now(),
        payload: responsePayload,
      });
      return sendJson(res, 200, responsePayload);
    } catch {
      return sendJson(res, 503, {
        ok: false,
        error: 'Unable to update download statistics right now.',
      });
    }
  }

  if (method === 'PATCH') {
    const token = extractBearerToken(req);
    if (!token) {
      return sendJson(res, 401, {
        ok: false,
        error: 'Authentication required to update profile visibility.',
      });
    }

    const parsed = parseBody(req.body);
    if (typeof parsed.showPublic !== 'boolean') {
      return sendJson(res, 400, {
        ok: false,
        error: 'Missing boolean showPublic preference.',
      });
    }

    const displayName =
      typeof parsed.displayName === 'string' ? parsed.displayName.trim().slice(0, 60) : undefined;

    try {
      const result = await updateSupabaseProfileVisibility(token, parsed.showPublic, displayName);
      if (!result.ok) {
        return sendJson(res, 401, {
          ok: false,
          error: 'Could not verify user session.',
        });
      }
      return sendJson(res, 200, {
        ok: true,
        profile: result.profile,
        latestDownloader: result.latestDownloader,
      });
    } catch {
      return sendJson(res, 503, {
        ok: false,
        error: 'Unable to update visibility preference right now.',
      });
    }
  }

  res.setHeader('Allow', 'GET, POST, PATCH');
  return sendJson(res, 405, {
    ok: false,
    error: `Method ${method} not allowed.`,
  });
}
