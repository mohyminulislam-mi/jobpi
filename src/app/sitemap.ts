import type { MetadataRoute } from 'next';
import { api } from '@/lib/server';
import { SITE_URL } from '@/lib/site';

/** sitemap.xml (Step 24): static pages + live jobs, circulars, blog posts, verified companies from jobfy-server. */
// Rendered per request (the API client is no-store); crawlers fetch it rarely.
export const dynamic = 'force-dynamic';

type Entry = { slug: string; updatedAt: string | null };
type SitemapData = { jobs: Entry[]; circulars: Entry[]; blogs: Entry[]; companies: Entry[]; landingPages?: string[] };

const STATIC: [string, MetadataRoute.Sitemap[number]['changeFrequency'], number][] = [
  ['/', 'daily', 1],
  ['/jobs', 'hourly', 0.9],
  ['/govt-circular', 'daily', 0.9],
  ['/internship', 'daily', 0.8],
  ['/feed', 'hourly', 0.6],
  ['/blog', 'daily', 0.7],
  ['/pricing', 'monthly', 0.5],
  ['/about', 'yearly', 0.4],
  ['/contact', 'yearly', 0.4],
  ['/safety', 'yearly', 0.4],
  ['/privacy', 'yearly', 0.2],
  ['/terms', 'yearly', 0.2],
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const out: MetadataRoute.Sitemap = STATIC.map(([path, changeFrequency, priority]) => ({ url: `${SITE_URL}${path}`, lastModified: now, changeFrequency, priority }));
  let data: SitemapData | null = null;
  try {
    data = await api<SitemapData>('/site/sitemap');
  } catch (e) {
    // API down at build / revalidate time: static pages only, next revalidate fills the rest
    console.error('sitemap: API unavailable', (e as Error).message);
  }
  if (!data) return out;
  const add = (base: string, rows: Entry[], changeFrequency: 'daily' | 'weekly' | 'monthly', priority: number) => {
    for (const r of rows) {
      out.push({
        url: `${SITE_URL}${base}/${encodeURIComponent(r.slug)}`,
        lastModified: r.updatedAt ? new Date(r.updatedAt) : undefined,
        changeFrequency,
        priority,
      });
    }
  };
  // Job landing pages with enough live jobs: /jobs/technology/civil …
  for (const path of data.landingPages ?? []) out.push({ url: `${SITE_URL}${path}`, changeFrequency: 'daily', priority: 0.8 });
  add('/jobs', data.jobs, 'daily', 0.8);
  add('/govt-circular', data.circulars, 'daily', 0.8);
  add('/blog', data.blogs, 'weekly', 0.6);
  add('/company', data.companies, 'weekly', 0.5);
  return out;
}
