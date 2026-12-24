import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { JobWizard } from '@/components/employer/JobWizard';
import { getSessionToken } from '@/lib/auth';
import { getCompany, getEmployerJob } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Edit Job', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function EditJobPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const user = await getSessionUser();
  const [job, company] = await Promise.all([getEmployerJob((await getSessionToken())!, params.id), getCompany(user!.companyId!)]);
  if (!job || !company) notFound();
  if (job.status === 'closed') redirect('/employer/jobs');
  return (
    <JobWizard job={job} company={{ name: company.name, initials: company.initials, color: company.color, division: company.division }} />
  );
}
