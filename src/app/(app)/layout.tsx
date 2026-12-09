import { Navbar } from '@/components/site/Navbar';
import { getCurrentUser } from '@/lib/session';

/**
 * Logged-in tool pages (Messages, Ask AI, Notifications, Applications, Profile, Settings):
 * Navbar only, no footer — matches design 05, 06, 07, 14, 17, 18.
 * Login redirect is added with middleware in Step 6 ("Protection").
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const user = getCurrentUser();
  return (
    <>
      <Navbar user={user} />
      <main className="flex flex-1 flex-col">{children}</main>
    </>
  );
}
