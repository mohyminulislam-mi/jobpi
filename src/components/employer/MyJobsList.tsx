'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { AlertTriangle, Briefcase, Eye, Pencil, Users } from 'lucide-react';
import { Badge, Button, Card, EmptyState, FilterChips, Input, Modal } from '@/components/ui';
import type { EmployerJob } from '@/lib/db';
import type { JobStatus } from '@/lib/types';
import { JobStatusDot, employerFetch, shortDay } from './shared';

type Tab = 'all' | 'active' | 'review' | 'paused' | 'draft' | 'closed';
const TAB_STATUSES: Record<Exclude<Tab, 'all'>, JobStatus[]> = {
  active: ['active'],
  review: ['pending', 'flagged'],
  paused: ['paused'],
  draft: ['draft'],
  closed: ['closed', 'rejected'],
};
const TAB_LABEL: Record<Tab, string> = {
  all: 'All',
  active: 'Active',
  review: 'In review',
  paused: 'Paused',
  draft: 'Drafts',
  closed: 'Closed',
};

type Action = 'pause' | 'resume' | 'close' | 'delete';
const CONFIRM: Record<Action, { title: string; body: string; cta: string }> = {
  pause: { title: 'Job pause korbe?', body: 'Pause thakle job site-e dekhabe na, notun application ashbe na.', cta: 'Pause' },
  resume: { title: 'Job abar chalu korbe?', body: 'Job abar site-e dekhabe.', cta: 'Resume' },
  close: { title: 'Job close korbe?', body: 'Close korle ar chalu kora jabe na. Applicant-ra thakbe.', cta: 'Close job' },
  delete: { title: 'Draft delete korbe?', body: 'Ei draft permanently muche jabe.', cta: 'Delete' },
};

export function MyJobsList({ jobs }: { jobs: EmployerJob[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [pending, setPending] = useState<{ job: EmployerJob; action: Action } | null>(null);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();

  const counts = useMemo(() => {
    const c = { all: jobs.length } as Record<Tab, number>;
    for (const [t, list] of Object.entries(TAB_STATUSES)) c[t as Tab] = jobs.filter((j) => list.includes(j.status)).length;
    return c;
  }, [jobs]);

  const shown = jobs.filter(
    (j) =>
      (tab === 'all' || TAB_STATUSES[tab].includes(j.status)) &&
      (!q.trim() || j.title.toLowerCase().includes(q.trim().toLowerCase())),
  );

  const run = () => {
    if (!pending) return;
    const { job, action } = pending;
    setError('');
    start(async () => {
      try {
        if (action === 'delete') await employerFetch(`jobs/${job.id}`, { method: 'DELETE' });
        else await employerFetch(`jobs/${job.id}/status`, { method: 'PATCH', body: { action } });
        setPending(null);
        router.refresh();
      } catch (e) {
        setError((e as Error).message);
      }
    });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterChips<Tab>
          aria-label="Job status"
          value={tab}
          onChange={setTab}
          options={(Object.keys(TAB_LABEL) as Tab[]).map((t) => ({ value: t, label: `${TAB_LABEL[t]} (${counts[t]})` }))}
        />
        <Input
          type="search"
          placeholder="Job title khojo…"
          aria-label="Search jobs"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          wrapperClassName="lg:w-64"
        />
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={jobs.length ? 'Ei filter-e kono job nai' : 'Ekhono kono job post koroni'}
          description={jobs.length ? 'Onno tab dekho ba search clear koro.' : 'Prothom job post koro — admin review-er por live hobe.'}
          action={!jobs.length && <Button href="/employer/jobs/new">Post a Job</Button>}
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map((j) => (
            <li key={j.id}>
              <Card padding="md" className="flex flex-col gap-4 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-bold text-ink">{j.title}</h2>
                    {j.tags.includes('featured') && <Badge variant="featured">Featured</Badge>}
                    {j.tags.includes('urgent') && <Badge variant="urgent">Urgent</Badge>}
                    {j.boostRequest && !j.boostRequest.paid && j.boostRequest.total > 0 && (
                      <Badge variant="warning">Boost ৳{j.boostRequest.total} unpaid</Badge>
                    )}
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-muted">
                    <JobStatusDot status={j.status} deadline={j.deadline} />
                    <span>Deadline {shortDay(j.deadline)}</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" aria-hidden /> {j.views}
                    </span>
                  </p>
                  {j.status === 'flagged' && j.flagReason && (
                    <p className="mt-2 flex items-start gap-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                      {j.flagReason} Edit kore thik korle abar review-e jabe.
                    </p>
                  )}
                </div>

                <dl className="grid grid-cols-4 gap-4 text-center text-sm lg:w-80">
                  {(
                    [
                      ['Applied', j.counts.applied],
                      ['New', j.counts.new],
                      ['Shortlist', j.counts.shortlisted],
                      ['Interview', j.counts.interview],
                    ] as const
                  ).map(([label, n]) => (
                    <div key={label}>
                      <dt className="text-xs text-ink-muted">{label}</dt>
                      <dd className="text-lg font-bold text-ink">{n}</dd>
                    </div>
                  ))}
                </dl>

                <div className="flex flex-wrap gap-2 lg:justify-end">
                  {j.status !== 'draft' && (
                    <Button href={`/employer/jobs/${j.id}/applicants`} size="sm">
                      <Users className="h-4 w-4" aria-hidden /> Applicants
                    </Button>
                  )}
                  {j.status !== 'closed' && (
                    <Button href={`/employer/jobs/${j.id}/edit`} size="sm" variant="outline" aria-label={`Edit ${j.title}`}>
                      <Pencil className="h-4 w-4" aria-hidden /> Edit
                    </Button>
                  )}
                  {j.status === 'active' && (
                    <Button size="sm" variant="ghost" onClick={() => setPending({ job: j, action: 'pause' })}>
                      Pause
                    </Button>
                  )}
                  {j.status === 'paused' && (
                    <Button size="sm" variant="ghost" onClick={() => setPending({ job: j, action: 'resume' })}>
                      Resume
                    </Button>
                  )}
                  {['active', 'paused', 'pending', 'flagged'].includes(j.status) && (
                    <Button size="sm" variant="ghost" onClick={() => setPending({ job: j, action: 'close' })}>
                      Close
                    </Button>
                  )}
                  {j.status === 'draft' && (
                    <Button size="sm" variant="ghost" onClick={() => setPending({ job: j, action: 'delete' })}>
                      Delete
                    </Button>
                  )}
                  {j.status === 'active' && (
                    <Link href={`/jobs/${j.slug}`} className="self-center text-sm font-semibold text-brand-600 hover:underline">
                      View post
                    </Link>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={!!pending}
        onClose={() => {
          setPending(null);
          setError('');
        }}
        title={pending ? CONFIRM[pending.action].title : ''}
        description={pending?.job.title}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPending(null)} disabled={busy}>
              Cancel
            </Button>
            <Button variant={pending?.action === 'resume' ? 'primary' : 'danger'} onClick={run} disabled={busy}>
              {busy ? 'Please wait…' : pending && CONFIRM[pending.action].cta}
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">{pending && CONFIRM[pending.action].body}</p>
        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
      </Modal>
    </div>
  );
}
