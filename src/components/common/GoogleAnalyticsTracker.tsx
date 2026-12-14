import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackSpaPageView } from '../../utils/analytics';

/**
 * Tracks React Router SPA navigation in Google Analytics 4.
 * Defers to the next animation frame so PageMeta updates `document.title` first
 * and StrictMode double-mounts cleanly cancel the redundant frame.
 */
export function GoogleAnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    const pagePath = `${location.pathname}${location.search}`;
    const rafId = window.requestAnimationFrame(() => {
      trackSpaPageView(pagePath, document.title);
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [location.pathname, location.search]);

  return null;
}
