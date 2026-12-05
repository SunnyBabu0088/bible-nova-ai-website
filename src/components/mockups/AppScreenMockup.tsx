import {
  BookOpen,
  Bookmark,
  Check,
  Globe,
  Highlighter,
  Mic,
  Pause,
  Play,
  Search,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
} from 'lucide-react';

export type MockupScreenId =
  | 'reading'
  | 'assistant'
  | 'voice-reading'
  | 'voice-search'
  | 'study'
  | 'language';

export interface AppScreenSpec {
  id: MockupScreenId;
  title: string;
  caption: string;
  category: string;
}

export const APP_SCREEN_SPECS: AppScreenSpec[] = [
  {
    id: 'reading',
    title: 'Bible Reading Screen',
    caption: 'Parallel Telugu & English Scripture with effortless chapter navigation across all 66 books.',
    category: 'Smart Reading',
  },
  {
    id: 'assistant',
    title: 'AI Bible Assistant',
    caption: 'Ask questions and explore Scripture-grounded explanations for deeper understanding.',
    category: 'AI Study',
  },
  {
    id: 'voice-reading',
    title: 'Voice Reading',
    caption: 'Continuous, language-aware audio playback for Telugu and English Bible chapters.',
    category: 'Audio Listening',
  },
  {
    id: 'voice-search',
    title: 'Bible Voice Search',
    caption: 'Speak a book, verse, or phrase in Telugu or English to jump straight to the passage.',
    category: 'Voice Input',
  },
  {
    id: 'study',
    title: 'Bookmarks & Notes',
    caption: 'Highlight meaningful verses, keep personal reflections, and share Scripture easily.',
    category: 'Personal Study',
  },
  {
    id: 'language',
    title: 'Language Selection',
    caption: 'Switch seamlessly between English, Telugu, or Parallel side-by-side reading modes.',
    category: 'Bilingual UI',
  },
];

interface AppScreenMockupProps {
  screen: MockupScreenId;
  compact?: boolean;
}

