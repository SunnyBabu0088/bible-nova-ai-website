import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { onValue, ref } from 'firebase/database';
import { siteConfig } from '../config/siteConfig';
import { getFirebaseClient, getOptionalAppCheckToken } from '../lib/firebaseClient';

export interface DownloadStatsDto {
  baseline: number;
  actualDownloads: number;
  displayedCount: number;
  lastUpdated: number | string;
}

interface ApiStatsResponse {
  ok: boolean;
  code?: string;
  backend?: string;
  stats?: DownloadStatsDto;
  error?: string;
}

interface TrackResult {
  ok: boolean;
  displayedCount?: number;
}

interface DownloadCounterContextValue {
  displayedCount: number | null;
  actualDownloads: number | null;
  isLoading: boolean;
  isAvailable: boolean;
  errorMessage: string | null;
  refreshCounts: () => Promise<void>;
  trackApkDownload: () => Promise<TrackResult>;
}

const POLL_INTERVAL_MS = 8000;

const DownloadCounterContext = createContext<DownloadCounterContextValue | null>(null);

function createRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
}

function toFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function computeSafeDisplayedCount(raw: Partial<DownloadStatsDto> | null | undefined): number | null {
  if (!raw) return null;
  const direct = toFiniteNumber(raw.displayedCount);
  if (direct !== null && direct >= 6000) return direct;

  const actual = toFiniteNumber(raw.actualDownloads);
  const baseline = toFiniteNumber(raw.baseline) ?? 6000;
  if (actual !== null && actual >= 0) {
    return baseline + actual * 2;
  }
  return null;
}

function formatSafeErrorMessage(code?: string): string {
  switch (code) {
    case 'missing_firebase_env':
      return 'Firebase configuration is pending on the download server.';
    case 'firebase_read_error':
    case 'firebase_write_error':
      return 'Unable to reach Firebase Realtime Database.';
    case 'app_check_required':
    case 'app_check_invalid':
      return 'App Check verification failed.';
    default:
      return 'Unable to load live download count right now.';
  }
}

export function DownloadCounterProvider({ children }: { children: React.ReactNode }) {
  const [displayedCount, setDisplayedCount] = useState<number | null>(null);
  const [actualDownloads, setActualDownloads] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAvailable, setIsAvailable] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const inFlightTrackRef = useRef(false);
  const listenerAttachedRef = useRef(false);

  const endpointUrl = `${siteConfig.downloads.COUNTER_API_BASE_URL}/api/downloads`;

  const applyStats = useCallback((stats: Partial<DownloadStatsDto> | null | undefined) => {
    const computed = computeSafeDisplayedCount(stats);
    const actual = toFiniteNumber(stats?.actualDownloads);
    if (computed !== null) {
      setDisplayedCount(computed);
      if (actual !== null) setActualDownloads(actual);
      setIsAvailable(true);
      setErrorMessage(null);
      return true;
    }
    return false;
  }, []);

  const refreshCounts = useCallback(async () => {
    try {
      const response = await fetch(endpointUrl, {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      let data: ApiStatsResponse | null = null;
      if (contentType.includes('application/json')) {
        data = (await response.json()) as ApiStatsResponse;
      }

      if (response.ok && data?.ok && applyStats(data.stats)) {
        return;
      }

      // If Firebase Realtime listener already provided valid data, keep showing it
      setIsAvailable((prev) => {
        if (!prev) {
          setErrorMessage(formatSafeErrorMessage(data?.code));
        }
        return prev;
      });
    } catch {
      setIsAvailable((prev) => {
        if (!prev) {
          setErrorMessage('Unable to load live download count right now.');
        }
        return prev;
      });
    } finally {
      setIsLoading(false);
    }
  }, [applyStats, endpointUrl]);

  // 1. Primary Firebase Realtime Database listener on /downloadStats (updates all tabs automatically)
  useEffect(() => {
    const client = getFirebaseClient();
    if (!client || listenerAttachedRef.current) return;

    listenerAttachedRef.current = true;
    const statsRef = ref(client.db, 'downloadStats');

    const unsubscribe = onValue(
      statsRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const val = snapshot.val() as Partial<DownloadStatsDto>;
          if (applyStats(val)) {
            setIsLoading(false);
          }
        }
      },
      () => {
        setIsLoading(false);
        setIsAvailable((prev) => {
          if (!prev) setErrorMessage('Unable to connect to Firebase Realtime Database.');
          return prev;
        });
      }
    );

    return () => {
      listenerAttachedRef.current = false;
      unsubscribe();
    };
  }, [applyStats]);

  // 2. Initial server fetch (seeds /downloadStats once at 6000 if empty) + polling fallback if RTDB client SDK is unconfigured
  useEffect(() => {
    void refreshCounts();

    const client = getFirebaseClient();
    if (client) {
      // Realtime WebSocket listener handles live updates automatically
      return;
    }

    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshCounts();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibleOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void refreshCounts();
      }
    };

    window.addEventListener('focus', handleVisibleOrFocus);
    document.addEventListener('visibilitychange', handleVisibleOrFocus);

    return () => {
      window.clearInterval(pollId);
      window.removeEventListener('focus', handleVisibleOrFocus);
      document.removeEventListener('visibilitychange', handleVisibleOrFocus);
    };
  }, [refreshCounts]);

  // 3. Secure server-side APK download event recording
  const trackApkDownload = useCallback(async (): Promise<TrackResult> => {
    if (inFlightTrackRef.current) {
      return { ok: false };
    }

    inFlightTrackRef.current = true;
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
      const appCheckToken = await getOptionalAppCheckToken();
      if (appCheckToken) {
        headers['X-Firebase-AppCheck'] = appCheckToken;
      }

      const response = await fetch(endpointUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          type: 'apk',
          requestId: createRequestId(),
        }),
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (!response.ok || !contentType.includes('application/json')) {
        return { ok: false };
      }

      const data = (await response.json()) as ApiStatsResponse;
      if (!data.ok || !applyStats(data.stats)) {
        return { ok: false };
      }

      return {
        ok: true,
        displayedCount: computeSafeDisplayedCount(data.stats) ?? undefined,
      };
    } catch {
      return { ok: false };
    } finally {
      inFlightTrackRef.current = false;
    }
  }, [applyStats, endpointUrl]);

  return (
    <DownloadCounterContext.Provider
      value={{
        displayedCount,
        actualDownloads,
        isLoading,
        isAvailable,
        errorMessage,
        refreshCounts,
        trackApkDownload,
      }}
    >
      {children}
    </DownloadCounterContext.Provider>
  );
}

export function useDownloadCounter() {
  const ctx = useContext(DownloadCounterContext);
  if (!ctx) {
    throw new Error('useDownloadCounter must be used within a DownloadCounterProvider');
  }
  return ctx;
}
