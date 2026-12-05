import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { APP_SCREEN_SPECS, AppScreenMockup } from '../mockups/AppScreenMockup';

export function ScreenshotGallery() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const scrollByCard = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 320, behavior: 'smooth' });
  };

  useEffect(() => {
    if (lightboxIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null);
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % APP_SCREEN_SPECS.length
        );
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + APP_SCREEN_SPECS.length) % APP_SCREEN_SPECS.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex]);

  const activeSpec = lightboxIndex !== null ? APP_SCREEN_SPECS[lightboxIndex] : null;

  return (
    <section className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-violet-200">
              Interface Preview Gallery
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Designed for Reverent, Focused Bible Study
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-300">
              Explore interactive product UI previews of Bible Nova AI&apos;s reading,
              voice, and study workflows. Tap any screen to inspect it up close.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label="Scroll gallery left"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15 hover:text-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label="Scroll gallery right"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15 hover:text-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Horizontal Scrollable Cards */}
        <div
          ref={scrollRef}
          className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-6 overflow-x-auto pb-4"
        >
          {APP_SCREEN_SPECS.map((spec, index) => (
            <div
              key={spec.id}
              className="glass-card group flex w-[278px] shrink-0 snap-start flex-col rounded-3xl p-4 sm:w-[300px]"
            >
              <button
                type="button"
                onClick={() => setLightboxIndex(index)}
                className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#06091a] text-left focus:outline-none"
                aria-label={`Open ${spec.title} preview in lightbox`}
              >
                <div className="h-[360px] w-full">
                  <AppScreenMockup screen={spec.id} compact />
                </div>
                <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#06091a]/85 px-2.5 py-1 text-[11px] font-medium text-amber-200 opacity-90 backdrop-blur-md transition group-hover:opacity-100">
                  <Expand className="h-3 w-3" />
                  <span>Inspect</span>
                </span>
              </button>

              <div className="mt-4 px-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300/90">
                  {spec.category}
                </span>
                <h3 className="mt-1 font-display text-lg font-bold text-white">{spec.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{spec.caption}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {activeSpec && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lightbox-screen-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setLightboxIndex(null)}
            className="absolute inset-0 bg-[#02040e]/85 backdrop-blur-md"
          />

          <div className="glass-panel relative flex w-full max-w-2xl flex-col overflow-hidden rounded-3xl p-5 sm:p-7 animate-fade-in-up">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-amber-200">
                  {activeSpec.category} • Interface Concept Preview
                </span>
                <h3
                  id="lightbox-screen-title"
                  className="mt-1 font-display text-xl font-bold text-white sm:text-2xl"
                >
                  {activeSpec.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close preview lightbox"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex items-center justify-center gap-3 sm:gap-5">
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + APP_SCREEN_SPECS.length) % APP_SCREEN_SPECS.length
                  )
                }
                aria-label="Previous preview"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div className="w-full max-w-[310px] rounded-[34px] border border-white/20 bg-[#0b1128] p-2 shadow-2xl">
                <div className="h-[430px] overflow-hidden rounded-[26px] border border-white/10">
                  <AppScreenMockup screen={activeSpec.id} />
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % APP_SCREEN_SPECS.length)
                }
                aria-label="Next preview"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-200 transition hover:bg-white/15"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-5 text-center text-sm text-slate-300">{activeSpec.caption}</p>
          </div>
        </div>
      )}
    </section>
  );
}
