const STAR_POINTS = [
  { top: '12%', left: '8%', size: 3, delay: '0s' },
  { top: '22%', left: '24%', size: 2, delay: '0.8s' },
  { top: '16%', left: '72%', size: 3, delay: '1.3s' },
  { top: '34%', left: '88%', size: 2, delay: '0.4s' },
  { top: '48%', left: '14%', size: 2, delay: '1.9s' },
  { top: '58%', left: '62%', size: 3, delay: '1.1s' },
  { top: '70%', left: '82%', size: 2, delay: '2.2s' },
  { top: '78%', left: '30%', size: 2, delay: '0.6s' },
  { top: '28%', left: '52%', size: 2, delay: '1.7s' },
  { top: '42%', left: '40%', size: 2, delay: '2.5s' },
];

export function AmbientParticles() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Subtle radiant orbs */}
      <div className="absolute -top-36 left-1/2 h-[460px] w-[680px] -translate-x-1/2 rounded-full bg-violet-600/20 blur-[120px]" />
      <div className="absolute top-24 -right-24 h-[340px] w-[340px] rounded-full bg-blue-600/15 blur-[110px]" />
      <div className="absolute bottom-0 -left-24 h-[320px] w-[320px] rounded-full bg-amber-400/10 blur-[110px]" />

      {/* Subtle architectural grid */}
      <div className="hero-subtle-grid absolute inset-0 opacity-70" />

      {/* Soft starlight points */}
      {STAR_POINTS.map((point, index) => (
        <span
          key={index}
          style={{
            top: point.top,
            left: point.left,
            width: `${point.size}px`,
            height: `${point.size}px`,
            animationDelay: point.delay,
          }}
          className="animate-twinkle absolute rounded-full bg-amber-200/75 shadow-[0_0_8px_rgba(253,230,138,0.65)]"
        />
      ))}
    </div>
  );
}
