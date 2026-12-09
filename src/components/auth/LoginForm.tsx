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
  const [note, setNote] = useState<string | null>(null);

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
      <h1 className="text-4xl font-extrabold tracking-tight text-forest">
        Welcome back <span aria-hidden>👋</span>
      </h1>
      <p className="mt-2 text-lg text-ink-muted">Login করো অথবা নতুন account খোলো</p>

      <div className="mt-8">
        <RoleToggle value={role} onChange={setRole} />
      </div>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-5" noValidate>
        <Input
          name="login"
          label="Mobile number or email"
          icon={Phone}
          placeholder="01XXXXXXXXX"
          autoComplete="username"
          required
          className="h-14 text-base"
        />
        <Input
          name="password"
          type="password"
          label="Password"
          icon={ShieldCheck}
          placeholder="••••••••"
          autoComplete="current-password"
          required
          className="h-14 text-base"
        />

        <div className="flex items-center justify-between">
          <Checkbox name="rememberMe" label="Remember me" defaultChecked />
          <button
            type="button"
            onClick={() => setNote(`Password reset ${SOON}। এখন jobpi support-এর সাথে যোগাযোগ করো।`)}
            className="text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            Forgot password?
          </button>
        </div>

        {error && <FormMessage tone="error">{error}</FormMessage>}
        {note && <FormMessage tone="info">{note}</FormMessage>}

        <Button type="submit" size="lg" fullWidth disabled={busy} className="h-14 text-lg">
          {busy ? 'Logging in…' : 'Login'}
        </Button>
        <Button type="button" variant="mint" size="lg" icon={Phone} fullWidth disabled title={SOON} className="h-14 text-lg">
          Login with OTP
        </Button>
      </form>

      <div className="my-7 flex items-center gap-4 text-sm text-ink-muted">
        <span className="h-px flex-1 bg-line" />
        or continue with
        <span className="h-px flex-1 bg-line" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Button type="button" variant="outline" size="lg" disabled title={SOON}>
          <span className="font-bold text-blue-500" aria-hidden>G</span> Google
        </Button>
        <Button type="button" variant="outline" size="lg" disabled title={SOON}>
          <span className="font-bold text-blue-600" aria-hidden>f</span> Facebook
        </Button>
      </div>

      <p className="mt-8 text-center text-ink-muted">
        New to jobpi?{' '}
        <Link href={registerHref} className="font-bold text-brand-600 hover:text-brand-700">
          Create free account
        </Link>
      </p>
    </>
  );
}
