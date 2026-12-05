import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';

const STORAGE_KEY = 'biblenova_christmas_banner_dismissed';

const SNOWFLAKES = [
  { left: '4%', size: 4, duration: '5.5s', delay: '0s' },
  { left: '12%', size: 3, duration: '6.8s', delay: '1.1s' },
  { left: '22%', size: 5, duration: '7.2s', delay: '0.4s' },
  { left: '34%', size: 3, duration: '5.9s', delay: '2.1s' },
  { left: '46%', size: 4, duration: '6.4s', delay: '0.9s' },
  { left: '58%', size: 3, duration: '7.5s', delay: '1.7s' },
  { left: '69%', size: 5, duration: '6.1s', delay: '0.2s' },
  { left: '79%', size: 3, duration: '5.4s', delay: '2.5s' },
  { left: '89%', size: 4, duration: '6.9s', delay: '1.3s' },
  { left: '95%', size: 3, duration: '5.8s', delay: '0.7s' },
];

const GOLDEN_LIGHTS = ['8%', '21%', '37%', '53%', '68%', '84%', '93%'];

export function ChristmasBanner() {
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  if (!siteConfig.christmasBanner.enabled || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, 'true');
    } catch {
      // Ignore storage failures in private browsing
    }
  };

  return (
    <div
      role="region"
      aria-label="Seasonal Christmas announcement"
      className="relative z-40 overflow-hidden border-b border-amber-300/25 bg-gradient-to-r from-[#130a2a] via-[#3a0d27] via-50% to-[#0b233c] text-white"
    >
      {/* Subtle golden glow strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,rgba(245,197,99,0.22),transparent_70%)]"
      />

      {/* Soft golden twinkling lights */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 flex justify-between px-6">
        {GOLDEN_LIGHTS.map((pos, idx) => (
          <span
            key={pos}
            style={{ left: pos, animationDelay: `${idx * 0.45}s` }}
            className="animate-twinkle absolute top-1 h-1.5 w-1.5 rounded-full bg-amber-300 shadow-[0_0_10px_2px_rgba(253,230,138,0.85)]"
          />
        ))}
      </div>

      {/* Gentle snowfall */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {SNOWFLAKES.map((flake, idx) => (
          <span
            key={idx}
            style={{
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
            }}
            className="animate-snowfall absolute -top-2 rounded-full bg-white/75 blur-[0.3px]"
          />
        ))}
      </div>

      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="hidden sm:flex items-center gap-1.5 text-amber-300/90" aria-hidden="true">
          <Sparkles className="h-4 w-4" />
        </div>

        <p className="flex-1 text-center text-xs font-medium tracking-wide text-amber-50 sm:text-sm">
          <span className="inline-flex items-center justify-center gap-2">
            <span>{siteConfig.christmasBanner.message}</span>
          </span>
        </p>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss Christmas announcement"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-amber-100 transition hover:bg-white/20 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
