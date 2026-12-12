'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, MoreHorizontal, Search, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

/* Shared pieces of the admin pages (design 30–39): header, status tabs, notice, pager, row menu. */

export function AdminHeader({ crumb, title, actions }: { crumb: string; title: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-sm text-ink-muted">{crumb}</p>
        <h1 className="text-3xl font-bold text-ink">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function StatusTabs<T extends string>({
  tabs,
  value,
  counts,
  onChange,
  label,
}: {
  tabs: { key: T; label: string }[];
  value: T;
  counts?: Partial<Record<T, number>>;
  onChange: (t: T) => void;
  label: string;
}) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={cn(
            'rounded-xl border px-4 py-2.5 text-sm font-semibold transition',
            value === t.key ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink hover:border-brand-300',
          )}
        >
          {t.label}
          {counts?.[t.key] !== undefined && ` (${counts[t.key]!.toLocaleString('en-US')})`}
        </button>
      ))}
    </div>
  );
}

export type NoticeState = { tone: 'ok' | 'error'; text: string } | null;

export function Notice({ notice }: { notice: NoticeState }) {
  if (!notice) return null;
  return (
    <p
      role={notice.tone === 'error' ? 'alert' : 'status'}
      className={cn('rounded-xl px-4 py-3 text-sm font-medium', notice.tone === 'ok' ? 'bg-brand-50 text-brand-700' : 'bg-danger-soft text-danger')}
    >
      {notice.text}
    </p>
  );
}

export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <label className={cn('flex h-11 items-center gap-2 rounded-xl border border-line bg-white px-3 focus-within:border-brand-400', className)}>
      <Search className="h-4 w-4 text-ink-subtle" aria-hidden />
      <span className="sr-only">{placeholder}</span>
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
      />
    </label>
  );
}

/** Debounced copy of `value` (search boxes). */
export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function Pager({ page, pages, total, onPage }: { page: number; pages: number; total: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  const btn = 'flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white disabled:opacity-40';
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3 text-sm text-ink-muted">
      <span>
        Page {page} of {pages} · {total.toLocaleString('en-US')} total
      </span>
      <div className="flex gap-2">
        <button type="button" className={btn} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={btn} disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ChevronRight className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

export function StatusText({ tone, children }: { tone: 'green' | 'amber' | 'red' | 'gray'; children: ReactNode }) {
  const c = { green: ['bg-brand-600', 'text-brand-700'], amber: ['bg-amber-500', 'text-amber-700'], red: ['bg-danger', 'text-danger'], gray: ['bg-ink-subtle', 'text-ink-muted'] }[tone];
  return (
    <span className={cn('inline-flex items-start gap-1.5 text-sm font-semibold', c[1])}>
      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', c[0])} aria-hidden />
      <span>{children}</span>
    </span>
  );
}

/** "···" menu for a table row. */
export function RowMenu({ items, label }: { items: { label: string; onClick: () => void; danger?: boolean; hidden?: boolean }[]; label: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const shown = items.filter((i) => !i.hidden);
  if (!shown.length) return null;
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={label}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white text-ink hover:border-brand-300"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden />
      </button>
      {open && (
        <ul className="absolute right-0 z-20 mt-1 w-44 rounded-xl border border-line bg-white p-1 shadow-soft-lg">
          {shown.map((i) => (
            <li key={i.label}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  i.onClick();
                }}
                className={cn('w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-page', i.danger ? 'text-danger' : 'text-ink')}
              >
                {i.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Panel({ title, children, className, aside }: { title?: ReactNode; children: ReactNode; className?: string; aside?: ReactNode }) {
  return (
    <section className={cn('rounded-2xl border border-line bg-white p-6 shadow-card', className)}>
      {(title || aside) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-lg font-bold text-ink">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export const shortDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const thClass = 'px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-muted';
export const tdClass = 'px-5 py-4 align-middle';

export interface Kpi {
  value: number;
  change: number;
}

/** KPI card: icon, big number, change % vs the previous period. */
export function KpiCard({
  icon: Icon,
  tone,
  kpi,
  label,
  period = 'vs last period',
  format = (n) => n.toLocaleString('en-US'),
}: {
  icon: LucideIcon;
  tone: string;
  kpi: Kpi;
  label: string;
  period?: string;
  format?: (n: number) => string;
}) {
  const up = kpi.change >= 0;
  return (
    <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
      <div className="flex items-start justify-between">
        <span className={cn('flex h-12 w-12 items-center justify-center rounded-xl', tone)}>
          <Icon className="h-6 w-6" aria-hidden />
        </span>
        <span className="text-sm text-ink-muted">{period}</span>
      </div>
      <p className="mt-5 flex items-baseline gap-2">
        <span className="text-4xl font-extrabold tracking-tight text-forest">{format(kpi.value)}</span>
        <span className={cn('inline-flex items-center gap-0.5 text-sm font-bold', up ? 'text-brand-600' : 'text-danger')}>
          {up ? <TrendingUp className="h-4 w-4" aria-hidden /> : <TrendingDown className="h-4 w-4" aria-hidden />}
          {Math.abs(kpi.change)}%
        </span>
      </p>
      <p className="mt-1 text-ink-muted">{label}</p>
    </div>
  );
}
