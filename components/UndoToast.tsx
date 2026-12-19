'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowCounterClockwise, X } from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import { formatMoney } from '@/lib/utils/money';

export function UndoToast() {
  const lastDeletedTx = usePocketwiseStore((s) => s.lastDeletedTx);
  const lastDeletedPlanItem = usePocketwiseStore((s) => s.lastDeletedPlanItem);
  const lastDeletedContribution = usePocketwiseStore(
    (s) => s.lastDeletedContribution
  );
  const categories = usePocketwiseStore((s) => s.categories);
  const goals = usePocketwiseStore((s) => s.goals);
  const currency = usePocketwiseStore((s) => s.settings.currency);
  const undoDelete = usePocketwiseStore((s) => s.undoDelete);
  const dismissUndo = usePocketwiseStore((s) => s.dismissUndo);
  const undoDeletePlanItem = usePocketwiseStore((s) => s.undoDeletePlanItem);
  const dismissPlanUndo = usePocketwiseStore((s) => s.dismissPlanUndo);
  const undoGoalContribution = usePocketwiseStore(
    (s) => s.undoGoalContribution
  );
  const dismissGoalContributionUndo = usePocketwiseStore(
    (s) => s.dismissGoalContributionUndo
  );
  const prefersReduced = useReducedMotion();

  const activeKind = lastDeletedTx
    ? 'tx'
    : lastDeletedPlanItem
      ? 'plan'
      : lastDeletedContribution
        ? 'contrib'
        : null;

  useEffect(() => {
    if (!activeKind) return;
    const timer = setTimeout(() => {
      if (activeKind === 'tx') dismissUndo();
      else if (activeKind === 'plan') dismissPlanUndo();
      else dismissGoalContributionUndo();
    }, 5000);
    return () => clearTimeout(timer);
  }, [activeKind, dismissUndo, dismissPlanUndo, dismissGoalContributionUndo]);

  const message = lastDeletedTx
    ? `Removed ${lastDeletedTx.note || 'entry'} (${formatMoney(lastDeletedTx.amountPaise, currency)})`
    : lastDeletedPlanItem
      ? `Removed ${
          categories.find((c) => c.id === lastDeletedPlanItem.categoryId)
            ?.name ?? 'plan item'
        } (${formatMoney(lastDeletedPlanItem.amountPaise, currency)})`
      : lastDeletedContribution
        ? `Added ${formatMoney(lastDeletedContribution.amountPaise, currency)} to ${
            goals.find((g) => g.id === lastDeletedContribution.goalId)?.name ??
            'goal'
          }`
        : '';

  return (
    <AnimatePresence>
      {activeKind && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={prefersReduced ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.18 }}
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-6 sm:right-6 z-50 flex items-center justify-between sm:justify-start gap-4 px-4 sm:px-5 py-3.5 rounded-md bg-deep-forest text-light-on-primary shadow-lg border border-deep-forest-hover"
        >
          <span className="font-body text-body-md">{message}</span>
          <button
            type="button"
            onClick={() =>
              void (activeKind === 'tx'
                ? undoDelete()
                : activeKind === 'plan'
                  ? undoDeletePlanItem()
                  : undoGoalContribution())
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-saffron text-on-saffron font-label font-semibold text-label-md hover:bg-saffron-soft transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary"
          >
            <ArrowCounterClockwise weight="duotone" className="w-4 h-4" aria-hidden="true" />
            Undo
          </button>
          <button
            type="button"
            onClick={
              activeKind === 'tx'
                ? dismissUndo
                : activeKind === 'plan'
                  ? dismissPlanUndo
                  : dismissGoalContributionUndo
            }
            aria-label="Dismiss notification"
            className="p-1 rounded-sm text-light-on-primary/70 hover:text-light-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
          >
            <X weight="bold" className="w-4 h-4" aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
