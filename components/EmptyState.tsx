'use client';

import Link from 'next/link';
import { Plus } from '@phosphor-icons/react';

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

function FlatCoinSvg() {
  return (
    <svg
      className="h-24 w-auto"
      viewBox="0 0 120 96"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="52" cy="54" r="30" fill="#CFE5D6" />
      <circle cx="64" cy="46" r="30" fill="#E8A33D" />
      <circle cx="64" cy="46" r="20" fill="#F6E7C8" />
      <rect x="61" y="34" width="6" height="24" rx="3" fill="#0F3D3E" />
      <rect x="52" y="43" width="24" height="6" rx="3" fill="#0F3D3E" />
    </svg>
  );
}

function FlatPiggySvg() {
  return (
    <svg
      className="h-24 w-auto"
      viewBox="0 0 128 96"
      fill="none"
      aria-hidden="true"
    >
      <rect x="26" y="30" width="72" height="44" rx="22" fill="#0F3D3E" />
      <rect x="92" y="44" width="12" height="16" rx="6" fill="#0F3D3E" />
      <rect x="40" y="68" width="12" height="14" rx="5" fill="#0F3D3E" />
      <rect x="74" y="68" width="12" height="14" rx="5" fill="#0F3D3E" />
      <circle cx="44" cy="24" r="10" fill="#0F3D3E" />
      <rect x="52" y="34" width="20" height="5" rx="2.5" fill="#E8A33D" />
      <circle cx="62" cy="20" r="11" fill="#E8A33D" />
      <circle cx="84" cy="46" r="3.5" fill="#F7F4EE" />
    </svg>
  );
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
      className={`w-full h-full bg-pure-white/75 dark:bg-dark-surface-container-low border border-ink/10 dark:border-dark-outline-variant rounded-[18px] ${
        compact ? 'p-5' : 'p-6 sm:p-8'
      } flex flex-col items-center justify-center text-center`}
    >
      <div className={compact ? 'mb-2.5' : 'mb-3.5'}>
        {icon === 'wallet' ? <FlatPiggySvg /> : <FlatCoinSvg />}
      </div>

      <h3 className="font-display font-semibold text-[18px] leading-[1.3] text-ink dark:text-dark-on-surface">
        {title}
      </h3>

      <p className="font-body font-normal text-[15px] leading-[1.5] text-[#3F4A47] dark:text-dark-on-surface-variant max-w-[320px] mt-1">
        {description}
      </p>

      {action && (
        <div className={compact ? 'mt-3.5' : 'mt-5'}>
          {action.href ? (
            <Link
              href={action.href}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-full bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover active:translate-y-[2px] motion-reduce:active:translate-y-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
            >
              <Plus weight="bold" className="w-4 h-4" aria-hidden="true" />
              <span>{action.label}</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={action.onClick}
              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-full bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover active:translate-y-[2px] motion-reduce:active:translate-y-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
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
