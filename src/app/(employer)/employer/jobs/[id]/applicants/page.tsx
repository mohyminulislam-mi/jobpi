import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ApplicantsBoard } from '@/components/employer/ApplicantsBoard';
import { JobStatusDot } from '@/components/employer/shared';
import { getSessionToken } from '@/lib/auth';
import { listEmployerJobs, listJobApplicants } from '@/lib/db';

export const metadata: Metadata = { title: 'Applicants', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Applicant pipeline for one job (README 5.3, design 24). */
export default async function JobApplicantsPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const token = (await getSessionToken())!;
  const [data, jobs] = await Promise.all([listJobApplicants(token, params.id), listEmployerJobs(token)]);
  if (!data) notFound();
  const job = jobs.find((j) => j.id === data.job.id);
  return (
    <ApplicantsBoard
      data={data}
      jobs={jobs.filter((j) => j.status !== 'draft').map((j) => ({ id: j.id, title: j.title }))}
      status={job && <JobStatusDot status={job.status} deadline={job.deadline} />}
    />
  );
}
