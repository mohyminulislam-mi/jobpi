'use client';

import { useState } from 'react';
import { Phone, Settings } from 'lucide-react';
import { Toggle } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { AlertChannel, NotificationSettings } from '@/lib/types';

type Key = Exclude<keyof NotificationSettings, 'channels'>;

const CHANNELS: { key: AlertChannel; label: string }[] = [
  { key: 'inapp', label: 'In-app' },
  { key: 'sms', label: 'SMS' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'email', label: 'Email' },
];

/** Notification Settings (design 07 right column). Saves each change at once. */
export function NotificationSettingsCard({
  initial,
  role,
  technology,
  sectionId = 'settings',
  showApp = true,
}: {
  initial: NotificationSettings;
  role: 'student' | 'employer';
  technology?: string;
  /** Anchor of the card: /notifications#settings, /settings#notifications. */
  sectionId?: string;
  /** The lime "Jobpi App" card under it (Notifications page only). */
  showApp?: boolean;
}) {
  const [s, setS] = useState(initial);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const rows: { key: Key; label: string; hint: string }[] =
    role === 'employer'
      ? [{ key: 'applications', label: 'Application updates', hint: 'নতুন applicant, internship request, job approval' }]
      : [
          { key: 'jobs', label: 'New jobs in my technology', hint: technology ?? 'Profile-এর technology' },
          { key: 'govt', label: 'Govt circular alerts', hint: 'SAE, Work Assistant, Surveyor' },
          { key: 'deadline', label: 'Deadline reminders', hint: '3 days & 1 day before' },
          { key: 'applications', label: 'Application updates', hint: 'Viewed, shortlisted, interview' },
          { key: 'social', label: 'Social feed activity', hint: 'Likes, comments, follows' },
        ];

  const save = async (patch: Partial<NotificationSettings>) => {
    const prev = s;
    setS({ ...s, ...patch });
    setError('');
    setSaved(false);
    try {
      const res = await fetch('/api/me/notification-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Save হয়নি।');
      setS(json.data);
      setSaved(true);
    } catch (e) {
      setS(prev);
      setError((e as Error).message);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <section id={sectionId} aria-labelledby="ns-title" className="scroll-mt-24 rounded-2xl border border-line bg-white p-6 shadow-card">
        <h2 id="ns-title" className="flex items-center gap-2 text-[17px] font-bold text-ink">
          <Settings className="h-5 w-5" aria-hidden /> Notification Settings
        </h2>
        <ul className="mt-2.5 divide-y divide-line">
          {rows.map((r) => (
            <li key={r.key} className="py-[11px]">
              <Toggle label={r.label} description={r.hint} checked={s[r.key]} onChange={(v) => save({ [r.key]: v })} />
            </li>
          ))}
        </ul>
        <h3 className="mt-4 text-sm font-bold text-ink">Get alerts via</h3>
        <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Alert channels">
          {CHANNELS.map((c) => {
            const on = s.channels.includes(c.key);
            return (
              <button
                key={c.key}
                type="button"
                aria-pressed={on}
                disabled={c.key === 'inapp'}
                onClick={() => save({ channels: on ? s.channels.filter((x) => x !== c.key) : [...s.channels, c.key] })}
                className={cn(
                  'cursor-pointer rounded-[10px] border px-3 py-1.5 text-[13px] font-semibold leading-[18px] transition-colors disabled:cursor-default',
                  on ? 'border-brand-600 bg-brand-100 text-brand-700' : 'border-line bg-white text-ink hover:border-brand-300',
                )}
              >
                {c.label}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-ink-muted">SMS alert পেতে Settings → General-এ mobile verify করো (job alert, govt circular, deadline reminder)। WhatsApp / Email শীঘ্রই।</p>
        <p aria-live="polite" className={cn('mt-2 text-xs', error ? 'text-danger' : 'text-brand-600')}>
          {error || (saved ? 'Saved.' : '')}
        </p>
      </section>

      {showApp && (
      <section className="rounded-3xl bg-lime p-6 text-forest">
        <span className="flex h-[46px] w-[46px] items-center justify-center rounded-xl bg-forest text-lime">
          <Phone className="h-5 w-5" aria-hidden />
        </span>
        <h2 className="mt-4 text-lg font-bold">Jobpi App নামাও</h2>
        <p className="mt-1.5 text-sm leading-[22px]">Instant push notification — কোনো circular miss হবে না।</p>
        <div className="mt-3.5 grid grid-cols-2 gap-2">
          {['Google Play', 'App Store'].map((s) => (
            <span key={s} className="flex h-9 items-center justify-center rounded-[10px] bg-forest text-sm font-semibold text-white" aria-disabled>
              {s}
            </span>
          ))}
        </div>
        <p className="mt-2 text-center text-xs font-semibold">শীঘ্রই আসছে</p>
      </section>
      )}
    </div>
  );
}
