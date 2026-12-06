import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Compass, HeartHandshake, Mail, Sparkles } from 'lucide-react';
import { PageMeta } from '../components/common/PageMeta';
import { AmbientParticles } from '../components/common/AmbientParticles';
import { AdUnit } from '../components/ads/AdUnit';
import { siteConfig } from '../config/siteConfig';

const WHY_ITEMS = [
  {
    icon: BookOpen,
    title: 'Built for Bilingual Faith Communities',
    description:
      'Many believers read and pray across both Telugu and English. Bible Nova AI brings both languages together naturally, side by side.',
  },
  {
    icon: Sparkles,
    title: 'AI That Respects Scripture',
    description:
      'Technology should serve understanding, never replace reverence. Our AI Bible Assistant focuses on explaining context, themes, and passages clearly.',
  },
  {
    icon: HeartHandshake,
    title: 'Accessible to Every Generation',
    description:
      'With voice reading, Telugu and English voice search, and clean typography, both younger learners and elders can engage comfortably.',
  },
];

export function AboutPage() {
  return (
    <>
      <PageMeta
        title="About Us — Bible Nova AI"
        description="Learn about Bible Nova AI's mission and vision to bring God's Word closer to everyone through bilingual reading, voice audio, and thoughtful AI assistance."
      />

      {/* Hero Header */}
      <section className="relative overflow-hidden py-16 sm:py-24">
        <AmbientParticles />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex items-center rounded-full border border-amber-300/30 bg-amber-400/10 px-4 py-1 text-xs font-semibold uppercase tracking-wider text-amber-200">
            About Bible Nova AI
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            <span className="gradient-text-primary">
              Bringing God&apos;s Word Closer to Everyone.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Bible Nova AI combines the timeless wisdom of Scripture with modern technology to make
            Bible reading, learning, and personal study more accessible.
          </p>
        </div>
      </section>

      {/* Brand Introduction */}
      <section className="pb-16 sm:pb-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="glass-panel rounded-[32px] p-8 sm:p-12">
            <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
              Who We Are
            </h2>
            <div className="mt-5 space-y-4 text-base leading-relaxed text-slate-300">
              <p>
                Bible Nova AI was born out of a simple conviction: reading and understanding the
                Holy Bible should feel peaceful, clear, and deeply personal — whether you are
                reading in Telugu, English, or both side by side.
              </p>
              <p>
                In a world full of noisy, cluttered apps, we set out to craft a spiritual companion
                that honors the stillness of daily devotion while offering thoughtful modern tools:
                parallel bilingual Scripture, language-aware voice reading, voice search, personal
                study notes, and an AI Bible Assistant designed to illuminate difficult passages.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Vision */}
      <section className="pb-16 sm:pb-20">
        <div className="mx-auto grid max-w-5xl gap-6 px-4 sm:px-6 md:grid-cols-2 lg:px-8">
          <div className="glass-card rounded-3xl p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/30">
              <Compass className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-white">Our Mission</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              To empower believers everywhere with an intelligent, spiritually respectful Bible
              companion that makes daily Scripture reading, audio listening, and deeper biblical
              understanding effortless across Telugu and English.
            </p>
          </div>

          <div className="glass-card rounded-3xl p-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/20 text-violet-200 ring-1 ring-violet-400/30">
              <Sparkles className="h-6 w-6" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-white">Our Vision</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              To become a trusted global Christian technology companion — helping individuals,
              families, and churches build lasting habits in God&apos;s Word without distraction or
              complexity.
            </p>
          </div>
        </div>
      </section>

      {/* CONFIGURABLE ABOUT AD PLACEMENT (BETWEEN CONTENT SECTIONS) */}
      <AdUnit placement="about" slotId={siteConfig.adsense.ADSENSE_SLOT_ABOUT} className="pb-14" />

      {/* Why Bible Nova AI */}
      <section className="pb-24">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Why Bible Nova AI
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Crafted with care for clarity, accessibility, and reverence.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {WHY_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="glass-card rounded-3xl p-7">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-500/15 text-sky-300 ring-1 ring-sky-400/25">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold text-white">{item.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Need Help? Support Section */}
          <div className="glass-panel mt-12 flex flex-col items-center justify-between gap-5 rounded-3xl p-7 text-center sm:flex-row sm:text-left">
            <div>
              <h3 className="font-display text-xl font-bold text-white">Need Help?</h3>
              <p className="mt-1.5 text-sm text-slate-300">
                For questions, feedback, or assistance, contact our support team.
              </p>
              <p className="mt-2 text-sm text-slate-300">
                Email:{' '}
                <a
                  href={`mailto:${siteConfig.contact.officialEmail}`}
                  className="font-semibold text-amber-200 hover:underline"
                >
                  {siteConfig.contact.officialEmail}
                </a>
              </p>
            </div>
            <a
              href={`mailto:${siteConfig.contact.officialEmail}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-amber-300/30 bg-amber-400/10 px-5 py-3 text-sm font-semibold text-amber-200 transition hover:bg-amber-400/20"
            >
              <Mail className="h-4 w-4" />
              <span>Email Support</span>
            </a>
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/download"
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg ring-1 ring-white/20 transition hover:brightness-110"
            >
              <span>Explore Download Options</span>
              <ArrowRight className="h-4 w-4 text-amber-200" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
