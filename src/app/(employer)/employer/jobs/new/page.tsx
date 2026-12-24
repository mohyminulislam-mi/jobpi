import type { Metadata } from 'next';
import { JobWizard } from '@/components/employer/JobWizard';
import { getCompany } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Post a Job', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Post a Job — 4-step wizard (README 5.2, design 22). */
export default async function NewJobPage() {
  const user = await getSessionUser();
  const company = (await getCompany(user!.companyId!))!;
  return (
    <JobWizard company={{ name: company.name, initials: company.initials, color: company.color, division: company.division }} />
  );
}
