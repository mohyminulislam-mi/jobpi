import Link from 'next/link';
import { ExternalLink } from 'lucide-react';
import { BookmarkButton } from '@/components/jobs/BookmarkButton';
import { Badge, Button, CompanyAvatar, Stepper } from '@/components/ui';
import { deadlineLabel, deadlineTone, formatSalaryRange } from '@/lib/format';
import { circularSteps } from '@/components/circulars/shared';
import { avatarInitials } from '@/lib/constants';
import { stipendText } from '@/components/internships/shared';
import { circularBadge, shortDate, type SavedCircular, type SavedInternship, type SavedJob } from './shared';

const toneVariant = { danger: 'danger', warn: 'warning', ok: 'success' } as const;

/** "Saved" tab: a bookmarked job with Apply / Applied and un-save. */
export function SavedJobCard({ entry, applied }: { entry: SavedJob; applied: boolean }) {
  const { job } = entry;
  const open = job.status === 'active' && new Date(job.deadline) >= new Date();
  return (
    <article className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-[22px]">
      <CompanyAvatar name={job.company.name} initials={job.company.initials} color={job.company.color} size="lg" className="!h-[54px] !w-[54px] !rounded-[14px]" />
      <div className="min-w-0 flex-1">
        <h3 className="text-[17px] font-bold leading-6 text-ink sm:text-lg">
          <Link href={`/jobs/${job.slug}`} className="hover:underline">
            {job.title}
          </Link>
        </h3>
        <p className="text-sm text-ink-muted">
          {job.company.name} · {job.area} · {formatSalaryRange(job.salaryMin, job.salaryMax)}
        </p>
        <p className="mt-1 text-xs text-ink-subtle">Saved {shortDate(entry.createdAt)}</p>
      </div>
      <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
        <Badge variant={open ? toneVariant[deadlineTone(job.deadline)] : 'neutral'} className="mr-auto sm:mr-2">
          {open ? deadlineLabel(job.deadline) : 'Closed'}
        </Badge>
        {applied ? (
          <Button variant="mint" size="sm" href={`/jobs/${job.slug}`}>
            Applied
          </Button>
        ) : open ? (
          <Button size="sm" href={`/jobs/${job.slug}/apply`}>Apply</Button>
        ) : (
          <Button variant="outline" size="sm" href={`/jobs/${job.slug}`}>
            View
          </Button>
        )}
        <BookmarkButton targetType="job" targetId={job.id} initialSaved loggedIn />
      </div>
    </article>
  );
}

/**
 * "Govt" tab: a tracked govt circular. Govt jobs are applied for on the
 * official site, so the tracker follows the circular (admit card → exam → result).
 */
export function CircularTrackCard({ entry }: { entry: SavedCircular }) {
  const c = entry.circular;
  const badge = circularBadge(c);
  return (
    <article className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-[22px]">
      <div className="flex flex-wrap items-start gap-4">
        <CompanyAvatar name={c.org} initials={avatarInitials(c.orgShort)} color={c.color} size="lg" className="!h-[54px] !w-[54px] !rounded-[14px]" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-bold leading-6 text-ink sm:text-lg">
            <Link href={`/govt-circular/${c.slug}`} className="hover:underline">
              {c.title}
            </Link>
          </h3>
          <p className="text-sm text-ink-muted">
            {c.org} · {c.posts} posts · Saved {shortDate(entry.createdAt)}
          </p>
        </div>
        <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
          <Badge variant={badge.variant} className="mr-auto sm:mr-2">
            {badge.label}
          </Badge>
          {c.stage === 'open' && c.applyUrl ? (
            <Button size="sm" href={c.applyUrl} target="_blank" rel="noopener noreferrer" iconRight={ExternalLink}>
              Apply
            </Button>
          ) : (
            <Button variant="outline" size="sm" href={`/govt-circular/${c.slug}`}>
              View
            </Button>
          )}
          <BookmarkButton targetType="circular" targetId={c.id} initialSaved loggedIn />
        </div>
      </div>
      <div className="relative mt-4 overflow-x-auto">
        <Stepper variant="tracker" steps={circularSteps(c)} className="min-w-[24rem]" />
      </div>
    </article>
  );
}

/** "Saved" tab: a bookmarked internship (no details page — links to it on the Internship list). */
export function SavedInternshipCard({ entry, applied }: { entry: SavedInternship; applied: boolean }) {
  const i = entry.internship;
  const open = new Date(i.deadline) >= new Date() && i.seatsLeft > 0;
  return (
    <article className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-[22px]">
      <CompanyAvatar name={i.company.name} initials={i.company.initials} color={i.company.color} size="lg" className="!h-[54px] !w-[54px] !rounded-[14px]" />
      <div className="min-w-0 flex-1">
        <h3 className="text-[17px] font-bold leading-6 text-ink sm:text-lg">
          {i.company.name} <Badge variant="internship">{i.title}</Badge>
        </h3>
        <p className="text-sm text-ink-muted">
          {i.area} · {i.durationMonths} months · {stipendText(i.stipend)} · {i.seatsLeft > 0 ? `${i.seatsLeft} seats left` : 'Full'}
        </p>
        <p className="mt-1 text-xs text-ink-subtle">Saved {shortDate(entry.createdAt)}</p>
      </div>
      <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
        <Badge variant={open ? toneVariant[deadlineTone(i.deadline)] : 'neutral'} className="mr-auto sm:mr-2">
          {open ? deadlineLabel(i.deadline) : 'Closed'}
        </Badge>
        {applied ? (
          <Button variant="mint" size="sm" href="/applications?tab=active">
            Applied
          </Button>
        ) : (
          <Button variant={open ? 'primary' : 'outline'} size="sm" href={`/internship?q=${encodeURIComponent(i.company.name)}`}>
            {open ? 'Apply' : 'View'}
          </Button>
        )}
        <BookmarkButton targetType="internship" targetId={i.id} initialSaved loggedIn />
      </div>
    </article>
  );
}
