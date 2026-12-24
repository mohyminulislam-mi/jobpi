import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/auth/AuthShell';
import { LoginForm } from '@/components/auth/LoginForm';
import { getAuthProviders } from '@/lib/authProviders';
import { getSiteStats } from '@/lib/db';
import { safeNext } from '@/lib/safeNext';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Login' };
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ next?: string; role?: string; error?: string }> };

/** Login (design 19). Already logged in → straight to `next` (or home). */
export default async function LoginPage(props: Props) {
  const searchParams = await props.searchParams;
  const next = safeNext(searchParams.next);
  if (await getSessionUser().catch(() => null)) redirect(next ?? '/');

  const [stats, providers] = await Promise.all([getSiteStats().catch(() => null), getAuthProviders()]);
  return (
    <AuthShell stats={stats}>
      <LoginForm
        next={next}
        role={searchParams.role === 'employer' ? 'employer' : 'student'}
        providers={providers}
        errorCode={typeof searchParams.error === 'string' ? searchParams.error : undefined}
      />
    </AuthShell>
  );
}
