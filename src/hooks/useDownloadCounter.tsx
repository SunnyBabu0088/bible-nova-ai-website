import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

export type DownloadCounterType = 'apk' | 'pwa';

interface CounterRecordDto {
  id: string;
  counter_type: DownloadCounterType;
  initial_count: number;
  current_count: number;
  updated_at: string;
}

interface ApiCounterResponse {
  ok: boolean;
  configured?: boolean;
  backend?: string;
  apk?: CounterRecordDto;
  pwa?: CounterRecordDto;
  error?: string;
}

interface TrackResult {
  ok: boolean;
  apkCount?: number;
  pwaCount?: number;
  error?: string;
}

interface DownloadCounterContextValue {
  apkCount: number | null;
  pwaCount: number | null;
  isLoading: boolean;
  isConfigured: boolean;
  backend: string | null;
  error: string | null;
  refreshCounts: () => Promise<void>;
  trackDownload: (type: DownloadCounterType) => Promise<TrackResult>;
}

const POLL_INTERVAL_MS = 6000;

const DownloadCounterContext = createContext<DownloadCounterContextValue | null>(null);

function createRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function DownloadCounterProvider({ children }: { children: React.ReactNode }) {
  const [apkCount, setApkCount] = useState<number | null>(null);
  const [pwaCount, setPwaCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConfigured, setIsConfigured] = useState(true);
  const [backend, setBackend] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inFlightTrackRef = useRef<Record<DownloadCounterType, boolean>>({
    apk: false,
    pwa: false,
  });

  const applySnapshot = useCallback((data: ApiCounterResponse) => {
    if (typeof data.apk?.current_count === 'number') {
      setApkCount(data.apk.current_count);
    }
    if (typeof data.pwa?.current_count === 'number') {
      setPwaCount(data.pwa.current_count);
    }
    if (data.backend) {
      setBackend(data.backend);
    }
    setIsConfigured(data.configured !== false);
    setError(null);
  }, []);

  const refreshCounts = useCallback(async () => {
    try {
      const response = await fetch('/api/downloads', {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('application/json')) {
        throw new Error('Download counter API is unavailable in this environment.');
      }

      const data = (await response.json()) as ApiCounterResponse;
      if (!response.ok || !data.ok) {
        if (data.configured === false) {
          setIsConfigured(false);
        }
        setError(data.error || 'Could not load live download count.');
        return;
      }

      applySnapshot(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach download counter.');
    } finally {
      setIsLoading(false);
    }
  }, [applySnapshot]);

  // Initial load + efficient visibility-aware polling for real-time updates across visitors
  useEffect(() => {
    refreshCounts();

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

  const trackDownload = useCallback(
    async (type: DownloadCounterType): Promise<TrackResult> => {
      if (inFlightTrackRef.current[type]) {
        return { ok: false, error: 'Download tracking already in progress.' };
      }

      inFlightTrackRef.current[type] = true;
      try {
        const response = await fetch('/api/downloads', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            type,
            requestId: createRequestId(),
          }),
        });

        const contentType = (response.headers.get('content-type') || '').toLowerCase();
        if (!contentType.includes('application/json')) {
          return { ok: false, error: 'Invalid response from download tracking endpoint.' };
        }

        const data = (await response.json()) as ApiCounterResponse;
        if (!response.ok || !data.ok) {
          if (data.configured === false) {
            setIsConfigured(false);
          }
          return {
            ok: false,
            error: data.error || 'Download counter update failed.',
          };
        }

        applySnapshot(data);
        return {
          ok: true,
          apkCount: data.apk?.current_count,
          pwaCount: data.pwa?.current_count,
        };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Network error updating counter.',
        };
      } finally {
        inFlightTrackRef.current[type] = false;
      }
    },
    [applySnapshot]
  );

  return (
    <DownloadCounterContext.Provider
      value={{
        apkCount,
        pwaCount,
        isLoading,
        isConfigured,
        backend,
        error,
        refreshCounts,
        trackDownload,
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
