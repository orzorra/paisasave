'use client';

import Image from 'next/image';
import Link from 'next/link';

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-light-surface dark:bg-dark-surface flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[440px] space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-3 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
        >
          <Image
            src="/paisaflow-icon.svg"
            alt=""
            width={36}
            height={36}
            className="w-9 h-9 shrink-0"
          />
          <span className="font-display font-semibold text-headline-md text-ink dark:text-dark-on-surface tracking-tight">
            Paisa <span className="text-saffron">Save</span>
          </span>
        </Link>

        <div className="bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-6 sm:p-7 shadow-card space-y-6">
          <div>
            <h1 className="font-display font-semibold text-[28px] leading-[1.2] tracking-[-0.02em] text-ink dark:text-dark-on-surface">
              {title}
            </h1>
            <p className="font-body text-[15px] text-secondary-ink dark:text-dark-on-surface-variant mt-1.5">
              {subtitle}
            </p>
          </div>

          {children}
        </div>

        <p className="text-center font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
          <Link
            href="/app"
            className="text-deep-forest dark:text-saffron hover:underline font-medium"
          >
            Continue as guest on this device
          </Link>
        </p>
      </div>
    </div>
  );
}
