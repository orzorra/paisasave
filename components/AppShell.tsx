'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CloudCheck,
  DeviceMobile,
  List,
  Plus,
  PlusCircle,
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
  const pendingLocalImport = usePocketwiseStore((s) => s.pendingLocalImport);
  const importLocalDataToCloud = usePocketwiseStore(
    (s) => s.importLocalDataToCloud
  );
  const dismissLocalImport = usePocketwiseStore((s) => s.dismissLocalImport);

  const [importingLocal, setImportingLocal] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [quickInput, setQuickInput] = useState('');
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
    const res = parseQuickAdd(quickInput, categories);
    if (!res.ok) {
      setQuickFeedback({ kind: 'error', text: res.error });
      return;
    }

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
        {/* Mobile & Tablet Top Nav Bar (< 1024px) */}
        <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-deep-forest text-light-on-primary border-b border-deep-forest-hover">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 -ml-1 rounded-md text-light-on-primary hover:bg-light-on-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
            >
              <List weight="bold" className="w-6 h-6" aria-hidden="true" />
            </button>
            <Link href="/app" className="flex items-center gap-2.5">
              <Image
                src="/paisaflow-icon.svg"
                alt=""
                width={32}
                height={32}
                className="w-8 h-8 shrink-0"
              />
              <span className="font-display font-semibold text-headline-md text-light-on-primary tracking-tight">
                Paisa <span className="text-saffron">Save</span>
              </span>
            </Link>
          </div>

          <button
            type="button"
            onClick={() => openAddModal()}
            aria-label="Add expense"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-saffron text-on-saffron font-label font-semibold text-[14px] hover:bg-saffron-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-on-primary"
          >
            <Plus weight="bold" className="w-4 h-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>

        {/* Mobile Slide-Over Drawer */}
        {mobileNavOpen && (
          <div
            className="lg:hidden fixed inset-0 z-40 flex"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <div
              className="fixed inset-0 bg-ink/55"
              onClick={() => setMobileNavOpen(false)}
            />
            <aside className="relative z-10 w-64 max-w-[80vw] bg-deep-forest text-light-on-primary min-h-full flex flex-col justify-between p-5 border-r border-deep-forest-hover">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="absolute top-4 right-4 p-2 rounded-md text-light-on-primary/80 hover:text-light-on-primary hover:bg-light-on-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
              >
                <X weight="bold" className="w-5 h-5" aria-hidden="true" />
              </button>
              {renderSidebarContent(() => setMobileNavOpen(false))}
            </aside>
          </div>
        )}

        {/* Fixed Desktop Left Sidebar (>= 1024px) */}
        <aside className="hidden lg:flex w-sidebar-width shrink-0 bg-deep-forest text-light-on-primary min-h-screen flex-col justify-between p-5 border-r border-deep-forest-hover dark:border-dark-outline-variant sticky top-0 h-screen">
          {renderSidebarContent()}
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 flex flex-col">
          <div className="w-full flex-1 flex flex-col px-4 py-4 sm:px-6 lg:py-4 space-y-4">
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
                  className="w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-full bg-deep-forest dark:bg-dark-primary-container text-light-on-primary dark:text-dark-on-primary-container inline-flex items-center justify-center font-title text-title-md border border-soft-border dark:border-dark-outline-variant shadow-card hover:bg-deep-forest-hover dark:hover:bg-deep-forest transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
                >
                  {!initialized && !authUser ? '' : getProfileInitials(authUser?.email)}
                </Link>
              </div>
            </header>

            {children}
          </div>
        </main>
      </div>

      <AddExpenseModal />
      <OverspendWarningModal />
      <OverspendToast />
      <UndoToast />
    </>
  );
}
