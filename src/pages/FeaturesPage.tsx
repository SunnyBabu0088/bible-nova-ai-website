import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Download, Globe, Sparkles } from 'lucide-react';
import { PageMeta } from '../components/common/PageMeta';
import { AmbientParticles } from '../components/common/AmbientParticles';
import { FeaturesGrid } from '../components/sections/FeaturesGrid';
import { AdUnit } from '../components/ads/AdUnit';
import { siteConfig } from '../config/siteConfig';
import { UPCOMING_ITEMS } from '../data/featuresData';

export function FeaturesPage() {
  return (
    <>
      <PageMeta
        title="Features — Bible Nova AI"
        description="Explore Smart Bible Reading in Telugu and English, AI Bible Assistant, Voice Reading, Voice Search, and Personal Bible Study tools in Bible Nova AI."
      />

      {/* Page Header */}
      <section className="relative overflow-hidden py-16 sm:py-24">
        <AmbientParticles />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/30 bg-violet-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-wider text-violet-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>App Capabilities</span>
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            <span className="gradient-text-primary">
              Designed to Deepen Every Moment in Scripture
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            From parallel Telugu and English chapters to voice-guided navigation and AI-assisted
            Bible explanations, every feature serves your personal walk with God.
          </p>
        </div>
      </section>

      {/* Core Features Grid */}
      <section className="pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FeaturesGrid detailed />
        </div>
      </section>

      {/* CONFIGURABLE FEATURES AD PLACEMENT */}
      <AdUnit placement="features" slotId={siteConfig.adsense.ADSENSE_SLOT_FEATURES} className="pb-14" />

      {/* Bilingual Spotlight */}
      <section className="pb-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="glass-panel grid items-center gap-8 rounded-[32px] p-8 sm:p-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-200">
                <Globe className="h-4 w-4" />
                <span>Parallel Bilingual Experience</span>
              </div>
              <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                Telugu &amp; English Scripture Side by Side
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
                Whether you grew up reading the Telugu Bible or prefer studying alongside English
                translations, Bible Nova AI lets you read seamlessly across all 66 books without
                switching apps or losing your verse position.
              </p>
            </div>

            <div className="rounded-2xl border border-amber-300/20 bg-[#070b1e]/85 p-5 lg:col-span-5">
              <div className="text-xs font-semibold text-amber-200">Psalms 119:105 • కీర్తనలు 119:105</div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                &ldquo;Your word is a lamp for my feet, a light on my path.&rdquo;
              </p>
              <div className="my-3 h-px bg-white/10" />
              <p className="font-telugu text-sm leading-relaxed text-amber-100/95">
                &ldquo;నీ వాక్యము నా పాదములకు దీపమును నా త్రోవకు వెలుగునై యున్నది.&rdquo;
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Transparent Upcoming Functionality */}
      <section className="pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-200">
                <Clock className="h-3.5 w-3.5" />
                <span>Upcoming &amp; Roadmap</span>
              </span>
              <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                What&apos;s Coming Next
              </h2>
            </div>
            <Link
              to="/download"
              className="inline-flex items-center gap-2 self-start rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg ring-1 ring-white/20 transition hover:brightness-110"
            >
              <Download className="h-4 w-4 text-amber-200" />
              <span>View Download Status</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {UPCOMING_ITEMS.map((item) => (
              <div key={item.title} className="glass-card rounded-3xl p-6">
                <span className="inline-flex rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">
                  {item.status}
                </span>
                <h3 className="mt-3 font-display text-lg font-bold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
