import { Footer } from '@/components/site/Footer';
import { Navbar } from '@/components/site/Navbar';
import { getCurrentUser } from '@/lib/session';

/** Public pages: Navbar + Footer. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <>
      <Navbar user={user} />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer />
    </>
  );
}
