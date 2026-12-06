import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Download, ShieldCheck, Sparkles, Volume2 } from 'lucide-react';
import { PageMeta } from '../components/common/PageMeta';
import { AmbientParticles } from '../components/common/AmbientParticles';
import { HeroPhoneShowcase } from '../components/sections/HeroPhoneShowcase';
import { FeaturesGrid } from '../components/sections/FeaturesGrid';
import { ScreenshotGallery } from '../components/sections/ScreenshotGallery';
import { TestimonialsSection } from '../components/sections/TestimonialsSection';
import { AdUnit } from '../components/ads/AdUnit';
import { siteConfig } from '../config/siteConfig';

export function HomePage() {
  return (
    <>
      <PageMeta
        title="Bible Nova AI — Your Personal Bible Study Companion"
        description="Experience the Bible in a whole new way. Explore Scripture in Telugu and English, listen with voice reading, and deepen your faith with Bible Nova AI."
      />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden pb-20 pt-14 sm:pb-28 sm:pt-20 lg:pt-24">
        <AmbientParticles />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
          {/* Left Copy */}
          <div className="text-center lg:col-span-7 lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/30 bg-amber-400/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-amber-200 shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>Your Personal Bible Study Companion</span>
            </div>

            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.08]">
              <span className="gradient-text-primary">
                Experience the Bible in a Whole New Way.
              </span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg lg:mx-0">
              Explore Scripture, understand God&apos;s Word, and deepen your faith with Bible Nova
              AI — your personal AI-powered Bible study companion.
            </p>

            {/* Primary CTAs */}
            <div className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row lg:justify-start">
              <Link
                to="/download"
                className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-7 py-4 text-sm font-semibold text-white shadow-[0_14px_34px_rgba(79,70,229,0.45)] ring-1 ring-white/25 transition duration-200 hover:-translate-y-0.5 hover:brightness-110 sm:w-auto"
              >
                <Download className="h-4 w-4 text-amber-200" />
                <span>Download Android App</span>
              </Link>

              <Link
                to="/features"
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-7 py-4 text-sm font-semibold text-slate-100 backdrop-blur-md transition duration-200 hover:border-violet-400/40 hover:bg-white/10 sm:w-auto"
              >
                <span>Explore Features</span>
                <ArrowRight className="h-4 w-4 text-amber-200" />
              </Link>
            </div>

            {/* Concise Trust Highlights */}
            <div className="mt-10 grid grid-cols-1 gap-3 text-left sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                  <BookOpen className="h-4 w-4" />
                  <span>Telugu &amp; English</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  All 66 books with parallel bilingual reading
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-xs font-semibold text-violet-200">
                  <Volume2 className="h-4 w-4" />
                  <span>Voice Reading &amp; Search</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Language-aware audio playback and voice lookup
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-xs font-semibold text-sky-200">
                  <ShieldCheck className="h-4 w-4" />
                  <span>Scripture-Centered AI</span>
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Thoughtful study insights grounded in the Word
                </p>
              </div>
            </div>
          </div>

          {/* Right Phone Showcase */}
          <div className="lg:col-span-5">
            <HeroPhoneShowcase />
          </div>
        </div>
      </section>

      {/* FEATURES PREVIEW SECTION */}
      <section id="features" className="relative py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center rounded-full border border-sky-400/30 bg-sky-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-sky-200">
              Core Capabilities
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Everything You Need for Daily Bible Study
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Thoughtfully built to serve individual devotion, bilingual Scripture study, and deeper
              understanding across every book of the Bible.
            </p>
          </div>

          <div className="mt-12">
            <FeaturesGrid />
          </div>

          <div className="mt-10 text-center">
            <Link
              to="/features"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-amber-200 transition hover:border-amber-300/40 hover:bg-white/10"
            >
              <span>See Full Feature Breakdown &amp; Roadmap</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* APP SCREENSHOT GALLERY */}
      <ScreenshotGallery />

      {/* CONFIGURABLE HOME AD PLACEMENT (BETWEEN MAJOR SECTIONS) */}
      <AdUnit placement="home" slotId={siteConfig.adsense.ADSENSE_SLOT_HOME} />

      {/* ABOUT PREVIEW SECTION */}
      <section className="relative py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="glass-panel grid items-center gap-10 rounded-[32px] p-8 sm:p-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center rounded-full border border-amber-300/30 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-200">
                Our Heart &amp; Mission
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Bringing God&apos;s Word Closer to Everyone.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-300">
                Bible Nova AI combines the timeless wisdom of Scripture with modern technology to
                make Bible reading, learning, and personal study more accessible.
              </p>
              <div className="mt-7">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/15"
                >
                  <span>Read Our Story &amp; Mission</span>
                  <ArrowRight className="h-4 w-4 text-amber-200" />
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              <div className="rounded-2xl border border-white/10 bg-[#080d24]/80 p-5">
                <h3 className="font-display text-base font-bold text-amber-200">Our Mission</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  Remove language and comprehension barriers so believers can read, listen to, and
                  reflect on Scripture every single day.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-[#080d24]/80 p-5">
                <h3 className="font-display text-base font-bold text-violet-200">Our Vision</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                  A peaceful, trustworthy digital companion that honors Scripture while harnessing
                  helpful technology with humility and care.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS OR PURPOSE PILLARS */}
      <TestimonialsSection />

      {/* BOTTOM CALL TO ACTION */}
      <section className="relative pb-24 pt-6">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[32px] border border-violet-400/25 bg-gradient-to-r from-[#17123b] via-[#1f1654] to-[#0d2452] p-8 text-center shadow-2xl sm:p-14">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-52 w-80 -translate-x-1/2 rounded-full bg-amber-400/15 blur-3xl"
            />
            <div className="relative">
              <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Start Your Bible Journey Today.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-base text-slate-200">
                Download the Android application when available, or install the Progressive Web App
                for quick access on your device.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
                <Link
                  to="/download"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-amber-400 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:brightness-105 sm:w-auto"
                >
                  <Download className="h-4 w-4" />
                  <span>Go to Download Center</span>
                </Link>
                <Link
                  to="/contact"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-white/15 sm:w-auto"
                >
                  <span>Contact Our Team</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
