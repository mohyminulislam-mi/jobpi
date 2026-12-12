import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/auth/AuthShell';
import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm';
import { getSiteStats } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Forgot password | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Forgot password (Step 24): SMS code to the account's mobile → new password. */
export default async function ForgotPasswordPage() {
  if (await getSessionUser().catch(() => null)) redirect('/settings');
  const stats = await getSiteStats().catch(() => null);
  return (
    <AuthShell stats={stats}>
      <ForgotPasswordForm />
    </AuthShell>
  );
}
