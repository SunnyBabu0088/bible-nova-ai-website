import { trackApkDownloadEvent } from './analytics';
import type { ToastVariant } from '../hooks/useToast';

interface TriggerApkDownloadOptions {
  url: string;
  filename: string;
  appName: string;
  version: string;
  sizeLabel?: string;
  trackingSource?: string;
  showToast: (toast: { title: string; description?: string; variant: ToastVariant }) => void;
}

function startNativeBrowserDownload(url: string, filename: string) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  link.type = 'application/vnd.android.package-archive';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function triggerVerifiedApkDownload({
  url,
  filename,
  appName,
  version,
  sizeLabel,
  trackingSource,
  showToast,
}: TriggerApkDownloadOptions): Promise<boolean> {
  if (!url) return false;

  // Verify the APK exists and is not an SPA HTML fallback before triggering download
  if (url.startsWith('/')) {
    try {
      const head = await fetch(url, { method: 'HEAD', cache: 'no-store' });
      const contentType = (head.headers.get('content-type') || '').toLowerCase();
      if (!head.ok || contentType.includes('text/html')) {
        showToast({
          variant: 'warning',
          title: 'Download unavailable',
          description: 'The APK package could not be verified. Please try again later.',
        });
        return false;
      }
    } catch {
      showToast({
        variant: 'warning',
        title: 'Network error',
        description: 'Could not reach the APK file. Please check your connection and try again.',
      });
      return false;
    }
  }

  // Track verified APK download once in Google Analytics 4 before starting file delivery
  trackApkDownloadEvent({
    fileName: filename,
    appVersion: version,
    linkUrl: url,
    source: trackingSource,
  });

  // Initiate delivery of the original APK file
  startNativeBrowserDownload(url, filename);

  showToast({
    variant: 'info',
    title: `Downloading ${filename}`,
    description: `${appName} ${version}${
      sizeLabel ? ` (${sizeLabel})` : ''
    } — Check your Downloads folder.`,
  });

  return true;
}
