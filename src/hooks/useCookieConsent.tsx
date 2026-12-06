import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { siteConfig } from '../config/siteConfig';
import { ensureAdSenseMetaTag, normalizePublisherId } from '../utils/adsense';

export type CookieConsentChoice = 'accepted' | 'essential' | null;

const CONSENT_STORAGE_KEY = 'biblenova_cookie_consent_v1';

interface CookieConsentContextValue {
  consent: CookieConsentChoice;
  bannerOpen: boolean;
  acceptAllCookies: () => void;
  useEssentialOnly: () => void;
  openConsentPreferences: () => void;
}

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null);

function readStoredConsent(): CookieConsentChoice {
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === 'accepted' || val === 'essential') return val;
    return null;
  } catch {
    return null;
  }
}

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const hasPublisher = Boolean(normalizePublisherId(siteConfig.adsense.ADSENSE_PUBLISHER_ID));
  const [consent, setConsent] = useState<CookieConsentChoice>(() => readStoredConsent());
  const [bannerOpen, setBannerOpen] = useState<boolean>(() => {
    if (!hasPublisher) return false;
    return readStoredConsent() === null;
  });

  useEffect(() => {
    const pubId = normalizePublisherId(siteConfig.adsense.ADSENSE_PUBLISHER_ID);
    if (pubId) {
      ensureAdSenseMetaTag(pubId);
    }
  }, []);

  const persistChoice = useCallback((choice: Exclude<CookieConsentChoice, null>) => {
    setConsent(choice);
    setBannerOpen(false);
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
    if (typeof window !== 'undefined') {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.requestNonPersonalizedAds = choice === 'essential' ? 1 : 0;
    }
  }, []);

  const acceptAllCookies = useCallback(() => persistChoice('accepted'), [persistChoice]);
  const useEssentialOnly = useCallback(() => persistChoice('essential'), [persistChoice]);
  const openConsentPreferences = useCallback(() => setBannerOpen(true), []);

  return (
    <CookieConsentContext.Provider
      value={{
        consent,
        bannerOpen,
        acceptAllCookies,
        useEssentialOnly,
        openConsentPreferences,
      }}
    >
      {children}
    </CookieConsentContext.Provider>
  );
}

export function useCookieConsent() {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) {
    throw new Error('useCookieConsent must be used within a CookieConsentProvider');
  }
  return ctx;
}
