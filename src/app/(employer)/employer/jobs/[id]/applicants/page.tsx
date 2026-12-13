import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ApplicantsBoard } from '@/components/employer/ApplicantsBoard';
import { JobStatusDot } from '@/components/employer/shared';
import { Breadcrumb } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { listEmployerJobs, listJobApplicants } from '@/lib/db';

export const metadata: Metadata = { title: 'Applicants | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Applicant pipeline for one job (README 5.3, design 24). */
export default async function JobApplicantsPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const token = (await getSessionToken())!;
  const [data, jobs] = await Promise.all([listJobApplicants(token, params.id), listEmployerJobs(token)]);
  if (!data) notFound();
  const job = jobs.find((j) => j.id === data.job.id);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Breadcrumb items={[{ label: 'My Jobs', href: '/employer/jobs' }, { label: 'Applicants' }]} />
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-forest">{data.job.title}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
          {job && <JobStatusDot status={job.status} deadline={job.deadline} />}
          <span>{data.applicants.length} applicant{data.applicants.length === 1 ? '' : 's'}</span>
        </p>
      </div>
      <ApplicantsBoard
        data={data}
        jobs={jobs.filter((j) => j.status !== 'draft').map((j) => ({ id: j.id, title: j.title }))}
      />
    </div>
  );
}
