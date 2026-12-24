import Link from 'next/link';
import { Check, FileText, Star, X } from 'lucide-react';
import { CompanyAvatar, UserAvatar, type Step } from '@/components/ui';
import { cn } from '@/lib/cn';
import { DIVISION_LABEL } from '@/lib/constants';
import type { ConversationSummary } from '@/lib/db';
import type { Message } from '@/lib/types';
import { fileSize, others, STAGE_LABEL } from './shared';

const TRACK = ['applied', 'viewed', 'shortlisted', 'interview', 'offer'] as const;
const short = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' });

function statusSteps(app: NonNullable<ConversationSummary['application']>): Step[] {
  const at = new Map(app.history.map((h) => [h.stage, h.at]));
  const reached = Math.max(-1, ...TRACK.map((s, i) => (at.has(s) ? i : -1)));
  const rejected = app.stage === 'rejected';
  return TRACK.map((s, i) => {
    if (rejected && i === reached + 1) return { label: 'Rejected', status: 'failed' };
    const when = s === 'interview' && app.interviewAt ? short(app.interviewAt) : at.get(s) ? short(at.get(s)!) : undefined;
    return {
      label: STAGE_LABEL[s],
      description: when,
      status: i < reached ? 'done' : i === reached ? (s === app.stage && s !== 'offer' ? 'current' : 'done') : 'upcoming',
    };
  });
}

/** Compact application tracker: one line per stage, "Applied · 28 Nov" (design 06). */
function StatusList({ steps }: { steps: Step[] }) {
  return (
    <ol className="space-y-3">
      {steps.map((s, i) => (
        <li key={i} className="flex items-center gap-2.5 text-sm leading-5" aria-current={s.status === 'current' ? 'step' : undefined}>
          <span
            className={cn(
              'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
              s.status === 'done' && 'bg-brand-600 text-white',
              s.status === 'current' && 'bg-lime text-forest',
              s.status === 'upcoming' && 'bg-chip text-ink-muted',
              s.status === 'failed' && 'bg-danger text-white',
            )}
            aria-hidden
          >
            {s.status === 'done' ? <Check className="h-3 w-3" strokeWidth={3} /> : s.status === 'failed' ? <X className="h-3 w-3" strokeWidth={3} /> : i + 1}
          </span>
          <span className={s.status === 'upcoming' ? 'text-ink-muted' : s.status === 'failed' ? 'font-semibold text-danger' : 'text-ink-soft'}>
            <span className={s.status === 'current' ? 'font-bold text-ink' : undefined}>{s.label}</span>
            {s.description && <> · {s.description}</>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Right column (xl): company / candidate card, application status, shared files. */
export function ThreadSidebar({
  me,
  role,
  conversation: c,
  messages,
}: {
  me: string;
  role: 'student' | 'employer';
  conversation: ConversationSummary;
  messages: Message[];
}) {
  const files = messages.filter((m) => m.file).reverse();
  const person = others(c, me)[0];

  return (
    <aside className="hidden min-h-0 flex-col gap-[22px] overflow-y-auto border-l border-line px-[22px] py-[26px] xl:flex" aria-label="Details">
      {c.kind === 'recruiter' && role === 'student' && c.company ? (
        <div className="flex flex-col items-center border-b border-line pb-5 text-center">
          <CompanyAvatar name={c.company.name} initials={c.company.initials} color={c.company.color} size="xl" className="!h-[72px] !w-[72px] !rounded-2xl !text-2xl" />
          <p className="mt-3 text-[17px] font-bold leading-6 text-ink">{c.company.name}</p>
          <p className="text-[13px] leading-5 text-ink-muted">
            {[c.company.industry, DIVISION_LABEL[c.company.division]].filter(Boolean).join(' · ')}
            {c.company.rating > 0 && (
              <span className="whitespace-nowrap">
                {' · '}
                {c.company.rating.toFixed(1)} <Star className="-mt-0.5 inline h-3 w-3 fill-current" aria-label="rating" />
              </span>
            )}
          </p>
        </div>
      ) : c.kind === 'group' ? (
        <div className="border-b border-line pb-6">
          <h3 className="mb-3 font-bold text-ink">Members ({c.participants.length})</h3>
          <ul className="flex flex-col gap-3">
            {c.participants.map((p) => (
              <li key={p.id} className="flex items-center gap-3 text-sm">
                <UserAvatar name={p.name} src={p.avatar ?? undefined} size="sm" />
                <span>
                  <span className="block font-semibold text-ink">{p.id === me ? `${p.name} (you)` : p.name}</span>
                  <span className="block text-xs text-ink-muted">{p.subtitle}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : person ? (
        <div className="flex flex-col items-center gap-2 border-b border-line pb-6 text-center">
          <UserAvatar name={person.name} src={person.avatar ?? undefined} size="xl" />
          <p className="text-lg font-bold text-ink">{person.name}</p>
          <p className="text-sm text-ink-muted">{person.subtitle}</p>
        </div>
      ) : null}

      {c.application && (
        <div className="border-b border-line pb-5">
          <h3 className="mb-3.5 text-[15px] font-bold leading-5 text-ink">Application Status</h3>
          <StatusList steps={statusSteps(c.application)} />
          {role === 'employer' && c.job && (
            <Link href={`/employer/jobs/${c.job.id}/applicants`} className="mt-4 inline-block text-sm font-semibold text-brand-600 hover:underline">
              Move on the board →
            </Link>
          )}
        </div>
      )}

      <div>
        <h3 className="mb-3 text-[15px] font-bold leading-5 text-ink">Shared Files</h3>
        {files.length === 0 ? (
          <p className="text-sm text-ink-muted">কোনো file share করা হয়নি।</p>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {files.map((m) => (
              <li key={m.id}>
                <a
                  href={m.file!.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl border border-line p-3 hover:border-brand-300"
                >
                  <FileText className="h-5 w-5 shrink-0 text-danger" aria-hidden />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-ink">{m.file!.name}</span>
                    <span className="block text-xs text-ink-muted">{fileSize(m.file!.size)}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
