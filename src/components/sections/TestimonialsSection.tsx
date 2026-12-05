import { BookHeart, Headphones, Languages, ShieldCheck, Quote } from 'lucide-react';
import { siteConfig } from '../../config/siteConfig';

const DESIGN_PILLARS = [
  {
    icon: Languages,
    title: 'Bilingual Clarity',
    description:
      'Designed from the ground up so Telugu and English readers can study Scripture side by side without losing rhythm.',
  },
  {
    icon: ShieldCheck,
    title: 'Scripture-First Reverence',
    description:
      'Every AI explanation aims to illuminate biblical context faithfully while keeping God’s Word at the center.',
  },
  {
    icon: Headphones,
    title: 'Accessible Listening',
    description:
      'Language-aware voice reading and voice search help elders, commuters, and busy families engage daily.',
  },
  {
    icon: BookHeart,
    title: 'Peaceful Sanctuary',
    description:
      'No noisy clutter or jarring distractions — just calm typography, thoughtful themes, and personal study tools.',
  },
];

export function TestimonialsSection() {
  const hasGenuineTestimonials = siteConfig.testimonials.length > 0;

  return (
    <section className="relative py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {hasGenuineTestimonials ? (
          <>
            <div className="mx-auto max-w-2xl text-center">
              <span className="inline-flex items-center rounded-full border border-amber-300/30 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-200">
                Community Voices
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Trusted by Daily Scripture Readers
              </h2>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {siteConfig.testimonials.map((item) => (
                <blockquote
                  key={item.id}
                  className="glass-card flex flex-col justify-between rounded-3xl p-7"
                >
                  <div>
                    <Quote className="h-6 w-6 text-amber-300/75" />
                    <p className="mt-4 text-sm leading-relaxed text-slate-200">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>
                  <footer className="mt-6 border-t border-white/10 pt-4">
                    <div className="font-display text-sm font-semibold text-white">
                      {item.author}
                    </div>
                    {item.role && <div className="text-xs text-slate-400">{item.role}</div>}
                  </footer>
                </blockquote>
              ))}
            </div>
          </>
        ) : (
          <div className="glass-panel relative overflow-hidden rounded-[32px] p-8 sm:p-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-violet-600/20 blur-3xl"
            />
            <div className="relative mx-auto max-w-3xl text-center">
              <span className="inline-flex items-center rounded-full border border-amber-300/30 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-200">
                Crafted With Purpose
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Built for a Deeper Connection with Scripture
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-300">
                Every detail of Bible Nova AI is intentionally shaped around quiet reverence,
                bilingual accessibility, and dependable modern study tools.
              </p>
            </div>

            <div className="relative mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {DESIGN_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div
                    key={pillar.title}
                    className="rounded-2xl border border-white/10 bg-[#080d24]/70 p-5"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-amber-200 ring-1 ring-violet-400/25">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-white">
                      {pillar.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {pillar.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
