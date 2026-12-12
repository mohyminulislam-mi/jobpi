import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/session';

export const dynamic = 'force-dynamic';

/** "My Profile" (Navbar menu, feed card) → the viewer's own /u/:username. */
export default async function MyProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/profile');
  if (user.role === 'admin' || user.role === 'manager') redirect('/dashboard/profile');
  if (!user.username) redirect(user.role === 'student' ? '/profile/edit' : '/settings');
  redirect(`/u/${user.username}`);
}
