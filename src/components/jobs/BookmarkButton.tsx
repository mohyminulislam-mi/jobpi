'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Bell, BellRing, Bookmark } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SaveTarget {
  targetType: 'job' | 'circular' | 'internship' | 'post';
  targetId: string;
  initialSaved: boolean;
  /** Logged out → send to login and come back here. */
  loggedIn: boolean;
}

/** Save / unsave state. Optimistic; rolls back if the request fails. Feed posts use it too. */
export function useSavedToggle({ targetType, targetId, initialSaved, loggedIn }: SaveTarget) {
  const [saved, setSaved] = useState(initialSaved);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();

  const toggle = async () => {
    if (!loggedIn) {
      const here = `${pathname}${search.size ? `?${search}` : ''}`;
      router.push(`/login?next=${encodeURIComponent(here)}`);
      return;
    }
    setBusy(true);
    setSaved((s) => !s);
    try {
      const res = await fetch('/api/me/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType, targetId }),
      });
      if (!res.ok) throw new Error();
      setSaved(Boolean((await res.json()).data?.saved));
    } catch {
      setSaved((s) => !s);
    } finally {
      setBusy(false);
    }
  };

  return { saved, busy, toggle };
}

/** Icon-only bookmark for a job, circular or internship. */
export function BookmarkButton({ className, ...target }: SaveTarget & { className?: string }) {
  const { saved, busy, toggle } = useSavedToggle(target);
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from saved' : 'Save'}
      className={cn(
        'relative z-10 flex cursor-pointer h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors',
        saved ? 'border-brand-600 bg-brand-50 text-brand-600' : 'border-line bg-white text-ink-muted hover:text-ink',
        className,
      )}
    >
      <Bookmark className={cn('h-4 w-4', saved && 'fill-current')} aria-hidden />
    </button>
  );
}

/**
 * Govt circular "Remind": saves the circular, so it is tracked on My
 * Applications (Govt tab) and gets deadline / admit / exam reminders once
 * notifications arrive (Step 17, SMS Step 24).
 */
export function RemindButton({
  circularId,
  initialSaved,
  loggedIn,
  className,
}: {
  circularId: string;
  initialSaved: boolean;
  loggedIn: boolean;
  className?: string;
}) {
  const { saved, busy, toggle } = useSavedToggle({ targetType: 'circular', targetId: circularId, initialSaved, loggedIn });
  const Icon = saved ? BellRing : Bell;
  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      title={saved ? 'My Applications-এ track হচ্ছে। আবার চাপলে বন্ধ হবে।' : 'Deadline, admit card আর exam-এর reminder'}
      className={cn(
        'inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[10px] border px-3.5 text-sm font-semibold transition-colors',
        saved ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink hover:bg-page',
        className,
      )}
    >
      <Icon className={cn('h-4 w-4', saved && 'fill-current')} aria-hidden />
      {saved ? 'Reminder on' : 'Remind'}
    </button>
  );
}
