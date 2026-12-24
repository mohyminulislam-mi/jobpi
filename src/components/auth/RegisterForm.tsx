'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { Button, Checkbox, Input } from '@/components/ui';
import type { AuthProviders } from '@/lib/authProviders';
import { GoogleButton } from './GoogleButton';
import { afterSignup, FormMessage, isMobile, postJson, type SignupRole } from './shared';

type Errors = Partial<Record<'name' | 'phone' | 'email' | 'password' | 'confirm' | 'terms', string>>;

function validate(form: FormData): Errors {
  const v = (k: string) => String(form.get(k) ?? '').trim();
  const errors: Errors = {};
  if (v('name').length < 2) errors.name = 'পুরো নাম দাও (কমপক্ষে ২ অক্ষর)।';
  if (!isMobile(v('phone'))) errors.phone = 'সঠিক mobile number দাও: 01XXXXXXXXX';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) errors.email = 'সঠিক email address দাও।';
  if (String(form.get('password') ?? '').length < 8) errors.password = 'Password at least 8 characters.';
  else if (form.get('password') !== form.get('confirm')) errors.confirm = 'Password দুটো মেলেনি।';
  if (form.get('terms') !== 'on') errors.terms = 'Terms accept করতে হবে।';
  return errors;
}

/** Sign up (same split screen as Login, design 19). The page's ?role= decides job seeker or employer. */
export function RegisterForm({ next, role, providers }: { next: string | null; role: SignupRole; providers: AuthProviders }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const found = validate(form);
    setErrors(found);
    setError(null);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      await postJson('/api/auth/register', {
        role,
        name: form.get('name'),
        phone: form.get('phone'),
        email: form.get('email'),
        password: form.get('password'),
      });
      router.replace(afterSignup(role, next));
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const loginQuery = new URLSearchParams({ ...(role === 'employer' ? { role } : {}), ...(next ? { next } : {}) }).toString();
  const loginHref = `/login${loginQuery ? `?${loginQuery}` : ''}`;

  return (
    <>
      <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em] text-ink">
        {role === 'student' ? 'Create free account' : 'Create employer account'}
      </h1>
      <p className="mt-1 text-base text-ink-muted">
        {role === 'student' ? 'Diploma job, govt circular — সব এক জায়গায়' : 'Verified diploma engineer hire করো'}
      </p>

      <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-4" noValidate>
        <Input
          name="name"
          label={role === 'student' ? 'Full name' : 'Your name (HR / owner)'}
          icon={User}
          autoComplete="name"
          required
          error={errors.name}
        />
        <Input
          name="phone"
          type="tel"
          label="Mobile number"
          icon={Phone}
          placeholder="01XXXXXXXXX"
          autoComplete="tel"
          inputMode="tel"
          required
          error={errors.phone}
        />
        <Input
          name="email"
          type="email"
          label="Email"
          icon={Mail}
          placeholder="you@example.com"
          autoComplete="email"
          required
          error={errors.email}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            name="password"
            type="password"
            label="Password"
            icon={ShieldCheck}
            autoComplete="new-password"
            required
            error={errors.password}
          />
          <Input
            name="confirm"
            type="password"
            label="Confirm password"
            icon={Lock}
            autoComplete="new-password"
            required
            error={errors.confirm}
          />
        </div>

        <div>
          <Checkbox name="terms" label="আমি jobpi-র terms ও privacy policy মেনে নিচ্ছি" />
          {errors.terms && <p className="text-xs text-danger">{errors.terms}</p>}
        </div>

        {error && <FormMessage tone="error">{error}</FormMessage>}

        <Button type="submit" size="lg" fullWidth disabled={busy}>
          {busy ? 'Creating account…' : role === 'student' ? 'Create account' : 'Create employer account'}
        </Button>
      </form>

      <GoogleButton enabled={providers.googleClientId !== null} next={next} role={role} />

      <p className="mt-6 text-center text-[15px] text-ink-muted">
        {role === 'student' ? 'লোক নিয়োগ দেবে?' : 'Job খুঁজছো?'}{' '}
        <Link href={role === 'student' ? '/register?role=employer' : '/register'} className="font-semibold text-brand-600 hover:text-brand-700">
          {role === 'student' ? 'Employer account খোলো' : 'Job seeker account খোলো'}
        </Link>
      </p>
      <p className="mt-2 text-center text-[15px] text-ink-muted">
        Already have an account?{' '}
        <Link
          href={loginHref}
          className="font-semibold text-brand-600 hover:text-brand-700"
        >
          Login
        </Link>
      </p>
    </>
  );
}
