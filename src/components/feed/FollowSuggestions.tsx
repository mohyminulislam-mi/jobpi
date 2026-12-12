'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, Plus, Users } from 'lucide-react';
import { CompanyAvatar, UserAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { FeedSuggestion } from '@/lib/types';
import { feedRequest } from './shared';

/** "Add to your feed" (design 04): people of your technology and companies hiring now. */
export function FollowSuggestions({ items }: { items: FeedSuggestion[] }) {
  const [following, setFollowing] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  const toggle = async (s: FeedSuggestion) => {
    const key = `${s.targetType}:${s.id}`;
    setBusy(key);
    setError('');
    try {
      const r = await feedRequest<{ following: boolean }>('/api/me/follow', { body: { targetType: s.targetType, targetId: s.id } });
      setFollowing((f) => ({ ...f, [key]: r.following }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-labelledby="add-to-feed" className="rounded-2xl border border-line bg-white p-6 shadow-card">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="add-to-feed" className="text-lg font-bold text-ink">
          Add to your feed
        </h2>
        <Users className="h-5 w-5 text-ink" aria-hidden />
      </div>
      {items.length === 0 ? (
        <p className="text-sm text-ink-muted">Shobaike follow kora hoye geche. 👏</p>
      ) : (
        <ul className="space-y-4">
          {items.map((s) => {
            const key = `${s.targetType}:${s.id}`;
            const on = following[key] ?? false;
            const href = s.targetType === 'user' ? (s.username ? `/u/${s.username}` : null) : `/jobs?q=${encodeURIComponent(s.name)}`;
            return (
              <li key={key} className="flex items-center gap-3">
                {s.targetType === 'user' ? (
                  <UserAvatar name={s.name} src={s.avatar} size="md" />
                ) : (
                  <CompanyAvatar name={s.name} initials={s.initials} color={s.color} size="md" className="rounded-full" />
                )}
                <div className="min-w-0 flex-1">
                  {href ? (
                    <Link href={href} className="block truncate font-semibold text-ink hover:text-brand-700">
                      {s.name}
                    </Link>
                  ) : (
                    <p className="truncate font-semibold text-ink">{s.name}</p>
                  )}
                  <p className="truncate text-sm text-ink-muted">{s.subtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggle(s)}
                  disabled={busy === key}
                  aria-pressed={on}
                  aria-label={`${on ? 'Unfollow' : 'Follow'} ${s.name}`}
                  className={cn(
                    'inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border px-3.5 text-sm font-semibold transition-colors disabled:opacity-60',
                    on ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-brand-600 text-brand-700 hover:bg-brand-50',
                  )}
                >
                  {on ? <Check className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
                  {on ? 'Following' : 'Follow'}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
