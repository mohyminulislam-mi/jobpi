'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound, Phone } from 'lucide-react';
import { Button, Checkbox, Input } from '@/components/ui';
import { FormMessage, isMobile, postJson } from './shared';

/** The server sends a new code to one number at most once a minute. */
const RESEND_SECONDS = 60;

/** Login with a mobile code: number → 6 digit SMS code → logged in. */
export function OtpLoginForm({ next, registerHref, onUsePassword }: { next: string | null; registerHref: string; onUsePassword: () => void }) {
  const router = useRouter();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [simulated, setSimulated] = useState(false);
  const [wait, setWait] = useState(0);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    if (!isMobile(phone)) return setError('সঠিক mobile number দাও: 01XXXXXXXXX');
    setBusy(true);
    setError(null);
    try {
      const r = await postJson<{ data?: { simulated?: boolean } }>('/api/auth/otp/send', { phone });
      setSimulated(r.data?.simulated === true);
      setCode('');
      setStep('code');
      setWait(RESEND_SECONDS);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: FormEvent) {
    e.preventDefault();
    if (code.length !== 6) return setError('SMS-এর 6 digit code দাও।');
    setBusy(true);
    setError(null);
    try {
      await postJson('/api/auth/otp/verify', { phone, code, rememberMe: remember });
      router.replace(next ?? '/');
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const back = (
    <button type="button" onClick={onUsePassword} className="cursor-pointer text-sm font-semibold text-brand-600 hover:text-brand-700">
      Password দিয়ে login করো
    </button>
  );

  if (step === 'phone') {
    return (
      <form onSubmit={send} className="mt-7 flex flex-col gap-[18px]" noValidate>
        <Input
          name="phone"
          type="tel"
          inputMode="tel"
          label="Mobile number"
          hint="যে number দিয়ে account খুলেছো, সেখানে 6 digit code যাবে।"
          icon={Phone}
          placeholder="01XXXXXXXXX"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoFocus
        />
        {error && <FormMessage tone="error">{error}</FormMessage>}
        <Button type="submit" size="lg" fullWidth disabled={busy}>
          {busy ? 'পাঠানো হচ্ছে…' : 'Code পাঠাও'}
        </Button>
        <div className="text-center">{back}</div>
      </form>
    );
  }

  return (
    <form onSubmit={verify} className="mt-7 flex flex-col gap-[18px]" noValidate>
      <FormMessage tone="info">
        {phone} number-এ account থাকলে 6 digit code গেছে। Code 10 minute কাজ করবে।
        {simulated && ' (Dev: SMS gateway নেই — code server log-এ।)'}
      </FormMessage>
      <Input
        name="code"
        label="SMS code"
        icon={KeyRound}
        inputMode="numeric"
        maxLength={6}
        placeholder="6 digit"
        autoComplete="one-time-code"
        className="tracking-[0.3em]"
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
        autoFocus
      />
      <Checkbox name="rememberMe" label="Remember me" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
      {error && <FormMessage tone="error">{error}</FormMessage>}
      <Button type="submit" size="lg" fullWidth disabled={busy}>
        {busy ? 'Logging in…' : 'Login'}
      </Button>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => void send()}
          disabled={busy || wait > 0}
          className="cursor-pointer text-sm font-semibold text-brand-600 hover:text-brand-700 disabled:cursor-default disabled:text-ink-muted"
        >
          {wait > 0 ? `আবার পাঠাও (${wait}s)` : 'আবার code পাঠাও'}
        </button>
        <button
          type="button"
          onClick={() => {
            setStep('phone');
            setError(null);
          }}
          className="cursor-pointer text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          Number বদলাও
        </button>
      </div>
      <p className="text-center text-sm text-ink-muted">
        Code আসেনি? এই number-এ হয়তো account নেই —{' '}
        <Link href={registerHref} className="font-semibold text-brand-600 hover:text-brand-700">
          নতুন account খোলো
        </Link>
      </p>
      <div className="text-center">{back}</div>
    </form>
  );
}
