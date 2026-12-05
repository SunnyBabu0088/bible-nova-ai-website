import {
  BookOpen,
  BookmarkCheck,
  CheckCircle2,
  LayoutTemplate,
  Mic,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { APP_FEATURES, AppFeature } from '../../data/featuresData';

const ICON_MAP: Record<string, typeof BookOpen> = {
  'smart-bible-reading': BookOpen,
  'ai-bible-assistant': Sparkles,
  'voice-reading': Volume2,
  'voice-search': Mic,
  'personal-bible-study': BookmarkCheck,
  'beautiful-reading-experience': LayoutTemplate,
};

const ACCENT_STYLES: Record<AppFeature['accent'], string> = {
  blue: 'from-blue-500/20 to-sky-500/10 text-sky-300 ring-sky-400/25',
  violet: 'from-violet-500/25 to-purple-500/10 text-violet-300 ring-violet-400/25',
  gold: 'from-amber-400/20 to-yellow-500/10 text-amber-200 ring-amber-300/25',
  indigo: 'from-indigo-500/20 to-blue-500/10 text-indigo-300 ring-indigo-400/25',
  emerald: 'from-emerald-500/20 to-teal-500/10 text-emerald-300 ring-emerald-400/25',
  amber: 'from-amber-500/20 to-orange-500/10 text-amber-200 ring-amber-300/25',
};

interface FeaturesGridProps {
  detailed?: boolean;
}

export function FeaturesGrid({ detailed = false }: FeaturesGridProps) {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {APP_FEATURES.map((feature) => {
        const Icon = ICON_MAP[feature.id] ?? BookOpen;
        const accentClass = ACCENT_STYLES[feature.accent];
        return (
          <article
            key={feature.id}
            className="glass-card group flex flex-col rounded-3xl p-6 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ring-1 ${accentClass}`}
              >
                <Icon className="h-6 w-6" />
              </div>
              <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-semibold tracking-wide text-slate-300">
                {feature.badge}
              </span>
            </div>

            <div className="mt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-200/80">
                {feature.subtitle}
              </p>
              <h3 className="mt-1 font-display text-xl font-bold text-white">
                {feature.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                {feature.description}
              </p>
            </div>

            <ul className={`mt-5 space-y-2 border-t border-white/10 pt-5 ${detailed ? 'text-sm' : 'text-xs sm:text-sm'}`}>
              {feature.highlights.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-slate-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-300/90" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </article>
        );
      })}
    </div>
  );
}
