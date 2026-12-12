'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui';
import { cn } from '@/lib/cn';
import { CONTACT_TYPES as TYPES, SUBJECTS, type ContactType } from './contact';

const PLAN_NAMES: Record<string, string> = { starter: 'Starter', premium: 'Premium', enterprise: 'Enterprise', free: 'Free' };

/** "Send us a message" card (design 20). Prefilled from the logged-in user and ?type / ?subject / ?plan / ?link. */
export function ContactForm({
  initial,
}: {
  initial: { type: ContactType; subject: string; plan: string; link: string; name: string; phone: string; email: string };
}) {
  const [type, setType] = useState<ContactType>(initial.type);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const planName = PLAN_NAMES[initial.plan];

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const v = (k: string) => String(form.get(k) ?? '').trim();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/site/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          subject: v('subject') || 'other',
          name: v('name'),
          phone: v('phone'),
          email: v('email'),
          message: v('message'),
          plan: initial.plan,
          link: v('link'),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Pathano jay ni. Abar chesta koro.');
      setSent(json.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center py-12 text-center" role="status">
        <CheckCircle2 className="h-14 w-14 text-brand-600" aria-hidden />
        <h3 className="mt-4 text-2xl font-extrabold text-forest">Dhonnobad!</h3>
        <p className="mt-2 max-w-sm text-ink-muted">{sent}</p>
        <Button variant="outline" className="mt-6" onClick={() => setSent('')}>
          Arekta message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5">
      <div role="group" aria-label="Message type" className="flex flex-wrap gap-2">
        {TYPES.map((t) => (
          <button
            key={t.key}
            type="button"
            aria-pressed={type === t.key}
            onClick={() => setType(t.key)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
              type === t.key ? 'bg-forest text-white' : 'bg-page text-ink hover:bg-brand-50',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
      {planName && type === 'employer' && (
        <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm font-semibold text-brand-700">Plan: {planName} — amader team call kore activate kore debe.</p>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <Input name="name" label="Full name" defaultValue={initial.name} required maxLength={100} autoComplete="name" />
        <Input name="phone" type="tel" label="Phone" defaultValue={initial.phone} placeholder="01XXXXXXXXX" required maxLength={14} autoComplete="tel" />
      </div>
      <Input name="email" type="email" label="Email" defaultValue={initial.email} placeholder="you@example.com" maxLength={254} autoComplete="email" />
      <Select
        name="subject"
        label="Subject"
        options={SUBJECTS}
        placeholder="Choose a subject"
        defaultValue={initial.subject || (type === 'report' ? 'report' : '')}
      />
      {type === 'report' && (
        <Input name="link" label="Job-er link" defaultValue={initial.link} placeholder="https://jobpi.com.bd/jobs/…" maxLength={500} />
      )}
      <Textarea name="message" label="Message" rows={5} placeholder="তোমার বার্তা লেখো…" required minLength={10} maxLength={3000} />
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" fullWidth disabled={busy} icon={busy ? undefined : Send}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Send Message
      </Button>
    </form>
  );
}
