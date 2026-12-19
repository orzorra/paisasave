import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Use — Paisa Save',
  description:
    'Plain-language terms of use for Paisa Save personal budget and expense tracker.',
  alternates: {
    canonical: 'https://paisasave.online/terms',
  },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-light-surface text-ink">
      <header className="border-b border-soft-border bg-light-surface">
        <div className="max-w-[800px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
          >
            <Image
              src="/paisaflow-icon.svg"
              alt=""
              width={30}
              height={30}
              className="w-7.5 h-7.5 shrink-0"
            />
            <span className="font-display font-semibold text-[18px] text-deep-forest">
              Paisa <span className="text-[#B9791A]">Save</span>
            </span>
          </Link>
          <Link
            href="/app"
            className="font-label font-semibold text-[14px] text-deep-forest hover:underline"
          >
            Open app
          </Link>
        </div>
      </header>

      <main className="max-w-[800px] mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-3">
          <span className="inline-flex px-3 py-1 rounded-full bg-[#F6E7C8] border border-[rgba(232,163,61,0.35)] font-label font-semibold text-[12px] uppercase tracking-[0.08em] text-[#8F5C10]">
            Draft for review
          </span>
          <h1 className="font-display font-semibold text-[36px] sm:text-[42px] leading-[1.12] tracking-[-0.02em] text-ink">
            Terms of Use
          </h1>
          <p className="font-body text-[16px] text-[#4A5552]">
            Plain-language draft terms for using Paisa Save. Please review
            before publishing.
          </p>
        </div>

        <article className="rounded-lg bg-pure-white border border-soft-border p-6 sm:p-8 shadow-card space-y-6 font-body text-[16px] leading-[1.65] text-ink">
          <section className="space-y-2">
            <h2 className="font-display font-semibold text-[22px]">
              1. Personal budgeting tool
            </h2>
            <p className="text-[#4A5552]">
              Paisa Save is a personal expense tracking and budgeting tool
              provided free of charge for your personal use. It does not provide
              financial, tax, or investment advice.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-semibold text-[22px]">
              2. Your account &amp; data
            </h2>
            <p className="text-[#4A5552]">
              You are responsible for keeping your login credentials secure. You
              own the data you enter and may export or delete it at any time
              from{' '}
              <Link
                href="/app/settings"
                className="text-deep-forest underline font-medium"
              >
                Settings
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-semibold text-[22px]">
              3. Availability
            </h2>
            <p className="text-[#4A5552]">
              Paisa Save is provided &ldquo;as is&rdquo; without warranties of
              uninterrupted availability. We recommend exporting a CSV backup
              periodically if you store important records.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-semibold text-[22px]">
              4. Contact
            </h2>
            <p className="text-[#4A5552]">
              For questions about these terms, reach out to{' '}
              <a
                href="mailto:hello@paisasave.online"
                className="text-deep-forest underline font-medium"
              >
                hello@paisasave.online
              </a>
              .
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
