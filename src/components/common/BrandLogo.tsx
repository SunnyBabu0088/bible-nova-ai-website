interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  christmasGlow?: boolean;
}

export function BrandLogo({
  size = 'md',
  showTagline = false,
  christmasGlow = false,
}: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-11 w-11' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <span className="group relative inline-flex items-center gap-2.5 select-none">
      {christmasGlow && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-2 rounded-2xl bg-[radial-gradient(circle_at_18%_50%,rgba(245,197,99,0.32),transparent_65%)] opacity-85 blur-md transition duration-300 group-hover:opacity-100"
        />
      )}
      <span
        className={`${iconSize} relative flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#131c44] via-[#4c1d95] to-[#1d4ed8] p-1.5 transition duration-300 ${
          christmasGlow
            ? 'shadow-[0_0_20px_rgba(245,197,99,0.35)] ring-1 ring-amber-300/45 group-hover:shadow-[0_0_26px_rgba(245,197,99,0.55)]'
            : 'shadow-lg shadow-violet-950/50 ring-1 ring-white/15'
        }`}
      >
        <svg viewBox="0 0 64 64" fill="none" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="bn-gold" x1="16" y1="10" x2="48" y2="52" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="55%" stopColor="#F5C563" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <path
            d="M12 43V25C19 23.5 26 25.5 32 30C38 25.5 45 23.5 52 25V43C45 41.2 38 43 32 47.5C26 43 19 41.2 12 43Z"
            fill="#090E24"
            fillOpacity="0.65"
            stroke="url(#bn-gold)"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M32 30V47.5" stroke="url(#bn-gold)" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M32 9L34.4 17.6L43 20L34.4 22.4L32 31L29.6 22.4L21 20L29.6 17.6L32 9Z"
            fill="url(#bn-gold)"
          />
          <circle cx="32" cy="20" r="2.2" fill="#FFFBEB" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className={`${textSize} font-display font-bold tracking-tight text-white`}>
          Bible <span className="gradient-text-gold">Nova</span> AI
        </span>
        {showTagline && (
          <span className="mt-1 text-[11px] font-medium tracking-wide text-slate-400">
            Your Personal Bible Study Companion
          </span>
        )}
      </span>
    </span>
  );
}
