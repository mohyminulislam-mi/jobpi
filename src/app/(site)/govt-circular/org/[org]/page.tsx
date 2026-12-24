import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { CircularCard } from '@/components/circulars/CircularCard';
import { circularDateLong, effectiveStage, orgName, orgPath, orgSlug } from '@/components/circulars/shared';
import { Container } from '@/components/site/Container';
import { PageHero } from '@/components/site/PageHero';
import { technologyLabel } from '@/lib/constants';
import { listCirculars, listSavedIds } from '@/lib/db';
import { toBanglaDigits } from '@/lib/format';
import { getViewer } from '@/lib/session';
import { DEFAULT_OG_IMAGE } from '@/lib/site';

type Props = { params: Promise<{ org: string }> };

/** Circulars of one organisation, newest deadline first. */
const load = cache(async (org: string) => {
  const list = await listCirculars();
  return list.filter((c) => orgSlug(c) === org).sort((a, b) => b.deadline.localeCompare(a.deadline));
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { org } = await params;
  const list = await load(org);
  if (!list.length) return { title: 'Not found' };
  const name = list[0].org;
  const orgShort = orgName(list[0]);
  const title = `${orgShort} Job Circular for Diploma Engineers`;
  const description = `${name === orgShort ? name : `${name} (${orgShort})`} — diploma engineer-দের চাকরির circular, deadline, admit card, exam ও result।`;
  const url = orgPath(list[0]);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, type: 'website', url, images: [DEFAULT_OG_IMAGE] },
    ...(list.some((c) => !c.isDemo) ? {} : { robots: { index: false, follow: true } }),
  };
}

/** /govt-circular/org/lged */
export default async function OrgCircularsPage({ params }: Props) {
  const { org } = await params;
  const [list, viewer, savedIds] = await Promise.all([load(org), getViewer(), listSavedIds()]);
  if (!list.length) notFound();
  const now = new Date();
  const saved = new Set(savedIds);
  const open = list.filter((c) => effectiveStage(c, now) === 'open');
  const name = list[0].org;
  const orgShort = orgName(list[0]);
  const technologies = [...new Set(list.flatMap((c) => c.technology))];

  return (
    <div className="bg-page pb-20">
      <PageHero
        breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Govt Circular', href: '/govt-circular' }, { label: orgShort }]}
        title={`${orgShort} Job Circular`}
        subtitle={
          open.length
            ? `${name}-এ এখন ${toBanglaDigits(open.length)}টি circular খোলা। শেষ তারিখ ${circularDateLong(open[0].deadline)}।`
            : `${name}-এ এখন কোনো circular খোলা নেই। আগের circular-এর admit card, exam আর result নিচে।`
        }
      />
      <Container className="pt-8">
        <p className="mb-6 text-ink-muted">এখানে যে technology-র circular এসেছে: {technologyLabel(technologies)}।</p>
        <ol className="flex flex-col gap-4">
          {list.map((c) => (
            <li key={c.id}>
              <CircularCard circular={c} saved={saved.has(c.id)} loggedIn={!!viewer} now={now} />
            </li>
          ))}
        </ol>
      </Container>
    </div>
  );
}
