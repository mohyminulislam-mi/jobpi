import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { AccountSettingsApp } from '@/components/settings/AccountSettingsApp';
import { getSessionToken } from '@/lib/auth';
import { TECHNOLOGY_BY_KEY } from '@/lib/constants';
import { getAccount, getMyProfile, getNotificationSettings } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Settings | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Account Settings (README 4.10, design 18) for students and employers. Staff use /dashboard/profile. */
export default async function SettingsPage() {
  const user = await getSessionUser();
  const token = (await getSessionToken());
  if (!user || !token) redirect('/login?next=/settings');
  if (user.role === 'admin' || user.role === 'manager') redirect('/dashboard/profile');

  const [account, notifications, me] = await Promise.all([
    getAccount(token),
    getNotificationSettings(token).catch(() => null),
    user.role === 'student' ? getMyProfile(token).catch(() => null) : null,
  ]);
  const profile = me?.profile ?? null;

  return (
    <div className="flex-1 bg-page py-8 sm:py-12">
      <Container>
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm text-ink-muted">
          <span>Account</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
          <span aria-current="page">Settings</span>
        </nav>
        <h1 className="mb-8 mt-2 text-4xl font-extrabold tracking-tight text-forest sm:text-5xl">Settings</h1>
        <AccountSettingsApp
          initial={account}
          notifications={notifications}
          technology={profile ? TECHNOLOGY_BY_KEY[profile.technology]?.label : undefined}
          openToWork={profile ? profile.openToWork : null}
        />
      </Container>
    </div>
  );
}
