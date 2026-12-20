'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChartBar,
  CloudCheck,
  DeviceMobile,
  Flag,
  House,
  List,
  Plus,
  PlusCircle,
  SignIn,
  SignOut,
  Wallet,
  X,
} from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import { parseQuickAdd } from '@/lib/parsers/quickAdd';
import { formatHeaderDate } from '@/lib/utils/dates';
import { formatMoney } from '@/lib/utils/money';
import { ThemeAndFontSync } from './ThemeAndFontSync';
import { AddExpenseModal } from './AddExpenseModal';
import { OverspendWarningModal } from './OverspendWarningModal';
import { OverspendToast } from './OverspendToast';
import { SidebarIcon, type SidebarNavIconKey } from './SidebarIcon';
import { UndoToast } from './UndoToast';
import { useCurrentDate } from '@/hooks/useCurrentDate';

interface AppShellProps {
  title: string;
  children: React.ReactNode;
}

const NAV_ITEMS: { href: string; label: string; icon: SidebarNavIconKey }[] = [
  { href: '/app', label: 'Today', icon: 'today' },
  { href: '/app/budgets', label: 'Budgets', icon: 'budgets' },
  { href: '/app/goals', label: 'Goals', icon: 'goals' },
  { href: '/app/insights', label: 'Insights', icon: 'insights' },
  { href: '/app/settings', label: 'Settings', icon: 'settings' },
];

