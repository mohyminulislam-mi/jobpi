import { DIVISIONS, TECHNOLOGIES } from '@/lib/constants';
import type { Division, Technology } from '@/lib/types';

/** Quick chips above the list (design 11). */
export type InternshipChip = 'all' | 'paid' | 'hostel' | 'near';

export const INTERNSHIP_CHIPS: { key: InternshipChip; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'paid', label: 'Paid' },
  { key: 'hostel', label: 'With Hostel' },
  { key: 'near', label: 'Near me' },
];

export interface InternshipQuery {
  q?: string;
  technology?: Technology;
  division?: Division;
  chip: InternshipChip;
  /** BDT a month, at least. */
  minStipend?: number;
  /** Longest duration that fits the student's semester. */
  maxMonths?: number;
  page: number;
}

export const MIN_STIPENDS = [2000, 5000, 8000, 10000];
export const MAX_MONTHS = [1, 2, 3, 6];

type SearchParams = Record<string, string | string[] | undefined>;

/** `/internship?q=&tech=civil&div=dhaka&f=paid&page=2`. */
export function parseInternshipQuery(sp: SearchParams): InternshipQuery {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
  const tech = one(sp.tech);
  const div = one(sp.div);
  const f = one(sp.f);
  const page = Number.parseInt(one(sp.page) ?? '', 10);
  return {
    q: one(sp.q)?.slice(0, 100),
    technology: TECHNOLOGIES.some((t) => t.key === tech) ? (tech as Technology) : undefined,
    division: DIVISIONS.some((d) => d.key === div) ? (div as Division) : undefined,
    minStipend: MIN_STIPENDS.find((n) => String(n) === one(sp.min)),
    maxMonths: MAX_MONTHS.find((n) => String(n) === one(sp.months)),
    chip: INTERNSHIP_CHIPS.some((c) => c.key === f) ? (f as InternshipChip) : 'all',
    page: Number.isFinite(page) && page > 1 ? page : 1,
  };
}

export function internshipHref(q: Partial<InternshipQuery>): string {
  const sp = new URLSearchParams();
  if (q.q) sp.set('q', q.q);
  if (q.technology) sp.set('tech', q.technology);
  if (q.division) sp.set('div', q.division);
  if (q.chip && q.chip !== 'all') sp.set('f', q.chip);
  if (q.minStipend) sp.set('min', String(q.minStipend));
  if (q.maxMonths) sp.set('months', String(q.maxMonths));
  if (q.page && q.page > 1) sp.set('page', String(q.page));
  const s = sp.toString();
  return `/internship${s ? `?${s}` : ''}`;
}

/** "BDT 5,000" / "Unpaid". */
export const stipendText = (stipend: number | null) => (stipend ? `BDT ${stipend.toLocaleString('en-US')}` : 'Unpaid');
