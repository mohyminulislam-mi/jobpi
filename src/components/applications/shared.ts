import type { BadgeVariant, Step } from '@/components/ui';
import type { ApplicationWithJob, InternshipApplicationWithInternship, SavedEntry } from '@/lib/db';
import { effectiveStage } from '@/components/circulars/shared';
import type { ApplicationStage, GovtCircular, InternshipApplicationStage } from '@/lib/types';

export type SavedJob = Extract<SavedEntry, { targetType: 'job' }>;
export type SavedCircular = Extract<SavedEntry, { targetType: 'circular' }>;

/** The 5-step tracker on every application card (design 14). */
export const TRACK: { stage: ApplicationStage; label: string }[] = [
  { stage: 'applied', label: 'Applied' },
  { stage: 'viewed', label: 'Viewed' },
  { stage: 'shortlisted', label: 'Shortlisted' },
  { stage: 'interview', label: 'Interview' },
  { stage: 'offer', label: 'Offer' },
];
const trackIndex = (s: ApplicationStage) => TRACK.findIndex((t) => t.stage === s);

/** Furthest tracker step the application got to (a rejection is not a step). */
function lastReached(a: ApplicationWithJob): number {
  if (a.stage !== 'rejected') return trackIndex(a.stage);
  return Math.max(0, ...a.history.map((h) => trackIndex(h.stage)));
}

/** Tracker steps. Rejected: the step after the last one reached turns red "Rejected". */
export function trackerSteps(a: ApplicationWithJob): Step[] {
  const reached = lastReached(a);
  const failedAt = a.stage === 'rejected' ? Math.min(reached + 1, TRACK.length - 1) : -1;
  return TRACK.map((t, i) => {
    if (i === failedAt) return { label: 'Rejected', status: 'failed' };
    return { label: t.label, status: i <= reached && (failedAt === -1 || i < failedAt) ? 'done' : 'upcoming' };
  });
}

/** True once the employer has seen / moved it at least this far (stat cards). */
export const hasReached = (a: ApplicationWithJob, stage: ApplicationStage) => lastReached(a) >= trackIndex(stage);

/** Out of the running: rejected, or the job itself was closed. */
export const isClosed = (a: ApplicationWithJob) => a.stage === 'rejected' || a.job.status === 'closed';

/** Students may withdraw until an offer or a rejection (same rule as jobfy-server). */
export const canWithdraw = (a: ApplicationWithJob) => ['applied', 'viewed', 'shortlisted', 'interview'].includes(a.stage);

/* Dates: fixed to Bangladesh time so server and browser render the same text. */
const TZ = 'Asia/Dhaka';

/** "28 Nov". */
export const shortDate = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: TZ });

/** "10 Dec, 11 AM" (minutes only when not on the hour). */
export function shortDateTime(d: string) {
  const date = new Date(d);
  const time = date
    .toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ })
    .replace(':00', '');
  return `${shortDate(d)}, ${time}`;
}

/** Status pill on the right of an application card. */
export function statusBadge(a: ApplicationWithJob): { label: string; variant: BadgeVariant } {
  switch (a.stage) {
    case 'interview':
      return { label: a.interviewAt ? `Interview · ${shortDateTime(a.interviewAt)}` : 'Interview', variant: 'featured' };
    case 'offer':
      return { label: 'Offer received', variant: 'dark' };
    case 'rejected':
      return { label: 'Not selected', variant: 'danger' };
    case 'shortlisted':
      return { label: 'Shortlisted', variant: 'success' };
    default:
      if (a.job.status === 'closed') return { label: 'Job closed', variant: 'neutral' };
      return a.stage === 'viewed' ? { label: 'Viewed by employer', variant: 'neutral' } : { label: 'Applied', variant: 'neutral' };
  }
}

/* --------------------------------------------------- govt circular cards */

export function circularBadge(c: GovtCircular, now = new Date()): { label: string; variant: BadgeVariant } {
  const exam = c.examDate ? shortDate(c.examDate) : null;
  switch (effectiveStage(c, now)) {
    case 'open': {
      const left = Math.ceil((new Date(c.deadline).getTime() - now.getTime()) / 86_400_000);
      return { label: `Apply by ${shortDate(c.deadline)}`, variant: left <= 5 ? 'danger' : left <= 14 ? 'warning' : 'success' };
    }
    case 'admit':
      return { label: exam ? `Admit card out · Exam ${exam}` : 'Admit card out', variant: 'govt' };
    case 'exam':
      return { label: exam ? `Exam: ${exam}` : 'Exam soon', variant: 'warning' };
    case 'result':
      return { label: 'Result published', variant: 'success' };
    default:
      return { label: 'Expired', variant: 'neutral' };
  }
}

/* ------------------------------------------------------------- the tabs */

export type TabKey = 'all' | 'active' | 'interview' | 'govt' | 'saved' | 'closed';

export const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'active', label: 'Active' },
  { key: 'interview', label: 'Interview' },
  { key: 'govt', label: 'Govt' },
  { key: 'saved', label: 'Saved' },
  { key: 'closed', label: 'Closed' },
];

export const isTab = (v: string | null | undefined): v is TabKey => TABS.some((t) => t.key === v);

/* ------------------------------------------------- internship requests */

export type SavedInternship = Extract<SavedEntry, { targetType: 'internship' }>;

const INTERNSHIP_TRACK: { stage: InternshipApplicationStage; label: string }[] = [
  { stage: 'applied', label: 'Applied' },
  { stage: 'viewed', label: 'Viewed' },
  { stage: 'confirmed', label: 'Confirmed' },
  { stage: 'completed', label: 'Certificate' },
];
const internshipIndex = (s: InternshipApplicationStage) => INTERNSHIP_TRACK.findIndex((t) => t.stage === s);

/** Applied → Viewed → Confirmed (joining letter) → Certificate. Rejected: next step red. */
export function internshipSteps(a: InternshipApplicationWithInternship): Step[] {
  const reached =
    a.stage === 'rejected' ? Math.max(0, ...a.history.map((h) => internshipIndex(h.stage))) : internshipIndex(a.stage);
  const failedAt = a.stage === 'rejected' ? Math.min(reached + 1, INTERNSHIP_TRACK.length - 1) : -1;
  return INTERNSHIP_TRACK.map((t, i) =>
    i === failedAt ? { label: 'Rejected', status: 'failed' } : { label: t.label, status: i <= reached && (failedAt === -1 || i < failedAt) ? 'done' : 'upcoming' },
  );
}

export const internshipClosed = (a: InternshipApplicationWithInternship) => a.stage === 'rejected' || a.stage === 'completed';
export const internshipWithdrawable = (a: InternshipApplicationWithInternship) => a.stage === 'applied' || a.stage === 'viewed';

export function internshipBadge(a: InternshipApplicationWithInternship): { label: string; variant: BadgeVariant } {
  switch (a.stage) {
    case 'confirmed':
      return { label: 'Seat confirmed', variant: 'featured' };
    case 'completed':
      return { label: 'Completed', variant: 'dark' };
    case 'rejected':
      return { label: 'Not selected', variant: 'danger' };
    case 'viewed':
      return { label: 'Viewed by company', variant: 'neutral' };
    default:
      return { label: 'Applied', variant: 'neutral' };
  }
}
