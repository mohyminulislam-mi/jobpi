'use client';

import { createContext, useContext, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/cn';
import type { JobFilters } from '@/lib/db';
import { jobFiltersToSearch } from '@/lib/jobQuery';

interface FilterNavValue {
  filters: JobFilters;
  /** Merge a change into the current filters and push the new URL. Resets to page 1. */
  apply: (patch: Partial<JobFilters>) => void;
  /** Replace all filters (Reset / Clear all). */
  replace: (next: JobFilters) => void;
  pending: boolean;
}

const Ctx = createContext<FilterNavValue | null>(null);

export function useFilterNav() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useFilterNav must be used inside <FilterNavProvider>');
  return v;
}

/**
 * Find Jobs filter state lives in the URL (README: "URL state"). This provider
 * turns filter changes into router.replace calls and exposes the pending flag
 * so the list can dim while the server renders the new results.
 */
export function FilterNavProvider({
  basePath,
  filters,
  children,
}: {
  basePath: string;
  filters: JobFilters;
  children: ReactNode;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  const go = (next: JobFilters) =>
    start(() => router.push(`${basePath}${jobFiltersToSearch(next)}`, { scroll: false }));

  return (
    <Ctx.Provider
      value={{
        filters,
        apply: (patch) => go({ ...filters, ...patch, page: undefined }),
        replace: go,
        pending,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

/** Dims its children while new results load. */
export function PendingArea({ children, className }: { children: ReactNode; className?: string }) {
  const { pending } = useFilterNav();
  return (
    <div aria-busy={pending} className={cn('transition-opacity', pending && 'pointer-events-none opacity-50', className)}>
      {children}
    </div>
  );
}
