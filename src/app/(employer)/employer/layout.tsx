import { redirect } from 'next/navigation';
import { EmployerShell } from '@/components/employer/EmployerShell';
import { Container } from '@/components/site/Container';
import { Navbar } from '@/components/site/Navbar';
import { CompanySetup } from '@/components/employer/CompanyProfileForm';
import { getCompany } from '@/lib/db';
import { getCurrentUser, getSessionUser } from '@/lib/session';

/**
 * Employer area (README 5): Navbar + left sidebar (EmployerShell). middleware.ts handles a
 * missing cookie; here the token is checked and only employers get in
 * (students → home, staff → dashboard). jobfy-server checks the role and the
 * company again on every /api/employer call.
 */
export default async function EmployerLayout({ children }: { children: React.ReactNode }) {
  const [user, nav] = await Promise.all([getSessionUser(), getCurrentUser()]);
  if (!user || !nav) redirect('/login?next=/employer');
  if (user.role === 'admin' || user.role === 'manager') redirect('/dashboard');
  if (user.role !== 'employer') redirect('/');

  const company = user.companyId ? await getCompany(user.companyId) : null;

  return (
    <>
      <Navbar user={nav} />
      <main className="flex flex-1 flex-col bg-page pb-14 pt-6 lg:pt-[30px]">
        <Container>
          {company ? (
            <EmployerShell
              company={{ name: company.name, initials: company.initials, color: company.color, plan: company.plan, status: company.status }}
            >
              {children}
            </EmployerShell>
          ) : (
            <CompanySetup />
          )}
        </Container>
      </main>
    </>
  );
}
