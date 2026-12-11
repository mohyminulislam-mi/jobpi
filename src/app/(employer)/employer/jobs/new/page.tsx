import type { Metadata } from 'next';
import { JobWizard } from '@/components/employer/JobWizard';
import { Breadcrumb } from '@/components/ui';
import { getCompany } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Post a Job | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Post a Job — 4-step wizard (README 5.2, design 22). */
export default async function NewJobPage() {
  const user = await getSessionUser();
  const company = (await getCompany(user!.companyId!))!;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Breadcrumb items={[{ label: 'My Jobs', href: '/employer/jobs' }, { label: 'Post a Job' }]} />
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-forest">Post a Job</h1>
      </div>
      <JobWizard company={{ name: company.name, initials: company.initials, color: company.color, division: company.division }} />
    </div>
  );
}
