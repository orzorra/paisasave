'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AuthShell } from '@/components/AuthShell';
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';

export default function LoginPage() {
  const router = useRouter();
  const refreshAuthSession = usePocketwiseStore((s) => s.refreshAuthSession);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [failedAttempts, setFailedAttempts] = useState(0);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = setTimeout(() => setCooldownSec((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldownSec]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cooldownSec > 0) return;
    setError(null);

    if (!isSupabaseConfigured()) {
      setError('Cloud sync is not configured yet.');
      return;
    }

    setPending(true);
    try {
      const supabase = getSupabaseBrowserClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInErr) {
        const nextFails = failedAttempts + 1;
        setFailedAttempts(nextFails);
        if (nextFails >= 3) {
          setCooldownSec(Math.min(30, nextFails * 5));
        }
        // Generic error: never reveal whether email exists or confirmation status
        setError('Invalid email or password, or email not yet confirmed.');
        return;
      }

      await refreshAuthSession();
      router.push('/app');
      router.refresh();
    } catch {
      setError('Unable to sign in right now. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your backed-up entries, plans, and savings goals."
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

        <label className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
              Password
            </span>
            <Link
              href="/auth/forgot-password"
              className="font-label text-label-sm text-deep-forest dark:text-saffron hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            className="w-full px-4 py-2.5 rounded-md bg-pure-white dark:bg-dark-surface-container-low border border-soft-border dark:border-dark-outline-variant text-body-md text-ink dark:text-dark-on-surface focus:outline-none focus:border-deep-forest focus:ring-2 focus:ring-saffron"
          />
        </label>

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
          disabled={pending || cooldownSec > 0}
          className="w-full py-3 px-5 rounded-md bg-deep-forest text-light-on-primary font-label font-semibold text-[15px] hover:bg-deep-forest-hover disabled:opacity-60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron focus-visible:ring-offset-2"
        >
          {cooldownSec > 0
            ? `Wait ${cooldownSec}s to retry`
            : pending
              ? 'Signing in...'
              : 'Sign in'}
        </button>

        <p className="text-center font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant pt-2">
          New to Paisa Save?{' '}
          <Link
            href="/auth/signup"
            className="text-deep-forest dark:text-saffron font-semibold hover:underline"
          >
            Back up your data
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
