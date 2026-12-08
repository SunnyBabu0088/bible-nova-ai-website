import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Download, RefreshCw } from 'lucide-react';
import { useDownloadCounter } from '../../hooks/useDownloadCounter';

function useAnimatedNumber(target: number | null, durationMs = 550): number | null {
  const [displayed, setDisplayed] = useState<number | null>(target);
  const currentRef = useRef<number | null>(target);

  useEffect(() => {
    if (target === null) {
      currentRef.current = null;
      setDisplayed(null);
      return;
    }

    const startValue = currentRef.current;
    if (startValue === null || startValue === target) {
      currentRef.current = target;
      setDisplayed(target);
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      currentRef.current = target;
      setDisplayed(target);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startValue + (target - startValue) * eased);
      currentRef.current = nextVal;
      setDisplayed(nextVal);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        currentRef.current = target;
        setDisplayed(target);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return displayed;
}

export function LiveDownloadCounter() {
  const { apkCount, isLoading, isAvailable, errorMessage, refreshCounts } = useDownloadCounter();
  const animatedApkCount = useAnimatedNumber(apkCount);
  const [syncing, setSyncing] = useState(false);

  const handleManualSync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      await refreshCounts();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div
      aria-live="polite"
      className="glass-panel relative mx-auto mt-8 max-w-md overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1128]/90 via-[#1a1040]/85 to-[#08122e]/95 p-6 text-center shadow-[0_24px_60px_rgba(3,6,20,0.7)] ring-1 ring-violet-400/30"
    >
      {/* Subtle gold and blue accent lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 left-1/3 h-36 w-52 -translate-x-1/2 rounded-full bg-amber-400/15 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 right-0 h-36 w-52 rounded-full bg-blue-500/20 blur-2xl"
      />

      <div className="relative flex flex-col items-center">
        <div className="flex items-center gap-3">
          {/* Glowing purple download icon */}
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600/45 via-purple-600/35 to-blue-600/30 text-violet-200 ring-1 ring-violet-400/50 shadow-[0_0_26px_rgba(139,92,246,0.55)]">
            <Download className="h-5 w-5 drop-shadow-[0_0_8px_rgba(196,181,253,0.7)]" />
          </div>

          {/* Green LIVE indicator */}
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-200">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span>LIVE</span>
          </span>
        </div>

        {/* Prominent Counter Value / Loading / Clear Error */}
        <div className="mt-4 min-h-[3.25rem] flex items-center justify-center">
          {isLoading ? (
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <RefreshCw className="h-4 w-4 animate-spin text-violet-300" />
              <span>Loading live downloads...</span>
            </div>
          ) : isAvailable && animatedApkCount !== null ? (
            <div className="font-display text-4xl font-extrabold tracking-tight gradient-text-gold sm:text-5xl tabular-nums">
              {animatedApkCount.toLocaleString()}+
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-3.5 py-2 text-xs font-medium text-amber-100">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-300" />
              <span>{errorMessage || 'Unable to load live count from database.'}</span>
            </div>
          )}
        </div>

        <p className="mt-2 text-xs font-bold uppercase tracking-[0.16em] text-slate-200">
          TOTAL APK DOWNLOADS
        </p>

        {/* Optional manual refresh button */}
        <button
          type="button"
          onClick={handleManualSync}
          disabled={syncing || isLoading}
          className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-violet-400/35 hover:bg-white/10 hover:text-white disabled:opacity-50"
        >
          <RefreshCw className={`h-3 w-3 text-amber-200 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Syncing...' : 'Sync Live Count'}</span>
        </button>
      </div>
    </div>
  );
}
