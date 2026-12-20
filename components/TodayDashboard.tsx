'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowCircleDown,
  ArrowCircleUp,
  CalendarBlank,
  PencilSimple,
  Trash,
} from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import {
  calculateBudgetProgress,
  calculateDailyOverview,
} from '@/lib/calculations/budget';
import {
  getAutoIncomeForMonthPaise,
  getMonthKey,
  getPlanDailyLimitsTotalPaise,
} from '@/lib/calculations/plan';
import {
  allocateGoalsProgress,
  getEffectiveSpendingLimits,
} from '@/lib/calculations/goals';
import type { Budget } from '@/types/models';
import { formatMoney } from '@/lib/utils/money';
import { formatEntryTime, isSameLocalDay } from '@/lib/utils/dates';
import { CategoryIcon } from './CategoryIcon';
import { CardHeader } from './CardHeader';
import { AnimatedNumber } from './AnimatedNumber';
import { EmptyState } from './EmptyState';
import { useCurrentDate } from '@/hooks/useCurrentDate';

export function TodayDashboard() {
  const { now } = useCurrentDate();
  const authUser = usePocketwiseStore((s) => s.authUser);
  const backupPromptDismissed = usePocketwiseStore(
    (s) => s.backupPromptDismissed
  );
  const dismissBackupPrompt = usePocketwiseStore((s) => s.dismissBackupPrompt);
  const initialized = usePocketwiseStore((s) => s.initialized);
  const transactions = usePocketwiseStore((s) => s.transactions);
  const budgets = usePocketwiseStore((s) => s.budgets);
  const planItems = usePocketwiseStore((s) => s.planItems);
  const goals = usePocketwiseStore((s) => s.goals);
  const goalContributions = usePocketwiseStore((s) => s.goalContributions);
  const overspendReducesSavings = usePocketwiseStore(
    (s) => s.settings.overspendReducesSavings
  );
  const categories = usePocketwiseStore((s) => s.categories);
  const currency = usePocketwiseStore((s) => s.settings.currency);
  const openAddModal = usePocketwiseStore((s) => s.openAddModal);
  const deleteTransaction = usePocketwiseStore((s) => s.deleteTransaction);
  const prefersReduced = useReducedMotion();

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', { month: 'long' }).format(now) +
      ' pace',
    [now]
  );
  const shortDayMonth = useMemo(
    () =>
      new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
      }).format(now),
    [now]
  );

  // Merge Monthly Plan spending/fixed items with any standalone budgets
  const effectiveBudgets: Budget[] = useMemo(() => {
    const planBudgets = planItems.filter(
      (i) => i.type === 'spending' || i.type === 'fixed'
    );
    const planCategoryIds = new Set(planBudgets.map((i) => i.categoryId));
    const mappedPlan = planBudgets.map((item) => ({
      id: item.id,
      categoryId: item.categoryId,
      monthlyLimitPaise: item.amountPaise,
      dailyLimitPaise: item.dailyLimitPaise ?? 0,
    }));
    const extraBudgets = budgets.filter(
      (b) => !planCategoryIds.has(b.categoryId)
    );
    return [...mappedPlan, ...extraBudgets];
  }, [planItems, budgets]);

  const monthIncomePaise = useMemo(
    () => getAutoIncomeForMonthPaise(transactions, getMonthKey(now)),
    [transactions, now]
  );

  const overview = useMemo(() => {
    const base = calculateDailyOverview(effectiveBudgets, transactions, now);
    if (planItems.length > 0) {
      const planDailyLimit = getPlanDailyLimitsTotalPaise(planItems);
      const leftTodayPaise = Math.max(0, planDailyLimit - base.spentTodayPaise);
      const pctLeft =
        planDailyLimit > 0
          ? Math.max(0, Math.round((leftTodayPaise / planDailyLimit) * 100))
          : 0;
      return {
        ...base,
        totalDailyLimitPaise: planDailyLimit,
        leftTodayPaise,
        pctLeft,
      };
    }
    return base;
  }, [effectiveBudgets, planItems, transactions, now]);

  const todayEntries = useMemo(
    () =>
      transactions
        .filter((tx) => isSameLocalDay(tx.date, now))
        .sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        ),
    [transactions, now]
  );

  const budgetProgressList = useMemo(
    () =>
      effectiveBudgets.map((b) =>
        calculateBudgetProgress(b, transactions, categories, now)
      ),
    [effectiveBudgets, transactions, categories, now]
  );

  const spendingLimits = useMemo(
    () => getEffectiveSpendingLimits(planItems, budgets),
    [planItems, budgets]
  );

  const goalsAllocation = useMemo(
    () =>
      allocateGoalsProgress({
        goals,
        contributions: goalContributions,
        spendingLimits,
        transactions,
        overspendReducesSavings,
        referenceDate: now,
      }),
    [
      goals,
      goalContributions,
      spendingLimits,
      transactions,
      overspendReducesSavings,
      now,
    ]
  );

  const topGoalProgress =
    goalsAllocation.goalProgressList.find(
      (g) => g.goal.status === 'active'
    ) ?? goalsAllocation.goalProgressList[0] ?? null;

  const dash = 314.16;
  const targetOffset = dash - (dash * overview.pctLeft) / 100;
  const ringStroke =
    overview.totalDailyLimitPaise === 0
      ? '#1F8A5B'
      : overview.pctLeft === 0
        ? '#D9534F'
        : overview.pctLeft <= 30
          ? '#E8A33D'
          : '#1F8A5B';

  const statusBadge =
    overview.totalDailyLimitPaise === 0
      ? {
        text: 'Set a daily budget to track pace',
        cls: 'bg-light-surface-container-low text-secondary-ink dark:bg-dark-surface-container-high dark:text-dark-on-surface-variant',
      }
      : overview.spentTodayPaise > overview.totalDailyLimitPaise
        ? {
          text: 'Over today’s target — easy to balance tomorrow',
          cls: 'bg-overspend-soft text-on-overspend-soft dark:bg-dark-surface-container-high dark:text-dark-error',
        }
        : overview.pctLeft <= 30
          ? {
            text: 'Getting close to today’s limit',
            cls: 'bg-saffron-soft text-on-saffron dark:bg-dark-surface-container-high dark:text-saffron',
          }
          : {
            text: 'On track for a calm day',
            cls: 'bg-income-soft text-on-income-soft dark:bg-dark-primary-container dark:text-dark-on-primary-container',
          };

  return (
    <div className="space-y-4">
      {/* Positive day-rollover banner */}
      {goalsAllocation.yesterdayStayedUnderAll &&
        goalsAllocation.yesterdaySavedPaise > 0 &&
        topGoalProgress && (
          <div
            role="status"
            className="px-5 py-3.5 rounded-lg bg-income-soft dark:bg-dark-primary-container border border-income/25 text-on-income-soft dark:text-dark-on-primary-container flex flex-wrap items-center justify-between gap-3 shadow-card"
          >
            <p className="font-label font-medium text-[15px] tabular-nums">
              Yesterday you saved{' '}
              <span className="font-semibold">
                {formatMoney(goalsAllocation.yesterdaySavedPaise, currency)}
              </span>{' '}
              toward {topGoalProgress.goal.name}.
            </p>
            <Link
              href="/app/goals"
              className="font-label font-semibold text-[14px] underline"
            >
              View goal
            </Link>
          </div>
        )}

      {/* Top Row: Circular Progress Card + 3 Stat Cards */}
      <section
        aria-label="Daily overview"
        className="grid grid-cols-12 gap-4 lg:gap-5 items-stretch"
      >
        {/* Left Today Ring Card */}
        <article className="col-span-12 lg:col-span-5 bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-4 shadow-card flex flex-col sm:flex-row items-center text-center sm:text-left gap-4 transition-colors duration-state-change hover:border-secondary-ink/40 dark:hover:border-dark-outline">
          <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
            <svg
              className="w-28 h-28 -rotate-90"
              viewBox="0 0 120 120"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                className="stroke-light-surface-container-low dark:stroke-dark-surface-container-high"
                strokeWidth="10"
              />
              <motion.circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke={ringStroke}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={dash}
                initial={prefersReduced ? false : { strokeDashoffset: dash }}
                animate={{ strokeDashoffset: targetOffset }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-headline text-headline-md text-ink dark:text-dark-on-surface tabular-nums">
                {overview.pctLeft}%
              </span>
              <span className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
                left
              </span>
            </div>
          </div>

          <div className="min-w-0 space-y-1.5">
            <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
              Left to spend today
            </p>
            <p className="font-display text-display-lg text-ink dark:text-dark-on-surface tabular-nums">
              <AnimatedNumber
                value={overview.leftTodayPaise}
                formatter={(v) => formatMoney(v, currency)}
              />
            </p>
            <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
              {overview.totalDailyLimitPaise > 0
                ? `of ${formatMoney(overview.totalDailyLimitPaise, currency)} daily limit`
                : 'No daily limits set yet'}
            </p>
            {overview.totalDailyLimitPaise === 0 ? (
              <Link
                href="/app/budgets?tab=plan"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F6E7C8] hover:bg-saffron-soft text-deep-forest border border-[rgba(232,163,61,0.35)] font-label font-semibold text-label-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
              >
                <span>Add your monthly income &amp; plan</span>
                <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-label-md ${statusBadge.cls}`}
              >
                {statusBadge.text}
              </span>
            )}
          </div>
        </article>

        {/* Three Stat Cards */}
        <div className="col-span-12 lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch">
          {/* Spent today */}
          <article className="h-full bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-4 shadow-card flex flex-col justify-between transition-colors duration-state-change hover:border-secondary-ink/40 dark:hover:border-dark-outline">
            <div className="flex items-center justify-between gap-2 min-h-[36px]">
              <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant whitespace-nowrap">
                Spent today
              </span>
              <span className="w-9 h-9 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high text-deep-forest dark:text-saffron inline-flex items-center justify-center shrink-0">
                <ArrowCircleDown weight="duotone" className="w-5 h-5" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <p className="font-display text-display-md text-ink dark:text-dark-on-surface tabular-nums">
                <AnimatedNumber
                  value={overview.spentTodayPaise}
                  formatter={(v) => formatMoney(v, currency)}
                />
              </p>
              <p className="font-body text-label-md text-secondary-ink dark:text-dark-on-surface-variant mt-1.5 min-h-[20px]">
                Money out · {overview.spentCountToday}{' '}
                {overview.spentCountToday === 1 ? 'entry' : 'entries'}
              </p>
            </div>
          </article>

          {/* Earned today */}
          <article className="h-full bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-4 shadow-card flex flex-col justify-between transition-colors duration-state-change hover:border-secondary-ink/40 dark:hover:border-dark-outline">
            <div className="flex items-center justify-between gap-2 min-h-[36px]">
              <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant whitespace-nowrap">
                Earned today
              </span>
              <span className="w-9 h-9 rounded-md bg-income-soft dark:bg-dark-primary-container text-on-income-soft dark:text-dark-on-primary-container inline-flex items-center justify-center shrink-0">
                <ArrowCircleUp weight="duotone" className="w-5 h-5" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <p className="font-display text-display-md text-ink dark:text-dark-on-surface tabular-nums">
                <AnimatedNumber
                  value={overview.earnedTodayPaise}
                  formatter={(v) => formatMoney(v, currency)}
                />
              </p>
              <p className="font-body text-label-md text-secondary-ink dark:text-dark-on-surface-variant mt-1.5 min-h-[20px]">
                Money in · {overview.earnedCountToday}{' '}
                {overview.earnedCountToday === 1 ? 'entry' : 'entries'}
              </p>
            </div>
          </article>

          {/* Month so far */}
          <article className="h-full bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-4 shadow-card flex flex-col justify-between transition-colors duration-state-change hover:border-secondary-ink/40 dark:hover:border-dark-outline">
            <div className="flex items-center justify-between gap-2 min-h-[36px]">
              <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant whitespace-nowrap">
                Month so far
              </span>
              <span className="w-9 h-9 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high text-deep-forest dark:text-dark-on-surface inline-flex items-center justify-center shrink-0">
                <CalendarBlank weight="duotone" className="w-5 h-5" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3">
              <p className="font-display text-display-md text-ink dark:text-dark-on-surface tabular-nums">
                <AnimatedNumber
                  value={overview.monthSoFarPaise}
                  formatter={(v) => formatMoney(v, currency)}
                />
              </p>
              <p className="font-body text-label-md text-secondary-ink dark:text-dark-on-surface-variant mt-1.5 min-h-[20px] tabular-nums">
                {shortDayMonth} · {formatMoney(overview.dailyAvgPaise, currency)}
                /day avg
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* Bottom Row: Today's Entries (Left) + Budgets at a Glance (Right) */}
      <section className="grid grid-cols-12 gap-4 lg:gap-5 items-stretch">
        {/* Today's Entries */}
        <article className="group/card col-span-12 lg:col-span-7 h-full flex flex-col bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant shadow-card overflow-hidden">
          <CardHeader
            icon="receipt"
            eyebrow="TODAY"
            title="Today's entries"
            subtitle="All money in and money out logged today"
            badge={todayEntries.length > 0 ? todayEntries.length : undefined}
            action={{
              label: 'New entry',
              onClick: () => openAddModal(),
            }}
            className="px-4 pt-3.5"
          />

          {!initialized ? (
            <div className="flex-1 px-6 py-8 flex items-center justify-center text-center font-body text-body-md text-secondary-ink dark:text-dark-on-surface-variant">
              Loading your entries...
            </div>
          ) : todayEntries.length === 0 ? (
            <div className="flex-1 p-4 flex">
              <EmptyState
                compact
                icon="receipt"
                title="No entries logged today yet"
                description={
                  <>
                    Type &ldquo;petrol 500&rdquo; in the quick-add bar above,
                    press N to add an entry, or load sample data in{' '}
                    <Link
                      href="/app/settings"
                      className="text-deep-forest dark:text-saffron underline font-medium"
                    >
                      Settings
                    </Link>
                    .
                  </>
                }
              />
            </div>
          ) : (
            <ul className="divide-y divide-soft-border dark:divide-dark-outline-variant max-h-[290px] overflow-y-auto">
              {todayEntries.map((tx) => {
                const cat = categories.find((c) => c.id === tx.categoryId);
                const isIncome = tx.type === 'income';
                return (
                  <li
                    key={tx.id}
                    className="group px-5 py-3.5 flex items-center justify-between gap-4 transition-colors duration-state-change hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span
                        className={`w-11 h-11 rounded-md inline-flex items-center justify-center shrink-0 ${isIncome
                          ? 'bg-income-soft dark:bg-dark-primary-container text-on-income-soft dark:text-dark-on-primary-container'
                          : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-deep-forest dark:text-dark-on-surface'
                          }`}
                      >
                        <CategoryIcon name={cat?.icon ?? 'Tag'} />
                      </span>
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-ink dark:text-dark-on-surface truncate">
                          {tx.note || cat?.name || 'Entry'}
                        </p>
                        <p className="font-body text-body-md text-secondary-ink dark:text-dark-on-surface-variant">
                          {cat?.name ?? 'Other'} ·{' '}
                          {isIncome ? 'Money in' : 'Money out'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p
                          className={`font-headline text-headline-sm tabular-nums ${isIncome
                            ? 'text-on-income-soft dark:text-dark-on-primary-container'
                            : 'text-ink dark:text-dark-on-surface'
                            }`}
                        >
                          {formatMoney(
                            isIncome ? tx.amountPaise : -tx.amountPaise,
                            currency,
                            { showSign: true }
                          )}
                        </p>
                        <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
                          {formatEntryTime(tx.date)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-state-change">
                        <button
                          type="button"
                          onClick={() => openAddModal(tx)}
                          aria-label={`Edit ${tx.note || cat?.name || 'entry'}`}
                          className="p-2 rounded-sm text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface hover:bg-pure-white dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
                        >
                          <PencilSimple weight="duotone" className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteTransaction(tx.id)}
                          aria-label={`Delete ${tx.note || cat?.name || 'entry'}`}
                          className="p-2 rounded-sm text-secondary-ink dark:text-dark-on-surface-variant hover:text-overspend dark:hover:text-dark-error hover:bg-pure-white dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-overspend"
                        >
                          <Trash weight="duotone" className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </article>

        {/* Budgets at a Glance + Savings Goal */}
        <div className="col-span-12 lg:col-span-5 h-full flex flex-col gap-3.5">
          <article className="group/card flex-1 flex flex-col bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-4 shadow-card space-y-3">
            <CardHeader
              icon="target"
              eyebrow="THIS MONTH"
              title="Budgets at a glance"
              subtitle={monthLabel}
              alertDot={budgetProgressList.some((b) => b.status === 'over')}
              action={{ label: 'View all', href: '/app/budgets' }}
            />

            {!initialized ? (
              <div className="flex-1 px-4 py-8 flex items-center justify-center text-center font-body text-body-md text-secondary-ink dark:text-dark-on-surface-variant">
                Loading budgets...
              </div>
            ) : budgetProgressList.length === 0 ? (
              <div className="flex-1 flex">
                <EmptyState
                  compact
                  icon="wallet"
                  title={
                    monthIncomePaise > 0
                      ? `You received ${formatMoney(monthIncomePaise, currency)} this month`
                      : 'No budgets yet'
                  }
                  description={
                    monthIncomePaise > 0
                      ? 'Plan your savings, fixed costs, and daily spending limits in a calm waterfall.'
                      : 'Add monthly and daily category limits to see your calm daily target.'
                  }
                  action={{
                    label:
                      monthIncomePaise > 0 ? 'Plan this month' : 'Create a budget',
                    href: '/app/budgets?tab=plan',
                  }}
                />
              </div>
            ) : (
              <div className="space-y-3 max-h-[190px] overflow-y-auto pr-1">
                {budgetProgressList.map((item) => {
                  const barColor =
                    item.status === 'over'
                      ? 'bg-overspend'
                      : item.status === 'warning'
                        ? 'bg-saffron'
                        : 'bg-income';
                  const trackColor =
                    item.status === 'over'
                      ? 'bg-overspend-soft dark:bg-dark-surface-container-high'
                      : 'bg-light-surface-container-low dark:bg-dark-surface-container-high';
                  const widthPct = Math.min(100, item.percentage);

                  return (
                    <div key={item.budget.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-title text-title-md text-ink dark:text-dark-on-surface">
                          {item.category?.name ?? 'Category'}
                        </span>
                        <span
                          className={`font-body text-body-md tabular-nums ${item.status === 'over'
                            ? 'text-on-overspend-soft dark:text-dark-error font-medium'
                            : 'text-secondary-ink dark:text-dark-on-surface-variant'
                            }`}
                        >
                          {formatMoney(item.spentPaise, currency)} /{' '}
                          {formatMoney(item.budget.monthlyLimitPaise, currency)}
                        </span>
                      </div>
                      <div
                        className={`w-full h-2.5 rounded-full overflow-hidden ${trackColor}`}
                      >
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </article>

          {/* Dismissible Guest Backup Prompt */}
          {initialized && !authUser && !backupPromptDismissed && (
            <article className="bg-[#FBF9F4] dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-3.5 shadow-card flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-headline font-semibold text-[14px] text-ink dark:text-dark-on-surface">
                  Back up your data
                </p>
                <p className="font-body text-[12.5px] text-secondary-ink dark:text-dark-on-surface-variant truncate">
                  Keep your entries and goals safe across devices.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/auth/signup"
                  className="inline-flex items-center px-3 py-1.5 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[13px] hover:bg-deep-forest-hover transition-colors"
                >
                  Back up now
                </Link>
                <button
                  type="button"
                  onClick={dismissBackupPrompt}
                  aria-label="Dismiss backup prompt"
                  className="p-1 rounded-sm text-secondary-ink hover:text-ink text-[12px] font-label"
                >
                  Dismiss
                </button>
              </div>
            </article>
          )}

          {/* Savings Goal Card */}
          <article className="group/card bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-4 shadow-card space-y-2.5">
            <CardHeader
              icon="flag"
              eyebrow="GOAL"
              title={topGoalProgress ? topGoalProgress.goal.name : 'Savings goal'}
              subtitle={`Today's potential saving: ${formatMoney(goalsAllocation.todayPotentialSavingPaise, currency)}`}
              action={{
                label: topGoalProgress ? 'Manage' : 'Set goal',
                href: '/app/goals',
              }}
            />

            {topGoalProgress && (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-display font-semibold text-[22px] text-ink dark:text-dark-on-surface tabular-nums">
                    {formatMoney(topGoalProgress.totalSavedPaise, currency)}
                  </span>
                  <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
                    of {formatMoney(topGoalProgress.goal.targetAmountPaise, currency)} ({topGoalProgress.progressPct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${topGoalProgress.isAchieved
                      ? 'bg-saffron'
                      : 'bg-gradient-to-r from-deep-forest to-income'
                      }`}
                    style={{ width: `${topGoalProgress.progressPct}%` }}
                  />
                </div>
              </>
            )}
          </article>
        </div>
      </section>
    </div>
  );
}
