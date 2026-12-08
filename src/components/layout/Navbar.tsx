import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Download, Loader2, Menu, X } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { siteConfig } from '../../config/siteConfig';
import { useApkMetadata } from '../../hooks/useApkMetadata';
import { useDownloadCounter } from '../../hooks/useDownloadCounter';
import { useToast } from '../../hooks/useToast';
import { triggerVerifiedApkDownload } from '../../utils/apkDownload';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Features', to: '/features' },
  { label: 'Download', to: '/download' },
  { label: 'Contact', to: '/contact' },
];

const HEADER_LIGHTS = [
  { left: '4%', delay: '0s' },
  { left: '13%', delay: '0.5s' },
  { left: '22%', delay: '1.1s' },
  { left: '32%', delay: '0.3s' },
  { left: '42%', delay: '0.9s' },
  { left: '52%', delay: '1.4s' },
  { left: '62%', delay: '0.2s' },
  { left: '72%', delay: '0.8s' },
  { left: '82%', delay: '1.3s' },
  { left: '91%', delay: '0.6s' },
  { left: '97%', delay: '1.0s' },
];

const HEADER_SNOWFLAKES = [
  { left: '7%', size: 3, duration: '4.8s', delay: '0.1s' },
  { left: '18%', size: 2.5, duration: '5.6s', delay: '1.4s' },
  { left: '29%', size: 3.5, duration: '6.2s', delay: '0.6s' },
  { left: '41%', size: 2.5, duration: '5.1s', delay: '2.0s' },
  { left: '54%', size: 3, duration: '5.9s', delay: '0.9s' },
  { left: '66%', size: 3.5, duration: '6.5s', delay: '1.7s' },
  { left: '77%', size: 2.5, duration: '4.9s', delay: '0.4s' },
  { left: '88%', size: 3, duration: '5.8s', delay: '1.2s' },
  { left: '94%', size: 2.5, duration: '6.1s', delay: '2.3s' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const location = useLocation();
  const { showToast } = useToast();
  const apkMeta = useApkMetadata();
  const { trackApkDownload } = useDownloadCounter();

  const {
    ANDROID_APK_URL,
    ANDROID_APK_FILENAME,
    ANDROID_APK_VERSION,
    ANDROID_APK_SIZE,
    APP_DISPLAY_NAME,
  } = siteConfig.downloads;
  const isChristmas = siteConfig.christmasBanner.enabled;

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileOpen]);

  const handleApkDownloadClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (isDownloading) return;

    setIsDownloading(true);
    try {
      await triggerVerifiedApkDownload({
        url: ANDROID_APK_URL,
        filename: ANDROID_APK_FILENAME,
        appName: APP_DISPLAY_NAME,
        version: ANDROID_APK_VERSION,
        sizeLabel: apkMeta.formattedSize || ANDROID_APK_SIZE,
        trackApkDownload,
        showToast,
      });
    } finally {
      window.setTimeout(() => {
        setIsDownloading(false);
      }, 1800);
    }
  };

  return (
    <header
      className={`sticky top-0 z-30 w-full transition-all duration-300 ${
        isChristmas
          ? scrolled
            ? 'border-b border-amber-300/25 bg-gradient-to-r from-[#06091A]/95 via-[#180c36]/92 to-[#081234]/95 backdrop-blur-xl shadow-[0_14px_40px_rgba(4,5,22,0.72)]'
            : 'border-b border-amber-300/15 bg-gradient-to-r from-[#06091A]/85 via-[#160b32]/82 to-[#07102c]/85 backdrop-blur-lg'
          : scrolled
            ? 'border-b border-white/10 bg-[#06091A]/85 backdrop-blur-xl shadow-[0_12px_36px_rgba(2,5,18,0.55)]'
            : 'border-b border-white/5 bg-[#06091A]/60 backdrop-blur-md'
      }`}
    >
      {/* Christmas top golden lights + subtle falling snowflakes */}
      {isChristmas && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden select-none"
        >
          {/* Soft warm ambient top highlight */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/55 to-transparent" />
          <div className="absolute -top-6 left-1/2 h-12 w-2/3 -translate-x-1/2 rounded-full bg-amber-300/10 blur-2xl" />

          {/* Golden lights along the top border */}
          {HEADER_LIGHTS.map((bulb, idx) => (
            <span
              key={idx}
              style={{ left: bulb.left, animationDelay: bulb.delay }}
              className="animate-twinkle absolute top-[2px] h-1.5 w-1.5 rounded-full bg-amber-200 shadow-[0_0_8px_2px_rgba(245,197,99,0.75)]"
            />
          ))}

          {/* Lightweight falling snowflakes */}
          {HEADER_SNOWFLAKES.map((flake, idx) => (
            <span
              key={idx}
              style={{
                left: flake.left,
                width: `${flake.size}px`,
                height: `${flake.size}px`,
                animationDuration: flake.duration,
                animationDelay: flake.delay,
              }}
              className="animate-header-snowfall absolute -top-2 rounded-full bg-white/75 shadow-[0_0_4px_rgba(255,255,255,0.65)]"
            />
          ))}
        </div>
      )}

      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-[72px] sm:px-6 lg:px-8">
        <Link
          to="/"
          aria-label="Bible Nova AI Home"
          className="rounded-xl py-1 transition hover:opacity-95"
        >
          <BrandLogo size="md" christmasGlow={isChristmas} />
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `nav-gold-link rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-white/10 text-amber-200 shadow-[inset_0_1px_0_rgba(253,230,138,0.2)]'
                    : 'text-slate-200/90 hover:bg-white/[0.06] hover:text-amber-200'
                }`
              }
              data-active={
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to)
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <a
            href={ANDROID_APK_URL}
            download={ANDROID_APK_FILENAME}
            type="application/vnd.android.package-archive"
            onClick={handleApkDownloadClick}
            aria-busy={isDownloading}
            className="group relative inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(245,197,99,0.26)] ring-1 ring-amber-300/45 transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_0_32px_rgba(245,197,99,0.45)] hover:ring-amber-200/75 active:translate-y-0"
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin text-amber-200" />
            ) : (
              <Download className="h-4 w-4 text-amber-200 transition-transform duration-200 group-hover:translate-y-0.5" />
            )}
            <span>{isDownloading ? 'Downloading...' : 'Download App'}</span>
          </a>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-amber-300/20 bg-white/5 text-slate-200 transition hover:border-amber-300/40 hover:bg-white/10 hover:text-amber-200 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      <div
        id="mobile-navigation"
        className={`relative overflow-hidden border-t border-amber-300/15 bg-gradient-to-b from-[#0b0d2c]/98 to-[#06091A]/98 backdrop-blur-xl transition-all duration-300 md:hidden ${
          mobileOpen ? 'max-h-[440px] opacity-100' : 'max-h-0 opacity-0 border-t-0'
        }`}
      >
        <nav aria-label="Mobile navigation" className="flex flex-col gap-1 px-4 py-4">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `rounded-xl px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? 'bg-violet-500/20 text-amber-200 ring-1 ring-amber-300/30'
                    : 'text-slate-200 hover:bg-white/5 hover:text-amber-200'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <a
            href={ANDROID_APK_URL}
            download={ANDROID_APK_FILENAME}
            type="application/vnd.android.package-archive"
            onClick={handleApkDownloadClick}
            aria-busy={isDownloading}
            className="mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-[0_0_22px_rgba(245,197,99,0.28)] ring-1 ring-amber-300/45 transition hover:brightness-110"
          >
            {isDownloading ? (
              <Loader2 className="h-4 w-4 animate-spin text-amber-200" />
            ) : (
              <Download className="h-4 w-4 text-amber-200" />
            )}
            <span>{isDownloading ? 'Downloading...' : 'Download App'}</span>
          </a>
        </nav>
      </div>
    </header>
  );
}
