import { circularDateLong } from '@/components/circulars/shared';
import { getCircularBySlug } from '@/lib/db';
import { ogImage } from '@/lib/og';

export const alt = 'Govt circular on jobpi.com.bd';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Share picture of a circular: post, organisation, posts, deadline. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const c = await getCircularBySlug((await params).slug);
  if (!c) return ogImage({ eyebrow: 'Govt circular', title: 'Govt Circulars for Diploma Engineers' });
  return ogImage({
    eyebrow: 'Govt circular',
    title: c.title,
    subtitle: c.org,
    facts: [
      { label: 'Posts', value: c.posts ? String(c.posts) : '' },
      { label: 'Salary', value: c.salary },
      { label: 'Deadline', value: circularDateLong(c.deadline) },
    ],
  });
}
