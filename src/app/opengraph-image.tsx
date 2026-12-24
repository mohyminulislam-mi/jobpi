import { ogImage } from '@/lib/og';

export const alt = 'jobpi.com.bd — Diploma jobs in Bangladesh';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Default share picture. Job and circular pages have their own. */
export default function Image() {
  return ogImage({
    eyebrow: 'Diploma engineers',
    title: 'Find Your Next Diploma Job in Bangladesh',
    subtitle: 'Private jobs, govt circulars and industrial attachment',
  });
}
