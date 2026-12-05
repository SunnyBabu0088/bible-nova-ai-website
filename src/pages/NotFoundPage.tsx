import { Link } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import { PageMeta } from '../components/common/PageMeta';

export function NotFoundPage() {
  return (
    <>
      <PageMeta
        title="Page Not Found — Bible Nova AI"
        description="The requested page could not be found on Bible Nova AI."
      />
      <section className="flex min-h-[65vh] items-center justify-center px-4 py-20">
        <div className="glass-panel max-w-lg rounded-[32px] p-8 text-center sm:p-12">
          <span className="text-xs font-semibold uppercase tracking-widest text-amber-300">
            404 &bull; Page Not Found
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
            This Page Isn&apos;t Here
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            The link you followed may have moved or does not exist. Return to the homepage or visit
            our Download Center.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-3 text-sm font-semibold text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Home</span>
            </Link>
            <Link
              to="/download"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-semibold text-slate-200 hover:bg-white/10"
            >
              <Download className="h-4 w-4 text-amber-200" />
              <span>Download Page</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
