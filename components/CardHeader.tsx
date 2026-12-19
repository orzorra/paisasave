'use client';

import Link from 'next/link';
import {
  ArrowRight,
  ChartBar,
  Flag,
  Gear,
  Receipt,
  Target,
  Wallet,
} from '@phosphor-icons/react';

export type CardHeaderIcon =
  | 'receipt'
  | 'target'
  | 'flag'
  | 'chart'
  | 'gear'
  | 'wallet';

interface CardHeaderAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface CardHeaderProps {
  icon: CardHeaderIcon;
  eyebrow: string;
  title: string;
  subtitle?: string;
  badge?: string | number;
  alertDot?: boolean;
  action?: CardHeaderAction;
  className?: string;
}

function HeaderIcon({ name }: { name: CardHeaderIcon }) {
  const cls = 'w-5 h-5';
  switch (name) {
    case 'receipt':
      return <Receipt weight="duotone" className={cls} aria-hidden="true" />;
    case 'target':
      return <Target weight="duotone" className={cls} aria-hidden="true" />;
    case 'flag':
      return <Flag weight="duotone" className={cls} aria-hidden="true" />;
    case 'chart':
      return <ChartBar weight="duotone" className={cls} aria-hidden="true" />;
    case 'gear':
      return <Gear weight="duotone" className={cls} aria-hidden="true" />;
    case 'wallet':
    default:
      return <Wallet weight="duotone" className={cls} aria-hidden="true" />;
  }
}

export function CardHeader({
  icon,
  eyebrow,
  title,
  subtitle,
  badge,
  alertDot = false,
  action,
  className = '',
}: CardHeaderProps) {
  return (
    <div
      className={`bg-gradient-to-b from-[rgba(15,61,62,0.03)] to-transparent dark:from-[rgba(232,163,61,0.04)] dark:to-transparent ${className}`}
    >
      <div className="flex items-start justify-between gap-3 pb-4">
        <div className="flex items-start gap-3.5 min-w-0">
          {/* 40px rounded-square icon tile */}
          <span className="w-10 h-10 rounded-[12px] bg-[#F6E7C8] dark:bg-[rgba(232,163,61,0.16)] border border-[rgba(232,163,61,0.35)] text-deep-forest dark:text-saffron inline-flex items-center justify-center shrink-0 transition-colors duration-150 ease-out group-hover/card:bg-[#F3DFB8] dark:group-hover/card:bg-[rgba(232,163,61,0.22)] motion-reduce:transition-none">
            <HeaderIcon name={icon} />
          </span>

          {/* Stacked text block */}
          <div className="min-w-0">
            <p className="font-body font-semibold text-[11px] leading-[1.2] tracking-[0.12em] uppercase text-[#B9791A] dark:text-saffron">
              {eyebrow}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <h2 className="font-display font-semibold text-[22px] leading-[1.25] tracking-[-0.01em] text-[#14201F] dark:text-[#F2EFE9] truncate">
                {title}
              </h2>
              {badge !== undefined && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-soft-border dark:border-dark-outline-variant font-body font-semibold text-[12px] leading-none text-ink dark:text-dark-on-surface tabular-nums shrink-0">
                  {badge}
                </span>
              )}
              {alertDot && (
                <span
                  className="w-2 h-2 rounded-full bg-overspend shrink-0"
                  title="Over budget"
                  aria-label="Over budget"
                />
              )}
            </div>
            {subtitle && (
              <p className="font-body font-normal text-[14px] leading-[1.4] text-[#5B6663] dark:text-dark-on-surface-variant truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Right pill action */}
        {action &&
          (action.href ? (
            <Link
              href={action.href}
              className="group/action shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-soft-border dark:border-dark-outline-variant bg-pure-white dark:bg-dark-surface-container-high font-body font-semibold text-[13px] leading-none text-ink dark:text-dark-on-surface hover:bg-[#FAF7F0] hover:border-[#CFC6B4] dark:hover:border-saffron active:scale-[0.98] transition-[background-color,border-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
            >
              <span>{action.label}</span>
              <ArrowRight
                weight="bold"
                className="w-3.5 h-3.5 transition-transform duration-150 ease-out group-hover/action:translate-x-[2px] motion-reduce:group-hover/action:translate-x-0"
                aria-hidden="true"
              />
            </Link>
          ) : (
            <button
              type="button"
              onClick={action.onClick}
              className="group/action shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-soft-border dark:border-dark-outline-variant bg-pure-white dark:bg-dark-surface-container-high font-body font-semibold text-[13px] leading-none text-ink dark:text-dark-on-surface hover:bg-[#FAF7F0] hover:border-[#CFC6B4] dark:hover:border-saffron active:scale-[0.98] transition-[background-color,border-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
            >
              <span>{action.label}</span>
              <ArrowRight
                weight="bold"
                className="w-3.5 h-3.5 transition-transform duration-150 ease-out group-hover/action:translate-x-[2px] motion-reduce:group-hover/action:translate-x-0"
                aria-hidden="true"
              />
            </button>
          ))}
      </div>

      {/* 1px divider with 28px saffron segment on left */}
      <div className="flex items-center" aria-hidden="true">
        <span className="w-7 h-px bg-saffron shrink-0" />
        <span className="flex-1 h-px bg-[#EFE9DD] dark:bg-dark-outline-variant" />
      </div>
    </div>
  );
}
