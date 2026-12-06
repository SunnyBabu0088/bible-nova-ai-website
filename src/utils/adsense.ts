declare global {
  interface Window {
    adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: 0 | 1 };
  }
}

let scriptLoadPromise: Promise<boolean> | null = null;

export function normalizePublisherId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^ca-pub-\d{16}$/.test(trimmed)) return trimmed;
  if (/^pub-\d{16}$/.test(trimmed)) return `ca-${trimmed}`;
  return '';
}

export function isValidAdSlotId(raw: string): boolean {
  return /^\d{6,14}$/.test(raw.trim());
}

export function ensureAdSenseMetaTag(publisherId: string) {
  const normalized = normalizePublisherId(publisherId);
  if (!normalized || typeof document === 'undefined') return;

  let meta = document.querySelector<HTMLMetaElement>('meta[name="google-adsense-account"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'google-adsense-account';
    document.head.appendChild(meta);
  }
  meta.content = normalized;
}

export function loadAdSenseScript(
  publisherId: string,
  nonPersonalized: boolean
): Promise<boolean> {
  const normalized = normalizePublisherId(publisherId);
  if (!normalized || typeof document === 'undefined') {
    return Promise.resolve(false);
  }

  ensureAdSenseMetaTag(normalized);

  window.adsbygoogle = window.adsbygoogle || [];
  window.adsbygoogle.requestNonPersonalizedAds = nonPersonalized ? 1 : 0;

  const existing = document.querySelector<HTMLScriptElement>(
    'script[data-adsense-client], script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
  );
  if (existing) {
    if (existing.dataset.adsenseLoaded === 'true' || !existing.dataset.adsenseClient) {
      return Promise.resolve(true);
    }
    if (scriptLoadPromise) return scriptLoadPromise;
  }

  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise<boolean>((resolve) => {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
      normalized
    )}`;
    script.crossOrigin = 'anonymous';
    script.dataset.adsenseClient = normalized;

    script.addEventListener('load', () => {
      script.dataset.adsenseLoaded = 'true';
      resolve(true);
    });
    script.addEventListener('error', () => {
      scriptLoadPromise = null;
      resolve(false);
    });

    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}
