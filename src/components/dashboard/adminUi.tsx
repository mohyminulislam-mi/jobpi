'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight, MoreHorizontal, Search, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

/* Shared pieces of the admin pages (design 30–39): header, status tabs, notice, pager, row menu. */

export function AdminHeader({ crumb, title, actions }: { crumb: string; title: string; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-sm leading-5 text-ink-muted">{crumb}</p>
        <h1 className="text-[28px] font-bold leading-[34px] tracking-[-0.02em] text-ink">{title}</h1>
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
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
    <div className="flex flex-wrap gap-[7px]" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={cn(
            'h-9 cursor-pointer rounded-[10px] border px-3.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
            value === t.key ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink-soft hover:border-brand-300',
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
    <label className={cn('flex h-[38px] items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 focus-within:border-brand-400', className)}>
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
    <span className={cn('inline-flex items-start gap-1.5 text-[13px] font-semibold leading-[18px]', c[1])}>
      <span className={cn('mt-[6px] h-[7px] w-[7px] shrink-0 rounded-full', c[0])} aria-hidden />
      <span>{children}</span>
    </span>
  );
}

/** "···" menu for a table row. */
export function RowMenu({ items, label, small }: { items: { label: string; onClick: () => void; danger?: boolean; hidden?: boolean }[]; label: string; small?: boolean }) {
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
        className={cn('flex cursor-pointer items-center justify-center rounded-[10px] border border-line bg-white text-ink hover:bg-page', small ? 'h-8 w-8' : 'h-9 w-[38px]')}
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
        <div className="mb-3.5 flex items-center justify-between gap-3">
          {title && <h2 className="text-[17px] font-bold leading-6 text-ink">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export const shortDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const thClass = 'px-4 py-[11px] text-left text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted';
export const tdClass = 'px-4 py-3 align-middle text-sm text-ink';
/** Table card: title row and the grey header row. */
export const cardHeadClass = 'flex flex-wrap items-center justify-between gap-3 px-5 py-[18px]';
export const cardTitleClass = 'text-[17px] font-bold leading-6 text-ink';
export const theadClass = 'border-b border-line bg-page';
/** Filter select with our own arrow. */
export const selectClass =
  'select-arrow h-[38px] cursor-pointer rounded-xl border border-line bg-white pl-3.5 text-sm text-ink focus:border-brand-400 focus:outline-none';
/** Form controls in side panels and modals. */
export const inputClass =
  'mt-1.5 h-12 w-full rounded-xl border border-line bg-white px-3.5 text-sm font-normal text-ink placeholder:text-ink-subtle focus:border-brand-400 focus:outline-none';
export const textareaClass =
  'mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-sm font-normal text-ink placeholder:text-ink-subtle focus:border-brand-400 focus:outline-none';
export const labelClass = 'block text-sm font-semibold text-ink';
/** Row of a settings card: label left, switch right. */
export const toggleRowClass = 'min-h-[51px] border-b border-line py-3';
/** Small buttons inside table rows and cards. */
export const rowButtonClass = '!h-8 !px-2.5 !text-[13px]';
export const formSelectClass = 'select-arrow mt-1.5 h-12 w-full cursor-pointer rounded-xl border border-line bg-white pl-3.5 text-sm font-normal text-ink focus:border-brand-400 focus:outline-none';

/** Row checkbox. */
export function RowCheckbox({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <span className="relative flex h-[18px] w-[18px] items-center justify-center">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        aria-label={label}
        className="peer h-[18px] w-[18px] cursor-pointer appearance-none rounded-[5px] border border-[#C3D3CB] bg-white checked:border-brand-600 checked:bg-brand-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
      />
      <Check className="pointer-events-none absolute h-3 w-3 text-white opacity-0 peer-checked:opacity-100" strokeWidth={3.5} aria-hidden />
    </span>
  );
}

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
  invert,
  changeUnit = '%',
  format = (n) => n.toLocaleString('en-US'),
}: {
  icon: LucideIcon;
  tone: string;
  kpi: Kpi;
  label: string;
  period?: string;
  /** Going up is bad (reports, unpaid invoices). */
  invert?: boolean;
  /** "" when `change` is a count, not a percentage. */
  changeUnit?: string;
  format?: (n: number) => string;
}) {
  const up = kpi.change >= 0;
  return (
    <div className="rounded-2xl border border-line bg-white px-[21px] pb-[26px] pt-[21px] shadow-card">
      <div className="flex items-start justify-between">
        <span className={cn('flex h-[42px] w-[42px] items-center justify-center rounded-xl', tone)}>
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <span className="text-xs text-ink-muted">{period}</span>
      </div>
      <p className="mt-3.5 flex items-baseline gap-1.5">
        <span className="text-[28px] font-bold leading-[34px] tracking-[-0.03em] text-ink">{format(kpi.value)}</span>
        <span className={cn('inline-flex items-center gap-0.5 text-xs font-bold', up !== !!invert ? 'text-brand-600' : 'text-danger')}>
          <span aria-hidden>{up ? '▲' : '▼'}</span>
          <span className="sr-only">{up ? 'বেড়েছে' : 'কমেছে'}</span>
          {Math.abs(kpi.change)}
          {changeUnit}
        </span>
      </p>
      <p className="text-[13px] leading-[18px] text-ink-muted">{label}</p>
    </div>
  );
}
