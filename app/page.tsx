import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowCircleDown,
  ArrowCircleUp,
  Coffee,
  DeviceMobile,
  GasPump,
} from '@phosphor-icons/react/dist/ssr';
import { LandingHeroCta, LandingTopCta } from '@/components/LandingCta';

export const metadata: Metadata = {
  title: 'Paisa Save: Plan your budget, track expenses, reach your goals',
  description:
    'Set a calm monthly budget, track every rupee in seconds, and reach your savings goals with Paisa Save.',
  alternates: {
    canonical: 'https://paisasave.online',
  },
  openGraph: {
    title: 'Paisa Save: Plan your budget, track expenses, reach your goals',
    description:
      'Set a calm monthly budget, track every rupee in seconds, and reach your savings goals with Paisa Save.',
    url: 'https://paisasave.online',
    siteName: 'Paisa Save',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Paisa Save: Plan your budget, track expenses, reach your goals',
    description:
      'Set a calm monthly budget, track every rupee in seconds, and reach your savings goals with Paisa Save.',
  },
};

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-light-surface text-ink flex flex-col justify-between">
      {/* Top Bar */}
      <header className="border-b border-soft-border bg-light-surface/90 backdrop-blur-md">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-md px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
          >
            <Image
              src="/paisaflow-icon.svg"
              alt=""
              width={32}
              height={32}
              className="w-8 h-8 shrink-0"
              priority
            />
            <span className="font-display font-semibold text-[20px] text-deep-forest tracking-tight">
              Paisa <span className="text-[#B9791A]">Save</span>
            </span>
          </Link>

          <LandingTopCta />
        </div>
      </header>

      {/* Single-Viewport Hero */}
      <main className="flex-1 flex items-center">
        <section className="w-full max-w-[1120px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5 animate-fade-up">
              <p className="font-label font-semibold text-[12px] uppercase tracking-[0.12em] text-[#B9791A]">
                Daily money tracker · Built for India
              </p>

              <h1 className="font-display font-semibold text-[36px] sm:text-[46px] lg:text-[52px] leading-[1.08] tracking-[-0.02em] text-ink">
                Plan your month. Save for what matters.
              </h1>

              <p className="font-body text-[17px] sm:text-[19px] leading-[1.55] text-[#4A5552] max-w-[500px]">
                Set a budget, track every rupee in seconds, and reach your
                goals, like that new iPhone.
              </p>

              <LandingHeroCta />

              {/* Compact 3-point editorial strip */}
              <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-5 border-t border-soft-border">
                <div className="space-y-1">
                  <span className="block w-5 h-0.5 bg-saffron rounded-full" aria-hidden="true" />
                  <p className="font-title text-[14px] text-ink pt-1">
                    Monthly waterfall
                  </p>
                  <p className="font-body text-[13px] text-[#4A5552]">
                    Savings first, then daily limits.
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="block w-5 h-0.5 bg-saffron rounded-full" aria-hidden="true" />
                  <p className="font-title text-[14px] text-ink pt-1">
                    5-second quick add
                  </p>
                  <p className="font-body text-[13px] text-[#4A5552]">
                    Type petrol 500, press Enter.
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="block w-5 h-0.5 bg-saffron rounded-full" aria-hidden="true" />
                  <p className="font-title text-[14px] text-ink pt-1">
                    Private by default
                  </p>
                  <p className="font-body text-[13px] text-[#4A5552]">
                    Use as guest or back up safely.
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Compact Today Screen Preview */}
            <div className="lg:col-span-6">
              <div
                aria-label="Preview of the Paisa Save Today dashboard"
                className="animate-float-gentle rounded-[24px] bg-pure-white border border-soft-border p-4 sm:p-5 shadow-[0_12px_36px_-8px_rgba(15,61,62,0.14),0_2px_8px_rgba(15,61,62,0.06)] space-y-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch">
                  <div className="sm:col-span-7 rounded-lg bg-[#FBF9F4] border border-soft-border p-4 flex items-center gap-4">
                    <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
                      <svg
                        className="w-20 h-20 -rotate-90"
                        viewBox="0 0 120 120"
                        aria-hidden="true"
                      >
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          stroke="#E8E2D6"
                          strokeWidth="11"
                        />
                        <circle
                          cx="60"
                          cy="60"
                          r="50"
                          fill="none"
                          stroke="#1F8A5B"
                          strokeWidth="11"
                          strokeLinecap="round"
                          strokeDasharray="314.16"
                          strokeDashoffset="144.5"
                        />
                      </svg>
                      <span className="absolute font-headline font-semibold text-[15px] text-ink tabular-nums">
                        54%
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="font-label text-[13px] text-[#4A5552]">
                        Left to spend today
                      </p>
                      <p className="font-display font-semibold text-[28px] leading-[1.15] text-ink tabular-nums">
                        ₹1,350
                      </p>
                      <p className="font-label text-[12px] text-[#4A5552] tabular-nums">
                        of ₹2,500 daily limit
                      </p>
                    </div>
                  </div>

                  <div className="sm:col-span-5 grid grid-cols-2 sm:grid-cols-1 gap-3">
                    <div className="rounded-lg bg-[#FBF9F4] border border-soft-border px-3.5 py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-label text-[12px] text-[#4A5552]">
                          Spent today
                        </p>
                        <p className="font-display font-semibold text-[20px] text-ink tabular-nums">
                          ₹1,150
                        </p>
                      </div>
                      <ArrowCircleDown
                        weight="duotone"
                        className="w-5 h-5 text-deep-forest shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="rounded-lg bg-[#FBF9F4] border border-soft-border px-3.5 py-2.5 flex items-center justify-between">
                      <div>
                        <p className="font-label text-[12px] text-[#4A5552]">
                          Earned today
                        </p>
                        <p className="font-display font-semibold text-[20px] text-on-income-soft tabular-nums">
                          ₹4,200
                        </p>
                      </div>
                      <ArrowCircleUp
                        weight="duotone"
                        className="w-5 h-5 text-income shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-soft-border divide-y divide-soft-border bg-pure-white">
                  <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-md bg-light-surface-container-low text-deep-forest inline-flex items-center justify-center shrink-0">
                        <GasPump
                          weight="duotone"
                          className="w-4 h-4"
                          aria-hidden="true"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-[14px] text-ink truncate">
                          IndianOil highway refill
                        </p>
                        <p className="font-label text-[12px] text-[#4A5552]">
                          Petrol · 01:05 PM
                        </p>
                      </div>
                    </div>
                    <span className="font-display font-semibold text-[16px] text-ink tabular-nums shrink-0">
                      -₹500
                    </span>
                  </div>

                  <div className="px-4 py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-md bg-light-surface-container-low text-deep-forest inline-flex items-center justify-center shrink-0">
                        <Coffee
                          weight="duotone"
                          className="w-4 h-4"
                          aria-hidden="true"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-[14px] text-ink truncate">
                          Filter coffee &amp; masala dosa
                        </p>
                        <p className="font-label text-[12px] text-[#4A5552]">
                          Food · 09:15 AM
                        </p>
                      </div>
                    </div>
                    <span className="font-display font-semibold text-[16px] text-ink tabular-nums shrink-0">
                      -₹210
                    </span>
                  </div>
                </div>

                <div className="rounded-lg bg-[#FBF9F4] border border-soft-border p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 font-title text-[14px] text-ink">
                      <DeviceMobile
                        weight="duotone"
                        className="w-4 h-4 text-deep-forest"
                        aria-hidden="true"
                      />
                      iPhone 17
                    </span>
                    <span className="font-label text-[13px] text-[#4A5552] tabular-nums">
                      ₹18,400 / ₹80,000
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                    <div className="h-full w-[23%] rounded-full bg-gradient-to-r from-deep-forest to-income" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Compact Footer */}
      <footer className="border-t border-soft-border bg-light-surface py-4">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 font-label text-[13px] text-[#4A5552]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link
              href="/privacy"
              className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron rounded-sm"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron rounded-sm"
            >
              Terms
            </Link>
          </div>
          <span>Made in Kochi, Kerala.</span>
        </div>
      </footer>
    </div>
  );
}
