import { DIVISION_LABEL, DIVISIONS, EXPERIENCE_LEVELS, JOB_FACILITIES, JOB_KINDS, JOB_SHIFTS, JOB_WORKPLACES, TECHNOLOGIES, TECHNOLOGY_BY_KEY } from './constants';
import type { JobFilters, JobSort } from './db';
import type { Division, Experience, JobFacility, JobKind, JobShift, JobWorkplace, Technology } from './types';

/**
 * Find Jobs URL state ⇄ JobFilters, e.g.
 *   /jobs?q=site&tech=civil,electrical&div=dhaka&location=mirpur&exp=fresher&kind=private&cgpa=3&year=2025&sort=deadline&page=2
 * Unknown values are dropped, so a hand-edited URL never throws.
 */

const SORTS: JobSort[] = ['match', 'newest', 'deadline', 'salary'];

function list<T extends string>(raw: string | null, allowed: readonly T[]): T[] | undefined {
  if (!raw) return undefined;
  const out = raw.split(',').filter((v): v is T => (allowed as readonly string[]).includes(v));
  return out.length ? out : undefined;
}

function num(raw: string | null): number | undefined {
  if (raw == null || raw === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

type Params = { get(name: string): string | null };

export function parseJobFilters(sp: Params): JobFilters {
  const exp = sp.get('exp');
  const sort = sp.get('sort');
  const by = sp.get('by');
  return {
    q: sp.get('q')?.trim() || undefined,
    kind: list<JobKind>(sp.get('kind'), JOB_KINDS.map((k) => k.key)),
    technology: list<Technology>(sp.get('tech'), TECHNOLOGIES.map((t) => t.key)),
    division: list<Division>(sp.get('div'), DIVISIONS.map((d) => d.key)),
    location: sp.get('location')?.trim() || undefined,
    experience: EXPERIENCE_LEVELS.some((e) => e.key === exp) ? (exp as Experience) : undefined,
    workplace: list<JobWorkplace>(sp.get('place'), JOB_WORKPLACES.map((x) => x.key)),
    shift: list<JobShift>(sp.get('shift'), JOB_SHIFTS.map((x) => x.key)),
    facilities: list<JobFacility>(sp.get('fac'), JOB_FACILITIES.map((x) => x.key)),
    postedBy: by === 'company' || by === 'agency' ? by : undefined,
    salaryMin: num(sp.get('salaryMin')),
    salaryMax: num(sp.get('salaryMax')),
    passingYear: num(sp.get('year')),
    cgpa: num(sp.get('cgpa')),
    sort: SORTS.includes(sort as JobSort) ? (sort as JobSort) : undefined,
    page: num(sp.get('page')),
  };
}

/** Inverse of parseJobFilters, for links and router.push. Omits empty values. */
export function jobFiltersToSearch(f: JobFilters): string {
  const sp = new URLSearchParams();
  const set = (k: string, v: string | number | undefined) => {
    if (v !== undefined && v !== '') sp.set(k, String(v));
  };
  set('q', f.q);
  set('kind', f.kind?.join(','));
  set('tech', f.technology?.join(','));
  set('div', f.division?.join(','));
  set('location', f.location);
  set('exp', f.experience);
  set('place', f.workplace?.join(','));
  set('shift', f.shift?.join(','));
  set('fac', f.facilities?.join(','));
  set('by', f.postedBy);
  set('salaryMin', f.salaryMin);
  set('salaryMax', f.salaryMax);
  set('year', f.passingYear);
  set('cgpa', f.cgpa);
  set('sort', f.sort);
  if (f.page && f.page > 1) set('page', f.page);
  const s = sp.toString();
  return s ? `?${s}` : '';
}

/** "Civil jobs in Dhaka" — page title and alert name for a set of filters; '' when there are none. */
export function filterTitle(f: JobFilters): string {
  const tech = f.technology?.map((t) => TECHNOLOGY_BY_KEY[t].label).join(' / ');
  const place = f.location || f.division?.map((d) => DIVISION_LABEL[d]).join(' / ');
  const kind = f.kind?.length === 1 ? { private: '', govt: 'Govt', internship: 'Internship', ngo: 'NGO' }[f.kind[0]] : '';
  const words = [f.q && `“${f.q}”`, f.experience === 'fresher' && 'Fresher', kind, tech].filter(Boolean).join(' ');
  if (!words && !place) return '';
  return `${words || 'Diploma'} jobs${place ? ` in ${place}` : ''}`;
}

/** "Civil · Dhaka · Fresher" under the result count. */
export function filterSummary(f: JobFilters): string {
  return [
    ...(f.technology ?? []).map((t) => TECHNOLOGY_BY_KEY[t].label),
    ...(f.division ?? []).map((d) => DIVISION_LABEL[d]),
    f.experience && EXPERIENCE_LEVELS.find((e) => e.key === f.experience)!.label,
  ]
    .filter(Boolean)
    .join(' · ');
}
