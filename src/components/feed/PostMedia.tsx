import Image from 'next/image';
import Link from 'next/link';
import { Calendar, FileText, MapPin, Banknote, ImageIcon } from 'lucide-react';
import { Button, CompanyAvatar } from '@/components/ui';
import { DIVISION_LABEL } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { formatSalaryRange } from '@/lib/format';
import type { PostAttachment, PostJob } from '@/lib/types';
import { fileSize } from './shared';

/** Seed / missing file: a striped mint tile, like the design's placeholder. */
function PatternTile({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <div
      className={cn('flex items-center justify-center text-brand-600', className)}
      style={{ backgroundImage: 'repeating-linear-gradient(135deg, #D9F7EA 0 18px, #ffffff 18px 36px)' }}
    >
      {children ?? <ImageIcon className="h-8 w-8 opacity-70" aria-hidden />}
    </div>
  );
}

function ImageTile({ a, className, more = 0 }: { a: PostAttachment; className?: string; more?: number }) {
  const tile = a.url ? (
    <Image src={a.url} alt={a.name || 'Post photo'} fill sizes="(max-width: 768px) 100vw, 400px" className="object-cover" />
  ) : (
    <PatternTile className="absolute inset-0" />
  );
  const overlay =
    more > 0 ? (
      <span className="absolute inset-0 flex items-center justify-center bg-forest text-3xl font-bold text-lime">+{more}</span>
    ) : null;
  const body = (
    <>
      {tile}
      {overlay}
    </>
  );
  return a.url ? (
    <a href={a.url} target="_blank" rel="noopener noreferrer" className={cn('relative block overflow-hidden', className)} aria-label={more ? `${more} more photos` : a.name || 'Open photo'}>
      {body}
    </a>
  ) : (
    <div className={cn('relative overflow-hidden', className)}>{body}</div>
  );
}

function PdfTile({ a, className }: { a: PostAttachment; className?: string }) {
  const inner = (
    <>
      <FileText className="h-14 w-14" strokeWidth={1.5} aria-hidden />
      <span className="mt-3 line-clamp-2 break-all px-4 text-center text-base font-bold">{a.name}</span>
      <span className="text-sm opacity-80">PDF{a.size ? ` · ${fileSize(a.size)}` : ''}</span>
    </>
  );
  const cls = cn('flex flex-col items-center justify-center bg-gradient-to-br from-brand-700 to-brand-500 text-white', className);
  return a.url ? (
    <a href={a.url} target="_blank" rel="noopener noreferrer" className={cls}>
      {inner}
    </a>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

/** Design 04 grid: PDF (or first photo) big on the left, two tiles on the right, "+N" on the last. */
export function PostAttachments({ items }: { items: PostAttachment[] }) {
  if (!items.length) return null;
  const pdf = items.find((a) => a.kind === 'pdf');
  const images = items.filter((a) => a.kind === 'image');

  if (!pdf && images.length === 1) {
    return <ImageTile a={images[0]} className="mt-4 aspect-[4/3] rounded-2xl" />;
  }
  if (!pdf && images.length === 2) {
    return (
      <div className="mt-4 grid aspect-[2/1] grid-cols-2 gap-1.5 overflow-hidden rounded-2xl">
        {images.map((a, i) => (
          <ImageTile key={i} a={a} />
        ))}
      </div>
    );
  }
  if (pdf && !images.length) {
    return <PdfTile a={pdf} className="mt-4 aspect-[2/1] rounded-2xl" />;
  }

  const [first, ...rest] = pdf ? [null, ...images] : images;
  const side = rest.slice(0, 2) as PostAttachment[];
  const more = rest.length - side.length;
  return (
    <div className="mt-4 grid aspect-[16/10] grid-cols-[1.4fr_1fr] grid-rows-2 gap-1.5 overflow-hidden rounded-2xl">
      {pdf ? <PdfTile a={pdf} className="row-span-2" /> : <ImageTile a={first!} className="row-span-2" />}
      {side.map((a, i) => (
        <ImageTile key={i} a={a} more={i === side.length - 1 ? more : 0} className={side.length === 1 ? 'row-span-2' : ''} />
      ))}
    </div>
  );
}

/** Job inside a job-share post: logo, title, place, salary, deadline, Apply. */
export function PostJobCard({ job }: { job: PostJob }) {
  const deadline = job.deadline
    ? new Date(job.deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' })
    : null;
  return (
    <div className="mt-4 flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-page p-4 sm:flex-nowrap sm:p-5">
      {job.company && (
        <CompanyAvatar name={job.company.name} initials={job.company.initials} color={job.company.color} size="lg" />
      )}
      <div className="min-w-0 flex-1">
        <Link href={`/jobs/${job.slug}`} className="text-lg font-bold text-ink hover:text-brand-700">
          {job.title}
        </Link>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-4 w-4 text-brand-600" aria-hidden />
            {DIVISION_LABEL[job.division] ?? job.area}
          </span>
          <span className="inline-flex items-center gap-1">
            <Banknote className="h-4 w-4 text-brand-600" aria-hidden />
            {job.salaryMin == null && job.salaryMax == null
              ? 'Negotiable'
              : formatSalaryRange(job.salaryMin, job.salaryMax).replace('BDT ', '')}
          </span>
          {deadline && (
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-4 w-4 text-brand-600" aria-hidden />
              {deadline}
            </span>
          )}
        </p>
      </div>
      {job.open ? (
        <Button href={`/jobs/${job.slug}`} size="md">
          Apply
        </Button>
      ) : (
        <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold text-ink-muted">Closed</span>
      )}
    </div>
  );
}
