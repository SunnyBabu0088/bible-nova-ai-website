import type { DownloadCounterType } from '../hooks/useDownloadCounter';
import type { ToastVariant } from '../hooks/useToast';

interface TriggerApkDownloadOptions {
  url: string;
  filename: string;
  appName: string;
  version: string;
  sizeLabel?: string;
  trackDownload: (type: DownloadCounterType) => Promise<{ ok: boolean; error?: string }>;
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
  trackDownload,
  showToast,
}: TriggerApkDownloadOptions): Promise<boolean> {
  if (!url) return false;

  // For same-origin APK assets, verify the file exists and is not an HTML fallback before counting
  if (url.startsWith('/')) {
    try {
      const head = await fetch(url, { method: 'HEAD', cache: 'no-store' });
      const contentType = (head.headers.get('content-type') || '').toLowerCase();
      if (!head.ok || contentType.includes('text/html')) {
        showToast({
          variant: 'warning',
          title: 'Download unavailable',
          description: 'The APK package could not be verified. Counter was not incremented.',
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

  // 1-3. Send tracking request -> atomic +2 increment in DB -> return updated count & update UI
  await trackDownload('apk');

  // 4. Start the actual browser download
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
