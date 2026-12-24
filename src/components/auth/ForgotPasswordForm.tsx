'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { KeyRound, Phone, ShieldCheck } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { FormMessage } from './RoleToggle';

async function post(action: 'forgot' | 'reset', body: Record<string, string>) {
  const res = await fetch(`/api/auth/password/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'কিছু একটা গণ্ডগোল হয়েছে — আবার চেষ্টা করো।');
  return data as { message?: string; data?: { simulated?: boolean } };
}

/** Step 1: mobile / email → SMS code. Step 2: code + new password. */
export function ForgotPasswordForm() {
  const [step, setStep] = useState<'ask' | 'reset' | 'done'>('ask');
  const [login, setLogin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function ask(e?: FormEvent) {
    e?.preventDefault();
    if (!login.trim()) return setError('Mobile number বা email দাও।');
    setBusy(true);
    setError(null);
    try {
      const r = await post('forgot', { login: login.trim() });
      setInfo(`${r.message ?? 'Code পাঠানো হয়েছে।'}${r.data?.simulated ? ' (Dev: SMS gateway নেই — code server log-এ।)' : ''}`);
      setStep('reset');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function reset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get('password') ?? '');
    if (password !== String(form.get('confirm') ?? '')) return setError('Duita password mileni.');
    setBusy(true);
    setError(null);
    try {
      const r = await post('reset', { login: login.trim(), code: String(form.get('code') ?? '').trim(), password });
      setInfo(r.message ?? 'Password বদলে গেছে।');
      setStep('done');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight text-forest">Password bhule gecho?</h1>
      <p className="mt-2 text-lg text-ink-muted">Account-এর mobile-এ 6 digit code পাঠাবো — তারপর নতুন password দাও।</p>

      {step === 'ask' && (
        <form onSubmit={ask} className="mt-8 flex flex-col gap-5" noValidate>
          <Input
            name="login"
            label="Mobile number or email"
            icon={Phone}
            placeholder="01XXXXXXXXX"
            autoComplete="username"
            value={login}
            onChange={(e) => setLogin(e.target.value)}
            required
            className="h-14 text-base"
          />
          {error && <FormMessage tone="error">{error}</FormMessage>}
          <Button type="submit" size="lg" fullWidth disabled={busy} className="h-14 text-lg">
            {busy ? 'Pathacchi…' : 'Code পাঠাও'}
          </Button>
        </form>
      )}

      {step === 'reset' && (
        <form onSubmit={reset} className="mt-8 flex flex-col gap-5" noValidate>
          {info && <FormMessage tone="info">{info}</FormMessage>}
          <Input
            name="code"
            label="SMS code"
            icon={KeyRound}
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            placeholder="6 digit"
            autoComplete="one-time-code"
            required
            className="h-14 text-base tracking-[0.3em]"
          />
          <Input
            name="password"
            type="password"
            label="New password"
            icon={ShieldCheck}
            placeholder="8+ character, 1ta number"
            autoComplete="new-password"
            required
            className="h-14 text-base"
          />
          <Input name="confirm" type="password" label="Confirm password" icon={ShieldCheck} autoComplete="new-password" required className="h-14 text-base" />
          {error && <FormMessage tone="error">{error}</FormMessage>}
          <Button type="submit" size="lg" fullWidth disabled={busy} className="h-14 text-lg">
            {busy ? 'Save hocche…' : 'Password বদলাও'}
          </Button>
          <button type="button" onClick={() => void ask()} disabled={busy} className="text-sm font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-50">
            Code পাওনি? আবার পাঠাও
          </button>
        </form>
      )}

      {step === 'done' && (
        <div className="mt-8 flex flex-col gap-5">
          {info && <FormMessage tone="info">{info}</FormMessage>}
          <Button href="/login" size="lg" fullWidth className="h-14 text-lg">
            Login করো
          </Button>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-ink-muted">
        Account-এ mobile number নেই?{' '}
        <Link href="/contact?type=report" className="font-semibold text-brand-600 hover:text-brand-700">
          Support-এ যোগাযোগ করো
        </Link>
        {' · '}
        <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Login
        </Link>
      </p>
    </>
  );
}
