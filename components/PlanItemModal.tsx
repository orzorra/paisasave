'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CaretDown, CircleNotch, X } from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import {
  formatMoney,
  getCurrencySymbol,
  paiseToInputString,
  parseAmountToPaise,
} from '@/lib/utils/money';
import {
  calculatePercentageSavings,
  calculateSavingsPercent,
  resolveMonthlyIncomePaise,
  suggestDailyLimitPaise,
  validatePlanItemAllocation,
} from '@/lib/calculations/plan';
import type { PlanItem, PlanItemType } from '@/types/models';

interface PlanItemFormProps {
  editingItem: PlanItem | null;
  defaultType: PlanItemType;
  onClose: () => void;
}

function PlanItemForm({
  editingItem,
  defaultType,
  onClose,
}: PlanItemFormProps) {
  const categories = usePocketwiseStore((s) => s.categories);
  const currency = usePocketwiseStore((s) => s.settings.currency);
  const currentMonth = usePocketwiseStore((s) => s.currentMonth);
  const plan = usePocketwiseStore((s) => s.plan);
  const planItems = usePocketwiseStore((s) => s.planItems);
  const transactions = usePocketwiseStore((s) => s.transactions);
  const savePlanItem = usePocketwiseStore((s) => s.savePlanItem);
  const addCategory = usePocketwiseStore((s) => s.addCategory);

  const prefersReduced = useReducedMotion();
  const amountRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  const incomePaise = resolveMonthlyIncomePaise(
    plan,
    transactions,
    currentMonth
  );

  const initialType: PlanItemType = editingItem?.type ?? defaultType;
  const defaultCatForType = (t: PlanItemType) => {
    if (t === 'savings') {
      return categories.find((c) => c.id === 'cat-savings')?.id ?? categories[0]?.id ?? 'cat-savings';
    }
    if (t === 'fixed') {
      return categories.find((c) => c.id === 'cat-rent')?.id ?? categories[0]?.id ?? 'cat-rent';
    }
    return categories.find((c) => c.id === 'cat-food')?.id ?? categories[0]?.id ?? 'cat-food';
  };

  const [type, setType] = useState<PlanItemType>(initialType);
  const [categoryId, setCategoryId] = useState<string>(
    editingItem?.categoryId ?? defaultCatForType(initialType)
  );
  const [savingsMode, setSavingsMode] = useState<'fixed' | 'percent'>('fixed');
  const [amountStr, setAmountStr] = useState<string>(
    editingItem ? paiseToInputString(editingItem.amountPaise) : ''
  );
  const [percentStr, setPercentStr] = useState<string>(
    editingItem && incomePaise > 0
      ? String(calculateSavingsPercent(incomePaise, editingItem.amountPaise))
      : '20'
  );
  const [dailyStr, setDailyStr] = useState<string>(
    editingItem?.dailyLimitPaise
      ? paiseToInputString(editingItem.dailyLimitPaise)
      : ''
  );
  const [dailyManuallyEdited, setDailyManuallyEdited] = useState<boolean>(
    Boolean(editingItem?.dailyLimitPaise)
  );
  const [otherName, setOtherName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const isOtherSelected =
    selectedCategory?.id === 'cat-other' ||
    selectedCategory?.name.toLowerCase() === 'other';

  useEffect(() => {
    const t = setTimeout(() => amountRef.current?.focus(), 30);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const parsedAmountPaise =
    type === 'savings' && savingsMode === 'percent'
      ? calculatePercentageSavings(incomePaise, Number(percentStr) || 0)
      : parseAmountToPaise(amountStr) ?? 0;

  const liveCheck = validatePlanItemAllocation(
    incomePaise,
    planItems,
    { id: editingItem?.id, amountPaise: parsedAmountPaise || 1 },
    currency
  );

  const otherAllocated = planItems
    .filter((i) => i.id !== editingItem?.id)
    .reduce((s, i) => s + i.amountPaise, 0);
  const leftAfterThisPaise = incomePaise - (otherAllocated + parsedAmountPaise);

  function handleTypeChange(nextType: PlanItemType) {
    setType(nextType);
    setError(null);
    if (!editingItem) {
      setCategoryId(defaultCatForType(nextType));
    }
  }

  function handleAmountChange(val: string) {
    setError(null);
    setAmountStr(val);
    if (type === 'spending' && !dailyManuallyEdited) {
      const p = parseAmountToPaise(val);
      if (p) {
        setDailyStr(
          paiseToInputString(suggestDailyLimitPaise(p, currentMonth))
        );
      } else {
        setDailyStr('');
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;
    if (isOtherSelected && !otherName.trim()) {
      setError('Please enter a name for Other.');
      return;
    }
    if (!parsedAmountPaise || parsedAmountPaise <= 0) {
      setError('Enter a valid amount greater than zero.');
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      let targetCategoryId = categoryId;
      if (isOtherSelected) {
        const created = await addCategory(otherName.trim(), 'Tag');
        targetCategoryId = created.id;
      }

      let dailyLimitPaise: number | undefined;
      if (type === 'spending') {
        if (dailyStr.trim()) {
          const parsedDaily = parseAmountToPaise(dailyStr);
          if (!parsedDaily) {
            setError('Daily limit must be greater than zero.');
            return;
          }
          if (parsedDaily > parsedAmountPaise) {
            setError('Daily limit cannot be greater than the monthly amount.');
            return;
          }
          dailyLimitPaise = parsedDaily;
        } else {
          dailyLimitPaise = suggestDailyLimitPaise(
            parsedAmountPaise,
            currentMonth
          );
        }
      }

      const res = await savePlanItem({
        id: editingItem?.id,
        categoryId: targetCategoryId,
        type,
        amountPaise: parsedAmountPaise,
        dailyLimitPaise,
      });

      if (!res.ok) {
        setError(res.error);
        return;
      }

      onClose();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  const symbol = getCurrencySymbol(currency);
  const selectableCategories = categories.filter(
    (c) => c.name.toLowerCase() !== 'salary'
  );

  const livePercent =
    type === 'savings' && incomePaise > 0
      ? calculateSavingsPercent(incomePaise, parsedAmountPaise)
      : 0;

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
          id="plan-modal-title"
          className="font-headline text-headline-md text-ink dark:text-dark-on-surface"
        >
          {editingItem ? 'Edit plan item' : 'Add to plan'}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-pure-white dark:bg-dark-surface-container-high text-secondary-ink dark:text-dark-on-surface-variant border border-soft-border dark:border-dark-outline-variant hover:text-ink dark:hover:text-dark-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
        >
          <X weight="bold" className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      {/* Type Selector */}
      <div
        className="grid grid-cols-3 gap-1.5 p-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant"
        role="group"
        aria-label="Plan item type"
      >
        {(
          [
            { id: 'savings', label: 'Savings' },
            { id: 'fixed', label: 'Fixed cost' },
            { id: 'spending', label: 'Spending' },
          ] as { id: PlanItemType; label: string }[]
        ).map((t) => {
          const active = type === t.id;
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={active}
              onClick={() => handleTypeChange(t.id)}
              className={`py-2 rounded-sm font-label font-semibold text-label-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
                active
                  ? 'bg-deep-forest text-light-on-primary'
                  : 'text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Category Picker */}
      <label className="flex flex-col gap-1.5">
        <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
          Category
        </span>
        <div className="relative">
          <select
            value={categoryId}
            onChange={(e) => {
              setError(null);
              setCategoryId(e.target.value);
            }}
            className="w-full appearance-none pl-4 pr-10 py-3 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
          >
            {selectableCategories.map((c) => (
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

      {isOtherSelected && (
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
            Name (required for Other)
          </span>
          <input
            type="text"
            required
            placeholder="e.g., Gym membership or Subscriptions"
            value={otherName}
            onChange={(e) => {
              setError(null);
              setOtherName(e.target.value);
            }}
            className="w-full px-4 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface placeholder:text-secondary-ink dark:placeholder:text-dark-on-surface-variant focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
          />
        </label>
      )}

      {/* Savings Mode Toggle */}
      {type === 'savings' && (
        <div className="flex items-center justify-between gap-3">
          <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
            Set savings as
          </span>
          <div className="inline-flex p-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant">
            <button
              type="button"
              onClick={() => setSavingsMode('fixed')}
              className={`px-3 py-1 rounded-sm font-label text-label-sm ${
                savingsMode === 'fixed'
                  ? 'bg-deep-forest text-light-on-primary'
                  : 'text-secondary-ink dark:text-dark-on-surface-variant'
              }`}
            >
              Fixed ({symbol})
            </button>
            <button
              type="button"
              onClick={() => setSavingsMode('percent')}
              className={`px-3 py-1 rounded-sm font-label text-label-sm ${
                savingsMode === 'percent'
                  ? 'bg-deep-forest text-light-on-primary'
                  : 'text-secondary-ink dark:text-dark-on-surface-variant'
              }`}
            >
              % of income
            </button>
          </div>
        </div>
      )}

      {/* Amount Input */}
      {type === 'savings' && savingsMode === 'percent' ? (
        <div className="space-y-1.5">
          <label
            htmlFor="plan-percent-input"
            className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant"
          >
            Percentage of monthly income
          </label>
          <div className="relative flex items-center rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-deep-forest dark:border-saffron px-4 py-3">
            <input
              ref={amountRef}
              id="plan-percent-input"
              type="number"
              min="1"
              max="100"
              value={percentStr}
              onChange={(e) => {
                setError(null);
                setPercentStr(e.target.value);
              }}
              className="w-full bg-transparent border-none p-0 font-display text-display-md text-ink dark:text-dark-on-surface tabular-nums focus:outline-none focus:ring-0"
            />
            <span className="font-display text-display-md text-secondary-ink dark:text-dark-on-surface-variant ml-2">
              %
            </span>
          </div>
          <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
            Equals {formatMoney(parsedAmountPaise, currency)} of{' '}
            {formatMoney(incomePaise, currency)}
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <label
            htmlFor="plan-amount-input"
            className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant"
          >
            Monthly amount ({symbol})
          </label>
          <div className="relative flex items-center rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-deep-forest dark:border-saffron px-4 py-3">
            <span
              className="font-display text-display-md text-ink dark:text-dark-on-surface mr-2 select-none"
              aria-hidden="true"
            >
              {symbol}
            </span>
            <input
              ref={amountRef}
              id="plan-amount-input"
              type="text"
              inputMode="decimal"
              placeholder="0"
              value={amountStr}
              onChange={(e) => handleAmountChange(e.target.value)}
              className="w-full bg-transparent border-none p-0 font-display text-display-md text-ink dark:text-dark-on-surface tabular-nums focus:outline-none focus:ring-0"
            />
          </div>
          {type === 'savings' && incomePaise > 0 && parsedAmountPaise > 0 && (
            <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
              {livePercent}% of your {formatMoney(incomePaise, currency)} income
            </p>
          )}
        </div>
      )}

      {/* Optional Daily Limit for Spending */}
      {type === 'spending' && (
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
            Daily limit ({symbol}) — auto-suggested
          </span>
          <input
            type="text"
            inputMode="decimal"
            placeholder="Auto"
            value={dailyStr}
            onChange={(e) => {
              setDailyManuallyEdited(true);
              setDailyStr(e.target.value);
            }}
            className="w-full px-4 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface tabular-nums focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
          />
        </label>
      )}

      {/* Live Preview of Left to plan after this */}
      <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant flex items-center justify-between">
        <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
          Left to plan after this
        </span>
        <span
          className={`font-display text-headline-md font-semibold tabular-nums ${
            leftAfterThisPaise < 0
              ? 'text-overspend dark:text-dark-error'
              : 'text-saffron'
          }`}
        >
          {formatMoney(leftAfterThisPaise, currency)}
        </span>
      </div>

      {(error || (!liveCheck.ok && parsedAmountPaise > 0)) && (
        <p
          role="alert"
          className="font-label text-label-md text-overspend dark:text-dark-error"
        >
          {error || (!liveCheck.ok ? liveCheck.error : '')}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] transition-colors duration-state-change hover:bg-deep-forest-hover disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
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
            : editingItem
              ? 'Save changes'
              : 'Add to plan'}
        </span>
      </button>
    </motion.form>
  );
}

interface PlanItemModalProps {
  isOpen: boolean;
  editingItem: PlanItem | null;
  defaultType: PlanItemType;
  onClose: () => void;
}

export function PlanItemModal({
  isOpen,
  editingItem,
  defaultType,
  onClose,
}: PlanItemModalProps) {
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
          aria-labelledby="plan-modal-title"
        >
          <PlanItemForm
            key={editingItem?.id ?? defaultType}
            editingItem={editingItem}
            defaultType={defaultType}
            onClose={onClose}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
