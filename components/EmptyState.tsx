'use client';

import Link from 'next/link';
import { ChartBar, Plus, Receipt, Wallet } from '@phosphor-icons/react';

export type EmptyStateIcon = 'receipt' | 'wallet' | 'chart';

interface EmptyStateProps {
  icon: EmptyStateIcon;
  title: string;
  description: React.ReactNode;
  compact?: boolean;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
}

export function EmptyState({
  icon,
  title,
  description,
  compact = false,
  action,
}: EmptyStateProps) {
  return (
    <div
      className={`empty-state-panel w-full h-full bg-[#FBF9F4] dark:bg-dark-surface-container-low border border-[#E8E2D6] dark:border-dark-outline-variant rounded-[20px] ${
        compact ? 'p-5' : 'p-8'
      } flex flex-col items-center justify-center text-center transition-all duration-200 ease-out hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 motion-reduce:transition-none`}
    >
      <span
        className={`${
          compact ? 'w-12 h-12 mb-3' : 'w-14 h-14 mb-4'
        } rounded-full bg-[#F6E7C8] dark:bg-dark-primary-container text-deep-forest dark:text-saffron inline-flex items-center justify-center shrink-0`}
      >
        {icon === 'wallet' ? (
          <Wallet weight="duotone" className="w-7 h-7" aria-hidden="true" />
        ) : icon === 'chart' ? (
          <ChartBar weight="duotone" className="w-7 h-7" aria-hidden="true" />
        ) : (
          <Receipt weight="duotone" className="w-7 h-7" aria-hidden="true" />
        )}
      </span>

      <h3 className="font-headline font-semibold text-[18px] leading-[1.35] text-ink dark:text-dark-on-surface">
        {title}
      </h3>

      <p className="font-body font-normal text-[15px] leading-[1.5] text-[#4A5552] dark:text-dark-on-surface-variant max-w-[320px] mt-1.5">
        {description}
      </p>

      {action && (
        <div className={compact ? 'mt-3.5' : 'mt-5'}>
          {action.href ? (
            <Link
              href={action.href}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
            >
              <Plus weight="bold" className="w-4 h-4" aria-hidden="true" />
              <span>{action.label}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={action.onClick}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
            >
              <Plus weight="bold" className="w-4 h-4" aria-hidden="true" />
              <span>{action.label}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
