import { useEffect, useState } from 'react';
import { Clock, Eye, EyeOff, LogIn, LogOut, ShieldCheck, User } from 'lucide-react';
import { useDownloadCounter } from '../../hooks/useDownloadCounter';
import { useDownloaderProfile } from '../../hooks/useDownloaderProfile';

function formatRelativeTime(isoDate: string | null, nowMs: number): string {
  if (!isoDate) return 'No downloads recorded yet';
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return 'Recently';

  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 45) return 'Just now';

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin === 1) return '1 minute ago';
  if (diffMin < 60) return `${diffMin} minutes ago`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours === 1) return '1 hour ago';
  if (diffHours < 24) return `${diffHours} hours ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return '1 day ago';
  return `${diffDays} days ago`;
}

export function LatestDownloaderCard() {
  const { latestDownloader, isLoading, isAvailable } = useDownloadCounter();
  const {
    authAvailable,
    isSignedIn,
    isUpdatingVisibility,
    profile,
    signInWithGoogle,
    signOut,
    togglePublicVisibility,
  } = useDownloaderProfile();

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [avatarFailed, setAvatarFailed] = useState(false);

  // Refresh relative time label smoothly every 30s
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Reset image error state when a new downloader avatar arrives
  useEffect(() => {
    setAvatarFailed(false);
  }, [latestDownloader?.avatar_url]);

  const showRealAvatar =
    Boolean(latestDownloader && !latestDownloader.is_anonymous && latestDownloader.avatar_url) &&
    !avatarFailed;

  const displayName = !isAvailable
    ? 'Unavailable'
    : latestDownloader
      ? latestDownloader.is_anonymous
        ? 'Anonymous Downloader'
        : latestDownloader.display_name
      : 'Waiting for first download';

  const relativeTime =
    isAvailable && latestDownloader?.downloaded_at
      ? formatRelativeTime(latestDownloader.downloaded_at, nowMs)
      : isAvailable
        ? 'Ready for next download'
        : 'Live activity temporarily unavailable';

  return (
    <div
      aria-live="polite"
      className="glass-panel relative flex h-full flex-col justify-between overflow-hidden rounded-3xl p-6 text-left shadow-[0_20px_50px_rgba(3,6,20,0.65)] ring-1 ring-violet-400/25"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 right-0 h-32 w-48 rounded-full bg-blue-500/15 blur-2xl"
      />

      <div className="relative">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
            <span>LATEST DOWNLOADER</span>
          </span>

          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
            <Clock className="h-3 w-3 text-violet-300" />
            <span>{relativeTime}</span>
          </span>
        </div>

        {/* Profile Row */}
        {isLoading ? (
          <div className="mt-5 flex items-center gap-4">
            <div className="h-12 w-12 animate-pulse rounded-full bg-white/10" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-36 animate-pulse rounded bg-white/10" />
              <div className="h-3 w-24 animate-pulse rounded bg-white/10" />
            </div>
          </div>
        ) : (
          <div className="mt-5 flex items-center gap-4">
            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-amber-300/35 bg-gradient-to-br from-violet-600/30 via-indigo-900/60 to-blue-700/30 shadow-md">
              {showRealAvatar && latestDownloader?.avatar_url ? (
                <img
                  src={latestDownloader.avatar_url}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-5 w-5 text-amber-200" aria-hidden="true" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-lg font-bold text-white">{displayName}</p>
              <p className="mt-0.5 text-xs text-slate-400">
                {latestDownloader && !latestDownloader.is_anonymous
                  ? 'Shared public Bible Nova AI profile'
                  : 'Privacy-protected download'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Opt-In Privacy Controls */}
      <div className="relative mt-5 border-t border-white/10 pt-3">
        {authAvailable ? (
          isSignedIn && profile ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                role="switch"
                aria-checked={profile.showPublic}
                disabled={isUpdatingVisibility}
                onClick={() => void togglePublicVisibility(!profile.showPublic)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-slate-200 transition hover:border-amber-300/35 hover:text-white disabled:opacity-60"
              >
                {profile.showPublic ? (
                  <Eye className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>
                  {profile.showPublic ? 'Public Name: On' : 'Public Name: Off (Anonymous)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 transition hover:text-white"
              >
                <LogOut className="h-3 w-3" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
                <span>Anonymous by default</span>
              </span>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-amber-200 transition hover:border-amber-300/40 hover:bg-white/10"
              >
                <LogIn className="h-3 w-3" />
                <span>Sign in to share name</span>
              </button>
            </div>
          )
        ) : (
          <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
            <span>Downloads default to Anonymous Downloader to protect visitor privacy.</span>
          </p>
        )}
      </div>
    </div>
  );
}
