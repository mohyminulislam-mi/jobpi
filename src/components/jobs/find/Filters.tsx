'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Filter, SlidersHorizontal } from 'lucide-react';
import { Button, Checkbox, Modal, RangeSlider, SegmentedControl, Toggle } from '@/components/ui';
import { cn } from '@/lib/cn';
import { DIVISIONS, EXPERIENCE_LEVELS, JOB_FACILITIES, JOB_KINDS, JOB_SHIFTS, JOB_WORKPLACES, TECHNOLOGIES } from '@/lib/constants';
import type { JobFacets, JobFilters } from '@/lib/db';
import { formatCount } from '@/lib/format';
import type { Experience, Technology } from '@/lib/types';
import { useFilterNav } from './FilterNav';

export const SALARY_BOUNDS: [number, number] = [5000, 60000];
const YEARS = Array.from({ length: 10 }, (_, i) => 2018 + i);
const CGPAS = [2.5, 2.75, 3.0, 3.25, 3.5, 3.75];
/** Rows shown before "See all". */
const SHORT_LIST = 7;
const SHORT_DIV = 5;

function toggle<T>(list: T[] | undefined, v: T): T[] | undefined {
  const next = list?.includes(v) ? list.filter((x) => x !== v) : [...(list ?? []), v];
  return next.length ? next : undefined;
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="border-t border-line py-[18px] first:border-t-0 first:pt-0 last:pb-0">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-[15px] font-bold text-ink">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

const selectCls =
  'h-11 w-full appearance-none rounded-xl border border-line cursor-pointer bg-white px-4 pr-10 text-sm font-semibold text-ink focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100';

/** What the "only my eligible jobs" switch fills in, from the student's profile. */
export interface EligibleProfile {
  technology: Technology;
  cgpa?: number;
  passingYear?: number;
}

function FilterBody({ facets, eligible }: { facets: JobFacets; eligible: EligibleProfile | null }) {
  const { filters: f, apply } = useFilterNav();
  const [allTech, setAllTech] = useState(false);
  const [allDiv, setAllDiv] = useState(false);

  // Salary slider: local while dragging, pushed to the URL after a short pause.
  const urlSalary: [number, number] = [f.salaryMin ?? SALARY_BOUNDS[0], f.salaryMax ?? SALARY_BOUNDS[1]];
  const [salary, setSalary] = useState(urlSalary);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => setSalary(urlSalary), [f.salaryMin, f.salaryMax]); // eslint-disable-line react-hooks/exhaustive-deps
  const onSalary = (v: [number, number]) => {
    setSalary(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(
      () =>
        apply({
          salaryMin: v[0] > SALARY_BOUNDS[0] ? v[0] : undefined,
          salaryMax: v[1] < SALARY_BOUNDS[1] ? v[1] : undefined,
        }),
      450,
    );
  };

  const techs = allTech ? TECHNOLOGIES : TECHNOLOGIES.slice(0, SHORT_LIST);
  const divs = allDiv ? DIVISIONS : DIVISIONS.slice(0, SHORT_DIV);
  const seeAll = (open: boolean, set: (v: boolean) => void) => (
    <button type="button" onClick={() => set(!open)} className="cursor-pointer text-sm font-semibold text-brand-600 hover:text-brand-700">
      {open ? 'Show less' : 'See all'}
    </button>
  );

  // On = the filters are exactly the profile's own values, so the URL says it all.
  const onlyEligible =
    !!eligible && f.technology?.length === 1 && f.technology[0] === eligible.technology && f.cgpa === eligible.cgpa && f.passingYear === eligible.passingYear;

  return (
    <div>
      {eligible && (
        <Toggle
          label="শুধু আমার eligible job"
          description="Profile-এর technology, CGPA আর passing year দিয়ে"
          checked={onlyEligible}
          onChange={(on) =>
            apply(
              on
                ? { technology: [eligible.technology], cgpa: eligible.cgpa, passingYear: eligible.passingYear }
                : { technology: undefined, cgpa: undefined, passingYear: undefined },
            )
          }
          className="mb-5"
        />
      )}
      <Section title="Job Type">
        {JOB_KINDS.map((k) => (
          <Checkbox
            key={k.key}
            label={k.label}
            count={facets.kind[k.key] ?? 0}
            checked={f.kind?.includes(k.key) ?? false}
            onChange={() => apply({ kind: toggle(f.kind, k.key) })}
          />
        ))}
      </Section>

      <Section title="Technology" action={seeAll(allTech, setAllTech)}>
        {techs.map((t) => (
          <Checkbox
            key={t.key}
            label={t.label}
            count={facets.technology[t.key] ?? 0}
            checked={f.technology?.includes(t.key) ?? false}
            onChange={() => apply({ technology: toggle(f.technology, t.key) })}
          />
        ))}
      </Section>

      <Section title="Experience">
        {/* Click the active level again to clear it. '' keeps the control controlled with nothing selected. */}
        <SegmentedControl<Experience | ''>
          aria-label="Experience"
          className="flex w-full [&>button]:whitespace-nowrap [&>button]:px-1"
          options={EXPERIENCE_LEVELS.map((e) => ({ value: e.key, label: e.label }))}
          value={f.experience ?? ''}
          onChange={(v) => apply({ experience: v && v !== f.experience ? v : undefined })}
        />
      </Section>

      <Section title="Passing Year / CGPA">
        <div className="space-y-3">
          <label className="relative block">
            <span className="sr-only">Your passing year</span>
            <select
              className={selectCls}
              value={f.passingYear ?? ''}
              onChange={(e) => apply({ passingYear: e.target.value ? Number(e.target.value) : undefined })}
            >
              <option value="">Any passing year</option>
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  Passed / passing in {y}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
          </label>
          <label className="relative block">
            <span className="sr-only">Your CGPA</span>
            <select
              className={selectCls}
              value={f.cgpa ?? ''}
              onChange={(e) => apply({ cgpa: e.target.value ? Number(e.target.value) : undefined })}
            >
              <option value="">Any CGPA</option>
              {CGPAS.map((c) => (
                <option key={c} value={c}>
                  My CGPA {c.toFixed(2)}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
          </label>
          <p className="text-xs text-ink-subtle">শুধু সেই job দেখাবে যেখানে তুমি eligible।</p>
        </div>
      </Section>

      <Section title="Workplace">
        {JOB_WORKPLACES.map((x) => (
          <Checkbox key={x.key} label={x.label} checked={f.workplace?.includes(x.key) ?? false} onChange={() => apply({ workplace: toggle(f.workplace, x.key) })} />
        ))}
        {JOB_SHIFTS.map((x) => (
          <Checkbox key={x.key} label={x.label} checked={f.shift?.includes(x.key) ?? false} onChange={() => apply({ shift: toggle(f.shift, x.key) })} />
        ))}
      </Section>

      <Section title="সুবিধা">
        {JOB_FACILITIES.map((x) => (
          <Checkbox key={x.key} label={x.label} checked={f.facilities?.includes(x.key) ?? false} onChange={() => apply({ facilities: toggle(f.facilities, x.key) })} />
        ))}
        <Checkbox
          label="সরাসরি company (agency ছাড়া)"
          checked={f.postedBy === 'company'}
          onChange={() => apply({ postedBy: f.postedBy === 'company' ? undefined : 'company' })}
        />
      </Section>

      <Section title="Salary (BDT / month)">
        <RangeSlider min={SALARY_BOUNDS[0]} max={SALARY_BOUNDS[1]} step={1000} value={salary} onChange={onSalary} />
      </Section>

      <Section title="Division" action={seeAll(allDiv, setAllDiv)}>
        {divs.map((d) => (
          <Checkbox
            key={d.key}
            label={d.label}
            count={facets.division[d.key] ?? 0}
            checked={f.division?.includes(d.key) ?? false}
            onChange={() => apply({ division: toggle(f.division, d.key) })}
          />
        ))}
      </Section>
    </div>
  );
}

/** Number of active filters, for the mobile button badge. */
export function activeCount(f: JobFilters) {
  return (
    (f.kind?.length ?? 0) +
    (f.technology?.length ?? 0) +
    (f.division?.length ?? 0) +
    (f.workplace?.length ?? 0) +
    (f.shift?.length ?? 0) +
    (f.facilities?.length ?? 0) +
    [f.postedBy, f.experience, f.passingYear, f.cgpa, f.salaryMin ?? f.salaryMax].filter((v) => v != null).length
  );
}

/** Left filter column on desktop; a button + modal sheet on mobile/tablet. */
export function Filters({ facets, total, eligible = null }: { facets: JobFacets; total: number; eligible?: EligibleProfile | null }) {
  const { filters, replace, pending } = useFilterNav();
  const [open, setOpen] = useState(false);
  const n = activeCount(filters);
  const reset = () => replace({ q: filters.q, location: filters.location, sort: filters.sort });

  const header = (
    <div className="mb-5 flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-lg font-bold text-ink">
        <Filter className="h-5 w-5" aria-hidden /> Filters
      </h2>
      <button
        type="button"
        onClick={reset}
        disabled={n === 0}
        className="cursor-pointer text-sm font-semibold text-brand-600 hover:text-brand-700 disabled:cursor-default disabled:text-ink-subtle"
      >
        Reset
      </button>
    </div>
  );

  return (
    <>
      <aside className="hidden rounded-2xl border border-line bg-white p-6 shadow-card lg:block">
        {header}
        <FilterBody facets={facets} eligible={eligible} />
      </aside>

      <div className="lg:hidden">
        <Button variant="outline" icon={SlidersHorizontal} fullWidth onClick={() => setOpen(true)}>
          Filters{n > 0 && <span className="rounded-full bg-brand-600 px-2 text-xs text-white">{n}</span>}
        </Button>
        <Modal
          open={open}
          onClose={() => setOpen(false)}
          title="Filters"
          footer={
            <div className="flex w-full gap-3">
              <Button variant="outline" onClick={reset} disabled={n === 0} className="flex-1">
                Reset
              </Button>
              <Button onClick={() => setOpen(false)} className={cn('flex-1', pending && 'opacity-70')}>
                Show {formatCount(total)} jobs
              </Button>
            </div>
          }
        >
          <FilterBody facets={facets} eligible={eligible} />
        </Modal>
      </div>
    </>
  );
}
