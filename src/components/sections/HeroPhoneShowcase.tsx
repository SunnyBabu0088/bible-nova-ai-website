import { useState } from 'react';
import { BookOpen, Sparkles, Volume2 } from 'lucide-react';
import { AppScreenMockup, MockupScreenId } from '../mockups/AppScreenMockup';

const HERO_TABS: { id: MockupScreenId; label: string; icon: typeof BookOpen }[] = [
  { id: 'reading', label: 'Bilingual Reading', icon: BookOpen },
  { id: 'assistant', label: 'AI Assistant', icon: Sparkles },
  { id: 'voice-reading', label: 'Voice Reading', icon: Volume2 },
];

export function HeroPhoneShowcase() {
  const [activeScreen, setActiveScreen] = useState<MockupScreenId>('reading');

  return (
    <div className="relative mx-auto flex w-full max-w-[360px] flex-col items-center">
      {/* Ambient backlight behind phone */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full bg-gradient-to-tr from-violet-600/30 via-blue-500/20 to-amber-400/20 blur-3xl"
      />

      {/* Smartphone Hardware Frame */}
      <div className="animate-float-slow relative w-[290px] sm:w-[310px] rounded-[42px] border border-white/20 bg-gradient-to-b from-[#1e264a] via-[#0d1330] to-[#080c20] p-2.5 shadow-[0_30px_80px_rgba(3,6,20,0.85)]">
        {/* Speaker / Camera Notch */}
        <div
          aria-hidden="true"
          className="mx-auto mb-1.5 flex h-5 w-24 items-center justify-center rounded-full bg-[#040714] ring-1 ring-white/10"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400/70" />
        </div>

        {/* Screen Viewport */}
        <div className="h-[440px] overflow-hidden rounded-[32px] border border-white/10 bg-[#06091a]">
          <AppScreenMockup screen={activeScreen} />
        </div>
      </div>

      {/* Interactive Screen Switcher Pills */}
      <div
        role="tablist"
        aria-label="Preview application screens"
        className="mt-5 flex flex-wrap items-center justify-center gap-2"
      >
        {HERO_TABS.map((tab) => {
          const Icon = tab.icon;
          const selected = activeScreen === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveScreen(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                selected
                  ? 'bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-md ring-1 ring-white/25'
                  : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-amber-200" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-2.5 text-center text-[11px] text-slate-400">
        Interactive product interface preview
      </p>
    </div>
  );
}
