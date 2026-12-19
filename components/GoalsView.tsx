'use client';

import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Plus,
  PlusCircle,
  Trash,
} from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import {
  allocateGoalsProgress,
  getEffectiveSpendingLimits,
} from '@/lib/calculations/goals';
import {
  formatMoney,
  getCurrencySymbol,
  parseAmountToPaise,
} from '@/lib/utils/money';
import { useCurrentDate } from '@/hooks/useCurrentDate';
import { CardHeader } from './CardHeader';
import { EmptyState } from './EmptyState';
import { NewGoalModal } from './NewGoalModal';
import type { Goal } from '@/types/models';

export function GoalsView() {
  const { now } = useCurrentDate();
  const goals = usePocketwiseStore((s) => s.goals);
  const contributions = usePocketwiseStore((s) => s.goalContributions);
  const planItems = usePocketwiseStore((s) => s.planItems);
  const budgets = usePocketwiseStore((s) => s.budgets);
  const transactions = usePocketwiseStore((s) => s.transactions);
  const settings = usePocketwiseStore((s) => s.settings);

  const deleteGoal = usePocketwiseStore((s) => s.deleteGoal);
  const reorderGoal = usePocketwiseStore((s) => s.reorderGoal);
  const addGoalContribution = usePocketwiseStore((s) => s.addGoalContribution);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [addingForGoalId, setAddingForGoalId] = useState<string | null>(null);
  const [manualInput, setManualInput] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  const spendingLimits = useMemo(
    () => getEffectiveSpendingLimits(planItems, budgets),
    [planItems, budgets]
  );

  const allocation = useMemo(
    () =>
      allocateGoalsProgress({
        goals,
        contributions,
        spendingLimits,
        transactions,
        overspendReducesSavings: settings.overspendReducesSavings,
        referenceDate: now,
      }),
    [
      goals,
      contributions,
      spendingLimits,
      transactions,
      settings.overspendReducesSavings,
      now,
    ]
  );

  async function handleAddMoney(e: React.FormEvent, goalId: string) {
    e.preventDefault();
    const paise = parseAmountToPaise(manualInput);
    if (!paise) {
      setManualError('Enter a valid amount greater than zero.');
      return;
    }
    await addGoalContribution(goalId, paise);
    setAddingForGoalId(null);
    setManualInput('');
    setManualError(null);
  }

  const symbol = getCurrencySymbol(settings.currency);

  return (
    <div className="flex-1 flex flex-col space-y-6">
      {/* Header Action Bar */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-headline text-headline-md text-ink dark:text-dark-on-surface">
            Savings goals
          </h2>
          <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
            Today&apos;s potential saving:{' '}
            <span className="font-semibold text-ink dark:text-dark-on-surface">
              {formatMoney(
                allocation.todayPotentialSavingPaise,
                settings.currency
              )}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingGoal(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
        >
          <PlusCircle weight="duotone" className="w-5 h-5" aria-hidden="true" />
          <span>New goal</span>
        </button>
      </section>

      {allocation.goalProgressList.length === 0 ? (
        <section className="flex-1 flex flex-col bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-6 shadow-card">
          <EmptyState
            icon="wallet"
            title="No goals yet. Pick something to save for."
            description="Every rupee you stay under your daily spending limits automatically flows into your top-priority goal."
            action={{
              label: 'Create a goal',
              onClick: () => {
                setEditingGoal(null);
                setModalOpen(true);
              },
            }}
          />
        </section>
      ) : (
        <section
          aria-label="Your savings goals"
          className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch"
        >
          {allocation.goalProgressList.map((item, idx) => {
            const isAdding = addingForGoalId === item.goal.id;
            return (
              <article
                key={item.goal.id}
                className={`group/card h-full bg-pure-white dark:bg-dark-surface-container rounded-lg border p-6 shadow-card flex flex-col justify-between gap-5 transition-colors duration-state-change ${
                  item.isAchieved
                    ? 'border-saffron ring-1 ring-saffron/40'
                    : 'border-soft-border dark:border-dark-outline-variant hover:border-secondary-ink/40'
                }`}
              >
                <div className="space-y-4">
                  <CardHeader
                    icon="flag"
                    eyebrow="GOAL"
                    title={item.goal.name}
                    subtitle={
                      item.isAchieved
                        ? 'Target achieved'
                        : item.projectedDateISO && item.projectedDaysLeft !== null
                          ? `At this pace: ${item.projectedDaysLeft} days left`
                          : 'Keep going to see your pace'
                    }
                    badge={item.isAchieved ? 'Reached' : `${item.progressPct}%`}
                  />
                  <div className="flex items-center justify-end gap-1 -mt-2">
                    {allocation.goalProgressList.length > 1 && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => void reorderGoal(item.goal.id, 'up')}
                          aria-label={`Move ${item.goal.name} up`}
                          className="p-1.5 rounded-sm text-secondary-ink hover:text-ink disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
                        >
                          <ArrowUp weight="bold" className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            idx === allocation.goalProgressList.length - 1
                          }
                          onClick={() =>
                            void reorderGoal(item.goal.id, 'down')
                          }
                          aria-label={`Move ${item.goal.name} down`}
                          className="p-1.5 rounded-sm text-secondary-ink hover:text-ink disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
                        >
                          <ArrowDown weight="bold" className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => void deleteGoal(item.goal.id)}
                      aria-label={`Delete ${item.goal.name}`}
                      className="p-1.5 rounded-sm text-secondary-ink hover:text-overspend focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-overspend"
                    >
                      <Trash weight="duotone" className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Saved vs Target */}
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-display-md text-ink dark:text-dark-on-surface tabular-nums">
                      {formatMoney(item.totalSavedPaise, settings.currency)}
                    </span>
                    <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
                      of{' '}
                      {formatMoney(
                        item.goal.targetAmountPaise,
                        settings.currency
                      )}{' '}
                      ({item.progressPct}%)
                    </span>
                  </div>

                  {/* Progress Bar (forest green to saffron at completion) */}
                  <div className="w-full h-3 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        item.isAchieved
                          ? 'bg-saffron'
                          : 'bg-gradient-to-r from-deep-forest to-income'
                      }`}
                      style={{ width: `${item.progressPct}%` }}
                    />
                  </div>

                  {/* Split: Auto surplus vs Manual */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="p-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low">
                      <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
                        Saved from daily limits
                      </p>
                      <p className="font-display font-semibold text-headline-md text-ink dark:text-dark-on-surface tabular-nums mt-0.5">
                        {formatMoney(item.autoSavedPaise, settings.currency)}
                      </p>
                    </div>
                    <div className="p-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low">
                      <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
                        Added manually
                      </p>
                      <p className="font-display font-semibold text-headline-md text-ink dark:text-dark-on-surface tabular-nums mt-0.5">
                        {formatMoney(item.manualSavedPaise, settings.currency)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Add money inline form / button */}
                {isAdding ? (
                  <form
                    onSubmit={(e) => void handleAddMoney(e, item.goal.id)}
                    className="space-y-2 pt-2 border-t border-soft-border dark:border-dark-outline-variant"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder={`Amount (${symbol})`}
                        value={manualInput}
                        onChange={(e) => {
                          setManualError(null);
                          setManualInput(e.target.value);
                        }}
                        className="flex-1 px-3.5 py-2 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-saffron"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[14px] hover:bg-deep-forest-hover"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingForGoalId(null);
                          setManualError(null);
                        }}
                        className="px-3 py-2 rounded-md border border-soft-border dark:border-dark-outline-variant text-ink dark:text-dark-on-surface font-label font-semibold text-[14px]"
                      >
                        Cancel
                      </button>
                    </div>
                    {manualError && (
                      <p role="alert" className="font-label text-label-sm text-overspend">
                        {manualError}
                      </p>
                    )}
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAddingForGoalId(item.goal.id);
                      setManualInput('');
                      setManualError(null);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-md border border-soft-border dark:border-dark-outline-variant bg-pure-white dark:bg-dark-surface-container-high text-ink dark:text-dark-on-surface font-label font-semibold text-[15px] hover:bg-light-surface-container-low dark:hover:border-saffron transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
                  >
                    <Plus weight="bold" className="w-4 h-4" aria-hidden="true" />
                    <span>Add money</span>
                  </button>
                )}
              </article>
            );
          })}
        </section>
      )}

      <NewGoalModal
        isOpen={modalOpen}
        editingGoal={editingGoal}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
