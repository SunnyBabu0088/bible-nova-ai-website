import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Globe,
  Info,
  Mail,
  MonitorSmartphone,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import { PageMeta } from '../components/common/PageMeta';
import { AmbientParticles } from '../components/common/AmbientParticles';
import { ApkDownloadButton } from '../components/common/ApkDownloadButton';
import { LiveDownloadCounter } from '../components/common/LiveDownloadCounter';
import { LatestDownloaderCard } from '../components/common/LatestDownloaderCard';
import { AdUnit } from '../components/ads/AdUnit';
import { siteConfig } from '../config/siteConfig';
import { useApkMetadata } from '../hooks/useApkMetadata';
import { useDownloadCounter } from '../hooks/useDownloadCounter';
import { usePwaInstall } from '../hooks/usePwaInstall';
import { useToast } from '../hooks/useToast';

interface DownloadPageProps {
  onOpenPlayStorePopup: () => void;
}

export function DownloadPage({ onOpenPlayStorePopup }: DownloadPageProps) {
  const { showToast } = useToast();
  const apkMeta = useApkMetadata();
  const { trackDownload } = useDownloadCounter();
  const pwaTrackedRef = useRef(false);
  const {
    canNativeInstall,
    isInstalled,
    isInstalling,
    platform,
    supportsServiceWorker,
    promptInstall,
  } = usePwaInstall();

  const [showApkSteps, setShowApkSteps] = useState(false);
  const [showPwaGuide, setShowPwaGuide] = useState(false);

  const {
    ANDROID_APK_URL,
    ANDROID_APK_VERSION,
    ANDROID_APK_SIZE,
    ANDROID_MIN_OS,
    PWA_URL,
    PLAY_STORE_URL,
  } = siteConfig.downloads;

  const displayApkSize = apkMeta.formattedSize || ANDROID_APK_SIZE;
  const hasApk = Boolean(ANDROID_APK_URL) && (apkMeta.isAvailable || apkMeta.isLoading);

  const handlePwaAction = async () => {
    if (PWA_URL) {
      window.open(PWA_URL, '_blank', 'noopener,noreferrer');
      return;
    }

    if (isInstalled) {
      showToast({
        variant: 'info',
        title: 'Already installed',
        description: 'Bible Nova AI is already running as an installed Progressive Web App.',
      });
      return;
    }

    if (canNativeInstall) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        if (!pwaTrackedRef.current) {
          pwaTrackedRef.current = true;
          void trackDownload('pwa');
        }
        showToast({
          variant: 'success',
          title: 'Installation started',
          description: 'Bible Nova AI is being added to your device.',
        });
      } else if (outcome === 'dismissed') {
        showToast({
          variant: 'info',
          title: 'Installation cancelled',
          description: 'You can install Bible Nova AI anytime from this page.',
        });
      }
      return;
    }

    setShowPwaGuide(true);
    showToast({
      variant: 'info',
      title: 'Browser installation steps',
      description: 'Follow the platform instructions below to add Bible Nova AI to your home screen.',
    });
  };

  return (
    <>
      <PageMeta
        title="Download — Bible Nova AI"
        description="Start your Bible journey today. Download Bible Nova AI for Android or install the Progressive Web App directly on your device."
      />

      {/* Header */}
      <section className="relative overflow-hidden py-16 sm:py-24">
        <AmbientParticles />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-4 py-1 text-xs font-semibold uppercase tracking-wider text-amber-200">
            <Download className="h-3.5 w-3.5" />
            <span>Official Download Center</span>
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            <span className="gradient-text-primary">Start Your Bible Journey Today.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Bible Nova AI: Your personal Bible study companion.
          </p>
          <div className="mx-auto mt-8 grid max-w-4xl gap-5 md:grid-cols-2">
            <LiveDownloadCounter />
            <LatestDownloaderCard />
          </div>
        </div>
      </section>

      {/* Two Prominent Download Cards */}
      <section className="pb-20">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          {/* CARD 1: ANDROID APK */}
          <article className="glass-panel flex flex-col justify-between rounded-[32px] p-7 sm:p-9">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600/30 to-blue-600/20 text-amber-200 ring-1 ring-violet-400/30">
                  <Smartphone className="h-7 w-7" />
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    hasApk
                      ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                      : 'border border-amber-300/30 bg-amber-400/10 text-amber-200'
                  }`}
                >
                  {hasApk ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>APK Available</span>
                    </>
                  ) : (
                    <>
                      <Clock className="h-3.5 w-3.5" />
                      <span>Coming Soon</span>
                    </>
                  )}
                </span>
              </div>

              <h2 className="mt-6 font-display text-2xl font-bold text-white">
                {siteConfig.downloads.APP_DISPLAY_NAME} — Android APK
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                Install {siteConfig.downloads.APP_DISPLAY_NAME} directly on your Android smartphone
                for bilingual Telugu &amp; English Scripture reading, voice audio, and personal
                study tools.
              </p>

              {/* Release Metadata */}
              <div className="mt-6 space-y-2.5 rounded-2xl border border-white/10 bg-[#070b1e]/80 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Application</span>
                  <span className="font-semibold text-white">
                    {siteConfig.downloads.APP_DISPLAY_NAME}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">File Type</span>
                  <span className="font-semibold text-white">Android APK (.apk)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Latest Version</span>
                  <span className="font-semibold text-white">{ANDROID_APK_VERSION}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">APK File Size</span>
                  <span className="font-semibold text-white">
                    {displayApkSize || (apkMeta.isLoading ? 'Checking...' : 'Unavailable')}
                  </span>
                </div>
                {ANDROID_MIN_OS && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Android Compatibility</span>
                    <span className="font-semibold text-white">{ANDROID_MIN_OS}</span>
                  </div>
                )}
              </div>

              {!hasApk && (
                <div className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-400/5 p-3.5 text-xs leading-relaxed text-amber-100/90">
                  Direct APK download activates automatically as soon as the GitHub Release URL is
                  configured in{' '}
                  <code className="rounded bg-black/30 px-1 py-0.5 text-amber-200">
                    VITE_ANDROID_APK_URL
                  </code>
                  .
                </div>
              )}
            </div>

            <div className="mt-7 space-y-3">
              <ApkDownloadButton onUnavailableClick={onOpenPlayStorePopup} />

              <button
                type="button"
                onClick={() => setShowApkSteps((prev) => !prev)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <Info className="h-3.5 w-3.5 text-sky-300" />
                <span>{showApkSteps ? 'Hide Installation Guide' : 'View Android Installation Guide'}</span>
              </button>

              {showApkSteps && (
                <ol className="space-y-2 rounded-2xl border border-white/10 bg-[#070b1e]/85 p-4 text-xs leading-relaxed text-slate-300">
                  <li>
                    1. Download <strong className="text-white">BibleNova-AI.apk</strong> directly — it
                    will appear in your Android <strong className="text-white">Downloads</strong>{' '}
                    folder.
                  </li>
                  <li>
                    2. Tap <strong className="text-white">BibleNova-AI.apk</strong> from your
                    notification bar or Files app to open Android&apos;s package installer.
                  </li>
                  <li>
                    3. If Android blocks installation, tap{' '}
                    <strong className="text-white">Settings</strong> on the prompt and enable{' '}
                    <strong className="text-white">Allow from this source</strong> for your browser.
                  </li>
                  <li>
                    4. Review the app details and tap <strong className="text-white">Install</strong>{' '}
                    to complete setup.
                  </li>
                </ol>
              )}
            </div>
          </article>

          {/* CARD 2: PROGRESSIVE WEB APP */}
          <article id="pwa" className="glass-panel flex flex-col justify-between rounded-[32px] p-7 sm:p-9">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500/25 to-indigo-600/20 text-sky-200 ring-1 ring-sky-400/30">
                  <MonitorSmartphone className="h-7 w-7" />
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                    isInstalled
                      ? 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-200'
                      : canNativeInstall
                        ? 'border border-sky-400/30 bg-sky-500/15 text-sky-200'
                        : 'border border-white/15 bg-white/10 text-slate-200'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>
                    {isInstalled
                      ? 'Installed as PWA'
                      : canNativeInstall
                        ? 'Install Ready'
                        : 'Add to Home Screen'}
                  </span>
                </span>
              </div>

              <h2 className="mt-6 font-display text-2xl font-bold text-white">
                Progressive Web App (PWA)
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                Install the Bible Nova AI web experience right onto your home screen or desktop for
                fast, app-like access with cached offline fallback support.
              </p>

              {/* Browser Capability Detection */}
              <div className="mt-6 space-y-2 rounded-2xl border border-white/10 bg-[#070b1e]/80 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Detected Device</span>
                  <span className="font-semibold capitalize text-white">{platform}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Offline Shell Caching</span>
                  <span className="font-semibold text-emerald-300">
                    {supportsServiceWorker ? 'Supported' : 'Not Supported'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">One-Tap Install Prompt</span>
                  <span className="font-semibold text-slate-200">
                    {isInstalled
                      ? 'Already Installed'
                      : canNativeInstall
                        ? 'Available Now'
                        : platform === 'ios'
                          ? 'Use Safari Share Menu'
                          : 'Use Browser Menu'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-7 space-y-3">
              <button
                type="button"
                onClick={handlePwaAction}
                disabled={isInstalling}
                className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 px-6 py-4 text-sm font-semibold text-white shadow-lg ring-1 ring-white/20 transition hover:brightness-110 disabled:opacity-60"
              >
                {PWA_URL ? (
                  <>
                    <ExternalLink className="h-4 w-4" />
                    <span>Open Web App</span>
                  </>
                ) : isInstalled ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>PWA Installed on This Device</span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    <span>{isInstalling ? 'Preparing Install...' : 'Install PWA'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowPwaGuide((prev) => !prev)}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                <Info className="h-3.5 w-3.5 text-amber-200" />
                <span>
                  {showPwaGuide ? 'Hide Browser Install Steps' : 'How to Install in Your Browser'}
                </span>
              </button>

              {showPwaGuide && (
                <div className="space-y-2 rounded-2xl border border-white/10 bg-[#070b1e]/85 p-4 text-xs leading-relaxed text-slate-300">
                  <p>
                    <strong className="text-white">Android (Chrome / Edge):</strong> Tap the
                    browser menu (&vellip;) and select <em>Add to Home screen</em> or{' '}
                    <em>Install app</em>.
                  </p>
                  <p>
                    <strong className="text-white">iPhone &amp; iPad (Safari):</strong> Tap the{' '}
                    <em>Share</em> icon at the bottom of Safari, then select{' '}
                    <em>Add to Home Screen</em>.
                  </p>
                  <p>
                    <strong className="text-white">Desktop (Chrome / Edge):</strong> Click the
                    install icon in the address bar or open browser menu &rarr;{' '}
                    <em>Install Bible Nova AI</em>.
                  </p>
                </div>
              )}
            </div>
          </article>
        </div>

        {/* Download Support Note */}
        <div className="mx-auto mt-8 max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="glass-card flex flex-col items-start justify-between gap-3 rounded-2xl px-6 py-4 text-sm sm:flex-row sm:items-center">
            <div>
              <p className="font-semibold text-white">
                Having trouble downloading or installing Bible Nova AI?
              </p>
              <p className="mt-0.5 text-slate-300">
                Contact our support team:{' '}
                <a
                  href={`mailto:${siteConfig.contact.officialEmail}`}
                  className="font-semibold text-amber-200 hover:underline"
                >
                  {siteConfig.contact.officialEmail}
                </a>
              </p>
            </div>
            <a
              href={`mailto:${siteConfig.contact.officialEmail}?subject=${encodeURIComponent(
                'Bible Nova AI Download Support'
              )}`}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-300/40 hover:text-amber-200"
            >
              <Mail className="h-3.5 w-3.5 text-amber-300" />
              <span>Email Support</span>
            </a>
          </div>
        </div>
      </section>

      {/* CONFIGURABLE DOWNLOAD AD PLACEMENT (BELOW DOWNLOAD CARDS, AWAY FROM BUTTONS) */}
      <AdUnit placement="download" slotId={siteConfig.adsense.ADSENSE_SLOT_DOWNLOAD} className="pb-14" />

      {/* Google Play Store Announcement Strip */}
      <section className="pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="glass-card flex flex-col items-start justify-between gap-6 rounded-3xl p-6 sm:flex-row sm:items-center sm:p-8">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-[#090f28]">
                <ShieldCheck className="h-6 w-6 text-amber-300" />
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-white sm:text-xl">
                  {PLAY_STORE_URL
                    ? 'Available on Google Play Store'
                    : 'Google Play Store Release — Coming Soon'}
                </h2>
                <p className="mt-1 text-sm text-slate-300">
                  {PLAY_STORE_URL
                    ? 'Download and receive automatic updates directly through Google Play.'
                    : 'We are preparing the official Google Play Store listing. View the announcement or contact us to stay informed.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {PLAY_STORE_URL ? (
                <a
                  href={PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:brightness-110"
                >
                  <span>Open Play Store</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onOpenPlayStorePopup}
                    className="inline-flex items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-5 py-3 text-sm font-semibold text-amber-200 transition hover:bg-amber-400/20"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Show Play Store Announcement</span>
                  </button>
                  <Link
                    to="/contact?topic=play-store"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
                  >
                    <span>Get Notified</span>
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
