import type { ToastVariant } from '../hooks/useToast';

interface TriggerApkDownloadOptions {
  url: string;
  filename: string;
  appName: string;
  version: string;
  sizeLabel?: string;
  trackApkDownload: () => Promise<{ ok: boolean; displayedCount?: number }>;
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
  trackApkDownload,
  showToast,
}: TriggerApkDownloadOptions): Promise<boolean> {
  if (!url) return false;

  // Validate legitimate existing APK before recording download event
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

  // Record download event on server -> atomic Firebase RTDB transaction -> return updated count
  await trackApkDownload();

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
