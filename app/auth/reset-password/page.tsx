'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '@/components/AuthShell';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import { getPasswordStrength, PasswordSchema } from '@/lib/validation/schemas';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const strength = getPasswordStrength(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError('Cloud sync is not configured yet.');
      return;
    }

    const check = PasswordSchema.safeParse(password);
    if (!check.success) {
      setError(check.error.issues[0]?.message ?? 'Invalid password.');
      return;
    }

    setPending(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError('Unable to update password. Please request a new reset link.');
        return;
      }
      setDone(true);
      setTimeout(() => router.push('/app'), 1200);
    } catch {
      setError('Unable to update password right now.');
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Use at least 8 characters to keep your account secure."
    >
      {done ? (
        <p className="p-4 rounded-md bg-income-soft dark:bg-dark-primary-container text-on-income-soft dark:text-dark-on-primary-container font-body text-[15px]">
          Password updated. Redirecting you back to Paisa Save...
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
                New password
              </span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-4 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
              />
            </label>
            {password.length > 0 && (
              <p className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
                Strength: {strength.label}
              </p>
            )}
          </div>

          {error && (
            <p role="alert" className="font-label text-label-md text-overspend">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full py-3 px-5 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover disabled:opacity-60 transition-colors"
          >
            {pending ? 'Updating...' : 'Update password'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
