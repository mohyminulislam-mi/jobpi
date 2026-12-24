import type { Step } from '@/components/ui';
import type { CircularStage, GovtCircular, Technology } from '@/lib/types';
import { CIRCULAR_STAGES, TECHNOLOGIES } from '@/lib/constants';

/** "09 Dec" in Bangladesh time (server and browser print the same). */
export const circularDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'Asia/Dhaka' });

/** "09 Dec 2026". */
export const circularDateLong = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' });

/** An open circular past its deadline is expired (same rule as jobfy-server). */
export const effectiveStage = (c: GovtCircular, now = new Date()): CircularStage =>
  c.stage === 'open' && new Date(c.deadline) < now ? 'expired' : c.stage;

/** Seed circulars use '#' as a placeholder PDF link. */
export const hasPdf = (c: GovtCircular) => !!c.pdfUrl && c.pdfUrl !== '#';

/* ------------------------------------------------------------ URL state */

export interface CircularQuery {
  stage: CircularStage;
  technology?: Technology;
}

export function parseCircularQuery(sp: Record<string, string | string[] | undefined>): CircularQuery {
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const stage = one(sp.stage);
  const tech = one(sp.tech);
  return {
    stage: CIRCULAR_STAGES.some((s) => s.key === stage) ? (stage as CircularStage) : 'open',
    technology: TECHNOLOGIES.some((t) => t.key === tech) ? (tech as Technology) : undefined,
  };
}

/** `/govt-circular?stage=admit&tech=civil` (defaults left out). */
export function circularHref(q: Partial<CircularQuery>): string {
  const sp = new URLSearchParams();
  if (q.stage && q.stage !== 'open') sp.set('stage', q.stage);
  if (q.technology) sp.set('tech', q.technology);
  const s = sp.toString();
  return `/govt-circular${s ? `?${s}` : ''}`;
}

/* -------------------------------------------------------------- tracker */

const CIRCULAR_TRACK: { stage: CircularStage; label: string }[] = [
  { stage: 'open', label: 'Circular' },
  { stage: 'admit', label: 'Admit card' },
  { stage: 'exam', label: 'Exam' },
  { stage: 'result', label: 'Result' },
];

/** Circular → Admit card → Exam → Result. Expired before an admit card: red "Closed". */
export function circularSteps(c: GovtCircular, now = new Date()): Step[] {
  const stage = effectiveStage(c, now);
  if (stage === 'expired') {
    return CIRCULAR_TRACK.map((t, i) =>
      i === 0 ? { label: t.label, status: 'done' } : i === 1 ? { label: 'Closed', status: 'failed' } : { label: t.label, status: 'upcoming' },
    );
  }
  const at = CIRCULAR_TRACK.findIndex((t) => t.stage === stage);
  return CIRCULAR_TRACK.map((t, i) => ({ label: t.label, status: i <= at ? 'done' : 'upcoming' }));
}

/** Name people search for: "LGED" when the name itself is short, else the short name (PWD). */
export const orgName = (c: Pick<GovtCircular, 'org' | 'orgShort'>) => (/^[A-Za-z]{2,8}$/.test(c.org) ? c.org : c.orgShort || c.org);
export const orgSlug = (c: Pick<GovtCircular, 'org' | 'orgShort'>) =>
  orgName(c)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
/** /govt-circular/org/lged; the list page when the name has no Latin letters. */
export const orgPath = (c: Pick<GovtCircular, 'org' | 'orgShort'>) => (orgSlug(c) ? `/govt-circular/org/${orgSlug(c)}` : '/govt-circular');
