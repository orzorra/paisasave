'use client';

import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Warning, X } from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';

export function OverspendToast() {
  const message = usePocketwiseStore((s) => s.overspendToast);
  const dismiss = usePocketwiseStore((s) => s.dismissOverspendToast);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => dismiss(), 5000);
    return () => clearTimeout(t);
  }, [message, dismiss]);

  return (
    <AnimatePresence>
      {message && (
        <motion.div
          key={message}
          role="status"
          aria-live="polite"
          initial={prefersReduced ? false : { opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
          transition={{ duration: 0.18 }}
          className="fixed top-5 left-4 right-4 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto sm:w-auto sm:min-w-[320px] z-50 flex items-center justify-between gap-3 px-4 py-3 rounded-md bg-overspend text-light-on-primary shadow-xl border border-light-on-primary/15"
        >
          <span className="inline-flex items-center gap-2 font-label font-medium text-[14px]">
            <Warning weight="duotone" className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>{message}</span>
          </span>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss warning"
            className="p-1 rounded-sm text-light-on-primary/80 hover:text-light-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary"
          >
            <X weight="bold" className="w-4 h-4" aria-hidden="true" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
