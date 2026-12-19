'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/AuthShell';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError('Cloud sync is not configured yet.');
      return;
    }

    setPending(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=/auth/reset-password`;
      await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
      // Always show generic confirmation without revealing account existence
      setSent(true);
    } catch {
      setSent(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell
      title="Reset password"
      subtitle="Enter your email and we will send a password reset link if an account exists."
    >
      {sent ? (
        <div className="space-y-4">
          <p className="p-4 rounded-md bg-income-soft dark:bg-dark-primary-container text-on-income-soft dark:text-dark-on-primary-container font-body text-[15px]">
            If an account matches that email, a reset link is on its way.
          </p>
          <Link
            href="/auth/login"
            className="w-full inline-flex items-center justify-center py-3 px-5 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
              Email
            </span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
            />
          </label>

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
            {pending ? 'Sending...' : 'Send reset link'}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
