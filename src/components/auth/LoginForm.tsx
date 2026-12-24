'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Phone, ShieldCheck } from 'lucide-react';
import { Button, Checkbox, Input } from '@/components/ui';
import type { AuthProviders } from '@/lib/authProviders';
import { GoogleButton } from './GoogleButton';
import { OtpLoginForm } from './OtpLoginForm';
import { FormMessage, postJson, type SignupRole } from './shared';

/** ?error= from the Google callback. */
const GOOGLE_ERRORS: Record<string, string> = {
  google_off: 'Google login এখনো চালু হয়নি। Mobile বা email দিয়ে login করো।',
  google_cancelled: 'Google login বাতিল করা হয়েছে।',
  google_expired: 'সময় শেষ হয়ে গেছে — Google দিয়ে আবার চেষ্টা করো।',
  google_blocked: 'এই account-এ Google দিয়ে login করা যাবে না। Password দিয়ে login করো, না হলে support-এ যোগাযোগ করো।',
  google_failed: 'Google login হয়নি — আবার চেষ্টা করো।',
};

/** One login for everyone: the account itself decides job seeker or employer. */
export function LoginForm({
  next,
  role,
  providers,
  errorCode,
}: {
  next: string | null;
  /** From ?role=, kept for the sign-up link. */
  role: SignupRole;
  providers: AuthProviders;
  errorCode?: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<'password' | 'otp'>('password');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(errorCode ? (GOOGLE_ERRORS[errorCode] ?? null) : null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await postJson('/api/auth/login', {
        login: form.get('login'),
        password: form.get('password'),
        rememberMe: form.get('rememberMe') === 'on',
      });
      router.replace(next ?? '/');
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const query = new URLSearchParams({ ...(role === 'employer' ? { role } : {}), ...(next ? { next } : {}) }).toString();
  const registerHref = `/register${query ? `?${query}` : ''}`;

  return (
    <>
      <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em] text-ink">
        Welcome back <span aria-hidden>👋</span>
      </h1>
      <p className="mt-1 text-base text-ink-muted">
        {mode === 'otp' ? 'Mobile code দিয়ে login — password লাগবে না' : 'Job seeker আর employer — সবার login এখানেই'}
      </p>

      {mode === 'otp' ? (
        <OtpLoginForm next={next} registerHref={registerHref} onUsePassword={() => setMode('password')} />
      ) : (
        <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-[18px]" noValidate>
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
          {providers.otp && (
            <Button
              variant="mint"
              size="lg"
              icon={Phone}
              fullWidth
              className="-mt-2"
              onClick={() => {
                setError(null);
                setMode('otp');
              }}
            >
              Mobile code দিয়ে login
            </Button>
          )}
        </form>
      )}

      <GoogleButton enabled={providers.googleClientId !== null} next={next} role={role === 'employer' ? role : undefined} />

      <p className="mt-6 text-center text-[15px] text-ink-muted">
        New to jobpi?{' '}
        <Link href={registerHref} className="font-semibold text-brand-600 hover:text-brand-700">
          Create free account
        </Link>
      </p>
    </>
  );
}
