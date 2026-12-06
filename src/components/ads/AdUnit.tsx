import { useEffect, useRef, useState } from 'react';
import { siteConfig } from '../../config/siteConfig';
import { useCookieConsent } from '../../hooks/useCookieConsent';
import {
  isValidAdSlotId,
  loadAdSenseScript,
  normalizePublisherId,
} from '../../utils/adsense';

interface AdUnitProps {
  slotId: string;
  placement: 'home' | 'features' | 'download' | 'about';
  className?: string;
}

export function AdUnit({ slotId, placement, className = '' }: AdUnitProps) {
  const publisherId = normalizePublisherId(siteConfig.adsense.ADSENSE_PUBLISHER_ID);
  const validSlot = isValidAdSlotId(slotId);
  const { consent } = useCookieConsent();

  const containerRef = useRef<HTMLDivElement>(null);
  const pushedRef = useRef(false);
  const [isVisible, setIsVisible] = useState(false);

  // Lazy-load ad units via IntersectionObserver when approaching viewport
  useEffect(() => {
    if (!publisherId || !validSlot) return;
    const node = containerRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [publisherId, validSlot]);

  // Wait for explicit cookie preference when AdSense is active, then load & push once
  useEffect(() => {
    if (!publisherId || !validSlot || !isVisible || consent === null) return;
    if (pushedRef.current) return;

    let cancelled = false;
    const nonPersonalized = consent === 'essential';

    loadAdSenseScript(publisherId, nonPersonalized).then((loaded) => {
      if (cancelled || !loaded || pushedRef.current) return;
      try {
        pushedRef.current = true;
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
      } catch {
        // Ignore ad blocker or AdSense initialization rejections cleanly
      }
    });

    return () => {
      cancelled = true;
    };
  }, [publisherId, validSlot, isVisible, consent]);

  // Never render fake ads or empty placeholders when Publisher ID or Slot ID is not configured
  if (!publisherId || !validSlot) {
    return null;
  }

  return (
    <aside
      ref={containerRef}
      aria-label={`Advertisement (${placement})`}
      className={`mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8 ${className}`}
    >
      <div className="glass-card overflow-hidden rounded-3xl border border-white/10 p-4 sm:p-5">
        <div className="mb-2.5 flex items-center justify-between text-[11px] font-medium uppercase tracking-widest text-slate-400">
          <span>Advertisement</span>
          <span className="text-slate-500">Sponsored</span>
        </div>

        <div className="min-h-[100px] w-full overflow-hidden rounded-2xl bg-[#070b1e]/60 sm:min-h-[120px]">
          <ins
            className="adsbygoogle block w-full"
            style={{ display: 'block', minHeight: '100px' }}
            data-ad-client={publisherId}
            data-ad-slot={slotId.trim()}
            data-ad-format="auto"
            data-full-width-responsive="true"
          />
        </div>
      </div>
    </aside>
  );
}
