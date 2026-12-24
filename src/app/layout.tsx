import type { Metadata, Viewport } from 'next';
import { Inter, Hind_Siliguri } from 'next/font/google';
import './globals.css';
import { ServiceWorker } from '@/components/site/ServiceWorker';
import { NOINDEX, SITE_URL } from '@/lib/site';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

// Bangla text. Inter has no Bengali glyphs, so the browser falls back to this.
const bangla = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-bangla',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: 'jobpi.com.bd',
  icons: { apple: '/icons/apple-touch-icon.png' },
  openGraph: { siteName: 'jobpi.com.bd', locale: 'bn_BD', type: 'website' },
  ...(NOINDEX ? { robots: { index: false, follow: false } } : {}),
  title: {
    default: 'jobpi.com.bd — Diploma Job in Bangladesh',
    template: '%s | jobpi.com.bd',
  },
  description:
    'Bangladesh-এর diploma ও polytechnic engineer-দের জন্য job platform — private job, govt circular, industrial attachment আর Ask AI।',
};

export const viewport: Viewport = { themeColor: '#062E22' };

/**
 * Only <html>/<body> and fonts here. Page chrome lives in the route groups:
 * (site) Navbar + Footer · (app) Navbar · (auth) bare · (DashboardLayout) old admin.
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${inter.variable} ${bangla.variable}`}>
      <body className="flex min-h-screen flex-col bg-page font-sans text-ink">
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}
