import { PageMeta } from '../components/common/PageMeta';
import { siteConfig } from '../config/siteConfig';

export function TermsPage() {
  return (
    <>
      <PageMeta
        title="Terms & Conditions — Bible Nova AI"
        description="Read the Terms and Conditions for using the Bible Nova AI official website, downloadable applications, and AI-assisted Bible study tools."
      />

      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="glass-panel rounded-[32px] p-8 sm:p-12">
            <span className="inline-flex rounded-full border border-violet-400/30 bg-violet-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-violet-200">
              Legal &amp; Usage
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Terms and Conditions
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Effective Date: December 4, 2026 &bull; {siteConfig.brandName}
            </p>

            <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-300 sm:text-base">
              <section>
                <h2 className="font-display text-xl font-bold text-white">1. Acceptance of Terms</h2>
                <p className="mt-2.5">
                  By accessing the {siteConfig.brandName} website or using our Android or Progressive
                  Web Application releases, you agree to these Terms and Conditions. If you do not
                  agree, please discontinue use of the service.
                </p>
              </section>

              <section>
                <h2 className="font-display text-xl font-bold text-white">
                  2. Purpose &amp; AI Study Disclaimer
                </h2>
                <p className="mt-2.5">
                  Bible Nova AI provides Scripture reading tools, voice playback, voice search, and
                  AI-generated study explanations for personal devotion and educational support.
                  AI-assisted responses are intended as helpful study companions and do not replace
                  the Holy Bible itself, pastoral counsel, or church teaching. Users are encouraged
                  to verify all study insights directly against Scripture.
                </p>
              </section>

              <section>
                <h2 className="font-display text-xl font-bold text-white">
                  3. Permitted Use &amp; Distribution
                </h2>
                <p className="mt-2.5">
                  You agree to use Bible Nova AI respectfully and lawfully. You may not attempt to
                  reverse-engineer, redistribute modified APK binaries under the Bible Nova AI
                  name, or disrupt website and API availability.
                </p>
              </section>

              <section>
                <h2 className="font-display text-xl font-bold text-white">
                  4. Intellectual Property
                </h2>
                <p className="mt-2.5">
                  The Bible Nova AI brand name, visual identity, website design, and original
                  software components belong to {siteConfig.brandName}. Scripture translations
                  displayed or referenced remain subject to their respective translation rights
                  and licensing terms.
                </p>
              </section>

              <section>
                <h2 className="font-display text-xl font-bold text-white">
                  5. Availability &amp; Updates
                </h2>
                <p className="mt-2.5">
                  Features, release dates, and distribution channels (including Android APK and
                  Google Play Store availability) may evolve over time. We strive for dependable
                  access but provide the website and software on an &ldquo;as available&rdquo;
                  basis without uninterrupted uptime guarantees.
                </p>
              </section>

              <section>
                <h2 className="font-display text-xl font-bold text-white">6. Contact</h2>
                <p className="mt-2.5">
                  For questions or support regarding these Terms and Conditions, please contact our
                  official support team at{' '}
                  <a
                    href={`mailto:${siteConfig.contact.officialEmail}`}
                    className="font-semibold text-amber-200 underline hover:text-amber-100"
                  >
                    {siteConfig.contact.officialEmail}
                  </a>{' '}
                  or visit our{' '}
                  <a href="/contact" className="text-amber-200 underline hover:text-amber-100">
                    Contact page
                  </a>
                  .
                </p>
              </section>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
