import type { Metadata } from 'next';
import { Landmark } from 'lucide-react';
import { CircularCard } from '@/components/circulars/CircularCard';
import { CircularFilters } from '@/components/circulars/CircularFilters';
import { CircularAlertCard, ExamTracker } from '@/components/circulars/Sidebar';
import { circularHref, parseCircularQuery } from '@/components/circulars/shared';
import { Container } from '@/components/site/Container';
import { PageHero } from '@/components/site/PageHero';
import { AdSlot, Button, EmptyState, type Ad as AdView } from '@/components/ui';
import { CIRCULAR_STAGES, TECHNOLOGY_BY_KEY } from '@/lib/constants';
import { circularCounts, examTracker, getActiveAd, listCirculars, listSavedIds } from '@/lib/db';
import { getViewer } from '@/lib/session';
import type { Ad } from '@/lib/types';

type SearchParams = Record<string, string | string[] | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { technology } = parseCircularQuery(searchParams);
  const tech = technology ? `${TECHNOLOGY_BY_KEY[technology].label} ` : '';
  return {
    title: `${tech}Govt Job Circular for Diploma Engineers | jobpi`,
    description: 'শুধু diploma engineer-দের জন্য সরকারি চাকরির circular — Sub-Assistant Engineer, deadline, admit card, exam date ও result.',
    alternates: { canonical: circularHref({ technology }) },
  };
}

const toAdView = (ad: Ad | null): AdView | null =>
  ad && { advertiser: ad.advertiser, initials: ad.advertiserInitials, title: ad.title, subtitle: ad.subtitle, cta: ad.cta, href: ad.url };

const EMPTY_TEXT: Record<string, string> = {
  open: 'Ekhon kono open circular nei. Circular Alert chalu rakho, notun circular ashlei janabo.',
  admit: 'Ekhon kono admit card-er notice nei.',
  exam: 'Samne kono exam-er date nei.',
  result: 'Kono result ekhono publish hoyni.',
  expired: 'Kono expired circular nei.',
};

/** Govt Circular (README 3.4, design 12). Stage + technology in the URL: /govt-circular?stage=admit&tech=civil. */
export default async function GovtCircularPage({ searchParams }: { searchParams: SearchParams }) {
  const now = new Date();
  const query = parseCircularQuery(searchParams);
  const viewer = await getViewer();
  const technology = query.technology ?? viewer?.profile?.technology;
  const adCtx = { technology, division: viewer?.user.division ?? undefined };

  const [circulars, counts, tracker, savedIds, adG01, adG02] = await Promise.all([
    listCirculars(query),
    circularCounts(query.technology),
    examTracker(3),
    listSavedIds(),
    getActiveAd('G-01', adCtx),
    getActiveAd('G-02', adCtx),
  ]);
  const saved = new Set(savedIds);
  const loginHref = `/login?next=${encodeURIComponent(circularHref(query))}`;
  const stageLabel = CIRCULAR_STAGES.find((s) => s.key === query.stage)!.label;

  return (
    <div className="bg-page pb-20">
      <PageHero
        breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Govt Circular' }]}
        title="Govt Job Circulars"
        subtitle="শুধু diploma engineer-দের জন্য সরকারি চাকরির circular — deadline reminder, admit card ও result update সহ।"
      />
      <Container className="pt-8">
        <AdSlot slotId="G-01" sizeLabel="970×90" layout="banner" ad={toAdView(adG01)} className="mb-8" />

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section aria-label={`${stageLabel} circulars`} className="min-w-0">
            <CircularFilters query={query} counts={counts}>
              {circulars.length === 0 ? (
                <EmptyState
                  icon={Landmark}
                  title={`Kono ${stageLabel.toLowerCase()} circular nei`}
                  description={EMPTY_TEXT[query.stage]}
                  action={
                    query.technology ? (
                      <Button href={circularHref({ stage: query.stage })} variant="outline">
                        Sob technology dekho
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <ol className="flex flex-col gap-4">
                  {circulars.map((c) => (
                    <li key={c.id}>
                      <CircularCard circular={c} saved={saved.has(c.id)} loggedIn={!!viewer} now={now} />
                    </li>
                  ))}
                </ol>
              )}
            </CircularFilters>
          </section>

          <aside className="flex flex-col gap-5">
            <ExamTracker items={tracker} />
            <CircularAlertCard technology={technology} loggedIn={!!viewer} loginHref={loginHref} />
            <AdSlot slotId="G-02" sizeLabel="300×600" layout="tall" ad={toAdView(adG02)} />
          </aside>
        </div>
      </Container>
    </div>
  );
}
