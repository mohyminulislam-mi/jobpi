import type { Metadata } from 'next';
import { InternshipList } from '@/components/employer/InternshipManager';
import { getSessionToken } from '@/lib/auth';
import { getCompany, listEmployerInternships } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Internships | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function EmployerInternshipsPage() {
  const user = await getSessionUser();
  const [items, company] = await Promise.all([listEmployerInternships((await getSessionToken())!), getCompany(user!.companyId!)]);
  return <InternshipList items={items} verified={company?.status === 'verified'} division={company?.division ?? 'dhaka'} />;
}
