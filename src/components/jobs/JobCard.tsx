import Link from 'next/link';
import { CalendarClock, Clock, GraduationCap, MapPin } from 'lucide-react';
import { Badge, Button, CompanyAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { JobCardData } from './jobCardData';

/** Grid job card (Home "Latest Diploma Jobs", design 01). Wide list version is JobListCard (Step 3.2). */
export function JobCard({ job, className }: { job: JobCardData; className?: string }) {
  return (
    <article
      className={cn(
        'group relative flex flex-col rounded-2xl border border-line bg-white p-6 shadow-card transition-shadow hover:shadow-soft-lg',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <CompanyAvatar name={job.org} initials={job.initials} color={job.color} size="md" />
        <div className="flex flex-wrap justify-end gap-1.5">
          {job.badges.map((b) => (
            <Badge key={b.label} variant={b.variant} size="sm">
              {b.label}
            </Badge>
          ))}
        </div>
      </div>

      <h3 className="mt-5 text-lg font-bold leading-snug text-ink">
        {/* Stretched link: whole card is clickable, Apply stays its own target. */}
        <Link href={job.href} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
          {job.title}
        </Link>
      </h3>
      <p className="text-sm text-ink-muted">{job.org}</p>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
        <li className="flex items-center gap-1">
          <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden /> {job.location}
        </li>
        <li className="flex items-center gap-1">
          <Clock className="h-3.5 w-3.5 text-brand-600" aria-hidden /> {job.type}
        </li>
        <li className="flex items-center gap-1">
          <GraduationCap className="h-3.5 w-3.5 text-brand-600" aria-hidden /> {job.technology}
        </li>
      </ul>

      <p className="mt-3 text-sm font-bold text-brand-600">{job.salary}</p>

      {job.workTags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {job.workTags.map((t) => (
            <li key={t} className="rounded-md bg-page px-2 py-0.5 text-xs font-medium text-ink">
              {t}
            </li>
          ))}
        </ul>
      )}

      <div className="flex-1" />
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
        <span className="min-w-0 text-xs">
          <span className="flex items-center gap-1 font-semibold text-ink">
            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden /> Deadline: {job.deadline}
          </span>
          <span className="mt-0.5 block text-ink-muted">Posted {job.posted}</span>
        </span>
        <Button href={job.href} size="sm" className="relative z-10 shrink-0">
          Apply Now
        </Button>
      </div>
    </article>
  );
}
