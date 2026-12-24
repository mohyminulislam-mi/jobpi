'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Briefcase, Building2, Phone, ShieldCheck } from 'lucide-react';
import { Button, Checkbox, Input } from '@/components/ui';
import { cn } from '@/lib/cn';
import { afterSignup, FormMessage, isMobile, postJson, type SignupRole } from './shared';

const ROLES = [
  { value: 'student', label: 'Job খুঁজছি', icon: Briefcase },
  { value: 'employer', label: 'লোক নিয়োগ দেবো', icon: Building2 },
] as const;

/**
 * Last step of "Continue with Google". `signup`: a new account needs its
 * purpose and a mobile number. `link`: the email already has an account, its
 * password connects Google to it (once).
 */
export function GoogleFinishForm({
  needs,
  email,
  name,
  next,
  initialRole,
}: {
  needs: 'signup' | 'link';
  email: string;
  name: string;
  next: string | null;
  initialRole: SignupRole | null;
}) {
  const router = useRouter();
  const [role, setRole] = useState<SignupRole | null>(initialRole);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    if (needs === 'signup') {
      if (!role) return setError('Job খুঁজছো না লোক নিয়োগ দেবে — একটা select করো।');
      if (!isMobile(String(form.get('phone') ?? ''))) return setError('সঠিক mobile number দাও: 01XXXXXXXXX');
      if (form.get('terms') !== 'on') return setError('Terms accept করতে হবে।');
    }
    setBusy(true);
    setError(null);
    try {
      await postJson('/api/auth/google/finish', needs === 'signup' ? { role, phone: form.get('phone') } : { password: form.get('password') });
      router.replace(needs === 'signup' && role ? afterSignup(role, next) : (next ?? '/'));
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <h1 className="text-[32px] font-bold leading-10 tracking-[-0.02em] text-ink">{needs === 'signup' ? 'আর এক ধাপ' : 'Google connect করো'}</h1>
      <p className="mt-1 break-words text-base text-ink-muted">
        {needs === 'signup'
          ? `${name ? `${name} · ` : ''}${email}`
          : `${email} দিয়ে আগে থেকেই account আছে। Password একবার দাও — এরপর থেকে শুধু Google দিয়েই login হবে।`}
      </p>

      <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-[18px]" noValidate>
        {needs === 'signup' ? (
          <>
            <fieldset>
              <legend className="mb-1.5 text-sm font-semibold text-ink">jobpi কেন ব্যবহার করবে?</legend>
              <div className="grid grid-cols-2 gap-3">
                {ROLES.map(({ value, label, icon: Icon }) => (
                  <label
                    key={value}
                    className={cn(
                      'flex cursor-pointer flex-col items-center gap-2 rounded-xl border px-3 py-4 text-center text-sm font-semibold transition-colors focus-within:ring-2 focus-within:ring-brand-400',
                      role === value ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink hover:bg-page',
                    )}
                  >
                    <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="sr-only" />
                    <Icon className="h-5 w-5" aria-hidden />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <Input name="phone" type="tel" inputMode="tel" label="Mobile number" icon={Phone} placeholder="01XXXXXXXXX" autoComplete="tel" required />
            <Checkbox name="terms" label="আমি jobpi-র terms ও privacy policy মেনে নিচ্ছি" />
          </>
        ) : (
          <>
            <Input name="password" type="password" label="jobpi password" icon={ShieldCheck} autoComplete="current-password" required autoFocus />
            <Link href="/forgot-password" className="self-end text-sm font-semibold text-brand-600 hover:text-brand-700">
              Forgot password?
            </Link>
          </>
        )}

        {error && <FormMessage tone="error">{error}</FormMessage>}
        <Button type="submit" size="lg" fullWidth disabled={busy}>
          {busy ? 'একটু অপেক্ষা করো…' : needs === 'signup' ? 'Create account' : 'Connect & login'}
        </Button>
      </form>

      <p className="mt-6 text-center text-[15px] text-ink-muted">
        <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          অন্যভাবে login করো
        </Link>
      </p>
    </>
  );
}
