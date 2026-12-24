import 'server-only';
import { cache } from 'react';
import type { Metadata } from 'next';
import { TECHNOLOGY_BY_KEY } from '@/lib/constants';
import { searchListings, type JobFilters, type Listing } from '@/lib/db';
import { jobFiltersToSearch } from '@/lib/jobQuery';
import { PLACES, placeBySlug, placeFilter, type Place } from '@/lib/places';
import { DEFAULT_OG_IMAGE } from '@/lib/site';
import type { Technology } from '@/lib/types';

/** Fewer live jobs than this and the page stays out of Google (thin content). Same rule in the API's sitemap. */
const MIN_JOBS = 3;

/** One landing page: /jobs/technology/civil, /jobs/technology/civil/gazipur, /jobs/location/gazipur, /jobs/fresher. */
export interface Landing {
  technology?: Technology;
  place?: Place;
  fresher?: boolean;
}

export const landingFilters = (l: Landing): JobFilters => ({
  ...(l.technology && { technology: [l.technology] }),
  ...(l.place && placeFilter(l.place)),
  ...(l.fresher && { experience: 'fresher' as const }),
});

export function landingPath(l: Landing): string {
  if (l.fresher) return '/jobs/fresher';
  if (l.technology) return `/jobs/technology/${l.technology}${l.place ? `/${l.place.slug}` : ''}`;
  return `/jobs/location/${l.place!.slug}`;
}

export function landingTitle(l: Landing): string {
  if (l.fresher) return 'Fresher Diploma Jobs in Bangladesh';
  const tech = l.technology ? `${TECHNOLOGY_BY_KEY[l.technology].label} ` : '';
  return `${tech}Diploma Jobs in ${l.place?.label ?? 'Bangladesh'}`;
}

export const parseTech = (v: string): Technology | null => (Object.hasOwn(TECHNOLOGY_BY_KEY, v) ? (v as Technology) : null);
export const parsePlace = (v: string) => placeBySlug(v) ?? null;

/** Listings of a landing page; one API call per request however often it is asked. */
const load = cache((search: string, filtersJson: string) => searchListings(JSON.parse(filtersJson) as JobFilters));
export function landingListings(l: Landing) {
  const filters: JobFilters = { ...landingFilters(l), sort: 'newest', pageSize: 50 };
  return load(jobFiltersToSearch(filters), JSON.stringify(filters));
}

const isReal = (l: Listing) => !(l.type === 'job' ? l.job.isDemo : l.circular.isDemo);
export const isIndexable = (items: Listing[]) => items.filter(isReal).length >= MIN_JOBS;

export async function landingMetadata(l: Landing): Promise<Metadata> {
  const { items, total } = await landingListings(l);
  const title = landingTitle(l);
  const description = `${title}: ${total ? `এখন ${total}টি চাকরি খোলা আছে। ` : ''}বেতন, deadline আর যোগ্যতা দেখে সরাসরি apply করো — শুধু diploma engineer-দের জন্য।`;
  const url = landingPath(l);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, type: 'website', url, images: [DEFAULT_OG_IMAGE] },
    ...(isIndexable(items) ? {} : { robots: { index: false, follow: true } }),
  };
}

/** The landing page a plain /jobs?… search is about, or null when it has other filters too. */
function landingOf(f: JobFilters): Landing | null {
  const { page: _page, pageSize: _size, sort: _sort, technology, division, location, experience, ...rest } = f;
  if (Object.values(rest).some((v) => v !== undefined)) return null;
  if ((technology?.length ?? 0) > 1 || (division?.length ?? 0) > 1 || (division && location)) return null;
  if (experience) return experience === 'fresher' && !technology && !division && !location ? { fresher: true } : null;
  const place = division
    ? placeBySlug(division[0])
    : location
      ? PLACES.find((p) => p.label.toLowerCase() === location.toLowerCase())
      : undefined;
  if (location && !place) return null;
  if (!technology && !place) return null;
  return { technology: technology?.[0], place };
}

/** Canonical address of /jobs with these filters: its landing page when that one is indexed, else /jobs. */
export async function listCanonical(f: JobFilters): Promise<string> {
  const landing = landingOf(f);
  if (!landing) return '/jobs';
  const { items } = await landingListings(landing);
  return isIndexable(items) ? landingPath(landing) : '/jobs';
}
