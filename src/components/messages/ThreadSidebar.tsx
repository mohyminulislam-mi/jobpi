import Link from 'next/link';
import { FileText, Star } from 'lucide-react';
import { CompanyAvatar, UserAvatar, VerticalStepper, type Step } from '@/components/ui';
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
    <aside className="hidden min-h-0 flex-col gap-6 overflow-y-auto border-l border-line p-6 xl:flex" aria-label="Details">
      {c.kind === 'recruiter' && role === 'student' && c.company ? (
        <div className="flex flex-col items-center gap-2 border-b border-line pb-6 text-center">
          <CompanyAvatar name={c.company.name} initials={c.company.initials} color={c.company.color} size="xl" />
          {/* Company profile page comes later (README 4.12). */}
          <p className="text-lg font-bold text-ink">{c.company.name}</p>
          <p className="flex items-center gap-1 text-sm text-ink-muted">
            {[c.company.industry, DIVISION_LABEL[c.company.division]].filter(Boolean).join(' · ')}
            {c.company.rating > 0 && (
              <>
                {' · '}
                {c.company.rating.toFixed(1)} <Star className="h-3.5 w-3.5 fill-current text-amber-500" aria-hidden />
              </>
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
        <div className="border-b border-line pb-6">
          <h3 className="mb-4 font-bold text-ink">Application Status</h3>
          <VerticalStepper steps={statusSteps(c.application)} />
          {role === 'employer' && c.job && (
            <Link href={`/employer/jobs/${c.job.id}/applicants`} className="mt-2 inline-block text-sm font-semibold text-brand-600 hover:underline">
              Move on the board →
            </Link>
          )}
        </div>
      )}

      <div>
        <h3 className="mb-3 font-bold text-ink">Shared Files</h3>
        {files.length === 0 ? (
          <p className="text-sm text-ink-muted">Kono file share kora hoy ni.</p>
        ) : (
          <ul className="flex flex-col gap-2">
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
