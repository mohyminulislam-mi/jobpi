import type { MetadataRoute } from 'next';
import { NOINDEX, SITE_URL } from '@/lib/site';

/** robots.txt (Step 24): public pages only; app, dashboard and API stay out of search. */
export default function robots(): MetadataRoute.Robots {
  if (NOINDEX) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/dashboard',
        '/employer',
        '/messages',
        '/notifications',
        '/applications',
        '/settings',
        '/onboarding',
        '/profile',
        '/ai',
        '/login',
        '/register',
        '/forgot-password',
        '/dev/',
        '/jobs/*/apply',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
