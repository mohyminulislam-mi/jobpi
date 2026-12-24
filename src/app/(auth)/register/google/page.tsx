import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/auth/AuthShell';
import { GoogleFinishForm } from '@/components/auth/GoogleFinishForm';
import { getSiteStats } from '@/lib/db';
import { readGoogleTicket } from '@/lib/googleAuth';
import { safeNext } from '@/lib/safeNext';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Continue with Google', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** After Google, when the account isn't ready yet (see GoogleFinishForm). */
export default async function GoogleFinishPage() {
  if (await getSessionUser().catch(() => null)) redirect('/');
  const pending = await readGoogleTicket();
  if (!pending) redirect('/login?error=google_expired');

  const stats = await getSiteStats().catch(() => null);
  return (
    <AuthShell stats={stats}>
      <GoogleFinishForm
        needs={pending.needs === 'link' ? 'link' : 'signup'}
        email={pending.email}
        name={pending.name}
        next={safeNext(pending.next)}
        initialRole={pending.role}
      />
    </AuthShell>
  );
}
