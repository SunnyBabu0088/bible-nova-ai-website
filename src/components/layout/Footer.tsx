import { Link } from 'react-router-dom';
import { ExternalLink, Mail, Sparkles } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { siteConfig } from '../../config/siteConfig';
import { useCookieConsent } from '../../hooks/useCookieConsent';

interface FooterProps {
  onOpenPlayStorePopup: () => void;
}

export function Footer({ onOpenPlayStorePopup }: FooterProps) {
  const currentYear = new Date().getFullYear();
  const { openConsentPreferences } = useCookieConsent();

  return (
    <footer className="relative border-t border-white/10 bg-[#050816]/90">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="lg:col-span-1">
            <Link to="/" className="inline-block">
              <BrandLogo size="md" showTagline />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Combining the timeless wisdom of Scripture with thoughtful, modern technology
              to help believers read, listen, and grow in God&apos;s Word every day.
            </p>
            {siteConfig.socialLinks.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {siteConfig.socialLinks.map((social) => (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-violet-400/40 hover:text-white"
                  >
                    <span>{social.label}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Quick Navigation */}
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-amber-200/90">
              Navigation
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/" className="transition hover:text-white">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/about" className="transition hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/features" className="transition hover:text-white">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition hover:text-white">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* App & Downloads */}
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-amber-200/90">
              Get Bible Nova AI
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/download" className="transition hover:text-white">
                  Download Android App
                </Link>
              </li>
              <li>
                <Link to="/download#pwa" className="transition hover:text-white">
                  Install Progressive Web App
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPlayStorePopup}
                  className="inline-flex items-center gap-1.5 text-left transition hover:text-amber-200"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  <span>View Play Store Announcement</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Legal & Contact */}
          <div>
            <h3 className="font-display text-sm font-semibold uppercase tracking-wider text-amber-200/90">
              Legal &amp; Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/privacy" className="transition hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="transition hover:text-white">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={openConsentPreferences}
                  className="text-left transition hover:text-white"
                >
                  Cookie Preferences
                </button>
              </li>
              <li>
                <Link to="/contact" className="transition hover:text-white">
                  Support &amp; Inquiries
                </Link>
              </li>
              {siteConfig.contact.officialEmail && (
                <li>
                  <a
                    href={`mailto:${siteConfig.contact.officialEmail}`}
                    className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-amber-200"
                  >
                    <Mail className="h-3.5 w-3.5 text-violet-400" />
                    <span>{siteConfig.contact.officialEmail}</span>
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>
            &copy; {currentYear} {siteConfig.brandName}. All rights reserved.
          </p>
          <p className="text-center text-slate-400">
            Built with reverence for Scripture in Telugu &amp; English.
          </p>
        </div>
      </div>
    </footer>
  );
}
