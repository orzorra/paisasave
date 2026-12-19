'use client';

import { useState } from 'react';
import Link from 'next/link';
import { EnvelopeSimple } from '@phosphor-icons/react';
import { AuthShell } from '@/components/AuthShell';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import { getPasswordStrength, PasswordSchema } from '@/lib/validation/schemas';

export default function SignUpPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkInbox, setCheckInbox] = useState(false);

  const strength = getPasswordStrength(password);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError('Cloud sync is not configured yet.');
      return;
    }

    const pwCheck = PasswordSchema.safeParse(password);
    if (!pwCheck.success) {
      setError(pwCheck.error.issues[0]?.message ?? 'Invalid password.');
      return;
    }

    setPending(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { data, error: signUpErr } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { emailRedirectTo: redirectTo },
      });

      if (signUpErr) {
        setError('Unable to create account. Please check your details and try again.');
        return;
      }

      // Confirmation email required before cloud sync
      if (!data.session) {
        setCheckInbox(true);
      } else {
        setCheckInbox(true);
      }
    } catch {
      setError('Unable to create account right now. Please try again.');
    } finally {
      setPending(false);
    }
  }

  if (checkInbox) {
    return (
      <AuthShell
        title="Check your inbox"
        subtitle="We sent a confirmation link to verify your email before enabling cloud backup."
      >
        <div className="p-5 rounded-[16px] bg-[#FBF9F4] dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-center space-y-3">
          <span className="w-12 h-12 rounded-full bg-[#F6E7C8] dark:bg-dark-primary-container text-deep-forest dark:text-saffron inline-flex items-center justify-center">
            <EnvelopeSimple weight="duotone" className="w-6 h-6" aria-hidden="true" />
          </span>
          <p className="font-body text-[15px] text-ink dark:text-dark-on-surface">
            Open the link in your email to confirm your account. Cloud sync
            stays paused until your email is confirmed.
          </p>
        </div>

        <Link
          href="/auth/login"
          className="w-full inline-flex items-center justify-center py-3 px-5 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover transition-colors"
        >
          Go to sign in
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Back up your data"
      subtitle="Create an account to sync your entries, budgets, and goals across devices."
    >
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

        <div className="space-y-1.5">
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
              Password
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
            <div className="flex items-center justify-between pt-1">
              <div className="flex gap-1.5 flex-1 max-w-[140px]">
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      strength.score >= step
                        ? strength.score === 3
                          ? 'bg-income'
                          : strength.score === 2
                            ? 'bg-saffron'
                            : 'bg-overspend'
                        : 'bg-light-surface-container-high dark:bg-dark-surface-container-high'
                    }`}
                  />
                ))}
              </div>
              <span className="font-label text-label-sm text-secondary-ink dark:text-dark-on-surface-variant">
                {strength.label}
              </span>
            </div>
          )}
        </div>

        {error && (
          <p
            role="alert"
            className="font-label text-label-md text-overspend dark:text-dark-error"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full py-3 px-5 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
        >
          {pending ? 'Creating account...' : 'Create account'}
        </button>

        <p className="text-center font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant pt-2">
          Already have an account?{' '}
          <Link
            href="/auth/login"
            className="text-deep-forest dark:text-saffron font-semibold hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
