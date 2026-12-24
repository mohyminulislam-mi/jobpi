'use client';

import { ChevronDown, X } from 'lucide-react';
import { DIVISION_LABEL, EXPERIENCE_LEVELS, JOB_FACILITIES, JOB_KINDS, JOB_SHIFTS, JOB_WORKPLACES, TECHNOLOGY_BY_KEY } from '@/lib/constants';
import type { JobFilters, JobSort } from '@/lib/db';
import { compactNumber } from '@/lib/format';
import { useFilterNav } from './FilterNav';

const SORT_LABEL: Record<JobSort, string> = {
  match: 'Best match',
  newest: 'Newest',
  deadline: 'Deadline soon',
  salary: 'Highest salary',
};

/** Sort dropdown. "Best match" only makes sense for a logged-in student. */
export function SortSelect({ canMatch, current }: { canMatch: boolean; current: JobSort }) {
  const { apply } = useFilterNav();
  const options = (Object.keys(SORT_LABEL) as JobSort[]).filter((s) => canMatch || s !== 'match');
  return (
    <label className="relative inline-flex">
      <span className="sr-only">Sort by</span>
      <select
        value={current}
        onChange={(e) => apply({ sort: e.target.value as JobSort })}
        className="h-[42px] cursor-pointer appearance-none rounded-xl border border-line bg-white pl-4 pr-10 text-sm font-semibold text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
      >
        {options.map((s) => (
          <option key={s} value={s}>
            Sort by: {SORT_LABEL[s]}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
    </label>
  );
}

interface Chip {
  key: string;
  label: string;
  remove: Partial<JobFilters>;
}

function chipsFor(f: JobFilters): Chip[] {
  const without = <T,>(list: T[] | undefined, v: T) => {
    const next = list?.filter((x) => x !== v);
    return next?.length ? next : undefined;
  };
  const chips: Chip[] = [];
  if (f.q) chips.push({ key: 'q', label: `“${f.q}”`, remove: { q: undefined } });
  if (f.location) chips.push({ key: 'loc', label: f.location, remove: { location: undefined } });
  f.kind?.forEach((k) =>
    chips.push({ key: `k-${k}`, label: JOB_KINDS.find((x) => x.key === k)!.label.replace(' Job', ''), remove: { kind: without(f.kind, k) } }),
  );
  f.technology?.forEach((t) =>
    chips.push({ key: `t-${t}`, label: TECHNOLOGY_BY_KEY[t].label, remove: { technology: without(f.technology, t) } }),
  );
  f.division?.forEach((d) => chips.push({ key: `d-${d}`, label: DIVISION_LABEL[d], remove: { division: without(f.division, d) } }));
  if (f.experience)
    chips.push({ key: 'exp', label: EXPERIENCE_LEVELS.find((e) => e.key === f.experience)!.label, remove: { experience: undefined } });
  f.workplace?.forEach((k) =>
    chips.push({ key: `w-${k}`, label: JOB_WORKPLACES.find((x) => x.key === k)!.label, remove: { workplace: without(f.workplace, k) } }),
  );
  f.shift?.forEach((k) => chips.push({ key: `s-${k}`, label: JOB_SHIFTS.find((x) => x.key === k)!.label, remove: { shift: without(f.shift, k) } }));
  f.facilities?.forEach((k) =>
    chips.push({ key: `f-${k}`, label: JOB_FACILITIES.find((x) => x.key === k)!.label, remove: { facilities: without(f.facilities, k) } }),
  );
  if (f.postedBy) chips.push({ key: 'by', label: f.postedBy === 'agency' ? 'Agency' : 'Direct company', remove: { postedBy: undefined } });
  if (f.passingYear) chips.push({ key: 'year', label: `Pass ${f.passingYear}`, remove: { passingYear: undefined } });
  if (f.cgpa) chips.push({ key: 'cgpa', label: `CGPA ${f.cgpa.toFixed(2)}`, remove: { cgpa: undefined } });
  if (f.salaryMin != null || f.salaryMax != null)
    chips.push({
      key: 'sal',
      label: `BDT ${f.salaryMin != null ? compactNumber(f.salaryMin) : '0'} – ${f.salaryMax != null ? compactNumber(f.salaryMax) : 'any'}`,
      remove: { salaryMin: undefined, salaryMax: undefined },
    });
  return chips;
}

/** Dark pills under the heading; × removes one filter. */
export function ActiveFilters() {
  const { filters, apply, replace } = useFilterNav();
  const chips = chipsFor(filters);
  if (chips.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <button
          key={c.key}
          type="button"
          onClick={() => apply(c.remove)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-forest px-3 py-1.5 text-[13px] font-semibold text-white transition-colors hover:bg-forest-700"
          aria-label={`Remove filter ${c.label}`}
        >
          {c.label}
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      ))}
      {chips.length > 1 && (
        <button
          type="button"
          onClick={() => replace({ sort: filters.sort })}
          className="cursor-pointer px-2 text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          Clear all
        </button>
      )}
    </div>
  );
}
