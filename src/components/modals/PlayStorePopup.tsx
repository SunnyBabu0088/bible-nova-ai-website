import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CalendarClock, CheckCircle2, ExternalLink, Sparkles, X } from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';
import { ApkDownloadButton } from '../common/ApkDownloadButton';

interface PlayStorePopupProps {
  open: boolean;
  onClose: () => void;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getValidFutureTimestamp(isoDate: string): number | null {
  if (!isoDate) return null;
  const ms = Date.parse(isoDate);
  if (Number.isNaN(ms) || ms <= Date.now()) return null;
  return ms;
}

function calculateRemaining(targetMs: number): TimeRemaining | null {
  const diff = targetMs - Date.now();
  if (diff <= 0) return null;
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

export function PlayStorePopup({ open, onClose }: PlayStorePopupProps) {
  const navigate = useNavigate();
  const targetMs = useMemo(
    () => getValidFutureTimestamp(siteConfig.downloads.PLAY_STORE_LAUNCH_DATE),
    []
  );
  const [remaining, setRemaining] = useState<TimeRemaining | null>(() =>
    targetMs ? calculateRemaining(targetMs) : null
  );
  const [showNotifyForm, setShowNotifyForm] = useState(false);
  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifyState, setNotifyState] = useState<'idle' | 'submitting' | 'sent' | 'error'>('idle');
  const [notifyError, setNotifyError] = useState('');

  const notifyEndpoint = siteConfig.contact.notifyEndpoint || siteConfig.contact.formEndpoint;
  const playStoreUrl = siteConfig.downloads.PLAY_STORE_URL;

  useEffect(() => {
    if (!open || !targetMs) return;
    setRemaining(calculateRemaining(targetMs));
    const timer = window.setInterval(() => {
      setRemaining(calculateRemaining(targetMs));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [open, targetMs]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleNotifyAction = () => {
    if (playStoreUrl) {
      window.open(playStoreUrl, '_blank', 'noopener,noreferrer');
      onClose();
      return;
    }

    if (notifyEndpoint) {
      setShowNotifyForm(true);
      return;
    }

    onClose();
    navigate('/contact?topic=play-store');
  };

  const handleNotifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyEndpoint) return;
    const trimmed = notifyEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNotifyError('Please enter a valid email address.');
      return;
    }

    setNotifyError('');
    setNotifyState('submitting');
    try {
      const response = await fetch(notifyEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          email: trimmed,
          subject: 'Google Play Store Launch Notification Request',
          source: 'play-store-popup',
        }),
      });
      if (!response.ok) {
        throw new Error('Request failed');
      }
      setNotifyState('sent');
    } catch {
      setNotifyState('error');
      setNotifyError('Could not register right now. Please try via the Contact page.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="playstore-popup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-[#030510]/80 backdrop-blur-md transition-opacity"
      />

      {/* Modal Surface */}
      <div className="glass-panel relative w-full max-w-md overflow-hidden rounded-3xl p-6 sm:p-8 animate-fade-in-up">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-violet-500/25 blur-3xl"
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close Play Store announcement"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative flex flex-col items-center text-center">
          {/* Google Play-style Icon */}
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-br from-[#121a3d] to-[#0a0f26] shadow-xl">
            <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
              <path d="M9 6.8C8.4 7.4 8 8.3 8 9.5v29c0 1.2.4 2.1 1 2.7l.2.1 16.2-16.2v-.4L9.2 6.7 9 6.8z" fill="#38BDF8" />
              <path d="M30.8 30.5l-5.4-5.4v-.4l5.4-5.4.1.1 6.4 3.6c1.8 1 1.8 2.7 0 3.7l-6.4 3.7-.1.1z" fill="#F5C563" />
              <path d="M30.9 30.4L25.4 24.9 9 41.3c.6.6 1.6.7 2.8 0l19.1-10.9z" fill="#FB7185" />
              <path d="M30.9 19.4L11.8 8.5c-1.2-.7-2.2-.6-2.8 0l16.4 16.4 5.5-5.5z" fill="#34D399" />
            </svg>
          </div>

          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-200">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{playStoreUrl ? 'Available Now' : 'Coming Soon'}</span>
          </span>

          <h2
            id="playstore-popup-title"
            className="mt-4 font-display text-2xl font-bold tracking-tight text-white"
          >
            {playStoreUrl
              ? 'Bible Nova AI is on Google Play!'
              : 'Bible Nova AI is Coming Soon to Google Play Store!'}
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            We are preparing a beautiful Bible experience for everyone. Stay connected!
          </p>

          {/* Optional Countdown ONLY if valid future launch date is configured */}
          {remaining && !playStoreUrl && (
            <div className="mt-5 w-full rounded-2xl border border-white/10 bg-white/5 p-3.5">
              <div className="mb-2 flex items-center justify-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                <CalendarClock className="h-3.5 w-3.5 text-amber-300" />
                <span>Estimated Launch Countdown</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { label: 'Days', value: remaining.days },
                  { label: 'Hours', value: remaining.hours },
                  { label: 'Mins', value: remaining.minutes },
                  { label: 'Secs', value: remaining.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-xl border border-white/10 bg-[#070b1e]/80 py-2"
                  >
                    <div className="font-display text-lg font-bold text-amber-200">
                      {String(unit.value).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400">
                      {unit.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Optional inline notify form when backend endpoint is configured */}
          {showNotifyForm && notifyEndpoint ? (
            notifyState === 'sent' ? (
              <div className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>You&apos;re on the notification list. Thank you!</span>
              </div>
            ) : (
              <form onSubmit={handleNotifySubmit} className="mt-5 w-full space-y-2.5 text-left">
                <label htmlFor="popup-notify-email" className="sr-only">
                  Email address
                </label>
                <input
                  id="popup-notify-email"
                  type="email"
                  required
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full rounded-xl border border-white/15 bg-[#080d24] px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
                />
                {notifyError && <p className="text-xs text-rose-300">{notifyError}</p>}
                <button
                  type="submit"
                  disabled={notifyState === 'submitting'}
                  className="w-full rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
                >
                  {notifyState === 'submitting' ? 'Submitting...' : 'Confirm Notification'}
                </button>
              </form>
            )
          ) : (
            <div className="mt-6 w-full space-y-2.5">
              {siteConfig.downloads.ANDROID_APK_URL && !playStoreUrl && (
                <ApkDownloadButton compact trackingSource="playstore_modal" />
              )}
              <div className="flex w-full flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={handleNotifyAction}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/50 ring-1 ring-white/20 transition hover:brightness-110"
                >
                  {playStoreUrl ? (
                    <>
                      <ExternalLink className="h-4 w-4 text-amber-200" />
                      <span>Open Google Play</span>
                    </>
                  ) : (
                    <>
                      <Bell className="h-4 w-4 text-amber-200" />
                      <span>Notify Me</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
