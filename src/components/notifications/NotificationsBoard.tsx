'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Briefcase,
  CalendarDays,
  Check,
  Clock,
  Eye,
  FileText,
  Heart,
  Landmark,
  MessageSquare,
  MoreHorizontal,
  Sparkles,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { refreshUnreadCounts } from '@/components/site/unreadCounts';
import { Button, EmptyState } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { NotificationPage } from '@/lib/db';
import type { Notification, NotificationCategory } from '@/lib/types';

type Tab = NotificationCategory | 'all';
const TABS: { key: Tab; label: string; icon?: LucideIcon }[] = [
  { key: 'all', label: 'All' },
  { key: 'jobs', label: 'Jobs', icon: Briefcase },
  { key: 'govt', label: 'Govt Circular', icon: Landmark },
  { key: 'applications', label: 'Applications', icon: FileText },
  { key: 'social', label: 'Social', icon: Users },
  { key: 'ai', label: 'AI', icon: Sparkles },
];
const CATEGORY_LABEL: Record<NotificationCategory, string> = {
  jobs: 'Jobs',
  govt: 'Govt Circular',
  applications: 'Application',
  social: 'Social Feed',
  ai: 'AI',
};

const ICONS: Record<string, { icon: LucideIcon; tone: string }> = {
  check: { icon: Check, tone: 'bg-brand-100 text-brand-600' },
  eye: { icon: Eye, tone: 'bg-amber-100 text-amber-700' },
  calendar: { icon: CalendarDays, tone: 'bg-brand-100 text-brand-600' },
  x: { icon: X, tone: 'bg-danger-soft text-danger' },
  briefcase: { icon: Briefcase, tone: 'bg-brand-100 text-brand-600' },
  bank: { icon: Landmark, tone: 'bg-sky-100 text-sky-700' },
  clock: { icon: Clock, tone: 'bg-danger-soft text-danger' },
  heart: { icon: Heart, tone: 'bg-pink-100 text-pink-600' },
  sparkles: { icon: Sparkles, tone: 'bg-forest text-lime' },
  users: { icon: Users, tone: 'bg-teal-100 text-teal-700' },
  file: { icon: FileText, tone: 'bg-violet-100 text-violet-700' },
};
const CATEGORY_ICON: Record<NotificationCategory, string> = {
  jobs: 'briefcase',
  govt: 'bank',
  applications: 'file',
  social: 'users',
  ai: 'sparkles',
};

