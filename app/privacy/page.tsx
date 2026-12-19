import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy — Paisa Save',
  description:
    'Plain-language privacy policy for Paisa Save: what data is stored, how it is protected, and how to delete your account.',
  alternates: {
    canonical: 'https://paisasave.online/privacy',
  },
};

export default function PrivacyPage() {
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
            Privacy Policy
          </h1>
          <p className="font-body text-[16px] text-[#4A5552]">
            This draft explains in plain language how Paisa Save handles your
            information. Please review and customise before publishing.
          </p>
        </div>

        <article className="rounded-lg bg-pure-white border border-soft-border p-6 sm:p-8 shadow-card space-y-6 font-body text-[16px] leading-[1.65] text-ink">
          <section className="space-y-2">
            <h2 className="font-display font-semibold text-[22px]">
              1. Guest mode stays on your device
            </h2>
            <p className="text-[#4A5552]">
              If you use Paisa Save as a guest without creating an account, your
              entries, budgets, monthly plans, and goals are stored only in your
              browser&apos;s local storage on your device.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-semibold text-[22px]">
              2. What data is stored when you create an account
            </h2>
            <p className="text-[#4A5552]">
              When you sign up for cloud backup, we store your email address and
              the financial data you enter: transactions, categories, monthly
              plans, budgets, savings goals, goal contributions, and app display
              preferences.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-semibold text-[22px]">
              3. Kept private to your account
            </h2>
            <p className="text-[#4A5552]">
              Your cloud data is stored in Supabase and protected by Row Level
              Security so only your authenticated account can read or modify your
              records. We do not sell, rent, or trade your personal or financial
              data, and we do not run third-party advertising trackers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-semibold text-[22px]">
              4. Exporting and deleting your data
            </h2>
            <p className="text-[#4A5552]">
              You can export your transactions to CSV at any time from{' '}
              <Link
                href="/app/settings"
                className="text-deep-forest underline font-medium"
              >
                Settings
              </Link>
              . To permanently delete your account and all synced cloud data,
              open Settings → Account → Delete account.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display font-semibold text-[22px]">
              5. Contact
            </h2>
            <p className="text-[#4A5552]">
              Questions about this policy can be sent to{' '}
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
