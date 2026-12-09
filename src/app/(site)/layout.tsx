import { Footer } from '@/components/site/Footer';
import { Navbar } from '@/components/site/Navbar';
import { getCurrentUser } from '@/lib/session';

/** Public pages: Navbar + Footer. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const user = getCurrentUser();
  return (
    <>
      <Navbar user={user} />
      <main className="flex flex-1 flex-col">{children}</main>
      <Footer />
    </>
  );
}
