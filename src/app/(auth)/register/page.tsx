import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/auth/AuthShell';
import { RegisterForm } from '@/components/auth/RegisterForm';
import { getAuthProviders } from '@/lib/authProviders';
import { getSiteStats } from '@/lib/db';
import { safeNext } from '@/lib/safeNext';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Create free account' };
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ next?: string; role?: string }> };

/** Sign up: job seekers; `?role=employer` for companies (linked under the form). Same split screen as Login. */
export default async function RegisterPage(props: Props) {
  const searchParams = await props.searchParams;
  const next = safeNext(searchParams.next);
  if (await getSessionUser().catch(() => null)) redirect(next ?? '/');

  const [stats, providers] = await Promise.all([getSiteStats().catch(() => null), getAuthProviders()]);
  return (
    <AuthShell stats={stats}>
      {/* key: switching ?role= starts with a clean form */}
      <RegisterForm key={searchParams.role} next={next} role={searchParams.role === 'employer' ? 'employer' : 'student'} providers={providers} />
    </AuthShell>
  );
}
