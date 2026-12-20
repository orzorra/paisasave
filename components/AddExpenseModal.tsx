'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Backspace, CircleNotch, Plus, X } from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import {
  getCurrencySymbol,
  paiseToInputString,
  parseAmountToPaise,
} from '@/lib/utils/money';
import { toLocalDateInputValue } from '@/lib/utils/dates';
import type { Transaction, TransactionType } from '@/types/models';

function AddExpenseForm({
  editingTx,
  closeModal,
}: {
  editingTx: Transaction | null;
  closeModal: () => void;
}) {
  const categories = usePocketwiseStore((s) => s.categories);
  const currency = usePocketwiseStore((s) => s.settings.currency);
  const addTransaction = usePocketwiseStore((s) => s.addTransaction);
  const updateTransaction = usePocketwiseStore((s) => s.updateTransaction);
  const deleteTransaction = usePocketwiseStore((s) => s.deleteTransaction);
  const addCategory = usePocketwiseStore((s) => s.addCategory);

  const prefersReduced = useReducedMotion();
  const amountRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  const [type, setType] = useState<TransactionType>(
    editingTx?.type ?? 'expense'
  );
  const [amountStr, setAmountStr] = useState(
    editingTx ? paiseToInputString(editingTx.amountPaise) : ''
  );
  const [categoryId, setCategoryId] = useState(
    editingTx?.categoryId ?? categories[0]?.id ?? 'cat-petrol'
  );
  const [note, setNote] = useState(editingTx?.note ?? '');
  const [dateStr, setDateStr] = useState(
    editingTx
      ? toLocalDateInputValue(new Date(editingTx.date))
      : toLocalDateInputValue()
  );
  const [error, setError] = useState<string | null>(null);
  const [showCustomCat, setShowCustomCat] = useState(false);
  const [customCatName, setCustomCatName] = useState('');

  useEffect(() => {
    const t = setTimeout(() => amountRef.current?.focus(), 30);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeModal();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeModal]);

  function handleKeypad(key: string) {
    setError(null);
    if (key === 'back') {
      setAmountStr((prev) => prev.slice(0, -1));
    } else if (key === '.') {
      setAmountStr((prev) => (prev.includes('.') ? prev : (prev || '0') + '.'));
    } else {
      setAmountStr((prev) => {
        if (prev === '0') return key;
        const dotIdx = prev.indexOf('.');
        if (dotIdx !== -1 && prev.length - dotIdx > 2) return prev;
        return prev + key;
      });
    }
    amountRef.current?.focus();
  }

  async function handleAddCustomCategory() {
    const trimmed = customCatName.trim();
    if (!trimmed) return;
    const created = await addCategory(trimmed, 'Tag');
    setCategoryId(created.id);
    setCustomCatName('');
    setShowCustomCat(false);
  }

  const selectedCategory = categories.find((c) => c.id === categoryId);
  const isOtherSelected =
    selectedCategory?.id === 'cat-other' ||
    selectedCategory?.name.toLowerCase() === 'other';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current) return;
    const paise = parseAmountToPaise(amountStr);
    if (!paise) {
      setError('Enter a valid amount greater than zero.');
      amountRef.current?.focus();
      return;
    }
    if (!categoryId) {
      setError('Please select a category.');
      return;
    }
    if (isOtherSelected && !note.trim()) {
      setError('Please enter a name or note for Other.');
      return;
    }

    const todayStr = toLocalDateInputValue();
    let isoDate: string;
    if (dateStr === todayStr) {
      isoDate = editingTx ? editingTx.date : new Date().toISOString();
    } else {
      const [y, m, d] = dateStr.split('-').map(Number);
      isoDate = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0).toISOString();
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      if (editingTx) {
        await updateTransaction({
          ...editingTx,
          type,
          amountPaise: paise,
          categoryId,
          note: note.trim(),
          date: isoDate,
        });
      } else {
        await addTransaction({
          type,
          amountPaise: paise,
          categoryId,
          note: note.trim(),
          date: isoDate,
        });
      }
      closeModal();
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
      {/* Modal Header */}
      <header className="flex items-center justify-between">
        <h2
          id="modal-title"
          className="font-headline text-headline-md text-ink dark:text-dark-on-surface"
        >
          {editingTx ? 'Edit entry' : 'Add entry'}
        </h2>
        <button
          type="button"
          onClick={closeModal}
          aria-label="Close modal"
          className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-pure-white dark:bg-dark-surface-container-high text-secondary-ink dark:text-dark-on-surface-variant border border-soft-border dark:border-dark-outline-variant hover:text-ink dark:hover:text-dark-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
        >
          <X weight="bold" className="w-5 h-5" aria-hidden="true" />
        </button>
      </header>

      {/* Money out / Money in Toggle */}
      <div
        className="grid grid-cols-2 gap-2 p-1 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant"
        role="group"
        aria-label="Entry type"
      >
        <button
          type="button"
          aria-pressed={type === 'expense'}
          onClick={() => setType('expense')}
          className={`py-2.5 rounded-sm font-title text-title-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
            type === 'expense'
              ? 'bg-deep-forest text-light-on-primary'
              : 'bg-transparent text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface'
          }`}
        >
          Money out
        </button>
        <button
          type="button"
          aria-pressed={type === 'income'}
          onClick={() => setType('income')}
          className={`py-2.5 rounded-sm font-title text-title-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
            type === 'income'
              ? 'bg-income text-light-on-primary'
              : 'bg-transparent text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface'
          }`}
        >
          Money in
        </button>
      </div>

      {/* Large Amount Input */}
      <div className="space-y-1.5">
        <label
          htmlFor="amount-input"
          className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant"
        >
          Amount
        </label>
        <div className="relative flex items-center rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border-2 border-deep-forest dark:border-saffron ring-2 ring-saffron/60 px-4 py-3">
          <span
            className="font-display text-display-md text-ink dark:text-dark-on-surface mr-2 select-none"
            aria-hidden="true"
          >
            {symbol}
          </span>
          <input
            ref={amountRef}
            id="amount-input"
            type="text"
            inputMode="decimal"
            placeholder="0"
            value={amountStr}
            onChange={(e) => {
              setError(null);
              setAmountStr(e.target.value);
            }}
            aria-label={`Amount in ${currency}`}
            className="w-full bg-transparent border-none p-0 font-display text-display-md text-ink dark:text-dark-on-surface tabular-nums focus:outline-none focus:ring-0"
          />
        </div>
        {error && (
          <p role="alert" className="font-label text-label-md text-overspend dark:text-dark-error">
            {error}
          </p>
        )}
      </div>

      {/* Number Keypad */}
      <div className="grid grid-cols-3 gap-2" aria-label="Number keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'].map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => handleKeypad(key)}
            className="py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-outline-variant text-ink dark:text-dark-on-surface font-headline text-headline-sm tabular-nums transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
          >
            {key}
          </button>
        ))}
        <button
          type="button"
          onClick={() => handleKeypad('back')}
          aria-label="Backspace"
          className="py-2.5 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high hover:bg-light-surface-container-high dark:hover:bg-dark-outline-variant text-ink dark:text-dark-on-surface inline-flex items-center justify-center transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
        >
          <Backspace weight="duotone" className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Category Chips */}
      <div className="space-y-2">
        <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
          Category
        </p>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const selected = cat.id === categoryId;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setCategoryId(cat.id);
                  if (cat.name.toLowerCase() === 'salary' && !editingTx) {
                    setType('income');
                  }
                }}
                className={`px-3.5 py-2 rounded-md font-label text-label-md transition-colors duration-state-change focus-visible:outline-none ${
                  selected
                    ? 'bg-deep-forest text-light-on-primary border border-deep-forest ring-2 ring-saffron ring-offset-2 dark:ring-offset-dark-surface-container'
                    : 'bg-pure-white dark:bg-dark-surface-container-low text-ink dark:text-dark-on-surface border border-soft-border dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high focus-visible:ring-2 focus-visible:ring-saffron'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
          {!showCustomCat ? (
            <button
              type="button"
              onClick={() => setShowCustomCat(true)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-md border border-dashed border-secondary-ink/50 text-secondary-ink dark:text-dark-on-surface-variant font-label text-label-md hover:text-ink dark:hover:text-dark-on-surface hover:border-deep-forest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
            >
              <Plus weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
              Custom
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Category name"
                value={customCatName}
                onChange={(e) => setCustomCatName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleAddCustomCategory();
                  }
                }}
                className="w-36 px-3 py-1.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-label-md text-ink dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-saffron"
              />
              <button
                type="button"
                onClick={() => void handleAddCustomCategory()}
                className="px-3 py-1.5 rounded-md bg-deep-forest text-light-on-primary font-label text-label-md hover:bg-deep-forest-hover"
              >
                Add
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Optional Note & Date */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
            {isOtherSelected ? 'Name (required for Other)' : 'Note (optional)'}
          </span>
          <input
            type="text"
            required={isOtherSelected}
            placeholder={
              isOtherSelected ? 'e.g., Stationery or Gift' : 'e.g., Highway refill'
            }
            value={note}
            onChange={(e) => {
              setError(null);
              setNote(e.target.value);
            }}
            className="w-full px-3.5 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface placeholder:text-secondary-ink dark:placeholder:text-dark-on-surface-variant focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
            Date
          </span>
          <input
            type="date"
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface tabular-nums focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
          />
        </label>
      </div>

      {/* Primary Save & Optional Delete */}
      <div className="space-y-2.5">
        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-3 px-6 rounded-md bg-deep-forest text-light-on-primary font-title text-title-md transition-all duration-150 hover:bg-deep-forest-hover disabled:opacity-70 disabled:cursor-not-allowed active:translate-y-[2px] motion-reduce:active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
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
              : editingTx
                ? 'Save changes'
                : 'Save'}
          </span>
        </button>

        {editingTx && (
          <button
            type="button"
            disabled={submitting}
            onClick={async () => {
              if (submittingRef.current) return;
              submittingRef.current = true;
              setSubmitting(true);
              try {
                await deleteTransaction(editingTx.id);
                closeModal();
              } finally {
                submittingRef.current = false;
                setSubmitting(false);
              }
            }}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 py-2.5 px-6 rounded-md bg-overspend-soft text-on-overspend-soft dark:bg-dark-surface-container-high dark:text-dark-error font-label font-semibold text-[15px] hover:bg-overspend hover:text-light-on-primary disabled:opacity-70 disabled:cursor-not-allowed active:translate-y-[2px] motion-reduce:active:translate-y-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-overspend"
          >
            {submitting && (
              <CircleNotch
                weight="bold"
                className="w-4 h-4 animate-spin motion-reduce:animate-none shrink-0"
                aria-hidden="true"
              />
            )}
            <span>Delete entry</span>
          </button>
        )}
      </div>
    </motion.form>
  );
}

export function AddExpenseModal() {
  const isOpen = usePocketwiseStore((s) => s.isAddModalOpen);
  const editingTx = usePocketwiseStore((s) => s.editingTx);
  const closeModal = usePocketwiseStore((s) => s.closeAddModal);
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
            if (e.target === e.currentTarget) closeModal();
          }}
          className="fixed inset-0 bg-ink/55 z-40 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <AddExpenseForm
            key={editingTx?.id ?? 'new'}
            editingTx={editingTx}
            closeModal={closeModal}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
