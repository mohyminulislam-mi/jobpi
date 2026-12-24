import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Departments } from '@/components/home/Departments';
import { EmployerCta } from '@/components/home/EmployerCta';
import { Features } from '@/components/home/Features';
import { GovtCirculars } from '@/components/home/GovtCirculars';
import { Hero, type HeroConfig } from '@/components/home/Hero';
import { LatestJobs } from '@/components/home/LatestJobs';
import { StatsStrip } from '@/components/home/StatsStrip';
import { circularToCard, jobToCard } from '@/components/jobs/jobCardData';
import { Container } from '@/components/site/Container';
import { AdSlot } from '@/components/ui';
import {
  getActiveAd,
  getSiteSettings,
  getSiteStats,
  jobFacets,
  listCirculars,
  searchJobs,
} from '@/lib/db';
import { pageAds } from '@/lib/ads';
import { SITE_URL, SUPPORT_EMAIL } from '@/lib/site';
import type { HomeSectionKey } from '@/lib/types';

export const dynamic = 'force-dynamic';

// Title and description come from the root layout.
export const metadata: Metadata = { alternates: { canonical: '/' } };

const SITE_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'jobpi.com.bd',
      url: SITE_URL,
      logo: `${SITE_URL}/icons/icon-512.png`,
      email: SUPPORT_EMAIL,
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'jobpi.com.bd',
      url: SITE_URL,
      inLanguage: 'bn-BD',
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
  ],
};

const DEFAULT_HERO: HeroConfig = {
  headline: 'Find Your Next Diploma Job in Bangladesh',
  highlight: 'Diploma Job',
  subtitleBn: 'ডিপ্লোমা ইঞ্জিনিয়ার, দেশ গড়ার হাতিয়ার — Govt circular, private job আর industrial attachment, সব এক জায়গায়।',
  popularTags: [],
};

/**
 * Home (design 01). Section order and visibility come from Site Settings →
 * Homepage builder (admin 6.10), so every section is its own component.
 */
export default async function HomePage() {
  const now = new Date();
  const [settings, stats, facets, latest, circulars, adH01, adH02] = await Promise.all([
    getSiteSettings(),
    getSiteStats(),
    jobFacets(),
    searchJobs({ sort: 'newest', pageSize: 24 }),
    listCirculars({ stage: 'open' }),
    getActiveAd('H-01'),
    getActiveAd('H-02'),
  ]);
  const [adH01View, adH02View] = pageAds(adH01, adH02);

  const sections = [...settings.homeSections].filter((s) => s.visible).sort((a, b) => a.order - b.order);
  const config = (key: HomeSectionKey) => sections.find((s) => s.key === key)?.config ?? {};

  // Jobs first so "All" shows private jobs; circulars fill the Govt tab.
  const cards = [...latest.items.map((j) => jobToCard(j, now)), ...circulars.map((c) => circularToCard(c, now))];
  const latestLimit = Number(config('latestJobs').limit) || 6;
  const circularLimit = Number(config('govtCirculars').limit) || 4;

  const render: Record<HomeSectionKey, () => ReactNode> = {
    hero: () => (
      <Hero
        config={{ ...DEFAULT_HERO, ...(config('hero') as Partial<HeroConfig>) }}
        stats={{ liveJobs: stats.liveJobs, govtCircularsOpen: stats.govtCircularsOpen }}
      />
    ),
    stats: () => <StatsStrip stats={stats} />,
    adH01: () =>
      adH01View && (
        <Container className="pt-12">
          <AdSlot slotId="H-01" sizeLabel="970×90" layout="banner" ad={adH01View} />
        </Container>
      ),
    departments: () => <Departments counts={facets.technology} />,
    govtCirculars: () => <GovtCirculars circulars={circulars.slice(0, circularLimit)} now={now} />,
    latestJobs: () => (
      <LatestJobs
        cards={cards}
        totalJobs={stats.liveJobs}
        limit={latestLimit}
        ad={adH02View && <AdSlot slotId="H-02" sizeLabel="Native" layout="banner" ad={adH02View} />}
      />
    ),
    features: () => <Features />,
    employerCta: () => <EmployerCta engineers={stats.diplomaEngineers} />,
  };

  return (
    <div className="flex flex-col bg-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_LD) }} />
      {sections.map((s) => (
        <div key={s.key}>{render[s.key]()}</div>
      ))}
    </div>
  );
}
