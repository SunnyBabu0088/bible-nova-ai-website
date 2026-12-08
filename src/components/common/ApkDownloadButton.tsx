import React, { useState } from 'react';
import { Clock, Download, Loader2 } from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';
import { useApkMetadata } from '../../hooks/useApkMetadata';
import { useDownloadCounter } from '../../hooks/useDownloadCounter';
import { useToast } from '../../hooks/useToast';
import { triggerVerifiedApkDownload } from '../../utils/apkDownload';

interface ApkDownloadButtonProps {
  className?: string;
  compact?: boolean;
  onUnavailableClick?: () => void;
}

export function ApkDownloadButton({
  className = '',
  compact = false,
  onUnavailableClick,
}: ApkDownloadButtonProps) {
  const { showToast } = useToast();
  const [isStarting, setIsStarting] = useState(false);
  const apkMeta = useApkMetadata();
  const { trackApkDownload } = useDownloadCounter();

  const {
    ANDROID_APK_URL,
    ANDROID_APK_VERSION,
    ANDROID_APK_SIZE,
    ANDROID_APK_FILENAME,
    APP_DISPLAY_NAME,
  } = siteConfig.downloads;

  const displaySize = apkMeta.formattedSize || ANDROID_APK_SIZE;
  const hasApk = Boolean(ANDROID_APK_URL) && (apkMeta.isAvailable || apkMeta.isLoading);

  const handleDownloadClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (isStarting) return;

    setIsStarting(true);
    try {
      await triggerVerifiedApkDownload({
        url: ANDROID_APK_URL,
        filename: ANDROID_APK_FILENAME,
        appName: APP_DISPLAY_NAME,
        version: ANDROID_APK_VERSION,
        sizeLabel: displaySize,
        trackApkDownload,
        showToast,
      });
    } finally {
      window.setTimeout(() => {
        setIsStarting(false);
      }, 1800);
    }
  };

  if (!hasApk) {
    return (
      <button
        type="button"
        onClick={onUnavailableClick}
        className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-300/35 bg-amber-400/15 px-6 ${
          compact ? 'py-3 text-xs sm:text-sm' : 'py-4 text-sm'
        } font-semibold text-amber-100 transition hover:bg-amber-400/20 ${className}`}
      >
        <Clock className="h-4 w-4 text-amber-300" />
        <span>Android APK ({ANDROID_APK_VERSION}) — Unavailable</span>
      </button>
    );
  }

  return (
    <a
      href={ANDROID_APK_URL}
      download={ANDROID_APK_FILENAME}
      rel="noopener noreferrer"
      type="application/vnd.android.package-archive"
      onClick={handleDownloadClick}
      aria-busy={isStarting}
      className={`inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 ${
        compact ? 'py-3 text-xs sm:text-sm' : 'py-4 text-sm'
      } font-semibold text-white shadow-lg ring-1 ring-white/20 transition hover:brightness-110 ${
        isStarting ? 'pointer-events-none opacity-85' : ''
      } ${className}`}
    >
      {isStarting ? (
        <Loader2 className="h-4 w-4 animate-spin text-amber-200" />
      ) : (
        <Download className="h-4 w-4 text-amber-200" />
      )}
      <span>
        {isStarting
          ? `Downloading ${ANDROID_APK_FILENAME}...`
          : `Download APK (${ANDROID_APK_VERSION}${displaySize ? ` • ${displaySize}` : ''})`}
      </span>
    </a>
  );
}
