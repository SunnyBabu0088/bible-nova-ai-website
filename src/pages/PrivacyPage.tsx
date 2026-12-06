import { PageMeta } from '../components/common/PageMeta';
import { siteConfig } from '../config/siteConfig';

export function PrivacyPage() {
  return (
    <>
      <PageMeta
        title="Privacy Policy — Bible Nova AI"
        description="Read the Privacy Policy for Bible Nova AI explaining how browser preferences, PWA caching, and optional contact inquiries are handled."
      />

      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="glass-panel rounded-[32px] p-8 sm:p-12">
            <span className="inline-flex rounded-full border border-amber-300/30 bg-amber-400/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-amber-200">
              Legal &amp; Trust
            </span>
            <h1 className="mt-4 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Privacy Policy
            </h1>
            <p className="mt-2 text-sm text-slate-400">
              Effective Date: December 4, 2026 &bull; {siteConfig.brandName}
            </p>

            <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-300 sm:text-base">
              <section>
                <h2 className="font-display text-xl font-bold text-white">
                  1. Our Commitment to Your Privacy
                </h2>
                <p className="mt-2.5">
                  Bible Nova AI is built with respect for your spiritual life and personal privacy.
                  We collect only the minimum information necessary to respond when you voluntarily
                  contact us, and we never sell or rent personal information to third parties.
                </p>
              </section>

              <section>
                <h2 className="font-display text-xl font-bold text-white">
                  2. Information You Voluntarily Provide
                </h2>
                <p className="mt-2.5">
                  If a contact or launch notification form is enabled and you choose to submit it,
                  we receive the details you enter (such as your name, email address, subject, and
                  message) solely to respond to your request or send the launch update you asked for.
                </p>
              </section>

              <section>
                <h2 className="font-display text-xl font-bold text-white">
                  3. Local Browser Storage, Cookies &amp; PWA Caching
                </h2>
                <p className="mt-2.5">
                  This website uses standard browser local storage strictly for interface
                  preferences — specifically remembering whether you dismissed the seasonal
                  Christmas banner, dismissed the Google Play Store announcement modal, or saved
                  your cookie preferences. If you install the Progressive Web App (PWA), our service
                  worker caches static site assets locally on your device for faster loading and
                  offline fallback display.
                </p>
              </section>

              <section>
                <h2 className="font-display text-xl font-bold text-white">
                  4. Google AdSense &amp; Advertising Disclosures
                </h2>
                <p className="mt-2.5">
                  When Google AdSense is enabled on Bible Nova AI, third-party vendors, including
                  Google, may use cookies or device identifiers to serve advertisements based on a
                  visitor&apos;s prior visits to this website or other websites. Google&apos;s use of
                  advertising cookies enables it and its partners to serve ads based on your visit
                  to Bible Nova AI and/or other sites on the Internet.
                </p>
                <p className="mt-2.5">
                  Where consent is required by law, you can choose between personalized and
                  essential-only (non-personalized) advertising using our Cookie Preferences
                  control in the footer. You may also opt out of personalized advertising by
                  visiting{' '}
                  <a
                    href="https://adssettings.google.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-200 underline hover:text-amber-100"
                  >
                    Google Ads Settings
                  </a>{' '}
                  or{' '}
                  <a
                    href="https://www.aboutads.info/choices/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-amber-200 underline hover:text-amber-100"
                  >
                    aboutads.info
                  </a>
                  .
                </p>
              </section>

              <section>
                <h2 className="font-display text-xl font-bold text-white">
                  5. Security &amp; External Links
                </h2>
                <p className="mt-2.5">
                  We follow strict security practices to protect this website and never embed
                  private credentials in client-side code. External links (such as official social
                  channels or distribution platforms when configured) are governed by their own
                  privacy policies.
                </p>
              </section>

              <section>
                <h2 className="font-display text-xl font-bold text-white">
                  6. Children&apos;s Privacy
                </h2>
                <p className="mt-2.5">
                  This informational website does not knowingly collect personal data from children
                  under 13. Parents or guardians who believe personal information was submitted in
                  error may contact us to request deletion.
                </p>
              </section>

              <section>
                <h2 className="font-display text-xl font-bold text-white">7. Contact &amp; Updates</h2>
                <p className="mt-2.5">
                  We may update this Privacy Policy as Bible Nova AI evolves and new platform
                  features are introduced. For privacy-related questions, data requests, or
                  concerns, contact:{' '}
                  <a
                    href={`mailto:${siteConfig.contact.officialEmail}`}
                    className="font-semibold text-amber-200 underline hover:text-amber-100"
                  >
                    {siteConfig.contact.officialEmail}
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
