import type { ChatPerson, ConversationSummary } from '@/lib/db';
import type { ApplicationStage } from '@/lib/types';

const TZ = 'Asia/Dhaka';

/** The people in a thread other than me (falls back to everyone for a one-person thread). */
export function others(c: ConversationSummary, me: string): ChatPerson[] {
  const list = c.participants.filter((p) => p.id !== me);
  return list.length ? list : c.participants;
}

/** List / header name: group title, the company for a candidate, else the other person. */
export function threadName(c: ConversationSummary, me: string, role: string) {
  if (c.kind === 'group') return c.title || 'Group';
  const o = others(c, me);
  if (c.kind === 'recruiter' && role === 'student') return o[0]?.name ?? c.company?.name ?? 'Recruiter';
  return o.map((p) => p.name).join(', ') || 'Chat';
}

export function threadSubtitle(c: ConversationSummary, me: string, role: string) {
  if (c.kind === 'group') return `Group · ${c.participants.length} members`;
  const o = others(c, me)[0];
  if (c.kind === 'recruiter' && role === 'employer') return c.job ? `Applicant · ${c.job.title}` : o?.subtitle ?? '';
  return o?.subtitle ?? '';
}

/** "10:42" today, "Yesterday", "Tue" this week, else "28 Nov". */
export function listTime(iso: string, now = new Date()) {
  const d = new Date(iso);
  const day = (x: Date) => x.toLocaleDateString('en-CA', { timeZone: TZ });
  const diffDays = Math.round((Date.parse(day(now)) - Date.parse(day(d))) / 86_400_000);
  if (diffDays === 0) return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return d.toLocaleDateString('en-GB', { weekday: 'short', timeZone: TZ });
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: TZ });
}

export const bubbleTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ });

/** Day divider label: Today / Yesterday / 28 Nov 2026. */
export function dayLabel(iso: string, now = new Date()) {
  const day = (x: Date) => x.toLocaleDateString('en-CA', { timeZone: TZ });
  const d = new Date(iso);
  const diff = Math.round((Date.parse(day(now)) - Date.parse(day(d))) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });
}
export const dayKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: TZ });

export const inviteTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: TZ });

export const STAGE_LABEL: Record<ApplicationStage, string> = {
  applied: 'Applied',
  viewed: 'CV Viewed',
  shortlisted: 'Shortlisted',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
};

export const fileSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