export function AppScreenMockup({ screen, compact = false }: AppScreenMockupProps) {
  return (
    <div
      className={`flex h-full w-full flex-col justify-between bg-gradient-to-b from-[#0c1330] via-[#090e24] to-[#06091a] text-left text-slate-100 select-none ${
        compact ? 'p-3.5 text-[11px]' : 'p-4 text-xs'
      }`}
    >
      {/* Simulated Mobile Status + App Header */}
      <div>
        <div className="mb-2.5 flex items-center justify-between text-[10px] text-slate-400">
          <span className="font-medium text-slate-300">Bible Nova AI</span>
          <span className="rounded-full border border-amber-300/25 bg-amber-400/10 px-2 py-0.5 text-[9px] font-semibold text-amber-200">
            Concept UI
          </span>
        </div>

        {screen === 'reading' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="flex items-center gap-2">
                <BookOpen className="h-3.5 w-3.5 text-amber-300" />
                <span className="font-display font-semibold text-white">John 3 • యోహాను 3</span>
              </div>
              <span className="rounded-md bg-violet-500/25 px-1.5 py-0.5 text-[9px] font-semibold text-violet-200">
                Parallel
              </span>
            </div>

            <div className="rounded-xl border border-amber-300/20 bg-gradient-to-br from-violet-950/55 to-indigo-950/45 p-3">
              <div className="mb-1 flex items-center justify-between text-[10px] text-amber-200/90">
                <span className="font-semibold">Verse 16</span>
                <span className="text-slate-400">EN + TE</span>
              </div>
              <p className="leading-relaxed text-slate-100">
                &ldquo;For God so loved the world that he gave his one and only Son, that whoever
                believes in him shall not perish but have eternal life.&rdquo;
              </p>
              <div className="my-2 h-px bg-white/10" />
              <p className="font-telugu leading-relaxed text-amber-100/95">
                &ldquo;దేవుడు లోకమును ఎంతో ప్రేమించెను. కాగా ఆయన తన అద్వితీయకుమారునిగా పుట్టిన వానియందు విశ్వాసముంచు ప్రతివాడును నశింపక నిత్యజీవము పొందునట్లు ఆయనను అనుగ్రహించెను.&rdquo;
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-slate-300">
              <span className="mr-1.5 font-semibold text-violet-300">17</span>
              For God did not send his Son into the world to condemn the world, but to save the world through him.
            </div>
          </div>
        )}

        {screen === 'assistant' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-violet-400/25 bg-violet-500/10 px-3 py-2">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span className="font-display font-semibold text-white">AI Bible Assistant</span>
            </div>

            <div className="ml-6 rounded-2xl rounded-tr-sm border border-blue-400/25 bg-blue-600/20 p-2.5 text-slate-100">
              What does &ldquo;The Lord is my shepherd&rdquo; in Psalm 23 teach us?
            </div>

            <div className="rounded-2xl rounded-tl-sm border border-white/10 bg-white/5 p-3 leading-relaxed text-slate-200">
              <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold text-amber-200">
                <Sparkles className="h-3 w-3" />
                <span>Scripture-Based Insight</span>
              </div>
              <p>
                David uses the imagery of a caring shepherd in ancient Israel to describe God&apos;s
                personal guidance, provision, and protection (Psalm 23:1–3; cf. John 10:11).
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[9px] text-slate-300">
                  Psalm 23:1–4
                </span>
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-[9px] text-slate-300">
                  John 10:11
                </span>
              </div>
            </div>
          </div>
        )}

        {screen === 'voice-reading' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="flex items-center gap-2">
                <Volume2 className="h-3.5 w-3.5 text-amber-300" />
                <span className="font-display font-semibold text-white">Voice Reading</span>
              </div>
              <span className="text-[10px] text-sky-300">Telugu • తెలుగు</span>
            </div>

            <div className="rounded-2xl border border-amber-300/20 bg-gradient-to-br from-[#161b42] to-[#0c1029] p-3.5 text-center">
              <p className="text-[10px] uppercase tracking-wider text-amber-200/80">Now Reading</p>
              <p className="mt-1 font-display text-sm font-bold text-white">Psalms 23 • కీర్తనలు 23</p>
              <p className="mt-2 font-telugu text-[11px] leading-relaxed text-slate-200">
                యెహోవా నా కాపరి; నాకు లేమి కలుగదు.
              </p>

              {/* Waveform bars */}
              <div className="my-3.5 flex h-7 items-end justify-center gap-1" aria-hidden="true">
                {[35, 65, 90, 50, 80, 100, 60, 85, 45, 70, 95, 55, 40].map((h, i) => (
                  <span
                    key={i}
                    style={{ height: `${h}%` }}
                    className="w-1 rounded-full bg-gradient-to-t from-violet-500 to-amber-300 opacity-85"
                  />
                ))}
              </div>

              <div className="flex items-center justify-center gap-4">
                <span className="rounded-full bg-white/10 p-2 text-slate-300">
                  <SkipBack className="h-3.5 w-3.5" />
                </span>
                <span className="rounded-full bg-gradient-to-r from-violet-600 to-blue-600 p-2.5 text-white shadow-lg">
                  <Pause className="h-4 w-4" />
                </span>
                <span className="rounded-full bg-white/10 p-2 text-slate-300">
                  <SkipForward className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          </div>
        )}

        {screen === 'voice-search' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <Search className="h-3.5 w-3.5 text-sky-300" />
              <span className="text-slate-300">&ldquo;Romans 8:28&rdquo;</span>
            </div>

            <div className="flex flex-col items-center rounded-2xl border border-violet-400/25 bg-violet-950/30 p-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-blue-600 shadow-[0_0_24px_rgba(124,58,237,0.65)]">
                <Mic className="h-5 w-5 text-white" />
              </div>
              <p className="mt-2.5 font-semibold text-white">Listening in English / Telugu</p>
              <p className="mt-0.5 text-[10px] text-slate-400">
                Try &ldquo;యోహాను 3:16&rdquo; or &ldquo;Proverbs 3:5&rdquo;
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span className="font-medium text-amber-200">Romans 8:28</span>
                <span className="text-[10px] text-slate-400">All things work for good</span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                <span className="font-medium text-sky-200">Proverbs 3:5–6</span>
                <span className="text-[10px] text-slate-400">Trust in the Lord</span>
              </div>
            </div>
          </div>
        )}

        {screen === 'study' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <div className="flex items-center gap-2">
                <Bookmark className="h-3.5 w-3.5 text-amber-300" />
                <span className="font-display font-semibold text-white">Study &amp; Notes</span>
              </div>
              <span className="text-[10px] text-emerald-300">Saved</span>
            </div>

            <div className="rounded-xl border border-amber-300/30 bg-amber-400/10 p-2.5">
              <div className="flex items-center justify-between text-[10px] text-amber-200">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Highlighter className="h-3 w-3" />
                  Philippians 4:6–7
                </span>
                <Share2 className="h-3 w-3" />
              </div>
              <p className="mt-1 text-slate-100">
                &ldquo;Do not be anxious about anything, but in every situation, by prayer and
                petition, with thanksgiving, present your requests to God.&rdquo;
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/5 p-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                Personal Note
              </p>
              <p className="mt-1 leading-relaxed text-slate-300">
                Peace begins with prayerful gratitude before answers even arrive.
              </p>
            </div>
          </div>
        )}

        {screen === 'language' && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2">
              <Globe className="h-3.5 w-3.5 text-sky-300" />
              <span className="font-display font-semibold text-white">Language &amp; Display</span>
            </div>

            {[
              { name: 'Parallel (Telugu + English)', active: true, sub: 'Side-by-side verses' },
              { name: 'Telugu (తెలుగు బైబిల్)', active: false, sub: 'Native Telugu script' },
              { name: 'English', active: false, sub: 'Clear English Scripture' },
            ].map((lang) => (
              <div
                key={lang.name}
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${
                  lang.active
                    ? 'border-amber-300/40 bg-violet-500/20'
                    : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <div>
                  <p className="font-medium text-white">{lang.name}</p>
                  <p className="text-[10px] text-slate-400">{lang.sub}</p>
                </div>
                {lang.active && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-300 text-slate-950">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Simulated Bottom App Bar */}
      <div className="mt-3 flex items-center justify-around rounded-xl border border-white/10 bg-white/[0.04] py-2 text-[9px] text-slate-400">
        <span className="flex flex-col items-center gap-0.5 text-amber-200">
          <BookOpen className="h-3.5 w-3.5" />
          <span>Read</span>
        </span>
        <span className="flex flex-col items-center gap-0.5">
          <Sparkles className="h-3.5 w-3.5" />
          <span>AI Guide</span>
        </span>
        <span className="flex flex-col items-center gap-0.5">
          <Play className="h-3.5 w-3.5" />
          <span>Listen</span>
        </span>
        <span className="flex flex-col items-center gap-0.5">
          <Bookmark className="h-3.5 w-3.5" />
          <span>Notes</span>
        </span>
      </div>
    </div>
  );
}
