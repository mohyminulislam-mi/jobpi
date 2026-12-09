import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

/* ---------- Breadcrumb: Home › Find Jobs › Civil › Site Supervisor ---------- */

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumb({ items, tone = 'light', className }: { items: Crumb[]; tone?: 'light' | 'dark'; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={className}>
      <ol className={cn('flex flex-wrap items-center gap-1 text-sm', tone === 'dark' ? 'text-white/60' : 'text-ink-muted')}>
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={i} className="flex items-center gap-1">
              {c.href && !last ? (
                <Link href={c.href} className={cn('hover:underline', tone === 'dark' ? 'hover:text-white' : 'hover:text-ink')}>
                  {c.label}
                </Link>
              ) : (
                <span aria-current={last ? 'page' : undefined} className={cn(last && (tone === 'dark' ? 'text-white/80' : 'font-semibold text-ink'))}>
                  {c.label}
                </span>
              )}
              {!last && <span aria-hidden>›</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ---------- Pagination: ‹ 1 2 3 … 83 › ---------- */

/** Page numbers with ellipses: always first, last, and current ±1. */
export function pageList(current: number, total: number): (number | '…')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total));
  if (current <= 3) [2, 3].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 2, total - 1].forEach((p) => pages.add(p));
  const sorted = Array.from(pages).sort((a, b) => a - b);
  const out: (number | '…')[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('…');
    out.push(p);
  });
  return out;
}

interface PaginationProps {
  page: number;
  totalPages: number;
  /** Builds the link for a page, e.g. (p) => `/jobs?${params}&page=${p}`. */
  hrefFor: (page: number) => string;
  className?: string;
}

export function Pagination({ page, totalPages, hrefFor, className }: PaginationProps) {
  if (totalPages <= 1) return null;
  const box = 'flex h-11 min-w-11 items-center justify-center rounded-xl border px-3 text-sm font-semibold transition-colors';
  const idle = 'border-line bg-white text-ink hover:border-brand-300';
  const disabled = 'pointer-events-none border-line bg-white text-ink-subtle opacity-50';
  return (
    <nav aria-label="Pagination" className={cn('flex items-center justify-center gap-2', className)}>
      <Link href={hrefFor(page - 1)} aria-label="Previous page" aria-disabled={page <= 1} className={cn(box, page <= 1 ? disabled : idle)}>
        <ChevronLeft className="h-4 w-4" aria-hidden />
      </Link>
      {pageList(page, totalPages).map((p, i) =>
        p === '…' ? (
          <span key={`gap-${i}`} className={cn(box, 'border-line bg-white text-ink-muted')} aria-hidden>
            …
          </span>
        ) : (
          <Link
            key={p}
            href={hrefFor(p)}
            aria-current={p === page ? 'page' : undefined}
            className={cn(box, p === page ? 'border-brand-600 bg-brand-600 text-white' : idle)}
          >
            {p}
          </Link>
        ),
      )}
      <Link
        href={hrefFor(page + 1)}
        aria-label="Next page"
        aria-disabled={page >= totalPages}
        className={cn(box, page >= totalPages ? disabled : idle)}
      >
        <ChevronRight className="h-4 w-4" aria-hidden />
      </Link>
    </nav>
  );
}
