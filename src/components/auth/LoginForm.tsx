'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Phone, ShieldCheck } from 'lucide-react';
import { Button, Checkbox, Input } from '@/components/ui';
import { FormMessage, RoleToggle, type SignupRole } from './RoleToggle';

const SOON = 'শীঘ্রই আসছে';

/**
 * Design 19 right side. The account decides the role; the Job Seeker /
 * Employer toggle only picks which sign-up the "Create free account" link opens.
 */
export function LoginForm({ next, initialRole }: { next: string | null; initialRole: SignupRole }) {
  const router = useRouter();
  const [role, setRole] = useState<SignupRole>(initialRole);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          login: form.get('login'),
          password: form.get('password'),
          rememberMe: form.get('rememberMe') === 'on',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Login failed. Try again.');
      router.replace(next ?? '/');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Try again.');
      setBusy(false);
    }
  }

  const registerHref = `/register?role=${role}${next ? `&next=${encodeURIComponent(next)}` : ''}`;

  return (
    <>
      <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em] text-ink">
        Welcome back <span aria-hidden>👋</span>
      </h1>
      <p className="mt-1 text-base text-ink-muted">Login করো অথবা নতুন account খোলো</p>

      <div className="mt-7">
        <RoleToggle value={role} onChange={setRole} />
      </div>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-[18px]" noValidate>
        <Input
          name="login"
          label="Mobile number or email"
          icon={Phone}
          placeholder="01XXXXXXXXX"
          autoComplete="username"
          aria-required
        />
        <Input
          name="password"
          type="password"
          label="Password"
          icon={ShieldCheck}
          placeholder="••••••••"
          autoComplete="current-password"
          aria-required
        />

        <div className="flex items-center justify-between">
          <Checkbox name="rememberMe" label="Remember me" defaultChecked />
          <Link href="/forgot-password" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
            Forgot password?
          </Link>
        </div>

        {error && <FormMessage tone="error">{error}</FormMessage>}

        <Button type="submit" size="lg" fullWidth disabled={busy}>
          {busy ? 'Logging in…' : 'Login'}
        </Button>
        <Button type="button" variant="mint" size="lg" icon={Phone} fullWidth disabled title={SOON} className="-mt-2">
          Login with OTP
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3.5 text-[13px] text-ink-muted">
        <span className="h-px flex-1 bg-line" />
        or continue with
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Button type="button" variant="outline" className="!h-12" disabled title={SOON}>
          <span className="font-bold text-blue-500" aria-hidden>G</span> Google
        </Button>
        <Button type="button" variant="outline" className="!h-12" disabled title={SOON}>
          <span className="font-bold text-blue-600" aria-hidden>f</span> Facebook
        </Button>
      </div>

      <p className="mt-6 text-center text-[15px] text-ink-muted">
        New to jobpi?{' '}
        <Link href={registerHref} className="font-semibold text-brand-600 hover:text-brand-700">
          Create free account
        </Link>
      </p>
    </>
  );
}
