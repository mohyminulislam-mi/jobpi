import Link from 'next/link';
import { ArrowRight, FileText, Sparkles } from 'lucide-react';
import { RemindButton } from '@/components/jobs/BookmarkButton';
import { Badge, Button, CompanyAvatar, ProgressBar } from '@/components/ui';
import { cn } from '@/lib/cn';
import { TECHNOLOGY_BY_KEY, avatarInitials } from '@/lib/constants';
import { daysLeft, deadlineLabel, deadlineTone } from '@/lib/format';
import type { GovtCircular } from '@/lib/types';
import { circularDate, effectiveStage, hasPdf } from './shared';

const toneText = { danger: 'text-danger', warn: 'text-amber-700', ok: 'text-brand-600' } as const;
const toneBar = { danger: 'danger', warn: 'warning', ok: 'brand' } as const;

const outline =
  'inline-flex h-9 items-center justify-center gap-2 rounded-[10px] border border-line bg-white px-3.5 text-sm font-semibold text-ink transition-colors hover:bg-page';

interface Props {
  circular: GovtCircular;
  saved: boolean;
  loggedIn: boolean;
  now: Date;
}

/** One circular on the Govt Circular list (design 12). */
export function CircularCard({ circular: c, saved, loggedIn, now }: Props) {
  const href = `/govt-circular/${c.slug}`;
  const stage = effectiveStage(c, now);

  return (
    <article className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-[22px] md:flex-row md:items-center">
      <CompanyAvatar name={c.org} initials={avatarInitials(c.orgShort)} color={c.color} size="lg" className="!hidden !h-[60px] !w-[60px] !rounded-[14px] sm:!inline-flex" />

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-bold leading-6 text-forest">
            <Link href={href} className="hover:underline">
              {c.title}
            </Link>
          </h2>
          <Badge variant="govt">Govt</Badge>
          {c.urgent && <Badge variant="urgent">Urgent</Badge>}
          {c.technology.map((t) => (
            <Badge key={t} variant="success">
              {TECHNOLOGY_BY_KEY[t].label}
            </Badge>
          ))}
        </div>
        <p className="mt-0.5 text-sm text-ink-muted">
          {c.org} · {c.posts} posts{c.grade && ` · ${c.grade}`}
          {c.ageMax ? ` · Age ≤ ${c.ageMax}` : ''}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {hasPdf(c) && (
            <a href={c.pdfUrl} target="_blank" rel="noopener noreferrer" className={outline}>
              <FileText className="h-4 w-4" aria-hidden /> Circular PDF
            </a>
          )}
          {stage !== 'expired' && stage !== 'result' && <RemindButton circularId={c.id} initialSaved={saved} loggedIn={loggedIn} />}
          <Link href={`/ai?circular=${encodeURIComponent(c.slug)}`} className={outline}>
            <Sparkles className="h-4 w-4" aria-hidden /> Prep with AI
          </Link>
        </div>
      </div>

      <div className="flex w-full shrink-0 flex-col gap-2.5 md:w-[170px]">
        <StageStatus circular={c} stage={stage} now={now} />
        <Button href={href} size="sm" fullWidth iconRight={stage === 'open' ? undefined : ArrowRight} variant={stage === 'open' ? 'primary' : 'outline'}>
          {stage === 'open' ? 'Apply Guide' : 'Details'}
        </Button>
      </div>
    </article>
  );
}

/** Right column: days left + deadline bar (open), or the stage's date. */
function StageStatus({ circular: c, stage, now }: { circular: GovtCircular; stage: GovtCircular['stage']; now: Date }) {
  if (stage === 'open') {
    const tone = deadlineTone(c.deadline, now);
    const start = new Date(c.applyStart).getTime();
    const end = new Date(c.deadline).getTime();
    const elapsed = end > start ? ((now.getTime() - start) / (end - start)) * 100 : 100;
    return (
      <div className="text-left md:text-right">
        <p className={cn('text-xl font-extrabold leading-6 tracking-[-0.02em]', toneText[tone])}>{deadlineLabel(c.deadline, now)}</p>
        <p className="text-[13px] leading-[18px] text-ink-muted">Deadline {circularDate(c.deadline)}</p>
        <ProgressBar value={elapsed} tone={toneBar[tone]} className="mt-2" label="Application window used" />
      </div>
    );
  }

  const exam = c.examDate ? circularDate(c.examDate) : null;
  const examIn = c.examDate ? daysLeft(c.examDate, now) : null;
  const lines: Record<Exclude<GovtCircular['stage'], 'open'>, [string, string, string]> = {
    admit: ['Admit card out', exam ? `Exam ${exam}` : 'Exam date soon', 'text-sky-700'],
    exam: [examIn !== null && examIn >= 0 ? (examIn === 0 ? 'Exam today' : `Exam in ${examIn} days`) : 'Exam held', exam ?? '', 'text-violet-700'],
    result: ['Result published', exam ? `Exam was ${exam}` : '', 'text-brand-600'],
    expired: ['Expired', `Closed ${circularDate(c.deadline)}`, 'text-ink-muted'],
  };
  const [title, sub, color] = lines[stage];
  return (
    <div className="text-left md:text-right">
      <p className={cn('text-xl font-extrabold leading-tight', color)}>{title}</p>
      {sub && <p className="text-sm text-ink-muted">{sub}</p>}
    </div>
  );
}
