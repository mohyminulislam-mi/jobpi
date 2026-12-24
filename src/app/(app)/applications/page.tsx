import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AlertTriangle } from 'lucide-react';
import { ApplicationsBoard } from '@/components/applications/ApplicationsBoard';
import { isTab, type SavedCircular, type SavedInternship, type SavedJob } from '@/components/applications/shared';
import { Container } from '@/components/site/Container';
import { Breadcrumb, EmptyState, Button } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { listMyApplications, listMyInternshipApplications, listSavedItems } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'My Applications', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ tab?: string; q?: string }> };

/** My Applications (README 4.5, design 14). Students only. */
export default async function ApplicationsPage(props: Props) {
  const searchParams = await props.searchParams;
  const user = await getSessionUser();
  const token = await getSessionToken();
  if (!user || !token) redirect('/login?next=/applications');
  if (user.role === 'employer') redirect('/');
  if (user.role !== 'student') redirect('/dashboard');

  let body: React.ReactNode;
  try {
    const [applications, internshipApps, saved] = await Promise.all([
      listMyApplications(token),
      listMyInternshipApplications(token),
      listSavedItems(token),
    ]);
    body = (
      <ApplicationsBoard
        applications={applications}
        internshipApps={internshipApps}
        savedJobs={saved.filter((s): s is SavedJob => s.targetType === 'job')}
        savedInternships={saved.filter((s): s is SavedInternship => s.targetType === 'internship')}
        savedCirculars={saved.filter((s): s is SavedCircular => s.targetType === 'circular')}
        initialTab={isTab(searchParams.tab) ? searchParams.tab : 'all'}
        initialQuery={typeof searchParams.q === 'string' ? searchParams.q.slice(0, 100) : ''}
      />
    );
  } catch (e) {
    console.error('My Applications failed:', (e as Error).message);
    body = (
      <EmptyState
        icon={AlertTriangle}
        className="mt-8"
        title="Applications load করা গেল না"
        description="Server-এ সমস্যা হচ্ছে। একটু পর আবার চেষ্টা করো।"
        action={<Button href="/applications">Try again</Button>}
      />
    );
  }

  return (
    <div className="flex-1 bg-page pb-14 pt-6 lg:pt-11">
      <Container>
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'My Applications' }]} />
        <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-[44px] sm:leading-[52px]">My Applications</h1>
        {body}
      </Container>
    </div>
  );
}
