import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CompanyProfileEditor } from '@/components/employer/CompanyProfileForm';
import { getSessionToken } from '@/lib/auth';
import { getMyCompany } from '@/lib/db';

export const metadata: Metadata = { title: 'Company Profile | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

// Employer → own company profile, verification papers, office photos (Step 22).
export default async function EmployerCompanyPage({ searchParams }: { searchParams: { new?: string } }) {
  const company = await getMyCompany(getSessionToken()!);
  if (!company) notFound();
  return <CompanyProfileEditor key={company.id} initial={company} justCreated={searchParams.new === '1'} />;
}
