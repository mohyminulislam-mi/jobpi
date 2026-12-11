'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react';
import { Button, Checkbox, Input } from '@/components/ui';
import { FormMessage, RoleToggle, type SignupRole } from './RoleToggle';

const BD_MOBILE = /^(?:\+?880|0)1[3-9]\d{8}$/;

type Errors = Partial<Record<'name' | 'phone' | 'email' | 'password' | 'confirm' | 'terms', string>>;

function validate(form: FormData): Errors {
  const v = (k: string) => String(form.get(k) ?? '').trim();
  const errors: Errors = {};
  if (v('name').length < 2) errors.name = 'Full name dao (at least 2 letters).';
  if (!BD_MOBILE.test(v('phone').replace(/[\s-]/g, ''))) errors.phone = 'Valid mobile number dao: 01XXXXXXXXX';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v('email'))) errors.email = 'Valid email address dao.';
  if (String(form.get('password') ?? '').length < 8) errors.password = 'Password at least 8 characters.';
  else if (form.get('password') !== form.get('confirm')) errors.confirm = 'Password duto mileni.';
  if (form.get('terms') !== 'on') errors.terms = 'Terms accept korte hobe.';
  return errors;
}

/** Sign up (same split screen as Login, design 19). Role comes from the toggle. */
export function RegisterForm({ next, initialRole }: { next: string | null; initialRole: SignupRole }) {
  const router = useRouter();
  const [role, setRole] = useState<SignupRole>(initialRole);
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
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          name: form.get('name'),
          phone: form.get('phone'),
          email: form.get('email'),
          password: form.get('password'),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Sign up failed. Try again.');
      // Students set up their diploma profile first, then go on to `next`.
      // Employers: their own setup comes with Step 16.
      router.replace(
        role === 'student' ? `/onboarding${next ? `?next=${encodeURIComponent(next)}` : ''}` : (next ?? '/'),
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed. Try again.');
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-4xl font-extrabold tracking-tight text-forest">Create free account</h1>
      <p className="mt-2 text-lg text-ink-muted">
        {role === 'student' ? 'Diploma job, govt circular — সব এক জায়গায়' : 'Verified diploma engineer hire করো'}
      </p>

      <div className="mt-8">
        <RoleToggle value={role} onChange={setRole} />
      </div>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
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
          <Checkbox name="terms" label="Ami jobpi-r terms o privacy policy mene nicchi" />
          {errors.terms && <p className="text-xs text-danger">{errors.terms}</p>}
        </div>

        {error && <FormMessage tone="error">{error}</FormMessage>}

        <Button type="submit" size="lg" fullWidth disabled={busy} className="h-14 text-lg">
          {busy ? 'Creating account…' : role === 'student' ? 'Create account' : 'Create employer account'}
        </Button>
      </form>

      <p className="mt-8 text-center text-ink-muted">
        Already have an account?{' '}
        <Link
          href={`/login?role=${role}${next ? `&next=${encodeURIComponent(next)}` : ''}`}
          className="font-bold text-brand-600 hover:text-brand-700"
        >
          Login
        </Link>
      </p>
    </>
  );
}
