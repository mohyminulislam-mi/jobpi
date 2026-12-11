'use client';

import { Check, FileText, Paperclip } from 'lucide-react';
import { Card, CompanyAvatar, UserAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import { DIVISION_LABEL } from '@/lib/constants';
import { formatDate, formatSalaryRange } from '@/lib/format';
import type { ApplyContext, ApplyDraft } from './ApplyWizard';
import { diplomaLine, fileSize } from './shared';

function FileRow({ title, sub, on, tone = 'brand' }: { title: string; sub: string; on: boolean; tone?: 'brand' | 'red' }) {
  return (
    <div className={cn('flex items-center gap-3 rounded-2xl border p-4', on ? 'border-brand-500 bg-brand-50/40' : 'border-line')}>
      <FileText className={cn('h-6 w-6 shrink-0', tone === 'red' ? 'text-red-500' : 'text-brand-600')} aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold text-ink">{title}</span>
        <span className="block truncate text-xs text-ink-muted">{sub}</span>
      </span>
      {on && (
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-100 text-brand-700" aria-label="Included">
          <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
        </span>
      )}
    </div>
  );
}

/** Right column (design 13): job summary + "Applying with". Follows the draft live. */
export function ApplySidebar({ ctx, draft }: { ctx: ApplyContext; draft: ApplyDraft }) {
  const { job, profile, account, match } = ctx;
  const cv =
    draft.cv === 'auto'
      ? { title: 'Jobpi Auto CV', sub: 'Generated from profile', tone: 'red' as const }
      : draft.cv === 'profile'
        ? { title: profile.cvName || 'CV.pdf', sub: 'Uploaded on your profile', tone: 'brand' as const }
        : draft.cvFile
          ? { title: draft.cvFile.name, sub: fileSize(draft.cvFile.size), tone: 'brand' as const }
          : null;

  const rows = [
    { label: 'Salary', value: job.negotiable && job.salaryMin == null ? 'Negotiable' : formatSalaryRange(job.salaryMin, job.salaryMax).replace('BDT ', '') },
    { label: 'Deadline', value: formatDate(job.deadline) },
    ...(match ? [{ label: 'Profile match', value: `${match.score}%`, accent: true }] : []),
  ];

  return (
    <aside className="flex flex-col gap-6 lg:sticky lg:top-24">
      <Card padding="lg">
        <div className="flex items-center gap-4">
          <CompanyAvatar name={job.company.name} initials={job.company.initials} color={job.company.color} size="lg" className="rounded-2xl" />
          <div className="min-w-0">
            <p className="text-lg font-bold leading-tight text-forest">{job.title}</p>
            <p className="text-sm text-ink-muted">
              {job.company.name} · {DIVISION_LABEL[job.division]}
            </p>
          </div>
        </div>
        <dl className="mt-5 divide-y divide-line">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between py-3 text-sm">
              <dt className="text-ink-muted">{r.label}</dt>
              <dd className={cn('font-bold', 'accent' in r && r.accent ? 'text-brand-600' : 'text-ink')}>{r.value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card padding="lg">
        <p className="text-lg font-bold text-forest">Applying with</p>
        <div className="mt-4 flex items-center gap-3">
          <UserAvatar name={account.name} src={account.avatar} size="md" />
          <div className="min-w-0">
            <p className="font-bold text-ink">{account.name}</p>
            <p className="truncate text-sm text-ink-muted">{diplomaLine(profile)}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-3">
          {cv ? (
            <FileRow title={cv.title} sub={cv.sub} on tone={cv.tone} />
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line p-4 text-sm text-ink-muted">
              <Paperclip className="h-5 w-5" aria-hidden /> CV select kora hoyni
            </div>
          )}
          {draft.documentFile && <FileRow title={draft.documentFile.name} sub={fileSize(draft.documentFile.size)} on />}
        </div>
      </Card>
    </aside>
  );
}
