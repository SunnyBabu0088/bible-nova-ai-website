import { Link } from 'react-router-dom';
import { ShieldCheck, X } from 'lucide-react';
import { useCookieConsent } from '../../hooks/useCookieConsent';

export function CookieConsentBanner() {
  const { bannerOpen, consent, acceptAllCookies, useEssentialOnly } = useCookieConsent();

  if (!bannerOpen) return null;

  return (
    <div
      role="region"
      aria-label="Cookie and advertising preferences"
      className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-4"
    >
      <div className="glass-panel mx-auto flex max-w-4xl flex-col items-start justify-between gap-4 rounded-2xl border border-amber-300/20 p-4 shadow-2xl sm:flex-row sm:items-center sm:p-5">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-amber-200 ring-1 ring-violet-400/30">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div className="text-xs leading-relaxed text-slate-300 sm:text-sm">
            <p className="font-semibold text-white">Cookie &amp; Advertising Preferences</p>
            <p className="mt-0.5 text-xs text-slate-300">
              We use essential browser storage for site preferences and Google AdSense cookies where
              permitted to support free Bible access. Read our{' '}
              <Link to="/privacy" className="text-amber-200 underline hover:text-amber-100">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="flex w-full shrink-0 flex-wrap items-center justify-end gap-2 sm:w-auto">
          <button
            type="button"
            onClick={useEssentialOnly}
            className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={acceptAllCookies}
            className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-md ring-1 ring-white/20 transition hover:brightness-110"
          >
            Accept All
          </button>
          {consent !== null && (
            <button
              type="button"
              onClick={consent === 'accepted' ? acceptAllCookies : useEssentialOnly}
              aria-label="Close cookie preferences"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
