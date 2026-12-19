'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CaretDown, Database, DownloadSimple, SignOut } from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import { formatMoney } from '@/lib/utils/money';
import { buildTransactionsCsv } from '@/lib/utils/csv';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import { getPasswordStrength, PasswordSchema } from '@/lib/validation/schemas';
import { CardHeader } from './CardHeader';
import type { CurrencyCode, OverspendIntensity, ThemeMode } from '@/types/models';

export function SettingsView() {
  const authUser = usePocketwiseStore((s) => s.authUser);
  const signOut = usePocketwiseStore((s) => s.signOut);
  const settings = usePocketwiseStore((s) => s.settings);
  const transactions = usePocketwiseStore((s) => s.transactions);
  const categories = usePocketwiseStore((s) => s.categories);
  const updateSettings = usePocketwiseStore((s) => s.updateSettings);
  const loadSampleData = usePocketwiseStore((s) => s.loadSampleData);
  const resetAllData = usePocketwiseStore((s) => s.resetAllData);

  const [exportFilename, setExportFilename] = useState<string | null>(null);
  const [sampleLoadedMsg, setSampleLoadedMsg] = useState(false);
  const [resetStage, setResetStage] = useState<'idle' | 'confirm' | 'done'>(
    'idle'
  );

  const [newPassword, setNewPassword] = useState('');
  const [pwPending, setPwPending] = useState(false);
  const [pwFeedback, setPwFeedback] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const [deletePending, setDeletePending] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function handleExportCSV() {
    const csv = buildTransactionsCsv(
      transactions,
      categories,
      settings.currency
    );
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const filename = `paisasave-${new Date().toISOString().slice(0, 10)}.csv`;

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportFilename(filename);
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwFeedback(null);
    const check = PasswordSchema.safeParse(newPassword);
    if (!check.success) {
      setPwFeedback(check.error.issues[0]?.message ?? 'Invalid password.');
      return;
    }
    if (!isSupabaseConfigured()) {
      setPwFeedback('Cloud accounts are not configured.');
      return;
    }
    setPwPending(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        setPwFeedback('Unable to update password right now.');
        return;
      }
      setNewPassword('');
      setPwFeedback('Password updated.');
    } catch {
      setPwFeedback('Unable to update password right now.');
    } finally {
      setPwPending(false);
    }
  }

  async function handleDeleteAccount() {
    if (deleteText.trim() !== 'DELETE') return;
    setDeletePending(true);
    setDeleteError(null);
    try {
      const res = await fetch('/api/account/delete', { method: 'POST' });
      if (!res.ok) {
        setDeleteError('Unable to delete account right now.');
        return;
      }
      await signOut();
      setDeleteConfirmOpen(false);
      setDeleteText('');
    } catch {
      setDeleteError('Unable to delete account right now.');
    } finally {
      setDeletePending(false);
    }
  }

  async function handleLoadSample() {
    await loadSampleData();
    setSampleLoadedMsg(true);
    setResetStage('idle');
    setTimeout(() => setSampleLoadedMsg(false), 4000);
  }

  async function handleConfirmReset() {
    await resetAllData();
    setResetStage('done');
  }

  const sizeLabel =
    settings.textSizePx === 16
      ? '16px (Standard)'
      : settings.textSizePx === 20
        ? '20px (Large)'
        : `${settings.textSizePx}px`;

  return (
    <section className="grid grid-cols-12 gap-gutter-xl items-start">
      {/* Left Column: Display & Preferences */}
      <article className="group/card col-span-12 lg:col-span-7 bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-7 shadow-card space-y-7">
        <CardHeader
          icon="gear"
          eyebrow="SETTINGS"
          title="Display & currency"
          subtitle="Adjust how numbers, text, and colours appear across Paisa Save."
        />

        {/* Currency Selector */}
        <label className="flex flex-col gap-2">
          <span className="font-title text-title-md text-ink dark:text-dark-on-surface">
            Currency
          </span>
          <div className="relative w-full max-w-sm">
            <select
              value={settings.currency}
              onChange={(e) =>
                void updateSettings({ currency: e.target.value as CurrencyCode })
              }
              className="w-full appearance-none pl-4 pr-10 py-3 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
            >
              <option value="INR">Indian Rupee (₹) — Default</option>
              <option value="USD">US Dollar ($)</option>
              <option value="EUR">Euro (€)</option>
              <option value="GBP">British Pound (£)</option>
            </select>
            <CaretDown
              weight="bold"
              className="w-4 h-4 text-secondary-ink dark:text-dark-on-surface-variant pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
          </div>
        </label>

        {/* Text Size Slider + Live Preview */}
        <div className="space-y-3 pt-2 border-t border-soft-border dark:border-dark-outline-variant">
          <div className="flex items-center justify-between">
            <label
              htmlFor="text-size-slider"
              className="font-title text-title-md text-ink dark:text-dark-on-surface"
            >
              Reading text size
            </label>
            <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant tabular-nums">
              {sizeLabel}
            </span>
          </div>
          <input
            id="text-size-slider"
            type="range"
            min={16}
            max={20}
            step={1}
            value={settings.textSizePx}
            onChange={(e) =>
              void updateSettings({ textSizePx: Number(e.target.value) })
            }
            className="w-full accent-deep-forest dark:accent-saffron cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron rounded-full"
          />
          <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant flex items-center justify-between gap-4">
            <div>
              <p
                className="font-title text-ink dark:text-dark-on-surface"
                style={{ fontSize: `${settings.textSizePx}px` }}
              >
                Filter coffee &amp; masala dosa
              </p>
              <p
                className="font-body text-secondary-ink dark:text-dark-on-surface-variant"
                style={{ fontSize: `${settings.textSizePx}px` }}
              >
                Food · Today at 09:15 AM
              </p>
            </div>
            <span className="font-headline text-headline-sm text-ink dark:text-dark-on-surface tabular-nums">
              {formatMoney(-21_000, settings.currency)}
            </span>
          </div>
        </div>

        {/* Theme Toggle */}
        <div className="space-y-3 pt-2 border-t border-soft-border dark:border-dark-outline-variant">
          <p className="font-title text-title-md text-ink dark:text-dark-on-surface">
            Appearance
          </p>
          <div
            className="grid grid-cols-3 gap-3 max-w-md"
            role="group"
            aria-label="Theme preference"
          >
            {(['light', 'dark', 'system'] as ThemeMode[]).map((mode) => {
              const active = settings.theme === mode;
              const label = mode.charAt(0).toUpperCase() + mode.slice(1);
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => void updateSettings({ theme: mode })}
                  className={`py-3 px-4 rounded-md border font-title text-title-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
                    active
                      ? 'bg-deep-forest text-light-on-primary border-deep-forest'
                      : 'bg-pure-white dark:bg-dark-surface-container-low text-ink dark:text-dark-on-surface border-soft-border dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Overspend Warning & Savings Rules */}
        <div className="space-y-4 pt-4 border-t border-soft-border dark:border-dark-outline-variant">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="font-title text-title-md text-ink dark:text-dark-on-surface">
                Overspend pop-up
              </p>
              <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
                Alert once per category per day when crossing a daily limit
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.overspendPopupEnabled}
              onClick={() =>
                void updateSettings({
                  overspendPopupEnabled: !settings.overspendPopupEnabled,
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
                settings.overspendPopupEnabled
                  ? 'bg-deep-forest'
                  : 'bg-light-surface-container-high dark:bg-dark-surface-container-high'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-pure-white shadow transition duration-150 ${
                  settings.overspendPopupEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {settings.overspendPopupEnabled && (
            <div className="space-y-2">
              <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
                Warning intensity
              </p>
              <div className="grid grid-cols-2 gap-3 max-w-md" role="group" aria-label="Warning intensity">
                {(
                  [
                    { id: 'full', label: 'Full (image)' },
                    { id: 'gentle', label: 'Gentle (toast only)' },
                  ] as { id: OverspendIntensity; label: string }[]
                ).map((opt) => {
                  const active = settings.overspendIntensity === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        void updateSettings({ overspendIntensity: opt.id })
                      }
                      className={`py-2.5 px-4 rounded-md border font-label font-semibold text-label-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
                        active
                          ? 'bg-deep-forest text-light-on-primary border-deep-forest'
                          : 'bg-pure-white dark:bg-dark-surface-container-low text-ink dark:text-dark-on-surface border-soft-border dark:border-dark-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 pt-2">
            <div>
              <p className="font-title text-title-md text-ink dark:text-dark-on-surface">
                Overspending reduces my savings
              </p>
              <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
                Subtract daily overages from goal surplus instead of treating them as zero
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.overspendReducesSavings}
              onClick={() =>
                void updateSettings({
                  overspendReducesSavings: !settings.overspendReducesSavings,
                })
              }
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
                settings.overspendReducesSavings
                  ? 'bg-deep-forest'
                  : 'bg-light-surface-container-high dark:bg-dark-surface-container-high'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-pure-white shadow transition duration-150 ${
                  settings.overspendReducesSavings ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </article>

      {/* Right Column: Account, Data & Reset */}
      <div className="col-span-12 lg:col-span-5 space-y-6">
        {/* Guest Backup Banner or Signed-in Account Card */}
        {!authUser ? (
          <article className="group/card bg-[#FBF9F4] dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-7 shadow-card space-y-4">
            <CardHeader
              icon="gear"
              eyebrow="ACCOUNT"
              title="Back up your data"
              subtitle="Save entries and goals safely to the cloud."
            />
            <p className="font-body text-body-md text-secondary-ink dark:text-dark-on-surface-variant">
              You are currently using Paisa Save as a guest. Your data stays on
              this device until you create an account.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/auth/signup"
                className="flex-1 text-center py-3 px-5 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover transition-colors"
              >
                Create account
              </Link>
              <Link
                href="/auth/login"
                className="py-3 px-5 rounded-md border border-soft-border dark:border-dark-outline-variant bg-pure-white dark:bg-dark-surface-container-high text-ink dark:text-dark-on-surface font-label font-semibold text-[15px] hover:bg-light-surface-container-low transition-colors"
              >
                Sign in
              </Link>
            </div>
          </article>
        ) : (
          <article className="group/card bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-7 shadow-card space-y-5">
            <CardHeader
              icon="gear"
              eyebrow="ACCOUNT"
              title="Your account"
              subtitle={authUser.email}
            />

            <form onSubmit={handleChangePassword} className="space-y-3">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
                  Change password
                </span>
                <input
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 8 chars)"
                  className="w-full px-3.5 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface focus:outline-none focus:ring-2 focus:ring-saffron"
                />
              </label>
              {newPassword.length > 0 && (
                <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
                  Strength: {getPasswordStrength(newPassword).label}
                </p>
              )}
              {pwFeedback && (
                <p className="font-label text-label-sm text-ink dark:text-dark-on-surface">
                  {pwFeedback}
                </p>
              )}
              <button
                type="submit"
                disabled={pwPending || newPassword.length < 8}
                className="w-full py-2.5 px-4 rounded-md border border-soft-border dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high text-ink dark:text-dark-on-surface font-label font-semibold text-[14px] hover:bg-light-surface-container-high disabled:opacity-50"
              >
                {pwPending ? 'Updating...' : 'Update password'}
              </button>
            </form>

            <div className="pt-3 border-t border-soft-border dark:border-dark-outline-variant flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => void signOut()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-soft-border dark:border-dark-outline-variant text-ink dark:text-dark-on-surface font-label font-semibold text-[14px] hover:bg-light-surface-container-low"
              >
                <SignOut weight="duotone" className="w-4 h-4" aria-hidden="true" />
                Sign out
              </button>

              {!deleteConfirmOpen && (
                <button
                  type="button"
                  onClick={() => setDeleteConfirmOpen(true)}
                  className="px-4 py-2.5 rounded-md text-on-overspend-soft dark:text-dark-error font-label font-semibold text-[14px] hover:bg-overspend-soft"
                >
                  Delete account
                </button>
              )}
            </div>

            {deleteConfirmOpen && (
              <div className="p-4 rounded-md bg-overspend-soft dark:bg-dark-surface-container-high border border-overspend/30 space-y-3">
                <p className="font-label font-semibold text-[14px] text-on-overspend-soft dark:text-dark-error">
                  Type DELETE to permanently remove all your cloud data.
                </p>
                <input
                  type="text"
                  value={deleteText}
                  onChange={(e) => setDeleteText(e.target.value)}
                  placeholder="Type DELETE"
                  className="w-full px-3 py-2 rounded-md bg-pure-white dark:bg-dark-surface-container border border-soft-border text-body-md text-ink dark:text-dark-on-surface"
                />
                {deleteError && (
                  <p className="font-label text-label-sm text-overspend">
                    {deleteError}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={deleteText.trim() !== 'DELETE' || deletePending}
                    onClick={() => void handleDeleteAccount()}
                    className="flex-1 py-2 px-3 rounded-md bg-overspend text-light-on-primary font-label font-semibold text-[14px] disabled:opacity-50"
                  >
                    {deletePending ? 'Deleting...' : 'Confirm delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteConfirmOpen(false);
                      setDeleteText('');
                    }}
                    className="py-2 px-3 rounded-md bg-pure-white text-ink border border-soft-border font-label text-[14px]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </article>
        )}

        {/* Export & Sample Data */}
        <article className="group/card bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-7 shadow-card space-y-4">
          <CardHeader
            icon="gear"
            eyebrow="DATA"
            title="Your data"
            subtitle="Download entries as CSV or load sample data."
          />
          <p className="font-body text-body-md text-secondary-ink dark:text-dark-on-surface-variant">
            Download all your entries as a clean CSV spreadsheet anytime, or
            load sample entries to explore the charts.
          </p>

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleExportCSV}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3.5 rounded-md bg-deep-forest text-light-on-primary font-title text-title-md hover:bg-deep-forest-hover transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
            >
              <DownloadSimple weight="duotone" className="w-5 h-5" aria-hidden="true" />
              <span>Export data to CSV</span>
            </button>

            <button
              type="button"
              onClick={() => void handleLoadSample()}
              className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high text-ink dark:text-dark-on-surface border border-soft-border dark:border-dark-outline-variant font-title text-title-md hover:bg-light-surface-container-high dark:hover:border-saffron transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
            >
              <Database weight="duotone" className="w-5 h-5 text-deep-forest dark:text-saffron" aria-hidden="true" />
              <span>Load sample data</span>
            </button>
          </div>

          {exportFilename && (
            <p className="font-label text-label-md text-on-income-soft dark:text-dark-on-primary-container bg-income-soft dark:bg-dark-primary-container px-3 py-2 rounded-md">
              Spreadsheet ready: {exportFilename}
            </p>
          )}
          {sampleLoadedMsg && (
            <p className="font-label text-label-md text-on-income-soft dark:text-dark-on-primary-container bg-income-soft dark:bg-dark-primary-container px-3 py-2 rounded-md">
              Sample entries and budgets loaded.
            </p>
          )}
        </article>

        {/* Reset Data (with Confirmation State) */}
        <article className="group/card bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-7 shadow-card space-y-4">
          <CardHeader
            icon="gear"
            eyebrow="RESET"
            title="Start fresh"
            subtitle="Clear all entries and custom budgets from this browser."
          />
          <p className="font-body text-body-md text-secondary-ink dark:text-dark-on-surface-variant">
            Clear all entries and custom budgets from this browser. Export a CSV
            first if you want a backup.
          </p>

          {resetStage === 'idle' && (
            <button
              type="button"
              onClick={() => setResetStage('confirm')}
              className="w-full py-3.5 px-5 rounded-md bg-overspend-soft dark:bg-dark-surface-container-high text-on-overspend-soft dark:text-dark-error border border-soft-border dark:border-dark-outline-variant font-title text-title-md hover:bg-overspend hover:text-light-on-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-overspend focus-visible:ring-offset-2"
            >
              Reset all data
            </button>
          )}

          {resetStage === 'confirm' && (
            <div className="p-4 rounded-md bg-overspend-soft dark:bg-dark-surface-container-high border border-overspend/30 space-y-3">
              <p className="font-title text-title-md text-on-overspend-soft dark:text-dark-error">
                Are you sure? This cannot be undone.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleConfirmReset()}
                  className="flex-1 py-2.5 px-4 rounded-md bg-overspend text-light-on-primary font-title text-title-md hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-overspend"
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  onClick={() => setResetStage('idle')}
                  className="py-2.5 px-4 rounded-md bg-pure-white dark:bg-dark-surface-container text-ink dark:text-dark-on-surface border border-soft-border dark:border-dark-outline-variant font-title text-title-md hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {resetStage === 'done' && (
            <div className="p-4 rounded-md bg-overspend-soft dark:bg-dark-surface-container-high border border-overspend/30">
              <p className="font-title text-title-md text-on-overspend-soft dark:text-dark-error">
                All local entries cleared.
              </p>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
