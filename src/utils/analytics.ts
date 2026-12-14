import { siteConfig } from '../config/siteConfig';

type GtagCommand = 'js' | 'config' | 'event' | 'set' | 'consent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (command: GtagCommand, target: string | Date, params?: Record<string, unknown>) => void;
  }
}

const PAGE_VIEW_DEDUP_WINDOW_MS = 1500;
const APK_DOWNLOAD_DEDUP_WINDOW_MS = 2500;

let hasRecordedInitialLoad = false;
let lastPageViewKey = '';
let lastPageViewTimestamp = 0;

let lastApkEventKey = '';
let lastApkEventTimestamp = 0;

function getMeasurementId(): string {
  return siteConfig.analytics.measurementId.trim();
}

function sendGtag(command: GtagCommand, target: string | Date, params?: Record<string, unknown>): boolean {
  if (typeof window === 'undefined') return false;

  const measurementId = getMeasurementId();
  if (!measurementId) return false;

  if (typeof window.gtag !== 'function') {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtagShim() {
      // Push raw Arguments object just like Google's official gtag snippet
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }

  window.gtag(command, target, params);
  return true;
}

/**
 * Tracks React Router SPA route changes without duplicating the initial page_view
 * already emitted by the official Google tag in index.html.
 */
export function trackSpaPageView(pagePath: string, pageTitle?: string): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;

  const measurementId = getMeasurementId();
  if (!measurementId) return false;

  const normalizedPath = pagePath.startsWith('/') ? pagePath : `/${pagePath}`;
  const now = Date.now();

  if (!hasRecordedInitialLoad) {
    hasRecordedInitialLoad = true;
    lastPageViewKey = normalizedPath;
    lastPageViewTimestamp = now;
    return false;
  }

  if (lastPageViewKey === normalizedPath && now - lastPageViewTimestamp < PAGE_VIEW_DEDUP_WINDOW_MS) {
    return false;
  }

  lastPageViewKey = normalizedPath;
  lastPageViewTimestamp = now;

  return sendGtag('event', 'page_view', {
    send_to: measurementId,
    page_title: pageTitle || document.title,
    page_location: window.location.href,
    page_path: normalizedPath,
  });
}

export interface ApkDownloadAnalyticsDetails {
  fileName: string;
  appVersion: string;
  linkUrl: string;
  source?: string;
}

/**
 * Send one deduplicated GA4 `apk_download` event immediately via beacon transport
 * when a verified APK download is initiated.
 */
export function trackApkDownloadEvent(details: ApkDownloadAnalyticsDetails): boolean {
  if (typeof window === 'undefined') return false;

  const measurementId = getMeasurementId();
  if (!measurementId) return false;

  const now = Date.now();
  const eventKey = `${details.fileName}:${details.linkUrl}`;

  if (lastApkEventKey === eventKey && now - lastApkEventTimestamp < APK_DOWNLOAD_DEDUP_WINDOW_MS) {
    return false;
  }

  lastApkEventKey = eventKey;
  lastApkEventTimestamp = now;

  return sendGtag('event', 'apk_download', {
    send_to: measurementId,
    event_category: 'download',
    event_label: details.fileName,
    file_name: details.fileName,
    app_version: details.appVersion,
    link_url: details.linkUrl,
    source_location: details.source || 'website',
    page_path: `${window.location.pathname}${window.location.search}`,
  });
}
