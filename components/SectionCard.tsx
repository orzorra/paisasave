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

export type SectionCardTheme = 'entries' | 'budgets' | 'goal' | 'insights';
export type SectionCardIcon =
  | 'receipt'
  | 'target'
  | 'flag'
  | 'chart'
  | 'gear'
  | 'wallet';

interface SectionCardAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

interface SectionCardProps {
  theme: SectionCardTheme;
  icon: SectionCardIcon;
  eyebrow: string;
  title: string;
  subtitle?: string;
  badge?: string | number;
  alertDot?: boolean;
  action?: SectionCardAction;
  className?: string;
  children: React.ReactNode;
}

const THEME_STYLES: Record<
  SectionCardTheme,
  { card: string; tile: string }
> = {
  entries: {
    card: 'bg-[linear-gradient(180deg,#EAF3EC,#F4F8F3)] border-[#D5E6D9] dark:bg-[linear-gradient(180deg,rgba(15,61,62,0.22),rgba(15,61,62,0.12))] dark:border-[#243B3A]',
    tile: 'bg-[#CFE5D6] text-deep-forest dark:bg-[rgba(31,138,91,0.22)] dark:text-[#CCF9FA]',
  },
  budgets: {
    card: 'bg-[linear-gradient(180deg,#FFF4DB,#FFF9EC)] border-[#F2E2B8] dark:bg-[linear-gradient(180deg,rgba(232,163,61,0.16),rgba(232,163,61,0.08))] dark:border-[#3A3526]',
    tile: 'bg-[#F7D98A] text-deep-forest dark:bg-[rgba(232,163,61,0.22)] dark:text-saffron',
  },
  goal: {
    card: 'bg-[#FFF8E1] border-[#F0DEA6] dark:bg-[rgba(232,163,61,0.13)] dark:border-[#3A3526]',
    tile: 'bg-[#F6D27A] text-deep-forest dark:bg-[rgba(232,163,61,0.22)] dark:text-saffron',
  },
  insights: {
    card: 'bg-[#EBF1F0] border-[#D3E0DD] dark:bg-[rgba(15,61,62,0.18)] dark:border-[#283635]',
    tile: 'bg-[#D3E0DD] text-deep-forest dark:bg-[rgba(28,79,80,0.5)] dark:text-[#CCF9FA]',
  },
};

function TileIcon({ name }: { name: SectionCardIcon }) {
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

export function SectionCard({
  theme,
  icon,
  eyebrow,
  title,
  subtitle,
  badge,
  alertDot = false,
  action,
  className = '',
  children,
}: SectionCardProps) {
  const styles = THEME_STYLES[theme];

  return (
    <article
      className={`group/card rounded-[24px] border p-4 shadow-card flex flex-col gap-3 transition-shadow duration-200 hover:shadow-card-hover ${styles.card} ${className}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className={`w-11 h-11 rounded-[14px] inline-flex items-center justify-center shrink-0 transition-transform duration-200 ease-out group-hover/card:-translate-y-0.5 motion-reduce:transform-none ${styles.tile}`}
          >
            <TileIcon name={icon} />
          </span>

          <div className="min-w-0">
            <p className="font-body font-semibold text-[11px] leading-[1.2] tracking-[0.12em] uppercase text-[#8A570E] dark:text-saffron">
              {eyebrow}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <h2 className="font-display font-semibold text-[21px] leading-[1.2] tracking-[-0.01em] text-ink dark:text-dark-on-surface">
                {title}
              </h2>
              {badge !== undefined && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-pure-white/80 dark:bg-dark-surface-container border border-ink/10 dark:border-dark-outline-variant font-body font-semibold text-[12px] leading-none text-ink dark:text-dark-on-surface tabular-nums shrink-0">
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
              <p className="font-body font-normal text-[14px] leading-[1.4] text-[#3F4A47] dark:text-dark-on-surface-variant mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {action &&
          (action.href ? (
            <Link
              href={action.href}
              className="group/action shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full bg-pure-white/90 dark:bg-dark-surface-container border border-ink/12 dark:border-dark-outline-variant font-body font-semibold text-[13px] leading-none text-ink dark:text-dark-on-surface hover:bg-pure-white active:translate-y-[2px] motion-reduce:active:translate-y-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
            >
              <span>{action.label}</span>
              <ArrowRight
                weight="bold"
                className="w-3.5 h-3.5 transition-transform duration-150 group-hover/action:translate-x-[2px] motion-reduce:transform-none"
                aria-hidden="true"
              />
            </Link>
          ) : (
            <button
              type="button"
              onClick={action.onClick}
              className="group/action shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 min-h-[36px] px-3.5 py-1.5 rounded-full bg-pure-white/90 dark:bg-dark-surface-container border border-ink/12 dark:border-dark-outline-variant font-body font-semibold text-[13px] leading-none text-ink dark:text-dark-on-surface hover:bg-pure-white active:translate-y-[2px] motion-reduce:active:translate-y-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
            >
              <span>{action.label}</span>
              <ArrowRight
                weight="bold"
                className="w-3.5 h-3.5 transition-transform duration-150 group-hover/action:translate-x-[2px] motion-reduce:transform-none"
                aria-hidden="true"
              />
            </button>
          ))}
      </header>

      <div className="flex-1 flex flex-col">{children}</div>
    </article>
  );
}
