import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { NotificationSettingsCard } from '@/components/notifications/NotificationSettingsCard';
import { NotificationsBoard } from '@/components/notifications/NotificationsBoard';
import { Container } from '@/components/site/Container';
import { EmptyState } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { getNotificationSettings, listNotifications } from '@/lib/db';
import { getCurrentUser, getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Notifications | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Notifications (README 4.9, design 07). `#settings` jumps to the settings card. */
export default async function NotificationsPage() {
  const [user, nav] = await Promise.all([getSessionUser(), getCurrentUser()]);
  if (!user) redirect('/login?next=/notifications');
  if (user.role !== 'student' && user.role !== 'employer') redirect('/dashboard');
  const token = (await getSessionToken())!;

  const [page, settings] = await Promise.all([
    listNotifications(token).catch(() => null),
    getNotificationSettings(token).catch(() => null),
  ]);
  if (!page || !settings) {
    return (
      <Container className="py-10">
        <EmptyState title="Notification load kora gelo na" description="Server-e somossa. Ektu pore abar chesta koro." />
      </Container>
    );
  }
  // "Diploma · Civil" → "Civil" for the jobs switch.
  const technology = user.role === 'student' ? nav?.subtitle?.split('·')[1]?.trim() : undefined;

  return (
    <div className="flex-1 bg-page py-8">
      <Container className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <NotificationsBoard initial={page} />
        <NotificationSettingsCard initial={settings} role={user.role} technology={technology} />
      </Container>
    </div>
  );
}
