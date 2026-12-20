'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowCircleDown,
  ArrowCircleUp,
  ArrowDown,
  ArrowUp,
  CalendarBlank,
  CaretRight,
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
import { SectionCard } from './SectionCard';
import { AnimatedNumber } from './AnimatedNumber';
import { EmptyState } from './EmptyState';
import { useCurrentDate } from '@/hooks/useCurrentDate';

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function toSentenceCase(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return trimmed;
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function TodayDashboard() {
  const { now, isMounted } = useCurrentDate();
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

  // Previous month spending up to the same day of month for arrow comparison
  const lastMonthPacePaise = useMemo(() => {
    const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevYear = prevMonthDate.getFullYear();
    const prevMonth = prevMonthDate.getMonth();
    const dayOfMonth = now.getDate();

    return transactions
      .filter((tx) => {
        if (tx.type !== 'expense') return false;
        const d = new Date(tx.date);
        return (
          d.getFullYear() === prevYear &&
          d.getMonth() === prevMonth &&
          d.getDate() <= dayOfMonth
        );
      })
      .reduce((sum, tx) => sum + tx.amountPaise, 0);
  }, [transactions, now]);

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
  const isOver =
    overview.totalDailyLimitPaise > 0 &&
    overview.spentTodayPaise > overview.totalDailyLimitPaise;
  const isClose =
    overview.totalDailyLimitPaise > 0 && !isOver && overview.pctLeft <= 30;

  const ringStroke =
    overview.totalDailyLimitPaise === 0
      ? '#1F8A5B'
      : isOver
        ? '#D9534F'
        : isClose
          ? '#E8A33D'
          : '#1F8A5B';

  const moodGlow =
    overview.totalDailyLimitPaise === 0
      ? 'bg-pure-white dark:bg-dark-surface-container'
      : isOver
        ? 'bg-[radial-gradient(circle_at_30%_35%,rgba(217,83,79,0.14),transparent_65%),linear-gradient(180deg,#FFFFFF,#FFF9F8)] dark:bg-dark-surface-container'
        : isClose
          ? 'bg-[radial-gradient(circle_at_30%_35%,rgba(232,163,61,0.16),transparent_65%),linear-gradient(180deg,#FFFFFF,#FFFDF8)] dark:bg-dark-surface-container'
          : 'bg-[radial-gradient(circle_at_30%_35%,rgba(31,138,91,0.12),transparent_65%),linear-gradient(180deg,#FFFFFF,#FAFDFB)] dark:bg-dark-surface-container';

  const friendlyLine =
    overview.totalDailyLimitPaise === 0
      ? 'Set a monthly plan to unlock your calm daily target.'
      : isOver
        ? 'Over today’s target — tomorrow is a fresh start.'
        : isClose
          ? 'Getting close to today’s limit — pace gently.'
          : 'On track for a calm, steady day.';

  const monthDelta =
    lastMonthPacePaise > 0
      ? overview.monthSoFarPaise - lastMonthPacePaise
      : 0;

  const formattedLeftToday = formatMoney(overview.leftTodayPaise, currency);
  const ringAmountSizeCls =
    formattedLeftToday.length <= 6
      ? 'text-[26px]'
      : formattedLeftToday.length <= 9
        ? 'text-[20px]'
        : formattedLeftToday.length <= 12
          ? 'text-[17px]'
          : 'text-[14px]';

  return (
    <div className="space-y-3 lg:space-y-4">
      {/* a) Greeting line */}
      <p className="font-body font-medium text-[15px] text-secondary-ink dark:text-dark-on-surface-variant">
        {isMounted ? getGreeting(now.getHours()) : 'Hello'}
      </p>

      {/* Positive day-rollover banner */}
      {goalsAllocation.yesterdayStayedUnderAll &&
        goalsAllocation.yesterdaySavedPaise > 0 &&
        topGoalProgress && (
          <div
            role="status"
            className="px-4 py-3 rounded-[20px] bg-income-soft dark:bg-dark-primary-container border border-income/25 text-on-income-soft dark:text-dark-on-primary-container flex flex-wrap items-center justify-between gap-2 shadow-card"
          >
            <p className="font-label font-medium text-[15px] tabular-nums">
              Yesterday you saved{' '}
              <span className="font-semibold">
                {formatMoney(goalsAllocation.yesterdaySavedPaise, currency)}
              </span>{' '}
              toward {toSentenceCase(topGoalProgress.goal.name)}.
            </p>
            <Link
              href="/app/goals"
              className="font-label font-semibold text-[14px] underline"
            >
              View goal
            </Link>
          </div>
        )}

      {/* Top Section: Hero Ring + Compact Spent/Earned + Slim Month Card */}
      <section
        aria-label="Daily overview"
        className="grid grid-cols-12 gap-3 lg:gap-4 items-stretch"
      >
        {/* b) Hero Card (~180px Ring + Mood Glow) */}
        <article
          className={`col-span-12 lg:col-span-6 rounded-[24px] border border-soft-border dark:border-dark-outline-variant p-4 sm:p-5 shadow-card flex flex-col sm:flex-row items-center text-center sm:text-left gap-4 sm:gap-5 transition-all duration-300 animate-fade-up ${moodGlow}`}
        >
          <div className="relative w-[180px] h-[180px] shrink-0 flex items-center justify-center">
            <svg
              className="w-[180px] h-[180px] -rotate-90"
              viewBox="0 0 120 120"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                className="stroke-light-surface-container-low dark:stroke-dark-surface-container-high"
                strokeWidth="9"
              />
              <motion.circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke={ringStroke}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={dash}
                initial={prefersReduced ? false : { strokeDashoffset: dash }}
                animate={{ strokeDashoffset: targetOffset }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <span className="font-label text-[11.5px] text-secondary-ink dark:text-dark-on-surface-variant">
                Left today
              </span>
              <span
                className={`font-display font-semibold ${ringAmountSizeCls} leading-[1.15] text-ink dark:text-dark-on-surface tabular-nums mt-0.5 max-w-[124px]`}
              >
                <AnimatedNumber
                  value={overview.leftTodayPaise}
                  formatter={(v) => formatMoney(v, currency)}
                />
              </span>
              <span className="font-label font-semibold text-[11.5px] text-secondary-ink dark:text-dark-on-surface-variant tabular-nums mt-0.5">
                {overview.pctLeft}% left
              </span>
            </div>
          </div>

          <div className="min-w-0 space-y-2">
            <p className="font-display font-semibold text-[22px] leading-[1.2] text-ink dark:text-dark-on-surface">
              Left to spend today
            </p>
            <p className="font-body text-[15px] leading-[1.45] text-secondary-ink dark:text-dark-on-surface-variant">
              {friendlyLine}
            </p>
            {overview.totalDailyLimitPaise === 0 ? (
              <Link
                href="/app/budgets?tab=plan"
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-1.5 rounded-full bg-[#F6E7C8] hover:bg-saffron-soft text-deep-forest border border-[rgba(232,163,61,0.35)] font-label font-semibold text-[14px] active:translate-y-[2px] motion-reduce:active:translate-y-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
              >
                <span>Add your monthly income &amp; plan</span>
                <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <p className="font-label text-[14px] text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
                of {formatMoney(overview.totalDailyLimitPaise, currency)} daily
                limit
              </p>
            )}
          </div>
        </article>

        {/* c) Spent & Earned (2 compact tiles side by side) + d) Month so far (slim card) */}
        <div className="col-span-12 lg:col-span-6 flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-3 flex-1">
            {/* Spent today */}
            <article
              style={{ animationDelay: prefersReduced ? '0ms' : '40ms' }}
              className="bg-pure-white dark:bg-dark-surface-container rounded-[20px] border border-soft-border dark:border-dark-outline-variant p-4 shadow-card flex flex-col justify-between animate-fade-up"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-label font-medium text-[14px] text-secondary-ink dark:text-dark-on-surface-variant">
                  Spent today
                </span>
                <span className="w-9 h-9 rounded-full bg-overspend-soft text-overspend inline-flex items-center justify-center shrink-0">
                  <ArrowCircleDown
                    weight="duotone"
                    className="w-5 h-5"
                    aria-hidden="true"
                  />
                </span>
              </div>
              <div className="mt-2">
                <p className="font-display font-semibold text-[22px] sm:text-[26px] leading-[1.15] text-ink dark:text-dark-on-surface tabular-nums truncate">
                  <AnimatedNumber
                    value={overview.spentTodayPaise}
                    formatter={(v) => formatMoney(v, currency)}
                  />
                </p>
                <p className="font-label text-[13px] text-secondary-ink dark:text-dark-on-surface-variant mt-0.5 tabular-nums">
                  {overview.spentCountToday}{' '}
                  {overview.spentCountToday === 1 ? 'entry' : 'entries'}
                </p>
              </div>
            </article>

            {/* Earned today */}
            <article
              style={{ animationDelay: prefersReduced ? '0ms' : '80ms' }}
              className="bg-pure-white dark:bg-dark-surface-container rounded-[20px] border border-soft-border dark:border-dark-outline-variant p-4 shadow-card flex flex-col justify-between animate-fade-up"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-label font-medium text-[14px] text-secondary-ink dark:text-dark-on-surface-variant">
                  Earned today
                </span>
                <span className="w-9 h-9 rounded-full bg-income-soft text-income inline-flex items-center justify-center shrink-0">
                  <ArrowCircleUp
                    weight="duotone"
                    className="w-5 h-5"
                    aria-hidden="true"
                  />
                </span>
              </div>
              <div className="mt-2">
                <p className="font-display font-semibold text-[22px] sm:text-[26px] leading-[1.15] text-ink dark:text-dark-on-surface tabular-nums truncate">
                  <AnimatedNumber
                    value={overview.earnedTodayPaise}
                    formatter={(v) => formatMoney(v, currency)}
                  />
                </p>
                <p className="font-label text-[13px] text-secondary-ink dark:text-dark-on-surface-variant mt-0.5 tabular-nums">
                  {overview.earnedCountToday}{' '}
                  {overview.earnedCountToday === 1 ? 'entry' : 'entries'}
                </p>
              </div>
            </article>
          </div>

          {/* d) Month so far slim card */}
          <article
            style={{ animationDelay: prefersReduced ? '0ms' : '120ms' }}
            className="bg-pure-white dark:bg-dark-surface-container rounded-[20px] border border-soft-border dark:border-dark-outline-variant px-4 py-3.5 shadow-card flex items-center justify-between gap-3 animate-fade-up"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-deep-forest dark:text-saffron inline-flex items-center justify-center shrink-0">
                <CalendarBlank
                  weight="duotone"
                  className="w-5 h-5"
                  aria-hidden="true"
                />
              </span>
              <div className="min-w-0">
                <p className="font-label font-medium text-[14px] text-secondary-ink dark:text-dark-on-surface-variant">
                  Month so far
                </p>
                <p className="font-label text-[13px] text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
                  {shortDayMonth} ·{' '}
                  {formatMoney(overview.dailyAvgPaise, currency)}/day avg
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <p className="font-display font-semibold text-[24px] leading-none text-ink dark:text-dark-on-surface tabular-nums">
                <AnimatedNumber
                  value={overview.monthSoFarPaise}
                  formatter={(v) => formatMoney(v, currency)}
                />
              </p>
              {monthDelta > 0 && (
                <ArrowUp
                  weight="bold"
                  className="w-4 h-4 text-overspend shrink-0"
                  aria-label="Spending is above last month"
                />
              )}
              {monthDelta < 0 && (
                <ArrowDown
                  weight="bold"
                  className="w-4 h-4 text-income shrink-0"
                  aria-label="Spending is below last month"
                />
              )}
            </div>
          </article>
        </div>
      </section>

      {/* e) Bottom Section: Entries (Mint) + Budgets (Warm Cream) + Goal (Pale Yellow) */}
      <section className="grid grid-cols-12 gap-3 lg:gap-4 items-stretch">
        {/* Today's Entries */}
        <div
          style={{ animationDelay: prefersReduced ? '0ms' : '160ms' }}
          className="col-span-12 lg:col-span-7 flex flex-col animate-fade-up"
        >
          <SectionCard
            theme="entries"
            icon="receipt"
            eyebrow="TODAY"
            title="Today's entries"
            subtitle="Everything logged today"
            badge={todayEntries.length > 0 ? todayEntries.length : undefined}
            action={{
              label: 'New entry',
              onClick: () => openAddModal(),
            }}
            className="flex-1"
          >
            {!initialized ? (
              <div className="flex-1 px-4 py-8 flex items-center justify-center text-center font-body text-[16px] text-secondary-ink dark:text-dark-on-surface-variant">
                Loading your entries...
              </div>
            ) : todayEntries.length === 0 ? (
              <EmptyState
                compact
                icon="receipt"
                title="No entries logged today yet"
                description="Tap + Add below or type in the quick-add bar above."
                action={{
                  label: 'Add first entry',
                  onClick: () => openAddModal(),
                }}
              />
            ) : (
              <ul className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5">
                {todayEntries.map((tx) => {
                  const cat = categories.find((c) => c.id === tx.categoryId);
                  const isIncome = tx.type === 'income';
                  return (
                    <li key={tx.id}>
                      <button
                        type="button"
                        onClick={() => openAddModal(tx)}
                        aria-label={`Edit ${tx.note || cat?.name || 'entry'}`}
                        className="w-full min-h-[64px] px-3.5 py-2.5 rounded-[16px] bg-pure-white dark:bg-dark-surface-container border border-ink/8 dark:border-dark-outline-variant hover:border-ink/20 active:translate-y-[1px] motion-reduce:active:translate-y-0 transition-all duration-150 flex items-center justify-between gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`w-10 h-10 rounded-full inline-flex items-center justify-center shrink-0 ${
                              isIncome
                                ? 'bg-income-soft dark:bg-dark-primary-container text-income dark:text-dark-on-primary-container'
                                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high text-deep-forest dark:text-dark-on-surface'
                            }`}
                          >
                            <CategoryIcon name={cat?.icon ?? 'Tag'} />
                          </span>
                          <div className="min-w-0">
                            <p className="font-title text-[16px] leading-[1.3] text-ink dark:text-dark-on-surface truncate">
                              {tx.note || cat?.name || 'Entry'}
                            </p>
                            <p className="font-label text-[13px] text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
                              {cat?.name ?? 'Other'} ·{' '}
                              {formatEntryTime(tx.date)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`font-display font-semibold text-[18px] tabular-nums ${
                              isIncome ? 'text-income' : 'text-overspend'
                            }`}
                          >
                            {formatMoney(
                              isIncome ? tx.amountPaise : -tx.amountPaise,
                              currency,
                              { showSign: true }
                            )}
                          </span>
                          <CaretRight
                            weight="bold"
                            className="w-4 h-4 text-secondary-ink/70"
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>
        </div>

        {/* Right Column: Budgets at a glance + Guest Backup + Savings Goal */}
        <div
          style={{ animationDelay: prefersReduced ? '0ms' : '200ms' }}
          className="col-span-12 lg:col-span-5 flex flex-col gap-3 animate-fade-up"
        >
          {/* Budgets at a glance */}
          <SectionCard
            theme="budgets"
            icon="target"
            eyebrow="THIS MONTH"
            title="Budgets at a glance"
            subtitle={monthLabel}
            alertDot={budgetProgressList.some((b) => b.status === 'over')}
            action={{ label: 'View all', href: '/app/budgets' }}
            className="flex-1"
          >
            {!initialized ? (
              <div className="flex-1 px-4 py-8 flex items-center justify-center text-center font-body text-[16px] text-secondary-ink dark:text-dark-on-surface-variant">
                Loading budgets...
              </div>
            ) : budgetProgressList.length === 0 ? (
              <EmptyState
                compact
                icon="wallet"
                title={
                  monthIncomePaise > 0
                    ? `You received ${formatMoney(monthIncomePaise, currency)}`
                    : 'No budgets yet'
                }
                description={
                  monthIncomePaise > 0
                    ? 'Plan your savings, bills, and daily limits.'
                    : 'Add monthly limits to track your daily pace.'
                }
                action={{
                  label:
                    monthIncomePaise > 0 ? 'Plan this month' : 'Create a budget',
                  href: '/app/budgets?tab=plan',
                }}
              />
            ) : (
              <div className="space-y-2 max-h-[240px] overflow-y-auto pr-0.5">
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
                    <div
                      key={item.budget.id}
                      className="rounded-[16px] bg-pure-white dark:bg-dark-surface-container border border-ink/8 dark:border-dark-outline-variant px-3.5 py-2.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high text-deep-forest dark:text-saffron inline-flex items-center justify-center shrink-0">
                            <CategoryIcon name={item.category?.icon ?? 'Tag'} />
                          </span>
                          <span className="font-title text-[15px] text-ink dark:text-dark-on-surface truncate">
                            {item.category?.name ?? 'Category'}
                          </span>
                        </div>
                        <span
                          className={`font-label text-[13px] tabular-nums shrink-0 ${
                            item.status === 'over'
                              ? 'text-overspend font-semibold'
                              : 'text-secondary-ink dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {formatMoney(item.spentPaise, currency)} /{' '}
                          {formatMoney(item.budget.monthlyLimitPaise, currency)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`flex-1 h-2 rounded-full overflow-hidden ${trackColor}`}
                        >
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        <span
                          className={`font-label font-semibold text-[12px] tabular-nums w-10 text-right ${
                            item.status === 'over'
                              ? 'text-overspend'
                              : 'text-secondary-ink dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {item.percentage}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          {/* Dismissible Guest Backup Prompt */}
          {initialized && !authUser && !backupPromptDismissed && (
            <article className="bg-pure-white dark:bg-dark-surface-container rounded-[20px] border border-soft-border dark:border-dark-outline-variant p-3.5 shadow-card flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-headline font-semibold text-[14px] text-ink dark:text-dark-on-surface">
                  Back up your data
                </p>
                <p className="font-body text-[13px] text-secondary-ink dark:text-dark-on-surface-variant">
                  Keep entries safe across devices.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href="/auth/signup"
                  className="inline-flex items-center min-h-[36px] px-3.5 py-1.5 rounded-full bg-deep-forest text-light-on-primary font-label font-semibold text-[13px] hover:bg-deep-forest-hover transition-colors"
                >
                  Back up
                </Link>
                <button
                  type="button"
                  onClick={dismissBackupPrompt}
                  aria-label="Dismiss backup prompt"
                  className="min-h-[36px] px-2 rounded-sm text-secondary-ink hover:text-ink text-[12px] font-label"
                >
                  Dismiss
                </button>
              </div>
            </article>
          )}

          {/* Savings Goal Card */}
          <SectionCard
            theme="goal"
            icon="flag"
            eyebrow="GOAL"
            title={
              topGoalProgress
                ? toSentenceCase(topGoalProgress.goal.name)
                : 'Savings goal'
            }
            subtitle="Today's potential saving"
            action={{
              label: topGoalProgress ? 'Manage' : 'Set goal',
              href: '/app/goals',
            }}
          >
            {topGoalProgress ? (
              <div className="rounded-[16px] bg-pure-white/85 dark:bg-dark-surface-container border border-ink/8 dark:border-dark-outline-variant p-3.5 space-y-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-label text-[13px] text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
                    +
                    {formatMoney(
                      goalsAllocation.todayPotentialSavingPaise,
                      currency
                    )}{' '}
                    today
                  </span>
                  <span className="font-display font-semibold text-[16px] text-ink dark:text-dark-on-surface tabular-nums text-right">
                    {formatMoney(topGoalProgress.totalSavedPaise, currency)} of{' '}
                    {formatMoney(
                      topGoalProgress.goal.targetAmountPaise,
                      currency
                    )}{' '}
                    ({topGoalProgress.progressPct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      topGoalProgress.isAchieved
                        ? 'bg-saffron'
                        : 'bg-gradient-to-r from-deep-forest to-income'
                    }`}
                    style={{ width: `${topGoalProgress.progressPct}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-[16px] bg-pure-white/85 dark:bg-dark-surface-container border border-ink/8 dark:border-dark-outline-variant px-3.5 py-2.5 flex items-center justify-between">
                <span className="font-body text-[15px] text-secondary-ink dark:text-dark-on-surface-variant">
                  Today&apos;s potential saving
                </span>
                <span className="font-display font-semibold text-[20px] text-ink dark:text-dark-on-surface tabular-nums">
                  {formatMoney(
                    goalsAllocation.todayPotentialSavingPaise,
                    currency
                  )}
                </span>
              </div>
            )}
          </SectionCard>
        </div>
      </section>
    </div>
  );
}
