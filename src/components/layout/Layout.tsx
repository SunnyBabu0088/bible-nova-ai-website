import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ChristmasBanner } from './ChristmasBanner';
import { CookieConsentBanner } from './CookieConsentBanner';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { PlayStorePopup } from '../modals/PlayStorePopup';
import { siteConfig } from '../../config/siteConfig';

const POPUP_DISMISSED_KEY = 'biblenova_playstore_popup_dismissed';

interface LayoutProps {
  children: React.ReactNode;
  onRegisterPopupTrigger?: (openFn: () => void) => void;
}

export function Layout({ children, onRegisterPopupTrigger }: LayoutProps) {
  const location = useLocation();
  const [popupOpen, setPopupOpen] = useState(false);

  // Scroll to top on route changes (unless navigating to a hash anchor)
  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname, location.hash]);

  // Show Play Store announcement automatically once per visitor unless dismissed or already live
  useEffect(() => {
    if (siteConfig.downloads.PLAY_STORE_URL) return;
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(POPUP_DISMISSED_KEY) === 'true';
    } catch {
      dismissed = false;
    }
    if (dismissed) return;

    const timer = window.setTimeout(() => {
      setPopupOpen(true);
    }, 2800);

    return () => window.clearTimeout(timer);
  }, []);

  const openPopup = () => setPopupOpen(true);

  useEffect(() => {
    onRegisterPopupTrigger?.(openPopup);
  }, [onRegisterPopupTrigger]);

  const handleClosePopup = () => {
    setPopupOpen(false);
    try {
      window.localStorage.setItem(POPUP_DISMISSED_KEY, 'true');
    } catch {
      // Ignore storage failures
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-amber-300 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950"
      >
        Skip to main content
      </a>

      <ChristmasBanner />
      <Navbar />

      <main id="main-content" className="flex-1">
        {children}
      </main>

      <Footer onOpenPlayStorePopup={openPopup} />
      <CookieConsentBanner />
      <PlayStorePopup open={popupOpen} onClose={handleClosePopup} />
    </div>
  );
}
