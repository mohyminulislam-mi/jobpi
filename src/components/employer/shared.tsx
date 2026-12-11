import { StatusDot } from '@/components/ui';
import type { JobStatus } from '@/lib/types';

const STATUS: Record<JobStatus, { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' }> = {
  draft: { label: 'Draft', tone: 'neutral' },
  pending: { label: 'In review', tone: 'warning' },
  flagged: { label: 'Flagged', tone: 'danger' },
  active: { label: 'Active', tone: 'success' },
  paused: { label: 'Paused', tone: 'warning' },
  closed: { label: 'Closed', tone: 'neutral' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

/** "● Active" etc. An active job past its deadline reads "Expired". */
export function JobStatusDot({ status, deadline }: { status: JobStatus; deadline: string }) {
  if (status === 'active' && new Date(deadline) < new Date()) return <StatusDot tone="neutral">Expired</StatusDot>;
  const s = STATUS[status];
  return <StatusDot tone={s.tone}>{s.label}</StatusDot>;
}

/** "Good morning" … in Bangladesh time. */
export function greeting(now = new Date()) {
  const h = Number(now.toLocaleString('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Dhaka' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** Browser → `/api/employer/*` (same-origin proxy). Throws the server's message on failure. */
export async function employerFetch<T = unknown>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`/api/employer/${path}`, {
    method: init?.method ?? 'GET',
    headers: init?.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Kichu ekta vul hoyeche, abar chesta koro.');
  return json.data as T;
}

export function shortDay(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' });
}
