import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/auth/AuthShell';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { getSiteStats } from '@/lib/db';
import { safeNext } from '@/lib/safeNext';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Create free account | jobpi' };
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ next?: string; role?: string }> };

/** Sign up: Job Seeker or Employer (`?role=employer`). Same split screen as Login. */
export default async function RegisterPage(props: Props) {
  const searchParams = await props.searchParams;
  const next = safeNext(searchParams.next);
  if (await getSessionUser().catch(() => null)) redirect(next ?? '/');

  const stats = await getSiteStats().catch(() => null);
  return (
    <AuthShell stats={stats}>
      <RegisterForm next={next} initialRole={searchParams.role === 'employer' ? 'employer' : 'student'} />
    </AuthShell>
  );
}
