'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTransition, type ReactNode } from 'react';
import { GraduationCap } from 'lucide-react';
import { Select } from '@/components/ui';
import { cn } from '@/lib/cn';
import { CIRCULAR_STAGES, TECHNOLOGIES } from '@/lib/constants';
import type { CircularStage, Technology } from '@/lib/types';
import { circularHref, type CircularQuery } from './shared';

/**
 * Stage tabs (links, so they work without JS and keep the technology) and the
 * technology select. The list dims while the next page renders.
 */
export function CircularFilters({
  query,
  counts,
  children,
}: {
  query: CircularQuery;
  counts: Record<CircularStage, number>;
  children: ReactNode;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const go = (q: CircularQuery) => start(() => router.push(circularHref(q), { scroll: false }));

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <nav aria-label="Circular stage" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 sm:pb-0">
          {CIRCULAR_STAGES.map((s) => {
            const active = s.key === query.stage;
            return (
              <Link
                key={s.key}
                href={circularHref({ ...query, stage: s.key })}
                scroll={false}
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                  e.preventDefault();
                  go({ ...query, stage: s.key });
                }}
                className={cn(
                  'inline-flex h-9 shrink-0 items-center rounded-xl border px-3.5 text-sm font-semibold transition-colors',
                  active ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink-muted hover:text-ink',
                )}
              >
                {s.label} ({counts[s.key] ?? 0})
              </Link>
            );
          })}
        </nav>
        <Select
          icon={GraduationCap}
          aria-label="Technology"
          value={query.technology ?? ''}
          onChange={(e) => go({ ...query, technology: (e.target.value || undefined) as Technology | undefined })}
          placeholder="All Technology"
          options={TECHNOLOGIES.map((t) => ({ value: t.key, label: t.label }))}
          wrapperClassName="sm:w-56"
        />
      </div>
      <div className={cn('mt-5 transition-opacity', pending && 'pointer-events-none opacity-50')} aria-busy={pending}>
        {children}
      </div>
    </>
  );
}
