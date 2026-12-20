'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CaretDown, PlusCircle, Trash } from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import { calculateBudgetProgress } from '@/lib/calculations/budget';
import { getMonthKey, suggestDailyLimitPaise } from '@/lib/calculations/plan';
import {
  formatMoney,
  getCurrencySymbol,
  paiseToInputString,
  parseAmountToPaise,
} from '@/lib/utils/money';
import { CardHeader } from './CardHeader';
import { EmptyState } from './EmptyState';
import { MonthlyPlanView } from './MonthlyPlanView';
import { useCurrentDate } from '@/hooks/useCurrentDate';
import type { Budget } from '@/types/models';

export function BudgetsView() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get('tab') === 'budgets' ? 'budgets' : 'plan';
  const [activeTab, setActiveTab] = useState<'budgets' | 'plan'>(initialTab);

  const { now } = useCurrentDate();
  const budgets = usePocketwiseStore((s) => s.budgets);
  const planItems = usePocketwiseStore((s) => s.planItems);
  const transactions = usePocketwiseStore((s) => s.transactions);
  const categories = usePocketwiseStore((s) => s.categories);
  const currency = usePocketwiseStore((s) => s.settings.currency);
  const saveBudget = usePocketwiseStore((s) => s.saveBudget);
  const deleteBudget = usePocketwiseStore((s) => s.deleteBudget);
  const savePlanItem = usePocketwiseStore((s) => s.savePlanItem);
  const deletePlanItem = usePocketwiseStore((s) => s.deletePlanItem);

  const symbol = getCurrencySymbol(currency);

  const [panelOpen, setPanelOpen] = useState(false);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string>('cat-food');
  const [monthlyInput, setMonthlyInput] = useState('3000');
  const [dailyInput, setDailyInput] = useState('96.77');
  const [dailyManuallyEdited, setDailyManuallyEdited] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.name.toLowerCase() !== 'salary'),
    [categories]
  );

  // Merge Monthly Plan spending/fixed items with any standalone budgets
  const effectiveBudgets: Budget[] = useMemo(() => {
    const spendingPlanItems = planItems.filter(
      (i) => i.type === 'spending' || i.type === 'fixed'
    );
    const planCategoryIds = new Set(
      spendingPlanItems.map((i) => i.categoryId)
    );
    const mappedPlan = spendingPlanItems.map((item) => ({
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

  const progressList = useMemo(
    () =>
      effectiveBudgets.map((b) =>
        calculateBudgetProgress(b, transactions, categories, now)
      ),
    [effectiveBudgets, transactions, categories, now]
  );

  const totalSpentPaise = useMemo(
    () => progressList.reduce((sum, p) => sum + p.spentPaise, 0),
    [progressList]
  );
  const totalPlannedPaise = useMemo(
    () => effectiveBudgets.reduce((sum, b) => sum + b.monthlyLimitPaise, 0),
    [effectiveBudgets]
  );

  function openNewForm() {
    const usedIds = new Set(effectiveBudgets.map((b) => b.categoryId));
    const firstUnused =
      expenseCategories.find((c) => !usedIds.has(c.id)) ?? expenseCategories[0];
    const defaultMonthlyPaise = 400_000;
    const suggestedDaily = suggestDailyLimitPaise(
      defaultMonthlyPaise,
      getMonthKey(now)
    );
    setEditingBudgetId(null);
    setCategoryId(firstUnused?.id ?? 'cat-other');
    setMonthlyInput(paiseToInputString(defaultMonthlyPaise));
    setDailyInput(paiseToInputString(suggestedDaily));
    setDailyManuallyEdited(false);
    setFormError(null);
    setPanelOpen(true);
  }

  function openEditForm(budget: Budget) {
    setEditingBudgetId(budget.id);
    setCategoryId(budget.categoryId);
    setMonthlyInput(paiseToInputString(budget.monthlyLimitPaise));
    setDailyInput(paiseToInputString(budget.dailyLimitPaise));
    setDailyManuallyEdited(true);
    setFormError(null);
    setPanelOpen(true);
  }

  function handleMonthlyChange(val: string) {
    setFormError(null);
    setMonthlyInput(val);
    if (!dailyManuallyEdited) {
      const mPaise = parseAmountToPaise(val);
      if (mPaise) {
        const suggested = suggestDailyLimitPaise(mPaise, getMonthKey(now));
        setDailyInput(paiseToInputString(suggested));
      } else {
        setDailyInput('');
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const monthlyPaise = parseAmountToPaise(monthlyInput);
    if (!monthlyPaise) {
      setFormError('Monthly limit must be greater than zero.');
      return;
    }

    const dailyPaise = dailyInput.trim()
      ? parseAmountToPaise(dailyInput)
      : suggestDailyLimitPaise(monthlyPaise, getMonthKey(now));

    if (!dailyPaise) {
      setFormError('Daily limit must be greater than zero.');
      return;
    }

    if (dailyPaise > monthlyPaise) {
      setFormError('Daily limit cannot be greater than the monthly limit.');
      return;
    }

    const existingPlanItem = editingBudgetId
      ? planItems.find((i) => i.id === editingBudgetId)
      : undefined;
    const isLegacyBudgetEdit =
      Boolean(editingBudgetId) &&
      !existingPlanItem &&
      budgets.some((b) => b.id === editingBudgetId);

    if (isLegacyBudgetEdit) {
      await saveBudget({
        id: editingBudgetId ?? undefined,
        categoryId,
        monthlyLimitPaise: monthlyPaise,
        dailyLimitPaise: dailyPaise,
      });
    } else {
      const targetPlanItem =
        existingPlanItem ??
        planItems.find(
          (i) =>
            i.categoryId === categoryId &&
            (i.type === 'spending' || i.type === 'fixed')
        );
      const res = await savePlanItem({
        id: targetPlanItem?.id,
        categoryId,
        type: targetPlanItem?.type ?? 'spending',
        amountPaise: monthlyPaise,
        dailyLimitPaise: dailyPaise,
      });
      if (!res.ok) {
        setFormError(res.error);
        return;
      }
    }

    setPanelOpen(false);
    setEditingBudgetId(null);
  }

  return (
    <div className="flex-1 flex flex-col space-y-6">
      {/* Tab Switcher: Plan | Budgets */}
      <div className="flex items-center justify-between gap-4">
        <div
          className="inline-flex p-1 rounded-md bg-pure-white dark:bg-dark-surface-container border border-soft-border dark:border-dark-outline-variant shadow-card"
          role="tablist"
          aria-label="Monthly Plan and Budgets"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'plan'}
            onClick={() => setActiveTab('plan')}
            className={`px-4 py-2 rounded-sm font-label font-semibold text-title-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
              activeTab === 'plan'
                ? 'bg-deep-forest text-light-on-primary'
                : 'text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface'
            }`}
          >
            Plan
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'budgets'}
            onClick={() => setActiveTab('budgets')}
            className={`px-4 py-2 rounded-sm font-label font-semibold text-title-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
              activeTab === 'budgets'
                ? 'bg-deep-forest text-light-on-primary'
                : 'text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface'
            }`}
          >
            Budgets
          </button>
        </div>
      </div>

      {activeTab === 'plan' ? (
        <MonthlyPlanView />
      ) : (
        <div className="flex-1 flex flex-col space-y-8">
      {/* Action Bar + Summary */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-headline text-headline-md text-ink dark:text-dark-on-surface">
            Monthly category limits
          </h2>
          <p className="font-body text-body-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
            {effectiveBudgets.length > 0
              ? `${formatMoney(totalSpentPaise, currency)} spent of ${formatMoney(totalPlannedPaise, currency)} total planned across ${effectiveBudgets.length} ${effectiveBudgets.length === 1 ? 'category' : 'categories'}`
              : 'Set calm monthly and daily limits for each spending category'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => (panelOpen ? setPanelOpen(false) : openNewForm())}
          className="inline-flex items-center gap-2.5 px-5 py-3 rounded-md bg-deep-forest text-light-on-primary font-title text-title-md transition-colors duration-state-change hover:bg-deep-forest-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
        >
          <PlusCircle weight="duotone" className="w-5 h-5" aria-hidden="true" />
          <span>Add budget</span>
        </button>
      </section>

      {/* Collapsible Add / Edit Budget Form */}
      {panelOpen && (
        <section className="bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-headline text-headline-sm text-ink dark:text-dark-on-surface">
              {editingBudgetId
                ? 'Update category budget'
                : 'Create a new category budget'}
            </h3>
            {editingBudgetId && (
              <button
                type="button"
                onClick={async () => {
                  if (planItems.some((i) => i.id === editingBudgetId)) {
                    await deletePlanItem(editingBudgetId);
                  } else {
                    await deleteBudget(editingBudgetId);
                  }
                  setPanelOpen(false);
                  setEditingBudgetId(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-on-overspend-soft dark:text-dark-error bg-overspend-soft dark:bg-dark-surface-container-high font-label text-label-md hover:bg-overspend hover:text-light-on-primary transition-colors duration-state-change"
              >
                <Trash weight="duotone" className="w-4 h-4" aria-hidden="true" />
                Remove
              </button>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
          >
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
                Category
              </span>
              <div className="relative">
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={Boolean(editingBudgetId)}
                  className="w-full appearance-none pl-4 pr-10 py-3 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron disabled:opacity-60"
                >
                  {expenseCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <CaretDown
                  weight="bold"
                  className="w-4 h-4 text-secondary-ink dark:text-dark-on-surface-variant pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
              </div>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
                Monthly limit ({symbol})
              </span>
              <input
                type="number"
                min="1"
                step="any"
                value={monthlyInput}
                onChange={(e) => handleMonthlyChange(e.target.value)}
                className="w-full px-4 py-3 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface tabular-nums focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
                Daily limit ({symbol})
              </span>
              <input
                type="number"
                min="1"
                step="any"
                placeholder="Auto"
                value={dailyInput}
                onChange={(e) => {
                  setFormError(null);
                  setDailyManuallyEdited(true);
                  setDailyInput(e.target.value);
                }}
                className="w-full px-4 py-3 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface tabular-nums focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
              />
            </label>

            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="flex-1 py-3 px-5 rounded-md bg-deep-forest text-light-on-primary font-title text-title-md hover:bg-deep-forest-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="py-3 px-4 rounded-md border border-soft-border dark:border-dark-outline-variant text-ink dark:text-dark-on-surface font-title text-title-md hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
              >
                Cancel
              </button>
            </div>
          </form>

          {formError && (
            <p role="alert" className="font-label text-label-md text-overspend dark:text-dark-error">
              {formError}
            </p>
          )}
        </section>
      )}

      {/* Category Budget Cards */}
      {progressList.length === 0 ? (
        <section className="flex-1 flex flex-col bg-[linear-gradient(180deg,#FFF4DB,#FFF9EC)] dark:bg-[linear-gradient(180deg,rgba(232,163,61,0.16),rgba(232,163,61,0.08))] rounded-[24px] border border-[#F2E2B8] dark:border-[#3A3526] p-5 sm:p-6 shadow-card">
          <EmptyState
            icon="wallet"
            title="No category budgets yet"
            description="Set a monthly and daily limit for any category, or load sample data from Settings."
            action={{ label: 'Create a budget', onClick: openNewForm }}
          />
        </section>
      ) : (
        <section
          aria-label="Category budgets"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-xl items-stretch"
        >
          {progressList.map((item) => {
            const barClass =
              item.status === 'over'
                ? 'bg-overspend'
                : item.status === 'warning'
                  ? 'bg-saffron'
                  : 'bg-income';

            const trackClass =
              item.status === 'over'
                ? 'bg-overspend-soft dark:bg-dark-surface-container-high'
                : 'bg-light-surface-container-low dark:bg-dark-surface-container-high';

            const pillClass =
              item.status === 'over'
                ? 'bg-overspend-soft text-on-overspend-soft dark:bg-dark-surface-container-high dark:text-dark-error'
                : item.status === 'warning'
                  ? 'bg-saffron-soft text-on-saffron dark:bg-dark-surface-container-high dark:text-saffron'
                  : 'bg-income-soft text-on-income-soft dark:bg-dark-primary-container dark:text-dark-on-primary-container';

            const widthPct = Math.min(100, item.percentage);

            return (
              <article
                key={item.budget.id}
                className="group/card h-full bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-6 shadow-card flex flex-col justify-between gap-5 transition-colors duration-state-change hover:border-secondary-ink/40 dark:hover:border-dark-outline"
              >
                <CardHeader
                  icon="target"
                  eyebrow="BUDGET"
                  title={item.category?.name ?? 'Category'}
                  subtitle={`${formatMoney(item.budget.dailyLimitPaise, currency)} / day limit`}
                  alertDot={item.status === 'over'}
                  action={{
                    label: 'Edit',
                    onClick: () => openEditForm(item.budget),
                  }}
                />

              <div className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="font-display text-display-md text-ink dark:text-dark-on-surface tabular-nums">
                    {formatMoney(item.spentPaise, currency)}
                  </span>
                  <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
                    of {formatMoney(item.budget.monthlyLimitPaise, currency)}
                  </span>
                </div>

                  <div
                    className={`w-full h-2.5 rounded-full overflow-hidden ${trackClass}`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barClass}`}
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-md tabular-nums ${pillClass}`}
                    >
                      {item.status === 'over'
                        ? `${formatMoney(item.overByPaise, currency)} over`
                        : `${formatMoney(item.remainingPaise, currency)} left`}
                    </span>
                    <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
                      {item.status === 'over'
                        ? 'Easy to balance next week'
                        : `${item.percentage}% used`}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
        </div>
      )}
    </div>
  );
}
