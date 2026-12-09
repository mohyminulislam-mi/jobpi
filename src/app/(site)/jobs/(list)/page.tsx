import type { Metadata } from 'next';
import { Fragment } from 'react';
import { SearchX } from 'lucide-react';
import { JobListCard } from '@/components/jobs/JobListCard';
import { Filters } from '@/components/jobs/find/Filters';
import { FilterNavProvider, PendingArea } from '@/components/jobs/find/FilterNav';
import { ActiveFilters, SortSelect } from '@/components/jobs/find/ResultsBar';
import { JobAlertCard, ProfileStrengthCard, UpcomingDeadlines } from '@/components/jobs/find/Sidebar';
import { Container } from '@/components/site/Container';
import { AdSlot, Button, EmptyState, Pagination, SearchBar, type Ad as AdView } from '@/components/ui';
import { TECHNOLOGIES } from '@/lib/constants';
import { getActiveAd, jobFacets, listSavedIds, searchListings, upcomingDeadlines } from '@/lib/db';
import { formatCount } from '@/lib/format';
import { filterSummary, jobFiltersToSearch, parseJobFilters } from '@/lib/jobQuery';
import { getViewer } from '@/lib/session';
import type { Ad } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Find Diploma Jobs in Bangladesh | jobpi',
  description: 'Civil, Electrical, Mechanical, Computer diploma engineer job, govt circular ও industrial attachment — technology, division ও CGPA দিয়ে খোঁজো।',
};

const PAGE_SIZE = 10;
/** J-01 in-feed ad after every Nth listing (README §7). */
const AD_EVERY = 5;

const toAdView = (ad: Ad | null): AdView | null =>
  ad && { advertiser: ad.advertiser, initials: ad.advertiserInitials, title: ad.title, subtitle: ad.subtitle, cta: ad.cta, href: ad.url };

type SearchParams = Record<string, string | string[] | undefined>;

/** Find Jobs (design 02). All filter state is in the URL, e.g. /jobs?tech=civil&div=dhaka&exp=fresher&page=2. */
export default async function FindJobsPage({ searchParams }: { searchParams: SearchParams }) {
  const now = new Date();
  const sp = new URLSearchParams(
    Object.entries(searchParams).flatMap(([k, v]) => (v == null ? [] : [[k, Array.isArray(v) ? v[0] : v]])),
  );
  const filters = { ...parseJobFilters(sp), pageSize: PAGE_SIZE };

  const viewer = await getViewer();
  const profile = viewer?.profile ?? null;
  const dob = viewer?.user.dob ?? null;
  const sort = filters.sort ?? (profile ? 'match' : 'newest');
  const adCtx = { technology: filters.technology?.[0] ?? profile?.technology, division: filters.division?.[0] ?? viewer?.user.division ?? undefined };

  const [results, facets, savedIds, deadlines, adJ01, adJ02] = await Promise.all([
    searchListings({ ...filters, sort }, profile && { ...profile, dob }),
    jobFacets(filters),
    viewer ? listSavedIds(viewer.user.id) : Promise.resolve([] as string[]),
    upcomingDeadlines(3),
    getActiveAd('J-01', adCtx),
    getActiveAd('J-02', adCtx),
  ]);

  const here = `/jobs${jobFiltersToSearch(filters)}`;
  const loginHref = `/login?next=${encodeURIComponent(here)}`;
  const saved = new Set(savedIds);
  const summary = filterSummary(filters);
  const singleTech = filters.technology?.length === 1 ? filters.technology[0] : undefined;
  // Keep the sidebar filters when the top search bar is submitted.
  const keep = { ...filters, q: undefined, location: undefined, technology: singleTech ? undefined : filters.technology, page: undefined, pageSize: undefined };

  return (
    <div className="bg-page pb-20 pt-6 sm:pt-8">
      <Container>
        <SearchBar
          action="/jobs"
          keywordPlaceholder="Site supervisor, SAE, technician..."
          technologyOptions={TECHNOLOGIES.map((t) => ({ value: t.key, label: t.label }))}
          defaults={{ q: filters.q, tech: singleTech, location: filters.location }}
          hidden={Object.fromEntries(new URLSearchParams(jobFiltersToSearch(keep).slice(1)))}
        />

        <FilterNavProvider basePath="/jobs" filters={filters}>
          <div className="mt-6 grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)_300px]">
            <div className="lg:row-span-2 xl:row-span-1">
              <Filters facets={facets} total={results.total} />
            </div>

            <section aria-label="Results" className="min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                    Showing {formatCount(results.total)} Diploma {results.total === 1 ? 'Job' : 'Jobs'}
                  </h1>
                  {summary && <p className="mt-1 text-sm text-ink-muted">{summary}</p>}
                </div>
                <SortSelect canMatch={!!profile} current={sort} />
              </div>

              <div className="mt-4">
                <ActiveFilters />
              </div>

              <PendingArea className="mt-5">
                {results.items.length === 0 ? (
                  <EmptyState
                    icon={SearchX}
                    title="Kono job pawa jay nai"
                    description="Filter kom kore dekho, ba Job Alert chalu koro — notun job ashlei janabo."
                    action={
                      <Button href="/jobs" variant="outline">
                        Sob filter muche felo
                      </Button>
                    }
                  />
                ) : (
                  <ol className="flex flex-col gap-5">
                    {results.items.map((l, i) => (
                      <Fragment key={l.id}>
                        <li>
                          <JobListCard
                            listing={l}
                            saved={saved.has(l.id)}
                            loggedIn={!!viewer}
                            now={now}
                            loginHref={loginHref}
                            highlight={sort === 'match' && results.page === 1 && i === 0 && (l.match?.score ?? 0) >= 80}
                          />
                        </li>
                        {adJ01 && (i + 1) % AD_EVERY === 0 && i < results.items.length - 1 && (
                          <li>
                            <AdSlot slotId="J-01" sizeLabel="In-feed" layout="banner" ad={toAdView(adJ01)} />
                          </li>
                        )}
                      </Fragment>
                    ))}
                  </ol>
                )}

                <Pagination
                  className="mt-10"
                  page={results.page}
                  totalPages={results.pageCount}
                  hrefFor={(p) => `/jobs${jobFiltersToSearch({ ...filters, pageSize: undefined, page: p })}`}
                />
              </PendingArea>
            </section>

            <aside className="flex flex-col gap-5 lg:col-start-2 xl:col-start-auto">
              <ProfileStrengthCard viewer={viewer} loginHref={loginHref} />
              <UpcomingDeadlines events={deadlines} now={now} />
              <AdSlot slotId="J-02" sizeLabel="300×250" layout="sidebar" ad={toAdView(adJ02)} />
              <JobAlertCard filters={filters} loggedIn={!!viewer} loginHref={loginHref} />
            </aside>
          </div>
        </FilterNavProvider>
      </Container>
    </div>
  );
}
