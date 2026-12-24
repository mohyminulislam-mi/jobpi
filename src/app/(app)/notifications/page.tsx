import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { NotificationSettingsCard } from '@/components/notifications/NotificationSettingsCard';
import { NotificationsBoard } from '@/components/notifications/NotificationsBoard';
import { Container } from '@/components/site/Container';
import { EmptyState } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { SearchAlertsCard } from '@/components/notifications/SearchAlertsCard';
import { getNotificationSettings, listNotifications, listSearchAlerts } from '@/lib/db';
import { getCurrentUser, getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Notifications', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Notifications (README 4.9, design 07). `#settings` jumps to the settings card. */
export default async function NotificationsPage() {
  const [user, nav] = await Promise.all([getSessionUser(), getCurrentUser()]);
  if (!user) redirect('/login?next=/notifications');
  if (user.role !== 'student' && user.role !== 'employer') redirect('/dashboard');
  const token = (await getSessionToken())!;

  const [page, settings, alerts] = await Promise.all([
    listNotifications(token).catch(() => null),
    getNotificationSettings(token).catch(() => null),
    user.role === 'student' ? listSearchAlerts(token).catch(() => []) : Promise.resolve([]),
  ]);
  if (!page || !settings) {
    return (
      <Container className="py-10">
        <EmptyState title="Notification load করা গেল না" description="Server-এ সমস্যা। একটু পরে আবার চেষ্টা করো।" />
      </Container>
    );
  }
  // "Diploma · Civil" → "Civil" for the jobs switch.
  const technology = user.role === 'student' ? nav?.subtitle?.split('·')[1]?.trim() : undefined;

  return (
    <div className="flex-1 bg-page py-6 lg:py-[30px]">
      <Container className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <NotificationsBoard initial={page} />
        <div className="flex flex-col gap-6">
          <NotificationSettingsCard initial={settings} role={user.role} technology={technology} />
          {user.role === 'student' && <SearchAlertsCard initial={alerts} />}
        </div>
      </Container>
    </div>
  );
}
