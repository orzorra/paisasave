import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowCircleDown,
  ArrowCircleUp,
  Coffee,
  DeviceMobile,
  GasPump,
  InstagramLogo,
} from '@phosphor-icons/react/dist/ssr';
import {
  LandingBandCta,
  LandingHeroCta,
  LandingTopCta,
} from '@/components/LandingCta';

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
    <div className="min-h-screen bg-light-surface text-ink flex flex-col overflow-x-clip">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-soft-border bg-light-surface/90 backdrop-blur-md">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-md px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron shrink-0"
          >
            <Image
              src="/paisaflow-icon.svg"
              alt=""
              width={32}
              height={32}
              className="w-8 h-8 shrink-0"
              priority
            />
            <span className="font-display font-semibold text-[19px] sm:text-[20px] text-deep-forest tracking-tight">
              Paisa <span className="text-[#8A570E]">Save</span>
            </span>
          </Link>

          <LandingTopCta />
        </div>
      </header>

      <main className="flex-1">
        {/* Section 1: Hero (Ivory) */}
        <section className="bg-light-surface pt-5 pb-12 sm:pt-10 lg:py-[72px]">
          <div className="max-w-[1120px] mx-auto px-5 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-4 sm:space-y-5 animate-fade-up">
                <p className="font-label font-semibold text-[11.5px] sm:text-[12px] uppercase tracking-[0.12em] text-[#8A570E]">
                  Daily money tracker · Built for India
                </p>

                <h1 className="font-display font-semibold text-[36px] sm:text-[46px] lg:text-[54px] leading-[1.08] tracking-[-0.02em] text-ink">
                  Plan your month. Save for what matters.
                </h1>

                <p className="font-body text-[17px] leading-[1.6] text-[#3F4A47] max-w-[500px]">
                  Set a budget, track every rupee in seconds, and reach your
                  goals, like that new iPhone.
                </p>

                <LandingHeroCta />
              </div>

              {/* Right: Deep Forest Panel + Saffron Glow + Preview Card + Floating Chips */}
              <div className="lg:col-span-6">
                <div className="relative rounded-[32px] bg-deep-forest p-4 sm:p-7 shadow-[0_20px_48px_-12px_rgba(15,61,62,0.28)]">
                  {/* Soft saffron radial glow (~10% opacity) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[32px] bg-[radial-gradient(circle_at_50%_45%,rgba(232,163,61,0.12),transparent_70%)]"
                  />

                  {/* Floating Chip 1 (Green) */}
                  <div
                    className="hidden min-[360px]:inline-flex items-center gap-1.5 absolute -top-3 left-4 sm:-left-3 z-20 px-3 py-1.5 rounded-full bg-income-soft text-on-income-soft border border-income/25 shadow-md font-label font-semibold text-[12px] animate-float-gentle"
                  >
                    <span className="w-2 h-2 rounded-full bg-income shrink-0" aria-hidden="true" />
                    <span>Saved ₹250 toward iPhone 17</span>
                  </div>

                  {/* Floating Chip 2 (Saffron) */}
                  <div
                    style={{ animationDelay: '1.5s' }}
                    className="hidden min-[360px]:inline-flex items-center gap-1.5 absolute -bottom-3 right-4 sm:-right-3 z-20 px-3 py-1.5 rounded-full bg-saffron-soft text-on-saffron border border-saffron/40 shadow-md font-label font-semibold text-[12px] animate-float-gentle"
                  >
                    <span className="w-2 h-2 rounded-full bg-saffron shrink-0" aria-hidden="true" />
                    <span>petrol 500 added</span>
                  </div>

                  {/* Preview Card */}
                  <div
                    aria-label="Preview of the Paisa Save Today dashboard"
                    className="relative z-10 rounded-[24px] bg-pure-white border border-soft-border p-4 sm:p-5 shadow-[0_14px_34px_-8px_rgba(8,14,13,0.4)] space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-stretch">
                      <div className="sm:col-span-7 rounded-[18px] bg-[#FBF9F4] border border-soft-border p-3.5 flex items-center gap-3.5">
                        <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0 flex items-center justify-center">
                          <svg
                            className="w-full h-full -rotate-90"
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
                          <span className="absolute font-headline font-semibold text-[14px] sm:text-[15px] text-ink tabular-nums">
                            54%
                          </span>
                        </div>
                        <div className="min-w-0">
                          <p className="font-label text-[12.5px] text-[#3F4A47]">
                            Left to spend today
                          </p>
                          <p className="font-display font-semibold text-[26px] sm:text-[28px] leading-[1.15] text-ink tabular-nums">
                            ₹1,350
                          </p>
                          <p className="font-label text-[12px] text-[#3F4A47] tabular-nums">
                            of ₹2,500 daily limit
                          </p>
                        </div>
                      </div>

                      <div className="sm:col-span-5 grid grid-cols-2 sm:grid-cols-1 gap-2.5">
                        <div className="rounded-[16px] bg-[#FBF9F4] border border-soft-border px-3 py-2.5 flex items-center justify-between">
                          <div>
                            <p className="font-label text-[12px] text-[#3F4A47]">
                              Spent today
                            </p>
                            <p className="font-display font-semibold text-[19px] text-ink tabular-nums">
                              ₹1,150
                            </p>
                          </div>
                          <ArrowCircleDown
                            weight="duotone"
                            className="w-5 h-5 text-overspend shrink-0"
                            aria-hidden="true"
                          />
                        </div>
                        <div className="rounded-[16px] bg-[#FBF9F4] border border-soft-border px-3 py-2.5 flex items-center justify-between">
                          <div>
                            <p className="font-label text-[12px] text-[#3F4A47]">
                              Earned today
                            </p>
                            <p className="font-display font-semibold text-[19px] text-on-income-soft tabular-nums">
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

                    <div className="hidden sm:block rounded-[16px] border border-soft-border divide-y divide-soft-border bg-pure-white">
                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-full bg-light-surface-container-low text-deep-forest inline-flex items-center justify-center shrink-0">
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
                            <p className="font-label text-[12px] text-[#3F4A47]">
                              Petrol · 01:05 PM
                            </p>
                          </div>
                        </div>
                        <span className="font-display font-semibold text-[15px] text-overspend tabular-nums shrink-0">
                          -₹500
                        </span>
                      </div>

                      <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-full bg-light-surface-container-low text-deep-forest inline-flex items-center justify-center shrink-0">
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
                            <p className="font-label text-[12px] text-[#3F4A47]">
                              Food · 09:15 AM
                            </p>
                          </div>
                        </div>
                        <span className="font-display font-semibold text-[15px] text-overspend tabular-nums shrink-0">
                          -₹210
                        </span>
                      </div>
                    </div>

                    <div className="rounded-[16px] bg-[#FFF8E1] border border-[#F0DEA6] p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 font-title text-[14px] text-ink">
                          <DeviceMobile
                            weight="duotone"
                            className="w-4 h-4 text-deep-forest"
                            aria-hidden="true"
                          />
                          iPhone 17
                        </span>
                        <span className="font-label text-[13px] text-[#3F4A47] tabular-nums">
                          ₹18,400 / ₹80,000
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-pure-white overflow-hidden">
                        <div className="h-full w-[23%] rounded-full bg-income" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Trust Strip Pills */}
        <section
          aria-label="Why Paisa Save"
          className="bg-light-surface pb-10 lg:pb-12"
        >
          <div className="max-w-[1120px] mx-auto px-5 sm:px-6">
            <div className="flex flex-wrap justify-center items-center gap-2.5 sm:gap-4">
              <div
                style={{ animationDelay: '0ms' }}
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full bg-pure-white border border-soft-border shadow-card animate-fade-up"
              >
                <svg
                  className="w-5 h-5 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="3.5"
                    y="5"
                    width="17"
                    height="15.5"
                    rx="3"
                    stroke="#0F3D3E"
                    strokeWidth="1.7"
                  />
                  <path
                    d="M3.5 9.5h17M8 3.5v3M16 3.5v3"
                    stroke="#0F3D3E"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  <path
                    d="M8.5 14.5l2.2 2.2 4.8-4.5"
                    stroke="#E8A33D"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="font-body font-semibold text-[13px] sm:text-[15px] text-ink whitespace-nowrap">
                  Plan your month
                </span>
              </div>

              <div
                style={{ animationDelay: '40ms' }}
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full bg-pure-white border border-soft-border shadow-card animate-fade-up"
              >
                <svg
                  className="w-5 h-5 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="8.5"
                    stroke="#0F3D3E"
                    strokeWidth="1.7"
                  />
                  <path
                    d="M12 7.5V12l3 2"
                    stroke="#E8A33D"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M9.5 3.5h5"
                    stroke="#0F3D3E"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="font-body font-semibold text-[13px] sm:text-[15px] text-ink whitespace-nowrap">
                  Track in 5 seconds
                </span>
              </div>

              <div
                style={{ animationDelay: '80ms' }}
                className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-full bg-pure-white border border-soft-border shadow-card animate-fade-up"
              >
                <svg
                  className="w-5 h-5 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="5"
                    y="10.5"
                    width="14"
                    height="10"
                    rx="2.5"
                    stroke="#0F3D3E"
                    strokeWidth="1.7"
                  />
                  <path
                    d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3"
                    stroke="#0F3D3E"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  <circle cx="12" cy="15.5" r="1.5" fill="#E8A33D" />
                </svg>
                <span className="font-body font-semibold text-[13px] sm:text-[15px] text-ink whitespace-nowrap">
                  Private &amp; free
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Final CTA Band (Deep Forest Green) */}
        <section className="bg-deep-forest text-light-on-primary py-12 lg:py-[72px]">
          <div className="max-w-[1120px] mx-auto px-5 sm:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <h2 className="font-display font-semibold text-[32px] sm:text-[40px] leading-[1.12] tracking-[-0.02em]">
                Start planning today.
              </h2>
              <p className="font-body text-[17px] leading-[1.6] text-light-on-primary/85 max-w-[480px]">
                Try Paisa Save right away as a guest, or sign in to keep your
                budget synced.
              </p>
            </div>
            <LandingBandCta />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#EFEAE0] border-t border-[#E3DCCB] py-10">
        <div className="max-w-[1120px] mx-auto px-5 sm:px-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-center md:text-left md:items-center">
          {/* Left: Logo + Tagline */}
          <div className="flex flex-col items-center md:items-start space-y-1.5">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 min-h-[44px] rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
            >
              <Image
                src="/paisaflow-icon.svg"
                alt=""
                width={28}
                height={28}
                className="w-7 h-7 shrink-0"
              />
              <span className="font-display font-semibold text-[19px] text-deep-forest tracking-tight">
                Paisa <span className="text-[#8A570E]">Save</span>
              </span>
            </Link>
            <p className="font-body text-[14px] text-[#3F4A47]">
              Plan your month. Save for what matters.
            </p>
          </div>

          {/* Center: Privacy & Terms */}
          <nav
            aria-label="Footer navigation"
            className="flex items-center justify-center gap-4 font-label font-medium text-[14px] text-[#3F4A47]"
          >
            <Link
              href="/privacy"
              className="min-h-[44px] inline-flex items-center px-2 hover:text-ink hover:underline transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron rounded-sm"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="min-h-[44px] inline-flex items-center px-2 hover:text-ink hover:underline transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron rounded-sm"
            >
              Terms
            </Link>
          </nav>

          {/* Right: Credit Block */}
          <div className="flex flex-col items-center md:text-right md:items-end space-y-0.5">
            <div className="flex flex-wrap items-center justify-center md:justify-end gap-x-1.5 font-body font-medium text-[14px] text-ink">
              <span>Built by Ajin</span>
              <span aria-hidden="true" className="text-[#3F4A47]">
                ·
              </span>
              <a
                href="https://instagram.com/coffee.with.ajin"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ajin on Instagram (opens in a new tab)"
                className="group/ig min-h-[44px] inline-flex items-center gap-1.5 px-1 text-ink hover:text-[#B9791A] hover:underline transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron rounded-sm"
              >
                <InstagramLogo
                  weight="duotone"
                  className="w-4 h-4 shrink-0 transition-transform duration-200 ease-out group-hover/ig:-translate-y-[1px] motion-reduce:transform-none"
                  aria-hidden="true"
                />
                <span>@coffee.with.ajin</span>
              </a>
            </div>
            <p className="font-body text-[13px] text-[#3F4A47]">
              Made in Kochi, Kerala. · © 2026 Paisa Save
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
