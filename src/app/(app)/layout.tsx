import { redirect } from 'next/navigation';
import { Navbar } from '@/components/site/Navbar';
import { getCurrentUser } from '@/lib/session';

/**
 * Logged-in tool pages (Messages, Ask AI, Notifications, Applications, Profile, Settings):
 * Navbar only, no footer — matches design 05, 06, 07, 14, 17, 18.
 * middleware.ts sends visitors without a session cookie to /login?next=…;
 * here an expired or revoked token also ends at /login.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return (
    <>
      <Navbar user={user} />
      <main className="flex flex-1 flex-col">{children}</main>
    </>
  );
}
