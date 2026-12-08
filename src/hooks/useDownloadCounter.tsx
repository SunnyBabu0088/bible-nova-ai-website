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
  baseline_count?: number | string;
  actual_downloads?: number | string;
  total_downloads: number | string;
  created_at: string;
  updated_at: string;
}

interface ApiCounterResponse {
  ok: boolean;
  code?: string;
  backend?: string;
  apk?: CounterRecordDto;
  pwa?: CounterRecordDto;
  error?: string;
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
  errorMessage: string | null;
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

function toFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function formatSafeErrorMessage(code?: string): string {
  switch (code) {
    case 'missing_env':
      return 'Database credentials are not configured in the server environment yet.';
    case 'supabase_404':
    case 'supabase_rpc_404':
      return 'Download stats table or RPC is missing in Supabase.';
    case 'supabase_401':
    case 'supabase_403':
      return 'Database authorization failed. Verify Supabase credentials.';
    default:
      return 'Unable to load live count from database.';
  }
}

export function DownloadCounterProvider({ children }: { children: React.ReactNode }) {
  const [apkCount, setApkCount] = useState<number | null>(null);
  const [pwaCount, setPwaCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAvailable, setIsAvailable] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const inFlightTrackRef = useRef<Record<DownloadCounterType, boolean>>({
    apk: false,
    pwa: false,
  });
  const realtimeSubscribedRef = useRef(false);

  const applySnapshot = useCallback((data: ApiCounterResponse) => {
    const apkVal = toFiniteNumber(data.apk?.total_downloads);
    const pwaVal = toFiniteNumber(data.pwa?.total_downloads);
    if (apkVal !== null) setApkCount(apkVal);
    if (pwaVal !== null) setPwaCount(pwaVal);
    setIsAvailable(apkVal !== null);
    setErrorMessage(null);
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

    const apkVal = toFiniteNumber(apkRow?.total_downloads);
    const pwaVal = toFiniteNumber(pwaRow?.total_downloads);

    if (apkVal !== null) setApkCount(apkVal);
    if (pwaVal !== null) setPwaCount(pwaVal);
    if (apkVal !== null) {
      setIsAvailable(true);
      setErrorMessage(null);
      return true;
    }
    return false;
  }, []);

  const refreshCounts = useCallback(async () => {
    try {
      const response = await fetch('/api/downloads', {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      let apiData: ApiCounterResponse | null = null;
      if (contentType.includes('application/json')) {
        apiData = (await response.json()) as ApiCounterResponse;
      }

      if (response.ok && apiData?.ok) {
        applySnapshot(apiData);
        return;
      }

      const fallbackOk = await readPublicSupabaseFallback();
      if (!fallbackOk) {
        setIsAvailable(false);
        setErrorMessage(formatSafeErrorMessage(apiData?.code));
      }
    } catch {
      const fallbackOk = await readPublicSupabaseFallback().catch(() => false);
      if (!fallbackOk) {
        setIsAvailable(false);
        setErrorMessage('Unable to reach live download counter.');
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
          const row = payload.new as { id?: string; total_downloads?: unknown } | undefined;
          const numericTotal = toFiniteNumber(row?.total_downloads);
          if (!row || numericTotal === null) return;

          if (row.id === 'android-apk') {
            setApkCount(numericTotal);
            setIsAvailable(true);
            setErrorMessage(null);
          } else if (row.id === 'pwa-install') {
            setPwaCount(numericTotal);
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
          apkCount: toFiniteNumber(data.apk?.total_downloads) ?? undefined,
          pwaCount: toFiniteNumber(data.pwa?.total_downloads) ?? undefined,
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
        errorMessage,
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
