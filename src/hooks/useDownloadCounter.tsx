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

export interface LatestDownloaderInfo {
  is_anonymous: boolean;
  display_name: string;
  avatar_url: string | null;
  downloaded_at: string | null;
}

interface CounterRecordDto {
  id: 'android-apk' | 'pwa-install';
  counter_type: DownloadCounterType;
  total_downloads: number;
  created_at: string;
  updated_at: string;
}

interface ApiCounterResponse {
  ok: boolean;
  backend?: string;
  apk?: CounterRecordDto;
  pwa?: CounterRecordDto;
  latestDownloader?: LatestDownloaderInfo | null;
}

interface TrackResult {
  ok: boolean;
  apkCount?: number;
  pwaCount?: number;
  latestDownloader?: LatestDownloaderInfo | null;
}

interface DownloadCounterContextValue {
  apkCount: number | null;
  pwaCount: number | null;
  latestDownloader: LatestDownloaderInfo | null;
  isLoading: boolean;
  isAvailable: boolean;
  refreshCounts: () => Promise<void>;
  setLatestDownloaderSnapshot: (latest: LatestDownloaderInfo | null) => void;
  trackDownload: (type: DownloadCounterType) => Promise<TrackResult>;
}

const POLL_INTERVAL_MS = 8000;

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
  const [latestDownloader, setLatestDownloader] = useState<LatestDownloaderInfo | null>(null);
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
    if (data.latestDownloader !== undefined) {
      setLatestDownloader(data.latestDownloader);
    }
    setIsAvailable(true);
  }, []);

  const readPublicSupabaseFallback = useCallback(async (): Promise<boolean> => {
    const supabase = getPublicSupabaseClient();
    if (!supabase) return false;

    const [{ data: statsData, error: statsError }, { data: latestData }] = await Promise.all([
      supabase.from('download_stats').select('id,total_downloads'),
      supabase
        .from('public_latest_downloader')
        .select('is_anonymous,display_name,avatar_url,downloaded_at')
        .eq('id', 'android-apk')
        .maybeSingle(),
    ]);

    if (statsError || !statsData) return false;

    const apkRow = statsData.find((r) => r.id === 'android-apk');
    const pwaRow = statsData.find((r) => r.id === 'pwa-install');

    if (apkRow && typeof apkRow.total_downloads === 'number') {
      setApkCount(Number(apkRow.total_downloads));
    }
    if (pwaRow && typeof pwaRow.total_downloads === 'number') {
      setPwaCount(Number(pwaRow.total_downloads));
    }
    if (latestData) {
      setLatestDownloader({
        is_anonymous: Boolean(latestData.is_anonymous),
        display_name: latestData.is_anonymous
          ? 'Anonymous Downloader'
          : String(latestData.display_name || 'Bible Nova Reader'),
        avatar_url: latestData.is_anonymous ? null : (latestData.avatar_url ?? null),
        downloaded_at: latestData.downloaded_at ?? null,
      });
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

  // Deduplicated Supabase Realtime subscription for both download_stats & public_latest_downloader
  useEffect(() => {
    const supabase = getPublicSupabaseClient();
    if (!supabase || realtimeSubscribedRef.current) return;

    realtimeSubscribedRef.current = true;
    const channel = supabase
      .channel('download-hub-realtime')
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
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'public_latest_downloader' },
        (payload) => {
          const row = payload.new as
            | {
                id?: string;
                is_anonymous?: boolean;
                display_name?: string;
                avatar_url?: string | null;
                downloaded_at?: string | null;
              }
            | undefined;
          if (!row || row.id !== 'android-apk') return;

          const isAnon = Boolean(row.is_anonymous);
          setLatestDownloader({
            is_anonymous: isAnon,
            display_name: isAnon
              ? 'Anonymous Downloader'
              : String(row.display_name || 'Bible Nova Reader'),
            avatar_url: isAnon ? null : (row.avatar_url ?? null),
            downloaded_at: row.downloaded_at ?? null,
          });
          setIsAvailable(true);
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
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        };

        // Attach verified Supabase session token if user is authenticated (server checks opt-in status)
        const supabase = getPublicSupabaseClient();
        if (supabase) {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (session?.access_token) {
            headers.Authorization = `Bearer ${session.access_token}`;
          }
        }

        const response = await fetch('/api/downloads', {
          method: 'POST',
          headers,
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
          latestDownloader: data.latestDownloader,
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
        latestDownloader,
        isLoading,
        isAvailable,
        refreshCounts,
        setLatestDownloaderSnapshot: setLatestDownloader,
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
