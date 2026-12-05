import {
  getCounters,
  incrementCounter,
  INCREMENT_STEP,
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

// In-memory sliding-window rate limiter & short-term duplicate-click dedup cache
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
  const method = (req.method ?? 'GET').toUpperCase();

  if (method === 'GET') {
    try {
      const snapshot = await getCounters();
      return sendJson(res, 200, {
        ok: true,
        configured: true,
        backend: snapshot.backend,
        step: INCREMENT_STEP,
        apk: snapshot.apk,
        pwa: snapshot.pwa,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Database unavailable';
      return sendJson(res, 503, {
        ok: false,
        configured: false,
        error: message,
      });
    }
  }

  if (method === 'POST') {
    const parsed = parseBody(req.body);
    const type = parsed.type;
    if (type !== 'apk' && type !== 'pwa') {
      return sendJson(res, 400, {
        ok: false,
        error: 'Invalid download type. Expected "apk" or "pwa".',
      });
    }

    const requestId =
      typeof parsed.requestId === 'string' ? parsed.requestId.trim().slice(0, 80) : '';
    if (!requestId || requestId.length < 8) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Missing valid requestId for deduplicated tracking.',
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
        error: 'Too many download requests. Please wait a moment and try again.',
      });
    }

    try {
      const snapshot = await incrementCounter(type as CounterType);
      const responsePayload = {
        ok: true,
        configured: true,
        backend: snapshot.backend,
        step: INCREMENT_STEP,
        updatedType: type,
        apk: snapshot.apk,
        pwa: snapshot.pwa,
      };
      recentRequests.set(dedupKey, {
        timestamp: Date.now(),
        payload: responsePayload,
      });
      return sendJson(res, 200, responsePayload);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Database error';
      return sendJson(res, 503, {
        ok: false,
        configured: false,
        error: message,
      });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return sendJson(res, 405, {
    ok: false,
    error: `Method ${method} not allowed.`,
  });
}
