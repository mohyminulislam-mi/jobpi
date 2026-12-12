'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

/** Client calls to the feed API (through the Next proxy). Throws with the server's message. */
export async function feedRequest<T>(url: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const isForm = typeof FormData !== 'undefined' && init.body instanceof FormData;
  const res = await fetch(url, {
    method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
    headers: init.body === undefined || isForm ? undefined : { 'Content-Type': 'application/json' },
    body: init.body === undefined ? undefined : isForm ? (init.body as FormData) : JSON.stringify(init.body),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Kichu ekta somossa hoyeche. Abar chesta koro.');
  return json.data as T;
}

/** Logged-out tap on a write action → /login, then back here. */
export function useLoginRedirect() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  return useCallback(() => {
    const here = `${pathname}${search.size ? `?${search}` : ''}`;
    router.push(`/login?next=${encodeURIComponent(here)}`);
  }, [router, pathname, search]);
}

/** Feed card time: "now", "12m", "2h", "3d", then "28 Nov". */
export function shortAgo(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const min = Math.floor(diff / 60_000);
  if (min < 1) return 'now';
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const d = Math.floor(hr / 24);
  if (d < 7) return `${d}d`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' });
}

/** 3_250_000 → "3.1 MB", 420_000 → "410 KB". */
export function fileSize(bytes: number): string {
  if (!bytes) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** "2 days left" / "Ends today" / "Ended" for a poll. */
export function pollTimeLeft(endsAt: string, now = Date.now()): string {
  const ms = new Date(endsAt).getTime() - now;
  if (ms <= 0) return 'Ended';
  const days = Math.floor(ms / 86_400_000);
  if (days >= 1) return `${days} day${days === 1 ? '' : 's'} left`;
  const hours = Math.max(1, Math.floor(ms / 3_600_000));
  return `${hours} hour${hours === 1 ? '' : 's'} left`;
}
