import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { getPublicSupabaseClient } from '../lib/supabaseClient';

export type DownloadCounterType = 'apk' | 'pwa';

interface CounterRecordDto {
  id: 'android-apk' | 'pwa-install';
  counter_type: DownloadCounterType;
  baseline_count?: number;
  actual_downloads?: number;
  total_downloads: number;
  created_at: string;
  updated_at: string;
}

interface ApiCounterResponse {
  ok: boolean;
  backend?: string;
  apk?: CounterRecordDto;
  pwa?: CounterRecordDto;
}

interface TrackResult {
  ok: boolean;
  apkCount?: number;
  pwaCount?: number;
}

interface DownloadCounterContextValue {
  apkCount: number | null;
  pwaCount: number | null;
  isLoading: boolean;
  isAvailable: boolean;
  refreshCounts: () => Promise<void>;
  trackDownload: (type: DownloadCounterType) => Promise<TrackResult>;
}

const POLL_INTERVAL_MS = 5000;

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
  const [isAvailable, setIsAvailable] = useState(false);

  const inFlightTrackRef = useRef<Record<DownloadCounterType, boolean>>({
    apk: false,
    pwa: false,
  });
  const realtimeSubscribedRef = useRef(false);

  const applySnapshot = useCallback((data: ApiCounterResponse) => {
    if (typeof data.apk?.total_downloads === 'number') {
      setApkCount(data.apk.total_downloads);
    }
    if (typeof data.pwa?.total_downloads === 'number') {
      setPwaCount(data.pwa.total_downloads);
    }
    setIsAvailable(true);
  }, []);

  const readPublicSupabaseFallback = useCallback(async (): Promise<boolean> => {
    const supabase = getPublicSupabaseClient();
    if (!supabase) return false;

    const { data, error } = await supabase
      .from('download_stats')
      .select('id,total_downloads');

    if (error || !data) return false;

    const apkRow = data.find((r) => r.id === 'android-apk');
    const pwaRow = data.find((r) => r.id === 'pwa-install');

    if (apkRow && typeof apkRow.total_downloads === 'number') {
      setApkCount(Number(apkRow.total_downloads));
    }
    if (pwaRow && typeof pwaRow.total_downloads === 'number') {
      setPwaCount(Number(pwaRow.total_downloads));
    }
    setIsAvailable(true);
    return true;
  }, []);

  const refreshCounts = useCallback(async () => {
    try {
      const response = await fetch('/api/downloads', {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (response.ok && contentType.includes('application/json')) {
        const data = (await response.json()) as ApiCounterResponse;
        if (data.ok) {
          applySnapshot(data);
          return;
        }
      }

      const fallbackOk = await readPublicSupabaseFallback();
      if (!fallbackOk) {
        setIsAvailable(false);
      }
    } catch {
      const fallbackOk = await readPublicSupabaseFallback().catch(() => false);
      if (!fallbackOk) {
        setIsAvailable(false);
      }
    } finally {
      setIsLoading(false);
    }
  }, [applySnapshot, readPublicSupabaseFallback]);

  // Initial load + visibility-aware polling backup
  useEffect(() => {
    void refreshCounts();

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

  // Deduplicated Supabase Realtime subscription when public Realtime keys are configured
  useEffect(() => {
    const supabase = getPublicSupabaseClient();
    if (!supabase || realtimeSubscribedRef.current) return;

    realtimeSubscribedRef.current = true;
    const channel = supabase
      .channel('download-stats-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'download_stats' },
        (payload) => {
          const row = payload.new as { id?: string; total_downloads?: number } | undefined;
          if (!row || typeof row.total_downloads !== 'number') return;

          if (row.id === 'android-apk') {
            setApkCount(Number(row.total_downloads));
            setIsAvailable(true);
          } else if (row.id === 'pwa-install') {
            setPwaCount(Number(row.total_downloads));
            setIsAvailable(true);
          }
        }
      )
      .subscribe();

    return () => {
      realtimeSubscribedRef.current = false;
      void supabase.removeChannel(channel);
    };
  }, []);

  const trackDownload = useCallback(
    async (type: DownloadCounterType): Promise<TrackResult> => {
      if (inFlightTrackRef.current[type]) {
        return { ok: false };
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
        if (!response.ok || !contentType.includes('application/json')) {
          return { ok: false };
        }

        const data = (await response.json()) as ApiCounterResponse;
        if (!data.ok) {
          return { ok: false };
        }

        applySnapshot(data);
        return {
          ok: true,
          apkCount: data.apk?.total_downloads,
          pwaCount: data.pwa?.total_downloads,
        };
      } catch {
        return { ok: false };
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
        isAvailable,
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
