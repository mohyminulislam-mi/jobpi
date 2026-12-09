'use client';

import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Bookmark } from 'lucide-react';
import { cn } from '@/lib/cn';

interface BookmarkButtonProps {
  targetType: 'job' | 'circular';
  targetId: string;
  initialSaved: boolean;
  /** Logged out → send to login and come back here. */
  loggedIn: boolean;
  className?: string;
}

/** Save / unsave a job or circular. Optimistic; rolls back if the request fails. */
export function BookmarkButton({ targetType, targetId, initialSaved, loggedIn, className }: BookmarkButtonProps) {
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
      const res = await fetch('/api/saved', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType, targetId }),
      });
      if (!res.ok) throw new Error();
      setSaved((await res.json()).saved);
    } catch {
      setSaved((s) => !s);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? 'Remove from saved' : 'Save'}
      className={cn(
        'relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors',
        saved ? 'border-brand-600 bg-brand-50 text-brand-600' : 'border-line bg-white text-ink-muted hover:text-ink',
        className,
      )}
    >
      <Bookmark className={cn('h-4 w-4', saved && 'fill-current')} aria-hidden />
    </button>
  );
}
