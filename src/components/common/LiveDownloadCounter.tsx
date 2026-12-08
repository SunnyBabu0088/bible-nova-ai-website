import { useEffect, useRef, useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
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
  const { apkCount, pwaCount, isLoading, isAvailable } = useDownloadCounter();
  const animatedApkCount = useAnimatedNumber(apkCount);
  const animatedPwaCount = useAnimatedNumber(pwaCount);

  return (
    <div
      aria-live="polite"
      className="glass-panel relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-6 text-center shadow-[0_20px_50px_rgba(3,6,20,0.65)] ring-1 ring-amber-300/20"
    >
      {/* Subtle radiant highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 left-1/2 h-32 w-56 -translate-x-1/2 rounded-full bg-violet-500/20 blur-2xl"
      />

      <div className="relative flex flex-col items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600/35 to-blue-600/25 text-amber-200 ring-1 ring-amber-300/35 shadow-[0_0_20px_rgba(245,197,99,0.2)]">
            <Download className="h-5 w-5" />
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-emerald-200">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            <span>LIVE DOWNLOADS</span>
          </span>
        </div>

        <div className="mt-4 min-h-[3.25rem] flex items-center justify-center">
          {isLoading ? (
            <div className="h-10 w-32 animate-pulse rounded-xl bg-white/10" />
          ) : isAvailable && animatedApkCount !== null ? (
            <div className="font-display text-4xl font-extrabold tracking-tight gradient-text-gold sm:text-5xl tabular-nums">
              {animatedApkCount.toLocaleString()}
            </div>
          ) : (
            <div className="font-display text-3xl font-bold tracking-tight text-slate-300">
              &mdash;
            </div>
          )}
        </div>

        <p className="mt-2 text-sm font-medium text-slate-200">
          Your Personal Bible Study Companion.
        </p>
      </div>

      <div className="relative mt-4 flex flex-wrap items-center justify-center gap-2 border-t border-white/10 pt-3 text-[11px] text-slate-400">
        <span>
          {isAvailable
            ? 'Real-time initiated APK downloads'
            : 'Live stats temporarily unavailable'}
        </span>
        {isAvailable && animatedPwaCount !== null && animatedPwaCount > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/25 bg-sky-500/10 px-2.5 py-0.5 text-sky-200">
            <Smartphone className="h-3 w-3" />
            <span>PWA Installs: {animatedPwaCount.toLocaleString()}</span>
          </span>
        )}
      </div>
    </div>
  );
}