function getProfileInitials(email?: string | null): string {
  if (!email) return 'GU';
  const local = email.split('@')[0]?.trim() ?? '';
  if (!local) return 'GU';
  const parts = local.split(/[._\-\s]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return local.slice(0, 2).toUpperCase();
}

export function AppShell({ title, children }: AppShellProps) {
  const pathname = usePathname();
  const { now, isMounted } = useCurrentDate();
  const openAddModal = usePocketwiseStore((s) => s.openAddModal);
  const isAddModalOpen = usePocketwiseStore((s) => s.isAddModalOpen);
  const categories = usePocketwiseStore((s) => s.categories);
  const currency = usePocketwiseStore((s) => s.settings.currency);
  const addTransaction = usePocketwiseStore((s) => s.addTransaction);
  const initialized = usePocketwiseStore((s) => s.initialized);
  const authUser = usePocketwiseStore((s) => s.authUser);
  const signOut = usePocketwiseStore((s) => s.signOut);
  const pendingLocalImport = usePocketwiseStore((s) => s.pendingLocalImport);
  const importLocalDataToCloud = usePocketwiseStore(
    (s) => s.importLocalDataToCloud
  );
  const dismissLocalImport = usePocketwiseStore((s) => s.dismissLocalImport);

  const [importingLocal, setImportingLocal] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [quickInput, setQuickInput] = useState('');
  const quickSubmittingRef = useRef(false);

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 4);
    }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const [quickFeedback, setQuickFeedback] = useState<{
    kind: 'error' | 'success';
    text: string;
  } | null>(null);

  // Global "N" keyboard shortcut to open Add Expense modal
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && mobileNavOpen) {
        setMobileNavOpen(false);
        return;
      }
      if (isAddModalOpen) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        openAddModal();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAddModalOpen, mobileNavOpen, openAddModal]);

  async function handleQuickAdd(e: React.FormEvent) {
    e.preventDefault();
    if (quickSubmittingRef.current) return;
    const res = parseQuickAdd(quickInput, categories);
    if (!res.ok) {
      setQuickFeedback({ kind: 'error', text: res.error });
      return;
    }

    quickSubmittingRef.current = true;
    try {
      await addTransaction({
        type: res.data.type,
        amountPaise: res.data.amountPaise,
        categoryId: res.data.categoryId,
        note: res.data.note,
        date: new Date().toISOString(),
      });

      const catName =
        categories.find((c) => c.id === res.data.categoryId)?.name ?? 'Entry';
      setQuickInput('');
      setQuickFeedback({
        kind: 'success',
        text: `Added ${catName} (${formatMoney(res.data.amountPaise, currency)})`,
      });
      setTimeout(() => setQuickFeedback(null), 3000);
    } finally {
      quickSubmittingRef.current = false;
    }
  }

  function renderSidebarContent(onNavigate?: () => void) {
    return (
      <>
        <div className="space-y-8">
          {/* Brand Logo */}
          <Link
            href="/app"
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-md px-2 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
          >
            <Image
              src="/paisaflow-icon.svg"
              alt=""
              width={36}
              height={36}
              className="w-9 h-9 shrink-0"
            />
            <span className="font-display font-semibold text-headline-md text-light-on-primary tracking-tight">
              Paisa <span className="text-saffron">Save</span>
            </span>
          </Link>

          {/* Navigation */}
          <nav aria-label="Main navigation" className="space-y-1.5">
            {NAV_ITEMS.map(({ href, label, icon }) => {
              const isActive =
                href === '/app' ? pathname === '/app' : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={onNavigate}
                  aria-current={isActive ? 'page' : undefined}
                  className={`group/nav relative flex items-center gap-3 px-3.5 py-2.5 rounded-md font-title text-title-md transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${isActive
                    ? 'bg-white/[0.11] text-light-on-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'text-light-on-primary/75 hover:text-light-on-primary hover:bg-white/[0.07]'
                    }`}
                >
                  {isActive && (
                    <span
                      className="absolute left-0 top-2 bottom-2 w-1 rounded-full bg-saffron"
                      aria-hidden="true"
                    />
                  )}
                  <SidebarIcon
                    name={icon}
                    className={`w-5 h-5 shrink-0 transition-colors duration-150 ${isActive
                      ? 'text-saffron'
                      : 'text-light-on-primary/70 group-hover/nav:text-light-on-primary'
                      }`}
                  />
                  <span>{label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom Add Expense CTA + Storage Status Badge */}
        <div className="pt-5 border-t border-light-on-primary/15 space-y-3">
          <div className="flex items-center gap-2 px-2 text-light-on-primary/70 font-label text-[12px] min-h-[20px]">
            {!initialized && !authUser ? (
              <span className="inline-block h-3 w-28 rounded bg-white/15 animate-pulse" />
            ) : authUser ? (
              <>
                <CloudCheck weight="duotone" className="w-4 h-4 text-saffron shrink-0" aria-hidden="true" />
                <span>Your data is backed up</span>
              </>
            ) : (
              <>
                <DeviceMobile weight="duotone" className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Your data stays on this device</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onNavigate?.();
              openAddModal();
            }}
            className="w-full inline-flex items-center justify-between gap-2 px-3.5 py-3 rounded-md bg-saffron text-on-saffron font-label font-semibold text-[14px] leading-none whitespace-nowrap shadow-[inset_0_1px_0_rgba(255,255,255,0.28)] transition-[background-color,transform,box-shadow] duration-150 ease-out hover:bg-[#DF962C] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary focus-visible:ring-offset-2 focus-visible:ring-offset-deep-forest"
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <Plus weight="bold" className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Add expense</span>
            </span>
            <kbd className="hidden lg:inline-block shrink-0 px-2 py-0.5 rounded-sm bg-on-saffron/15 text-on-saffron font-label text-label-sm">
              N
            </kbd>
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <ThemeAndFontSync />
      <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface overflow-x-clip">
        {/* Mobile & Tablet Top Header (< 1024px) */}
        <header
          className={`lg:hidden sticky top-0 z-30 bg-deep-forest text-light-on-primary rounded-b-[28px] pt-[env(safe-area-inset-top)] transition-shadow duration-200 ${
            scrolled
              ? 'shadow-[0_10px_28px_-6px_rgba(15,61,62,0.34)]'
              : ''
          }`}
        >
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="min-w-[48px] min-h-[48px] -ml-2 inline-flex items-center justify-center rounded-full text-light-on-primary hover:bg-light-on-primary/10 active:translate-y-[2px] motion-reduce:active:translate-y-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
              >
                <List weight="bold" className="w-6 h-6" aria-hidden="true" />
              </button>
              <Link
                href="/app"
                className="flex items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
              >
                <Image
                  src="/paisaflow-icon.svg"
                  alt=""
                  width={32}
                  height={32}
                  className="w-8 h-8 shrink-0"
                />
                <span className="font-display font-semibold text-[20px] text-light-on-primary tracking-tight">
                  Paisa <span className="text-saffron">Save</span>
                </span>
              </Link>
            </div>

            <button
              type="button"
              onClick={() => openAddModal()}
              aria-label="Add expense"
              className="h-[44px] inline-flex items-center gap-1.5 px-4 rounded-full bg-saffron text-on-saffron font-label font-semibold text-[15px] shadow-sm hover:bg-saffron-soft active:translate-y-[2px] motion-reduce:active:translate-y-0 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary"
            >
              <Plus weight="bold" className="w-4 h-4" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </header>

        {/* Mobile Slide-Over Drawer */}
        {mobileNavOpen && (
          <div
            className="lg:hidden fixed inset-0 z-40 flex"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div
              className="fixed inset-0 bg-ink/55 backdrop-blur-[2px]"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="relative z-10 w-72 max-w-[82vw] bg-deep-forest text-light-on-primary min-h-full flex flex-col justify-between p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] border-r border-deep-forest-hover">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-4 right-4 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full text-light-on-primary/80 hover:text-light-on-primary hover:bg-light-on-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
              >
                <X weight="bold" className="w-5 h-5" aria-hidden="true" />
              </button>

              <div className="space-y-6">
                {/* Profile Summary */}
                <Link
                  href="/app/settings"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex items-center gap-3 p-2.5 pr-10 rounded-[16px] bg-white/[0.08] hover:bg-white/[0.12] transition-colors"
                >
                  <span className="w-10 h-10 rounded-full bg-saffron text-on-saffron inline-flex items-center justify-center font-title text-[15px] font-semibold shrink-0">
                    {!initialized && !authUser
                      ? ''
                      : getProfileInitials(authUser?.email)}
                  </span>
                  <div className="min-w-0">
                    <p className="font-label font-semibold text-[14px] text-light-on-primary truncate">
                      {authUser?.email ?? 'Guest user'}
                    </p>
                    <p className="font-label text-[12px] text-light-on-primary/70">
                      {authUser ? 'Profile & cloud backup' : 'On this device'}
                    </p>
                  </div>
                </Link>

                {/* Primary Drawer Links */}
                <nav aria-label="Drawer navigation" className="space-y-1.5">
                  {NAV_ITEMS.map(({ href, label, icon }) => {
                    const isActive =
                      href === '/app'
                        ? pathname === '/app'
                        : pathname.startsWith(href);
                    return (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setMobileNavOpen(false)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`relative flex items-center gap-3 px-3.5 min-h-[48px] rounded-md font-title text-title-md transition-colors ${
                          isActive
                            ? 'bg-white/[0.12] text-light-on-primary'
                            : 'text-light-on-primary/80 hover:text-light-on-primary hover:bg-white/[0.07]'
                        }`}
                      >
                        <SidebarIcon
                          name={icon}
                          className={`w-5 h-5 shrink-0 ${
                            isActive ? 'text-saffron' : 'text-light-on-primary/80'
                          }`}
                        />
                        <span>{label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>

              {/* Account Section */}
              <div className="pt-4 border-t border-light-on-primary/15 space-y-2">
                <p className="px-2 font-label text-[11px] uppercase tracking-[0.1em] text-light-on-primary/60">
                  Account
                </p>
                {authUser ? (
                  <button
                    type="button"
                    onClick={async () => {
                      setMobileNavOpen(false);
                      await signOut();
                    }}
                    className="w-full flex items-center gap-3 px-3.5 min-h-[48px] rounded-md text-light-on-primary/85 hover:bg-white/[0.08] font-label font-semibold text-[15px]"
                  >
                    <SignOut weight="duotone" className="w-5 h-5 text-saffron" aria-hidden="true" />
                    <span>Sign out</span>
                  </button>
                ) : (
                  <Link
                    href="/auth/login"
                    onClick={() => setMobileNavOpen(false)}
                    className="w-full flex items-center gap-3 px-3.5 min-h-[48px] rounded-md bg-saffron text-on-saffron font-label font-semibold text-[15px]"
                  >
                    <SignIn weight="duotone" className="w-5 h-5" aria-hidden="true" />
                    <span>Log in / Back up</span>
                  </Link>
                )}
              </div>
            </aside>
          </div>
        )}

        {/* Fixed Desktop Left Sidebar (>= 1024px) */}
        <aside className="hidden lg:flex w-sidebar-width shrink-0 bg-deep-forest text-light-on-primary min-h-screen flex-col justify-between p-5 border-r border-deep-forest-hover dark:border-dark-outline-variant sticky top-0 h-screen">
          {renderSidebarContent()}
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 flex flex-col">
          <div className="w-full flex-1 flex flex-col px-4 pt-4 pb-28 sm:px-6 lg:py-4 lg:pb-6 space-y-4">
            {pendingLocalImport && (
              <div
                role="status"
                className="p-4 rounded-lg bg-[#FBF9F4] dark:bg-dark-surface-container border border-saffron/40 shadow-card flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="font-headline font-semibold text-[16px] text-ink dark:text-dark-on-surface">
                    Import your existing data
                  </p>
                  <p className="font-body text-[14px] text-secondary-ink dark:text-dark-on-surface-variant">
                    We found entries saved on this device. Upload them to your
                    account so everything stays in sync.
                  </p>
                  {importError && (
                    <p className="font-label text-[13px] text-overspend mt-1">
                      {importError}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={importingLocal}
                    onClick={async () => {
                      setImportingLocal(true);
                      setImportError(null);
                      const res = await importLocalDataToCloud();
                      setImportingLocal(false);
                      if (!res.ok) setImportError(res.error);
                    }}
                    className="px-4 py-2 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[14px] hover:bg-deep-forest-hover disabled:opacity-60"
                  >
                    {importingLocal ? 'Importing...' : 'Import your existing data'}
                  </button>
                  <button
                    type="button"
                    disabled={importingLocal}
                    onClick={dismissLocalImport}
                    className="px-3 py-2 rounded-md border border-soft-border dark:border-dark-outline-variant text-ink dark:text-dark-on-surface font-label text-[14px]"
                  >
                    Skip
                  </button>
                </div>
              </div>
            )}
            {/* Top Bar */}
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 sm:gap-6">
              <div>
                <h1 className="font-display text-headline-lg text-ink dark:text-dark-on-surface">
                  {title}
                </h1>
                <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant mt-0.5">
                  {isMounted ? formatHeaderDate(now) : '\u00A0'}
                </p>
              </div>

              <div className="flex items-center gap-3 sm:gap-4 w-full sm:w-auto sm:flex-1 sm:justify-end sm:max-w-2xl">
                {/* Quick-Add Bar */}
                <form
                  onSubmit={handleQuickAdd}
                  className="relative flex-1 sm:max-w-md"
                >
                  <label htmlFor="quick-add-input" className="sr-only">
                    Quick add expense
                  </label>
                  <span
                    className="absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2 text-secondary-ink dark:text-dark-on-surface-variant pointer-events-none"
                    aria-hidden="true"
                  >
                    <PlusCircle weight="duotone" className="w-5 h-5" />
                  </span>
                  <input
                    id="quick-add-input"
                    type="text"
                    value={quickInput}
                    onChange={(e) => {
                      setQuickInput(e.target.value);
                      if (quickFeedback) setQuickFeedback(null);
                    }}
                    placeholder="Type: petrol 500 and press Enter"
                    className="w-full pl-10 sm:pl-11 pr-4 sm:pr-20 py-2.5 sm:py-3 rounded-md bg-pure-white dark:bg-dark-surface-container border border-soft-border dark:border-dark-outline-variant shadow-card text-body-md text-ink dark:text-dark-on-surface placeholder:text-secondary-ink dark:placeholder:text-dark-on-surface-variant focus:outline-none focus:border-deep-forest dark:focus:border-saffron focus:ring-2 focus:ring-saffron transition-colors duration-state-change"
                  />
                  <span className="hidden sm:inline-flex absolute right-3 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-high text-secondary-ink dark:text-dark-on-surface-variant font-label text-label-sm border border-soft-border dark:border-dark-outline-variant">
                    Enter
                  </span>

                  {quickFeedback && (
                    <p
                      role={quickFeedback.kind === 'error' ? 'alert' : 'status'}
                      className={`absolute left-0 top-full mt-1.5 px-3 py-1 rounded-sm font-label text-label-sm shadow-sm z-20 ${quickFeedback.kind === 'error'
                        ? 'bg-overspend-soft text-on-overspend-soft dark:bg-dark-surface-container-high dark:text-dark-error'
                        : 'bg-income-soft text-on-income-soft dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                        }`}
                    >
                      {quickFeedback.text}
                    </p>
                  )}
                </form>

                {/* Profile Avatar */}
                <Link
                  href="/app/settings"
                  aria-label={
                    authUser?.email
                      ? `Profile and settings for ${authUser.email}`
                      : 'Guest profile and settings'
                  }
                  title={authUser?.email ?? 'Guest (on this device)'}
                  className="hidden lg:inline-flex w-11 h-11 shrink-0 rounded-full bg-deep-forest dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container items-center justify-center font-title text-title-md border border-soft-border dark:border-dark-outline-variant shadow-card hover:bg-deep-forest-hover dark:hover:bg-deep-forest transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
                >
                  {!initialized && !authUser ? '' : getProfileInitials(authUser?.email)}
                </Link>
              </div>
            </header>

            {children}
          </div>
        </main>

        {/* Mobile Bottom Tab Bar (< 1024px) */}
        <nav
          aria-label="Bottom navigation"
          className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-pure-white/95 dark:bg-dark-surface-container/95 backdrop-blur-md border-t border-soft-border dark:border-dark-outline-variant pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_-6px_rgba(15,61,62,0.1)]"
        >
          <div className="grid grid-cols-5 items-end px-1.5 pt-1.5 pb-1">
            {[
              { href: '/app', label: 'Home', icon: 'home' as const },
              { href: '/app/budgets', label: 'Budgets', icon: 'budgets' as const },
              null,
              { href: '/app/goals', label: 'Goals', icon: 'goals' as const },
              { href: '/app/insights', label: 'Insights', icon: 'insights' as const },
            ].map((item) => {
              if (!item) {
                return (
                  <div
                    key="center-add"
                    className="flex flex-col items-center justify-end"
                  >
                    <button
                      type="button"
                      onClick={() => openAddModal()}
                      aria-label="Add expense"
                      className="-translate-y-[18px] w-[60px] h-[60px] rounded-full bg-deep-forest text-light-on-primary inline-flex items-center justify-center ring-4 ring-light-surface dark:ring-dark-surface shadow-[0_10px_24px_rgba(15,61,62,0.3)] hover:bg-deep-forest-hover active:translate-y-[-16px] motion-reduce:active:translate-y-[-18px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
                    >
                      <Plus weight="bold" className="w-6 h-6" aria-hidden="true" />
                    </button>
                  </div>
                );
              }

              const active =
                item.href === '/app'
                  ? pathname === '/app'
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-md transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
                    active
                      ? 'text-deep-forest dark:text-saffron font-semibold'
                      : 'text-secondary-ink dark:text-dark-on-surface-variant font-medium'
                  }`}
                >
                  {item.icon === 'home' && (
                    <House weight="duotone" className="w-5 h-5" aria-hidden="true" />
                  )}
                  {item.icon === 'budgets' && (
                    <Wallet weight="duotone" className="w-5 h-5" aria-hidden="true" />
                  )}
                  {item.icon === 'goals' && (
                    <Flag weight="duotone" className="w-5 h-5" aria-hidden="true" />
                  )}
                  {item.icon === 'insights' && (
                    <ChartBar weight="duotone" className="w-5 h-5" aria-hidden="true" />
                  )}
                  <span className="text-[12px] leading-none">{item.label}</span>
                  <span
                    aria-hidden="true"
                    className={`w-5 h-[3px] rounded-full mt-0.5 transition-opacity duration-150 ${
                      active ? 'bg-saffron opacity-100' : 'opacity-0'
                    }`}
                  />
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      <AddExpenseModal />
      <OverspendWarningModal />
      <OverspendToast />
      <UndoToast />
    </>
  );
}
