'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { ArrowRight } from '@phosphor-icons/react';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';

const STORAGE_KEY = 'pocketwise_data';

function hasLocalGuestData(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as {
      transactions?: unknown[];
      budgets?: unknown[];
      planItems?: unknown[];
      goals?: unknown[];
    };
    return Boolean(
      (parsed.transactions && parsed.transactions.length > 0) ||
        (parsed.budgets && parsed.budgets.length > 0) ||
        (parsed.planItems && parsed.planItems.length > 0) ||
        (parsed.goals && parsed.goals.length > 0)
    );
  } catch {
    return false;
  }
}

function subscribeLocalStorage(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', onStoreChange);
  return () => window.removeEventListener('storage', onStoreChange);
}

export function useVisitorAuthState(): {
  isReturning: boolean;
  hasSession: boolean;
} {
  const hasLocal = useSyncExternalStore(
    subscribeLocalStorage,
    hasLocalGuestData,
    () => false
  );
  const [hasSession, setHasSession] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let active = true;

    const supabase = getSupabaseBrowserClient();
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active && data.session?.user) {
          setHasSession(true);
        }
      })
      .catch(() => {
        // Ignore session check failures on landing page
      });

    return () => {
      active = false;
    };
  }, []);

  return {
    isReturning: hasLocal || hasSession,
    hasSession,
  };
}

export function LandingTopCta() {
  const { isReturning, hasSession } = useVisitorAuthState();

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      {!hasSession && (
        <>
          <Link
            href="/auth/login"
            className="px-3 py-2 rounded-md font-label font-semibold text-[14px] sm:text-[15px] text-ink hover:bg-light-surface-container-low transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
          >
            Log in
          </Link>
          <Link
            href="/auth/signup"
            className="px-3 py-2 rounded-md border border-soft-border bg-pure-white font-label font-semibold text-[14px] sm:text-[15px] text-deep-forest hover:bg-light-surface-container-low transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
          >
            Sign up
          </Link>
        </>
      )}
      <Link
        href="/app"
        className="inline-flex items-center justify-center gap-1.5 min-w-[118px] px-4 py-2 rounded-md bg-saffron text-on-saffron font-label font-semibold text-[14px] sm:text-[15px] shadow-sm hover:bg-saffron-soft hover:-translate-y-0.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-forest focus-visible:ring-offset-2"
      >
        <span>{isReturning ? 'Start saving' : 'Start free'}</span>
        <ArrowRight weight="bold" className="w-4 h-4" aria-hidden="true" />
      </Link>
    </div>
  );
}

export function LandingHeroCta() {
  const { isReturning, hasSession } = useVisitorAuthState();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/app"
          className="inline-flex items-center justify-center gap-2 min-w-[160px] px-6 py-3.5 rounded-md bg-saffron text-on-saffron font-label font-semibold text-[16px] shadow-card hover:bg-saffron-soft hover:-translate-y-0.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-forest focus-visible:ring-offset-2"
        >
          <span>{isReturning ? 'Start saving' : 'Start free'}</span>
          <ArrowRight weight="bold" className="w-4 h-4" aria-hidden="true" />
        </Link>
        {!hasSession && (
          <>
            <Link
              href="/auth/login"
              className="inline-flex items-center justify-center px-5 py-3.5 rounded-md border border-soft-border bg-pure-white text-ink font-label font-semibold text-[16px] shadow-card hover:bg-light-surface-container-low hover:-translate-y-0.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
            >
              Log in
            </Link>
            <Link
              href="/auth/signup"
              className="inline-flex items-center justify-center px-3 py-3 font-label font-semibold text-[15px] text-deep-forest hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron rounded-sm"
            >
              Sign up
            </Link>
          </>
        )}
      </div>
      <p className="font-label text-[14px] text-secondary-ink min-h-[20px]">
        {isReturning
          ? 'Welcome back — your workspace is ready.'
          : 'Free. No sign-up needed to try.'}
      </p>
    </div>
  );
}
