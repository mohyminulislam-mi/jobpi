import { redirect } from 'next/navigation';
import { getSessionToken } from '@/lib/auth';
import { listEmployerJobs } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** Sidebar "Applicants": the newest published job's board (a switcher there moves between jobs). */
export default async function EmployerApplicantsPage() {
  const jobs = await listEmployerJobs((await getSessionToken())!);
  const job = jobs.find((j) => j.status !== 'draft');
  redirect(job ? `/employer/jobs/${job.id}/applicants` : '/employer/jobs');
}
