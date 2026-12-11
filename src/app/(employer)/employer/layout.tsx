import { redirect } from 'next/navigation';
import { EmployerSidebar } from '@/components/employer/EmployerSidebar';
import { Container } from '@/components/site/Container';
import { Navbar } from '@/components/site/Navbar';
import { EmptyState } from '@/components/ui';
import { getCompany } from '@/lib/db';
import { getCurrentUser, getSessionUser } from '@/lib/session';

/**
 * Employer area (README 5): Navbar + left sidebar. middleware.ts handles a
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
      <main className="flex flex-1 flex-col bg-page pb-16 pt-6 sm:pt-8">
        <Container>
          {company ? (
            <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
              <EmployerSidebar
                company={{ name: company.name, initials: company.initials, color: company.color, plan: company.plan, status: company.status }}
              />
              <div className="min-w-0">{children}</div>
            </div>
          ) : (
            <EmptyState
              title="Company account link nei"
              description="Ei employer account-er sathe kono company jukto nei. Support-e jogajog koro, amra jukto kore dibo."
            />
          )}
        </Container>
      </main>
    </>
  );
}
