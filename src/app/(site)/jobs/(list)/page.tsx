import type { Metadata } from 'next';
import { DEFAULT_OG_IMAGE } from '@/lib/site';
import { Fragment } from 'react';
import { SearchX } from 'lucide-react';
import { JobListCard } from '@/components/jobs/JobListCard';
import { Filters } from '@/components/jobs/find/Filters';
import { FilterNavProvider, PendingArea } from '@/components/jobs/find/FilterNav';
import { ActiveFilters, SortSelect } from '@/components/jobs/find/ResultsBar';
import { JobAlertCard, ProfileStrengthCard, UpcomingDeadlines } from '@/components/jobs/find/Sidebar';
import { Container } from '@/components/site/Container';
import { listCanonical } from '@/components/jobs/landing/shared';
import { AdSlot, Button, EmptyState, Pagination, SearchBar } from '@/components/ui';
import { TECHNOLOGIES } from '@/lib/constants';
import { getActiveAd, jobFacets, listSavedIds, searchListings, upcomingDeadlines } from '@/lib/db';
import { pageAds } from '@/lib/ads';
import { formatCount } from '@/lib/format';
import { filterSummary, filterTitle, jobFiltersToSearch, parseJobFilters } from '@/lib/jobQuery';
import { getViewer } from '@/lib/session';

const PAGE_SIZE = 10;
/** J-01 in-feed ad after every Nth listing (README §7). */
const AD_EVERY = 5;

type SearchParams = Record<string, string | string[] | undefined>;

const readFilters = (searchParams: SearchParams) =>
  parseJobFilters(
    new URLSearchParams(Object.entries(searchParams).flatMap(([k, v]) => (v == null ? [] : [[k, Array.isArray(v) ? v[0] : v]]))),
  );

/** The search says what it is in the title; every filter mix points Google at one address. */
export async function generateMetadata(props: { searchParams: Promise<SearchParams> }): Promise<Metadata> {
  const filters = readFilters(await props.searchParams);
  const title = filterTitle(filters) || 'Find Diploma Jobs in Bangladesh';
  const description = 'Civil, Electrical, Mechanical, Computer diploma engineer job, govt circular ও industrial attachment — technology, division ও CGPA দিয়ে খোঁজো।';
  const canonical = await listCanonical(filters);
  return { title, description, alternates: { canonical }, openGraph: { title, description, type: 'website', url: canonical, images: [DEFAULT_OG_IMAGE] } };
}

/** Find Jobs (design 02). All filter state is in the URL, e.g. /jobs?tech=civil&div=dhaka&exp=fresher&page=2. */
export default async function FindJobsPage(props: { searchParams: Promise<SearchParams> }) {
  const searchParams = await props.searchParams;
  const now = new Date();
  const filters = { ...readFilters(searchParams), pageSize: PAGE_SIZE };

  const viewer = await getViewer();
  const profile = viewer?.profile ?? null;
  const dob = viewer?.user.dob ?? null;
  const sort = filters.sort ?? (profile ? 'match' : 'newest');
  const adCtx = { technology: filters.technology?.[0] ?? profile?.technology, division: filters.division?.[0] ?? viewer?.user.division ?? undefined };

  const [results, facets, savedIds, deadlines, adJ01, adJ02] = await Promise.all([
    searchListings({ ...filters, sort }, profile && { ...profile, dob }),
    jobFacets(filters),
    listSavedIds(),
    upcomingDeadlines(3),
    getActiveAd('J-01', adCtx),
    getActiveAd('J-02', adCtx),
  ]);
  const [adJ01View, adJ02View] = pageAds(adJ01, adJ02);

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
          <div className="mt-6 grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_300px]">
            <div className="lg:row-span-2 xl:row-span-1">
              <Filters
                facets={facets}
                total={results.total}
                eligible={profile && { technology: profile.technology, cgpa: profile.cgpa || undefined, passingYear: profile.passingYear || undefined }}
              />
            </div>

            <section aria-label="Results" className="min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold leading-[30px] tracking-[-0.025em] text-ink">
                    Showing {formatCount(results.total)} Diploma {results.total === 1 ? 'Job' : 'Jobs'}
                  </h1>
                  {summary && <p className="text-[15px] text-ink-muted">{summary}</p>}
                </div>
                <SortSelect canMatch={!!profile} current={sort} />
              </div>

              <div className="mt-3 empty:hidden">
                <ActiveFilters />
              </div>

              <PendingArea className="mt-4">
                {results.items.length === 0 ? (
                  <>
                    <EmptyState
                      icon={SearchX}
                      title="কোনো job পাওয়া যায়নি"
                      description="Filter কমিয়ে দেখো, অথবা Job Alert চালু করো — নতুন job আসলেই জানাবো।"
                      action={
                        <Button href="/jobs" variant="outline">
                          সব filter মুছে ফেলো
                        </Button>
                      }
                    />
                    {results.nearby.length > 0 && (
                      <section aria-labelledby="nearby" className="mt-8">
                        <h2 id="nearby" className="mb-4 text-xl font-bold text-ink">
                          কাছাকাছি job
                        </h2>
                        <ol className="flex flex-col gap-5">
                          {results.nearby.map((l) => (
                            <li key={l.id}>
                              <JobListCard listing={l} saved={saved.has(l.id)} loggedIn={!!viewer} now={now} loginHref={loginHref} />
                            </li>
                          ))}
                        </ol>
                      </section>
                    )}
                  </>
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
                        {adJ01View && (i + 1) % AD_EVERY === 0 && i < results.items.length - 1 && (
                          <li>
                            <AdSlot slotId="J-01" sizeLabel="In-feed" layout="banner" ad={adJ01View} />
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
              <AdSlot slotId="J-02" sizeLabel="300×250" layout="sidebar" ad={adJ02View} house />
              <JobAlertCard filters={filters} loggedIn={!!viewer} loginHref={loginHref} />
            </aside>
          </div>
        </FilterNavProvider>
      </Container>
    </div>
  );
}