const TZ = 'Asia/Dhaka';
const isToday = (iso: string) =>
  new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ }) === new Date().toLocaleDateString('en-CA', { timeZone: TZ });

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return 'Just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hour${s < 7200 ? '' : 's'} ago`;
  const d = Math.floor(s / 86400);
  if (d === 1) return 'Yesterday';
  if (d < 7) return `${d} days ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: TZ });
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', ...init });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message ?? 'কিছু একটা ভুল হয়েছে।');
  return json.data as T;
}
const post = (url: string, body?: unknown) =>
  call(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) });

export function NotificationsBoard({ initial }: { initial: NotificationPage }) {
  const [tab, setTab] = useState<Tab>('all');
  const [page, setPage] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async (t: Tab) => {
    setTab(t);
    setLoading(true);
    setError('');
    try {
      setPage(await call<NotificationPage>(`/api/me/notifications${t === 'all' ? '' : `?category=${t}`}`));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const more = async () => {
    const last = page.items[page.items.length - 1];
    if (!last) return;
    try {
      const qs = new URLSearchParams({ before: last.createdAt, ...(tab === 'all' ? {} : { category: tab }) });
      const next = await call<NotificationPage>(`/api/me/notifications?${qs}`);
      setPage((p) => ({ ...next, items: [...p.items, ...next.items] }));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  /** ids = those; none = every unread notification (all categories, like the server). */
  const markRead = (ids?: string[]) => {
    const hit = page.items.filter((n) => !n.read && (!ids || ids.includes(n.id)));
    if (ids && !hit.length) return;
    setPage((p) => {
      let unread = { ...p.unread };
      if (!ids) unread = Object.fromEntries(Object.keys(unread).map((k) => [k, 0])) as typeof unread;
      else
        for (const n of hit) {
          unread[n.category] = Math.max(0, unread[n.category] - 1);
          unread.all = Math.max(0, unread.all - 1);
        }
      return { ...p, unread, items: p.items.map((n) => (!ids || ids.includes(n.id) ? { ...n, read: true } : n)) };
    });
    post('/api/me/notifications/read', ids ? { ids } : {})
      .then(refreshUnreadCounts)
      .catch((e) => setError((e as Error).message));
  };

  const remove = async (n: Notification) => {
    try {
      await call(`/api/me/notifications/${n.id}`, { method: 'DELETE' });
      setPage((p) => ({
        ...p,
        items: p.items.filter((x) => x.id !== n.id),
        unread: n.read ? p.unread : { ...p.unread, all: p.unread.all - 1, [n.category]: p.unread[n.category] - 1 },
      }));
      if (!n.read) refreshUnreadCounts();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const today = page.items.filter((n) => isToday(n.createdAt));
  const earlier = page.items.filter((n) => !isToday(n.createdAt));

  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-6 sm:px-[26px]">
        <div>
          <h1 className="text-[28px] font-bold leading-9 tracking-[-0.02em] text-ink">Notifications</h1>
          <p className="text-sm text-ink-muted">
            {page.unread.all ? `You have ${page.unread.all} unread notification${page.unread.all === 1 ? '' : 's'}` : 'সব পড়া হয়ে গেছে 🎉'}
          </p>
        </div>
        <Button variant="outline" size="sm" className="mt-2" icon={Check} onClick={() => markRead()} disabled={!page.unread.all}>
          Mark all as read
        </Button>
      </div>

      <div role="tablist" aria-label="Notification type" className="mt-4 flex gap-1 overflow-x-auto border-b border-line px-5 pb-4 sm:px-[26px]">
        {TABS.map((t) => {
          const selected = tab === t.key;
          const n = page.unread[t.key] ?? 0;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => load(t.key)}
              className={cn(
                'flex shrink-0 cursor-pointer items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors',
                selected ? 'bg-forest text-white' : 'text-ink-muted hover:bg-page hover:text-ink',
              )}
            >
              {t.icon && <t.icon className="h-4 w-4" aria-hidden />}
              {t.label}
              {n > 0 && (
                <span className={cn('rounded-full px-1.5 text-xs font-bold', selected ? 'bg-lime text-forest' : 'bg-brand-100 text-brand-700')}>{n}</span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mx-5 mt-4 rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger sm:mx-[26px]">
          {error}
        </p>
      )}

      <div className={cn('pb-6 transition-opacity', loading && 'opacity-50')} aria-busy={loading}>
        {page.items.length === 0 ? (
          <EmptyState icon={Bell} className="m-6" title="কোনো notification নেই" description="নতুন job, circular আর application update এখানে আসবে।" />
        ) : (
          <>
            {[
              ['Today', today],
              ['Earlier', earlier],
            ].map(([label, list]) =>
              (list as Notification[]).length ? (
                <div key={label as string}>
                  <h2 className="px-5 pb-1.5 pt-[18px] text-xs font-bold uppercase tracking-[0.08em] text-ink-muted sm:px-[26px]">{label as string}</h2>
                  <ul>
                    {(list as Notification[]).map((n) => (
                      <Row key={n.id} n={n} onRead={() => markRead([n.id])} onDelete={() => remove(n)} />
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
            {page.hasMore && (
              <div className="pt-4 text-center">
                <Button variant="ghost" onClick={more}>
                  Load more
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function Row({ n, onRead, onDelete }: { n: Notification; onRead: () => void; onDelete: () => void }) {
  const [menu, setMenu] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setMenu(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [menu]);

  const meta = ICONS[n.icon] ?? ICONS[CATEGORY_ICON[n.category]];
  const Icon = meta.icon;
  return (
    <li className={cn('relative flex gap-4 px-5 py-4 sm:px-[26px]', !n.read && 'bg-brand-50/60')}>
      {!n.read && <span className="absolute left-2 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-brand-600 sm:left-3" aria-label="Unread" />}
      <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px]', meta.tone)}>
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn('text-[15px] leading-[22px] text-ink', !n.read && 'font-semibold')}>{n.title}</p>
        {n.body && <p className="mt-0.5 text-sm text-ink-muted">{n.body}</p>}
        <p className="mt-0.5 text-[13px] leading-5 text-ink-muted">
          {ago(n.createdAt)} · {CATEGORY_LABEL[n.category]}
        </p>
        {n.action && (
          <Link
            href={n.action.href}
            onClick={onRead}
            className={cn(
              'mt-2.5 inline-flex h-9 items-center gap-2 rounded-[10px] px-3.5 text-sm font-semibold text-white',
              n.action.href.startsWith('/messages') ? 'bg-forest hover:bg-forest-700' : 'bg-brand-600 hover:bg-brand-700',
            )}
          >
            {n.action.href.startsWith('/messages') && <MessageSquare className="h-4 w-4" aria-hidden />}
            {n.action.label}
          </Link>
        )}
      </div>
      <div ref={ref} className="relative">
        <button
          type="button"
          aria-label="More actions"
          aria-expanded={menu}
          onClick={() => setMenu((v) => !v)}
          className="cursor-pointer rounded-lg p-1.5 text-ink-subtle hover:bg-page hover:text-ink"
        >
          <MoreHorizontal className="h-5 w-5" aria-hidden />
        </button>
        {menu && (
          <div className="absolute right-0 top-9 z-10 w-44 rounded-xl border border-line bg-white py-1 text-sm shadow-soft-lg">
            {!n.read && (
              <button type="button" onClick={() => { onRead(); setMenu(false); }} className="block w-full px-4 py-2 text-left hover:bg-page">
                Mark as read
              </button>
            )}
            <button type="button" onClick={() => { onDelete(); setMenu(false); }} className="block w-full px-4 py-2 text-left text-danger hover:bg-page">
              Delete
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
