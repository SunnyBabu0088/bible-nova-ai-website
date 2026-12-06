import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Mail,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { PageMeta } from '../components/common/PageMeta';
import { AmbientParticles } from '../components/common/AmbientParticles';
import { siteConfig } from '../config/siteConfig';

interface FormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

function validateForm(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  if (values.name.trim().length < 2) {
    errors.name = 'Please enter your name (at least 2 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (values.subject.trim().length < 3) {
    errors.subject = 'Please provide a brief subject (at least 3 characters).';
  }
  if (values.message.trim().length < 10) {
    errors.message = 'Please enter a message of at least 10 characters.';
  }
  return errors;
}

export function ContactPage() {
  const [searchParams] = useSearchParams();
  const isPlayStoreTopic = searchParams.get('topic') === 'play-store';

  const [values, setValues] = useState<FormValues>({
    name: '',
    email: '',
    subject: isPlayStoreTopic ? 'Google Play Store Launch Notification' : '',
    message: isPlayStoreTopic
      ? 'Hello Bible Nova AI team, please keep me updated when the app launches on Google Play Store.'
      : '',
  });

  useEffect(() => {
    if (isPlayStoreTopic) {
      setValues((prev) => ({
        ...prev,
        subject: prev.subject || 'Google Play Store Launch Notification',
        message:
          prev.message ||
          'Hello Bible Nova AI team, please keep me updated when the app launches on Google Play Store.',
      }));
    }
  }, [isPlayStoreTopic]);

  const [errors, setErrors] = useState<FormErrors>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [serverError, setServerError] = useState('');

  const { formEndpoint, officialEmail } = siteConfig.contact;
  const isBackendConfigured = Boolean(formEndpoint);

  const handleChange = (field: keyof FormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateForm(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    if (!formEndpoint) {
      setStatus('error');
      setServerError(
        'Form submission is not active yet because VITE_CONTACT_FORM_ENDPOINT is not configured.'
      );
      return;
    }

    setStatus('submitting');
    setServerError('');

    try {
      const response = await fetch(formEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim(),
          subject: values.subject.trim(),
          message: values.message.trim(),
        }),
      });

      if (!response.ok) {
        throw new Error(`Submission failed with status ${response.status}`);
      }

      setStatus('success');
      setValues({ name: '', email: '', subject: '', message: '' });
    } catch {
      setStatus('error');
      setServerError(
        'We could not deliver your message right now. Please try again later or reach out using the official email if listed.'
      );
    }
  };

  const mailtoHref = officialEmail
    ? `mailto:${officialEmail}?subject=${encodeURIComponent(
        values.subject || 'Bible Nova AI Inquiry'
      )}&body=${encodeURIComponent(
        `${values.message}\n\nFrom: ${values.name} (${values.email})`.trim()
      )}`
    : '';

  return (
    <>
      <PageMeta
        title="Contact — Bible Nova AI"
        description="Contact the Bible Nova AI team for questions, feedback, church inquiries, or technical support."
      />

      {/* Header */}
      <section className="relative overflow-hidden py-16 sm:py-24">
        <AmbientParticles />
        <div className="relative mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-wider text-sky-200">
            <Mail className="h-3.5 w-3.5" />
            <span>Connect With Us</span>
          </span>
          <h1 className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            <span className="gradient-text-primary">We&apos;d Love to Hear From You</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Have questions about Bible Nova AI, feedback on Telugu or English reading, or feedback
            for upcoming releases? Reach out below.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="pb-24">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          {/* Contact Form */}
          <div className="glass-panel rounded-[32px] p-7 sm:p-9 lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-white">Send a Message</h2>

            {!isBackendConfigured && (
              <div
                role="status"
                className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-300/30 bg-amber-400/10 p-4 text-xs leading-relaxed text-amber-100"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <div>
                  <p className="font-semibold">Contact backend configuration required</p>
                  <p className="mt-1 text-amber-100/85">
                    Direct web form submission requires{' '}
                    <code className="rounded bg-black/30 px-1 py-0.5 text-amber-200">
                      VITE_CONTACT_FORM_ENDPOINT
                    </code>{' '}
                    to be configured in your deployment environment. Validation is active below,
                    and submissions will not be faked without a real endpoint.
                  </p>
                </div>
              </div>
            )}

            {status === 'success' ? (
              <div className="mt-6 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-300" />
                <h3 className="mt-3 font-display text-lg font-bold text-white">
                  Message Sent Successfully
                </h3>
                <p className="mt-2 text-sm text-slate-300">
                  Thank you for reaching out to Bible Nova AI. Our team has received your inquiry.
                </p>
                <button
                  type="button"
                  onClick={() => setStatus('idle')}
                  className="mt-5 rounded-xl border border-white/15 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/15"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
                    >
                      Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={values.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      placeholder="Your full name"
                      aria-invalid={Boolean(errors.name)}
                      className="w-full rounded-xl border border-white/15 bg-[#080d24]/90 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
                    />
                    {errors.name && <p className="mt-1.5 text-xs text-rose-300">{errors.name}</p>}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
                    >
                      Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={values.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      placeholder="you@example.com"
                      aria-invalid={Boolean(errors.email)}
                      className="w-full rounded-xl border border-white/15 bg-[#080d24]/90 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
                    />
                    {errors.email && (
                      <p className="mt-1.5 text-xs text-rose-300">{errors.email}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
                  >
                    Subject
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={values.subject}
                    onChange={(e) => handleChange('subject', e.target.value)}
                    placeholder="How can we help?"
                    aria-invalid={Boolean(errors.subject)}
                    className="w-full rounded-xl border border-white/15 bg-[#080d24]/90 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
                  />
                  {errors.subject && (
                    <p className="mt-1.5 text-xs text-rose-300">{errors.subject}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={values.message}
                    onChange={(e) => handleChange('message', e.target.value)}
                    placeholder="Share your question, prayerful suggestion, or support request..."
                    aria-invalid={Boolean(errors.message)}
                    className="w-full rounded-xl border border-white/15 bg-[#080d24]/90 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
                  />
                  {errors.message && (
                    <p className="mt-1.5 text-xs text-rose-300">{errors.message}</p>
                  )}
                </div>

                {status === 'error' && serverError && (
                  <p className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">
                    {serverError}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    disabled={status === 'submitting' || !isBackendConfigured}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-7 py-3.5 text-sm font-semibold text-white shadow-lg ring-1 ring-white/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Send className="h-4 w-4 text-amber-200" />
                    <span>{status === 'submitting' ? 'Sending...' : 'Send Message'}</span>
                  </button>

                  {officialEmail && (
                    <a
                      href={mailtoHref}
                      className="inline-flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-5 py-3.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 hover:text-white"
                    >
                      <Mail className="h-4 w-4 text-amber-200" />
                      <span>Send Email</span>
                    </a>
                  )}
                </div>
              </form>
            )}
          </div>

          {/* Official Channels Sidebar */}
          <div className="space-y-6 lg:col-span-5">
            <div className="glass-card rounded-3xl p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/15 text-amber-200 ring-1 ring-amber-300/25">
                <Mail className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-white">Contact Support</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Have questions, technical issues, or feedback? Reach our official support team
                directly by email.
              </p>
              <div className="mt-4 rounded-2xl border border-white/10 bg-[#080d24]/80 px-4 py-3">
                <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Official Support Email
                </span>
                <a
                  href={`mailto:${officialEmail}`}
                  className="mt-1 inline-block break-all text-sm font-semibold text-amber-200 hover:underline sm:text-base"
                >
                  {officialEmail}
                </a>
              </div>
              <a
                href={`mailto:${officialEmail}?subject=${encodeURIComponent('Bible Nova AI Support')}`}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg ring-1 ring-white/20 transition hover:brightness-110"
              >
                <Mail className="h-4 w-4 text-amber-200" />
                <span>Send Email</span>
              </a>
            </div>

            <div className="glass-card rounded-3xl p-7">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/20 text-violet-200 ring-1 ring-violet-400/25">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-white">
                Social &amp; Community Channels
              </h2>
              {siteConfig.socialLinks.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {siteConfig.socialLinks.map((social) => (
                    <a
                      key={social.id}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-amber-300/40 hover:text-white"
                    >
                      <span>{social.label}</span>
                      <ExternalLink className="h-3.5 w-3.5 text-amber-200" />
                    </a>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  Official social media channels can be connected through environment configuration
                  (<code className="rounded bg-white/10 px-1 py-0.5 text-xs text-slate-200">VITE_SOCIAL_*</code>)
                  when public accounts are ready.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
