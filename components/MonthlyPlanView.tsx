'use client';

import { useMemo, useState } from 'react';
import {
  CaretLeft,
  CaretRight,
  Copy,
  PencilSimple,
  PlusCircle,
  Trash,
} from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import {
  calculateSavingsPercent,
  calculateWaterfall,
  formatMonthLabel,
  getAutoIncomeForMonthPaise,
  getPreviousMonthKey,
  resolveMonthlyIncomePaise,
} from '@/lib/calculations/plan';
import {
  formatMoney,
  paiseToInputString,
  parseAmountToPaise,
} from '@/lib/utils/money';
import { CategoryIcon } from './CategoryIcon';
import { EmptyState } from './EmptyState';
import { PlanItemModal } from './PlanItemModal';
import type { PlanItem, PlanItemType } from '@/types/models';

function addMonths(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  const ny = d.getFullYear();
  const nm = String(d.getMonth() + 1).padStart(2, '0');
  return `${ny}-${nm}`;
}

export function MonthlyPlanView() {
  const currentMonth = usePocketwiseStore((s) => s.currentMonth);
  const plan = usePocketwiseStore((s) => s.plan);
  const planItems = usePocketwiseStore((s) => s.planItems);
  const transactions = usePocketwiseStore((s) => s.transactions);
  const categories = usePocketwiseStore((s) => s.categories);
  const currency = usePocketwiseStore((s) => s.settings.currency);

  const setPlanMonth = usePocketwiseStore((s) => s.setPlanMonth);
  const savePlanIncome = usePocketwiseStore((s) => s.savePlanIncome);
  const deletePlanItem = usePocketwiseStore((s) => s.deletePlanItem);
  const copyLastMonthPlan = usePocketwiseStore((s) => s.copyLastMonthPlan);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PlanItem | null>(null);
  const [defaultType, setDefaultType] = useState<PlanItemType>('spending');

  const [editingIncome, setEditingIncome] = useState(false);
  const [incomeInput, setIncomeInput] = useState('');
  const [copyMsg, setCopyMsg] = useState<string | null>(null);

  const autoIncomePaise = useMemo(
    () => getAutoIncomeForMonthPaise(transactions, currentMonth),
    [transactions, currentMonth]
  );

  const incomePaise = useMemo(
    () => resolveMonthlyIncomePaise(plan, transactions, currentMonth),
    [plan, transactions, currentMonth]
  );

  const waterfall = useMemo(
    () => calculateWaterfall(incomePaise, planItems, categories),
    [incomePaise, planItems, categories]
  );

  function openNewItem(type: PlanItemType = 'spending') {
    setEditingItem(null);
    setDefaultType(type);
    setModalOpen(true);
  }

  function openEditItem(item: PlanItem) {
    setEditingItem(item);
    setDefaultType(item.type);
    setModalOpen(true);
  }

  function startEditIncome() {
    setIncomeInput(paiseToInputString(incomePaise));
    setEditingIncome(true);
  }

  async function handleSaveIncome(e: React.FormEvent) {
    e.preventDefault();
    const paise = parseAmountToPaise(incomeInput);
    if (!paise) return;
    await savePlanIncome(paise, 'manual');
    setEditingIncome(false);
  }

  async function handleUseAutoIncome() {
    await savePlanIncome(autoIncomePaise, 'auto');
    setEditingIncome(false);
  }

  async function handleCopyLastMonth() {
    const res = await copyLastMonthPlan();
    if (!res.ok) {
      setCopyMsg(res.error);
    } else {
      setCopyMsg(
        `Copied plan from ${formatMonthLabel(getPreviousMonthKey(currentMonth))}.`
      );
    }
    setTimeout(() => setCopyMsg(null), 3500);
  }

  const totalBase = Math.max(incomePaise, waterfall.totalPlannedPaise, 1);
  const savingsPct = Math.round((waterfall.savingsPaise / totalBase) * 100);
  const fixedPct = Math.round((waterfall.fixedPaise / totalBase) * 100);
  const spendingPct = Math.round((waterfall.spendingPaise / totalBase) * 100);
  const unallocatedPct = Math.max(
    0,
    100 - (savingsPct + fixedPct + spendingPct)
  );

  const groups: { title: string; type: PlanItemType; rows: typeof waterfall.orderedRows }[] =
    [
      { title: 'Savings', type: 'savings', rows: waterfall.savingsRows },
      { title: 'Fixed costs', type: 'fixed', rows: waterfall.fixedRows },
      { title: 'Spending', type: 'spending', rows: waterfall.spendingRows },
    ];

  return (
    <div className="flex-1 flex flex-col space-y-6">
      {/* Month Switcher + Actions */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 bg-pure-white dark:bg-dark-surface-container border border-soft-border dark:border-dark-outline-variant rounded-md p-1 shadow-card">
          <button
            type="button"
            onClick={() => void setPlanMonth(addMonths(currentMonth, -1))}
            aria-label="Previous month"
            className="p-2 rounded-sm text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
          >
            <CaretLeft weight="bold" className="w-4 h-4" aria-hidden="true" />
          </button>
          <span className="px-3 font-headline font-semibold text-title-md text-ink dark:text-dark-on-surface min-w-[140px] text-center">
            {formatMonthLabel(currentMonth)}
          </span>
          <button
            type="button"
            onClick={() => void setPlanMonth(addMonths(currentMonth, 1))}
            aria-label="Next month"
            className="p-2 rounded-sm text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
          >
            <CaretRight weight="bold" className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void handleCopyLastMonth()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container border border-soft-border dark:border-dark-outline-variant shadow-card text-ink dark:text-dark-on-surface font-label font-semibold text-[15px] hover:bg-light-surface-container-low dark:hover:border-saffron transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
          >
            <Copy weight="duotone" className="w-4 h-4" aria-hidden="true" />
            <span>Copy last month&apos;s plan</span>
          </button>

          <button
            type="button"
            onClick={() => openNewItem('spending')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] transition-colors duration-state-change hover:bg-deep-forest-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
          >
            <PlusCircle weight="duotone" className="w-5 h-5" aria-hidden="true" />
            <span>Add to plan</span>
          </button>
        </div>
      </section>

      {copyMsg && (
        <p
          role="status"
          className="px-4 py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-soft-border dark:border-dark-outline-variant font-label text-label-md text-ink dark:text-dark-on-surface"
        >
          {copyMsg}
        </p>
      )}

      {/* Top Summary Card + Segmented Horizontal Bar */}
      <section className="bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-6 shadow-card space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Income */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
                Income
              </span>
              <button
                type="button"
                onClick={startEditIncome}
                aria-label="Override monthly income"
                className="p-1 rounded-sm text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
              >
                <PencilSimple weight="duotone" className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            {editingIncome ? (
              <form
                onSubmit={handleSaveIncome}
                className="flex flex-wrap items-center gap-2 pt-1"
              >
                <input
                  type="text"
                  inputMode="decimal"
                  value={incomeInput}
                  onChange={(e) => setIncomeInput(e.target.value)}
                  className="w-28 px-2.5 py-1.5 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border border-deep-forest dark:border-saffron font-display text-headline-md text-ink dark:text-dark-on-surface tabular-nums focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 rounded-sm bg-deep-forest text-light-on-primary font-label text-label-sm"
                >
                  Save
                </button>
                {plan?.incomeSource === 'manual' && (
                  <button
                    type="button"
                    onClick={() => void handleUseAutoIncome()}
                    className="px-2 py-1.5 rounded-sm text-secondary-ink dark:text-dark-on-surface-variant font-label text-label-sm underline"
                  >
                    Auto
                  </button>
                )}
              </form>
            ) : (
              <>
                <p className="font-display text-display-md text-ink dark:text-dark-on-surface tabular-nums">
                  {formatMoney(incomePaise, currency)}
                </p>
                <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
                  {plan?.incomeSource === 'manual'
                    ? 'Manual override'
                    : 'Auto from Money in'}
                </p>
              </>
            )}
          </div>

          {/* Savings */}
          <div className="space-y-1">
            <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
              Savings
            </span>
            <p className="font-display text-display-md text-ink dark:text-dark-on-surface tabular-nums">
              {formatMoney(waterfall.savingsPaise, currency)}
            </p>
            <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
              {calculateSavingsPercent(incomePaise, waterfall.savingsPaise)}% of
              income
            </p>
          </div>

          {/* Planned */}
          <div className="space-y-1">
            <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
              Planned
            </span>
            <p className="font-display text-display-md text-ink dark:text-dark-on-surface tabular-nums">
              {formatMoney(waterfall.totalPlannedPaise, currency)}
            </p>
            <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
              {planItems.length}{' '}
              {planItems.length === 1 ? 'category' : 'categories'}
            </p>
          </div>

          {/* Left to plan */}
          <div className="space-y-1">
            <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
              Left to plan
            </span>
            <p
              className={`font-display text-display-md tabular-nums ${
                waterfall.isOverspent
                  ? 'text-overspend dark:text-dark-error'
                  : waterfall.unallocatedPaise > 0
                    ? 'text-saffron'
                    : 'text-income'
              }`}
            >
              {formatMoney(waterfall.unallocatedPaise, currency)}
            </p>
            <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
              {waterfall.isOverspent
                ? 'Over-allocated'
                : waterfall.unallocatedPaise === 0
                  ? 'Every rupee assigned'
                  : 'Still unallocated'}
            </p>
          </div>
        </div>

        {/* Segmented Horizontal Bar */}
        <div className="space-y-2.5">
          <div className="w-full h-3.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden flex">
            {savingsPct > 0 && (
              <div
                className="h-full bg-deep-forest transition-all duration-300"
                style={{ width: `${savingsPct}%` }}
                title={`Savings: ${savingsPct}%`}
              />
            )}
            {fixedPct > 0 && (
              <div
                className="h-full bg-[#1C6B6C] transition-all duration-300"
                style={{ width: `${fixedPct}%` }}
                title={`Fixed costs: ${fixedPct}%`}
              />
            )}
            {spendingPct > 0 && (
              <div
                className="h-full bg-saffron transition-all duration-300"
                style={{ width: `${spendingPct}%` }}
                title={`Spending: ${spendingPct}%`}
              />
            )}
            {unallocatedPct > 0 && (
              <div
                className="h-full bg-light-surface-container-high dark:bg-dark-surface-container-high transition-all duration-300"
                style={{ width: `${unallocatedPct}%` }}
                title={`Unallocated: ${unallocatedPct}%`}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center gap-5 font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-deep-forest" />
              Savings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#1C6B6C]" />
              Fixed costs
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-saffron" />
              Spending
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high border border-soft-border dark:border-dark-outline-variant" />
              Unallocated
            </span>
          </div>
        </div>
      </section>

      {/* First-Time Flow or Step-by-Step Waterfall List */}
      {planItems.length === 0 ? (
        <section className="flex-1 flex flex-col bg-[linear-gradient(180deg,#FFF4DB,#FFF9EC)] dark:bg-[linear-gradient(180deg,rgba(232,163,61,0.16),rgba(232,163,61,0.08))] rounded-[24px] border border-[#F2E2B8] dark:border-[#3A3526] p-5 sm:p-6 shadow-card">
          {incomePaise > 0 ? (
            <EmptyState
              icon="wallet"
              title={`You received ${formatMoney(incomePaise, currency)} this month. Let's plan it.`}
              description="Start by setting aside savings first, then fixed costs, and split the rest across spending categories."
              action={{
                label: 'Start planning',
                onClick: () => openNewItem('savings'),
              }}
            />
          ) : (
            <EmptyState
              icon="wallet"
              title="No monthly plan yet"
              description="Log your income or set an expected monthly income above to start your waterfall plan."
              action={{
                label: 'Set monthly income',
                onClick: startEditIncome,
              }}
            />
          )}
        </section>
      ) : (
        <section className="space-y-5">
          {groups.map((group) => {
            if (group.rows.length === 0) return null;
            return (
              <article
                key={group.type}
                className="bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant shadow-card overflow-hidden"
              >
                <header className="px-5 py-3.5 border-b border-soft-border dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between">
                  <h3 className="font-headline font-semibold text-headline-md text-ink dark:text-dark-on-surface">
                    {group.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => openNewItem(group.type)}
                    className="font-label font-semibold text-label-md text-deep-forest dark:text-saffron hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron rounded-sm px-1"
                  >
                    + Add
                  </button>
                </header>

                <ul className="divide-y divide-soft-border dark:divide-dark-outline-variant">
                  {group.rows.map(({ item, category, leftAfterThisPaise }) => (
                    <li
                      key={item.id}
                      className="group px-5 py-4 flex items-center justify-between gap-4 transition-colors duration-state-change hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="w-10 h-10 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high text-deep-forest dark:text-saffron inline-flex items-center justify-center shrink-0">
                          <CategoryIcon name={category?.icon ?? 'Tag'} />
                        </span>
                        <div className="min-w-0">
                          <p className="font-title text-title-md text-ink dark:text-dark-on-surface truncate">
                            {category?.name ?? 'Category'}
                          </p>
                          <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
                            {item.type === 'savings' && incomePaise > 0
                              ? `${calculateSavingsPercent(incomePaise, item.amountPaise)}% of income`
                              : item.type === 'spending' && item.dailyLimitPaise
                                ? `${formatMoney(item.dailyLimitPaise, currency)} / day limit`
                                : 'Fixed monthly'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-5 shrink-0">
                        <div className="text-right">
                          <p className="font-display text-headline-md font-semibold text-ink dark:text-dark-on-surface tabular-nums">
                            {formatMoney(item.amountPaise, currency)}
                          </p>
                          <p
                            className={`font-label text-label-sm tabular-nums ${
                              leftAfterThisPaise < 0
                                ? 'text-overspend dark:text-dark-error'
                                : 'text-secondary-ink dark:text-dark-on-surface-variant'
                            }`}
                          >
                            Left after this:{' '}
                            {formatMoney(leftAfterThisPaise, currency)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-state-change">
                          <button
                            type="button"
                            onClick={() => openEditItem(item)}
                            aria-label={`Edit ${category?.name ?? 'plan item'}`}
                            className="p-2 rounded-sm text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface hover:bg-pure-white dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
                          >
                            <PencilSimple weight="duotone" className="w-4 h-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deletePlanItem(item.id)}
                            aria-label={`Delete ${category?.name ?? 'plan item'}`}
                            className="p-2 rounded-sm text-secondary-ink dark:text-dark-on-surface-variant hover:text-overspend dark:hover:text-dark-error hover:bg-pure-white dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-overspend"
                          >
                            <Trash weight="duotone" className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </section>
      )}

      <PlanItemModal
        isOpen={modalOpen}
        editingItem={editingItem}
        defaultType={defaultType}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
