'use client';

import { useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Warning } from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import { formatMoney } from '@/lib/utils/money';

export function OverspendWarningModal() {
  const modal = usePocketwiseStore((s) => s.overspendModal);
  const currency = usePocketwiseStore((s) => s.settings.currency);
  const goals = usePocketwiseStore((s) => s.goals);
  const dismissOverspendModal = usePocketwiseStore(
    (s) => s.dismissOverspendModal
  );
  const undoOverspendTransaction = usePocketwiseStore(
    (s) => s.undoOverspendTransaction
  );

  const prefersReduced = useReducedMotion();
  const primaryBtnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const topActiveGoal = useMemo(
    () =>
      [...goals]
        .filter((g) => g.status === 'active')
        .sort((a, b) => a.priority - b.priority)[0] ?? null,
    [goals]
  );

  useEffect(() => {
    if (!modal) return;
    const t = setTimeout(() => primaryBtnRef.current?.focus(), 40);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        dismissOverspendModal();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => !el.hasAttribute('disabled'));
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [modal, dismissOverspendModal]);

  return (
    <AnimatePresence>
      {modal && (
        <motion.div
          initial={prefersReduced ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) dismissOverspendModal();
          }}
          style={{ backgroundColor: 'rgba(8, 14, 13, 0.78)' }}
          className="fixed inset-0 z-50 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="overspend-modal-title"
        >
          <motion.div
            ref={dialogRef}
            initial={prefersReduced ? false : { opacity: 0, x: 0 }}
            animate={
              prefersReduced
                ? { opacity: 1 }
                : { opacity: 1, x: [0, -4, 4, -2, 2, 0] }
            }
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-[720px] bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-5 sm:p-6 shadow-2xl grid grid-cols-1 md:grid-cols-12 gap-6 items-center max-h-[92vh] overflow-y-auto"
          >
            {/* Left Guardian Image (~45%) */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="md:col-span-5 relative rounded-[20px] overflow-hidden bg-deep-forest"
            >
              <Image
                src="/images/broki-guardian.png"
                alt="Warning: you are over budget"
                width={640}
                height={856}
                priority={false}
                className="w-full h-auto block"
              />
              <div
                className="absolute inset-0 bg-deep-forest/15 pointer-events-none"
                aria-hidden="true"
              />
              <div
                className="absolute inset-0 pointer-events-none shadow-[inset_0_0_40px_rgba(8,14,13,0.45)]"
                aria-hidden="true"
              />
            </motion.div>

            {/* Right Content */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: prefersReduced ? 0 : 0.05 }}
              className="md:col-span-7 space-y-4"
            >
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-overspend-soft dark:bg-dark-surface-container-high text-on-overspend-soft dark:text-dark-error font-label font-semibold text-label-sm">
                <Warning weight="duotone" className="w-4 h-4" aria-hidden="true" />
                <span>Over budget</span>
              </div>

              <div className="space-y-1">
                <p className="font-display font-semibold text-[18px] text-deep-forest dark:text-saffron">
                  Broki says:
                </p>
                <h2
                  id="overspend-modal-title"
                  className="font-display font-semibold text-[30px] sm:text-[36px] leading-[1.12] tracking-[-0.02em] text-ink dark:text-dark-on-surface"
                >
                  {modal.wasAlreadyOver
                    ? 'Still over budget.'
                    : "You're out of budget."}
                </h2>
                <p className="font-body text-[18px] sm:text-[20px] text-secondary-ink dark:text-dark-on-surface-variant">
                  Focus. Focus.
                </p>
              </div>

              {/* Stats Block */}
              <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
                      Category
                    </p>
                    <p className="font-headline font-semibold text-title-md text-ink dark:text-dark-on-surface mt-0.5">
                      {modal.categoryName}
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
                      Daily limit
                    </p>
                    <p className="font-display font-semibold text-[20px] text-ink dark:text-dark-on-surface tabular-nums">
                      {formatMoney(modal.dailyLimitPaise, currency)}
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
                      Spent today
                    </p>
                    <p className="font-display font-semibold text-[20px] text-ink dark:text-dark-on-surface tabular-nums">
                      {formatMoney(modal.spentTodayPaise, currency)}
                    </p>
                  </div>
                  <div>
                    <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
                      Over by
                    </p>
                    <p className="font-display font-semibold text-[22px] text-overspend dark:text-dark-error tabular-nums">
                      {formatMoney(modal.overByPaise, currency)}
                    </p>
                  </div>
                </div>
                <p className="pt-2 border-t border-soft-border dark:border-dark-outline-variant font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
                  This entry:{' '}
                  <span className="font-semibold text-ink dark:text-dark-on-surface">
                    {formatMoney(modal.entryAmountPaise, currency)}
                  </span>
                </p>
              </div>

              <p className="font-body text-[15px] text-secondary-ink dark:text-dark-on-surface-variant">
                {topActiveGoal
                  ? `This costs your ${topActiveGoal.name} goal ${formatMoney(modal.overByPaise, currency)} today.`
                  : 'Tomorrow is a fresh start. Your savings goal is waiting.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  ref={primaryBtnRef}
                  type="button"
                  onClick={dismissOverspendModal}
                  className="px-5 py-3 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
                >
                  I&apos;ll stay on track
                </button>
                <button
                  type="button"
                  onClick={() => void undoOverspendTransaction()}
                  className="px-4 py-3 rounded-md text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface font-label font-semibold text-[15px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
                >
                  Undo this entry
                </button>
              </div>
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
