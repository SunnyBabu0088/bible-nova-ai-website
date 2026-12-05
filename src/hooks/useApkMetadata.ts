import { useEffect, useState } from 'react';
import { siteConfig } from '../config/siteConfig';

export function formatBytesToMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(2)} MB`;
}

interface ApkMetadataState {
  sizeBytes: number;
  formattedSize: string;
  isAvailable: boolean;
  isLoading: boolean;
}

export function useApkMetadata(): ApkMetadataState {
  const apkUrl = siteConfig.downloads.ANDROID_APK_URL;

  const [state, setState] = useState<ApkMetadataState>(() => ({
    sizeBytes: 0,
    formattedSize: '',
    isAvailable: Boolean(apkUrl),
    isLoading: Boolean(apkUrl),
  }));

  useEffect(() => {
    if (!apkUrl) {
      setState({ sizeBytes: 0, formattedSize: '', isAvailable: false, isLoading: false });
      return;
    }

    let cancelled = false;

    async function inspectApk() {
      try {
        const res = await fetch(apkUrl, { method: 'HEAD' });
        if (cancelled) return;

        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        const isHtmlFallback = contentType.includes('text/html');
        const contentLengthHeader = res.headers.get('content-length');
        const parsedBytes = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : 0;

        if (res.ok && !isHtmlFallback && parsedBytes > 0) {
          setState({
            sizeBytes: parsedBytes,
            formattedSize: formatBytesToMb(parsedBytes),
            isAvailable: true,
            isLoading: false,
          });
          return;
        }

        setState({
          sizeBytes: 0,
          formattedSize: '',
          isAvailable: res.ok && !isHtmlFallback,
          isLoading: false,
        });
      } catch {
        if (cancelled) return;
        setState({ sizeBytes: 0, formattedSize: '', isAvailable: false, isLoading: false });
      }
    }

    inspectApk();

    return () => {
      cancelled = true;
    };
  }, [apkUrl]);

  return state;
}
