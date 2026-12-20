'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CircleNotch, X } from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import {
  formatMoney,
  getCurrencySymbol,
  paiseToInputString,
  parseAmountToPaise,
} from '@/lib/utils/money';
import { calculateRequiredDailySaving } from '@/lib/calculations/goals';
import { GoalIcon } from './GoalIcon';
import type { Goal, GoalIconKey } from '@/types/models';

const GOAL_ICONS: GoalIconKey[] = [
  'DeviceMobile',
  'AirplaneTilt',
  'House',
  'Car',
  'GraduationCap',
  'Heart',
  'PiggyBank',
  'Target',
];

function GoalForm({
  editingGoal,
  onClose,
}: {
  editingGoal: Goal | null;
  onClose: () => void;
}) {
  const currency = usePocketwiseStore((s) => s.settings.currency);
  const saveGoal = usePocketwiseStore((s) => s.saveGoal);
  const prefersReduced = useReducedMotion();
  const nameRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState(editingGoal?.name ?? '');
  const [targetStr, setTargetStr] = useState(
    editingGoal ? paiseToInputString(editingGoal.targetAmountPaise) : ''
  );
  const [targetDate, setTargetDate] = useState(editingGoal?.targetDate ?? '');
  const [iconKey, setIconKey] = useState<GoalIconKey>(
    editingGoal?.iconKey ?? 'DeviceMobile'
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => nameRef.current?.focus(), 30);
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const targetPaise = parseAmountToPaise(targetStr) ?? 0;
  const requiredDaily = calculateRequiredDailySaving(
    targetPaise,
    targetDate || undefined
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;
    if (!name.trim()) {
      setError('Enter a name for your goal.');
      return;
    }
    if (!targetPaise || targetPaise <= 0) {
      setError('Enter a target amount greater than zero.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await saveGoal({
        id: editingGoal?.id,
        name: name.trim(),
        targetAmountPaise: targetPaise,
        targetDate: targetDate || undefined,
        iconKey,
      });
      onClose();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const symbol = getCurrencySymbol(currency);

  return (
    <motion.form
      onSubmit={handleSubmit}
      initial={prefersReduced ? false : { opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.18 }}
      className="w-[480px] max-w-full bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-5 sm:p-7 shadow-xl space-y-5 max-h-[92vh] overflow-y-auto"
    >
      <header className="flex items-center justify-between">
        <h2
          id="goal-modal-title"
          className="font-headline text-headline-md text-ink dark:text-dark-on-surface"
        >
          {editingGoal ? 'Edit goal' : 'New goal'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-pure-white dark:bg-dark-surface-container-high text-secondary-ink dark:text-dark-on-surface-variant border border-soft-border dark:border-dark-outline-variant hover:text-ink dark:hover:text-dark-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
        >
          <X weight="bold" className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      <label className="flex flex-col gap-1.5">
        <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
          Goal name
        </span>
        <input
          ref={nameRef}
          type="text"
          placeholder="iPhone 17"
          value={name}
          onChange={(e) => {
            setError(null);
            setName(e.target.value);
          }}
          className="w-full px-4 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface placeholder:text-secondary-ink dark:placeholder:text-dark-on-surface-variant focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
        />
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
            Target amount ({symbol})
          </span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="80000"
            value={targetStr}
            onChange={(e) => {
              setError(null);
              setTargetStr(e.target.value);
            }}
            className="w-full px-4 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface tabular-nums focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
            Target date (optional)
          </span>
          <input
            type="date"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value)}
            className="w-full px-4 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface tabular-nums focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
          />
        </label>
      </div>

      {/* Icon Picker */}
      <div className="space-y-2">
        <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
          Icon
        </span>
        <div className="grid grid-cols-4 gap-2">
          {GOAL_ICONS.map((key) => {
            const active = iconKey === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                aria-label={key}
                onClick={() => setIconKey(key)}
                className={`py-3 rounded-md border inline-flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
                  active
                    ? 'bg-deep-forest text-light-on-primary border-deep-forest ring-2 ring-saffron ring-offset-1'
                    : 'bg-pure-white dark:bg-dark-surface-container-low text-ink dark:text-dark-on-surface border-soft-border dark:border-dark-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                <GoalIcon name={key} className="w-5 h-5" />
              </button>
            );
          })}
        </div>
      </div>

      {requiredDaily !== null && targetDate && (
        <p className="p-3.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
          You&apos;d need to save about{' '}
          <span className="font-semibold text-ink dark:text-dark-on-surface">
            {formatMoney(requiredDaily, currency)}
          </span>{' '}
          per day to reach this by{' '}
          {new Intl.DateTimeFormat('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          }).format(new Date(targetDate))}
          .
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="font-label text-label-md text-overspend dark:text-dark-error"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover disabled:opacity-70 disabled:cursor-not-allowed transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
      >
        {submitting && (
          <CircleNotch
            weight="bold"
            className="w-4 h-4 animate-spin motion-reduce:animate-none shrink-0"
            aria-hidden="true"
          />
        )}
        <span>
          {submitting
            ? 'Saving...'
            : editingGoal
              ? 'Save changes'
              : 'Create goal'}
        </span>
      </button>
    </motion.form>
  );
}

export function NewGoalModal({
  isOpen,
  editingGoal,
  onClose,
}: {
  isOpen: boolean;
  editingGoal: Goal | null;
  onClose: () => void;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="fixed inset-0 bg-ink/55 z-40 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="goal-modal-title"
        >
          <GoalForm
            key={editingGoal?.id ?? 'new'}
            editingGoal={editingGoal}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
