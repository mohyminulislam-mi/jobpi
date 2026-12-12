'use client';

import { useState } from 'react';
import { Globe2, Lock } from 'lucide-react';
import { Toggle } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { AccountPrivacy, AccountState } from '@/lib/types';
import { meRequest } from './account';

const VISIBILITY: { key: AccountPrivacy['profile']; label: string; hint: string; icon: typeof Globe2 }[] = [
  { key: 'public', label: 'Public', hint: 'Je keu link diye dekhte pabe, Google-eo ashte pare', icon: Globe2 },
  { key: 'members', label: 'Only jobpi members', hint: 'Login kora user ar recruiter-ra dekhbe', icon: Lock },
];

/**
 * Privacy (Edit Profile → Privacy and Settings → Privacy): who sees
 * /u/:username, recruiter search, Open to work. Every change saves at once.
 */
export function PrivacyForm({
  initial,
  openToWork,
  showSearchable = true,
  onSaved,
}: {
  initial: AccountPrivacy;
  /** Students: the Open to work badge (null hides the switch). */
  openToWork: boolean | null;
  /** Recruiter search is about students; employers don't get the switch. */
  showSearchable?: boolean;
  /** After a save: the account (privacy) and the Open to work value now stored. */
  onSaved?: (state: AccountState, openToWork: boolean | null) => void;
}) {
  const [privacy, setPrivacy] = useState(initial);
  const [open, setOpen] = useState(openToWork);
  const [status, setStatus] = useState<{ error: boolean; text: string } | null>(null);

  async function save(next: AccountPrivacy, nextOpen: boolean | null) {
    const prev = { privacy, open };
    setPrivacy(next);
    setOpen(nextOpen);
    setStatus(null);
    try {
      const state = await meRequest<AccountState>('account/privacy', {
        method: 'PUT',
        body: { ...next, ...(nextOpen === null ? {} : { openToWork: nextOpen }) },
      });
      setStatus({ error: false, text: 'Saved.' });
      onSaved?.(state, nextOpen);
    } catch (e) {
      setPrivacy(prev.privacy);
      setOpen(prev.open);
      setStatus({ error: true, text: (e as Error).message });
    }
  }

  return (
    <div>
      <fieldset>
        <legend className="text-sm font-semibold text-ink">Ke amar profile dekhbe</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {VISIBILITY.map((v) => {
            const on = privacy.profile === v.key;
            return (
              <button
                key={v.key}
                type="button"
                aria-pressed={on}
                onClick={() => !on && save({ ...privacy, profile: v.key }, open)}
                className={cn(
                  'flex items-start gap-3 rounded-2xl border p-4 text-left transition-colors',
                  on ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-line bg-white hover:border-brand-300',
                )}
              >
                <v.icon className={cn('mt-0.5 h-5 w-5 shrink-0', on ? 'text-brand-600' : 'text-ink-muted')} aria-hidden />
                <span>
                  <span className="block font-semibold text-ink">{v.label}</span>
                  <span className="mt-0.5 block text-xs text-ink-muted">{v.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {(showSearchable || open !== null) && (
      <ul className="mt-6 divide-y divide-line rounded-2xl border border-line">
        {showSearchable && (
        <li className="px-5 py-4">
          <Toggle
            checked={privacy.searchable}
            onChange={(v) => save({ ...privacy, searchable: v }, open)}
            label="Recruiter search-e dekhao"
            description="Company-ra candidate khujle tomar profile ashbe (profile 80%+ hole)."
          />
        </li>
        )}
        {open !== null && (
          <li className="px-5 py-4">
            <Toggle
              checked={open}
              onChange={(v) => save(privacy, v)}
              label="Open to work"
              description="Profile-e lime badge dekhabe, recruiter bujhbe tumi job khujcho."
            />
          </li>
        )}
      </ul>
      )}
      <p aria-live="polite" className={cn('mt-3 min-h-[1rem] text-xs', status?.error ? 'text-danger' : 'text-brand-600')}>
        {status?.text ?? ''}
      </p>
    </div>
  );
}
