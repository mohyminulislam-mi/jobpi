import type { Metadata } from 'next';
import Link from 'next/link';
import { X } from 'lucide-react';
import { FeedStream } from '@/components/feed/FeedStream';
import {
  ExamCalendarCard,
  FeedJoinCard,
  FeedNav,
  FeedProfileCard,
  TrendingCard,
  feedHref,
  feedNavItems,
  shortInstitute,
} from '@/components/feed/FeedRails';
import { FollowSuggestions } from '@/components/feed/FollowSuggestions';
import { Container } from '@/components/site/Container';
import { AdSlot, Button, EmptyState } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { TECHNOLOGIES, TECHNOLOGY_BY_KEY } from '@/lib/constants';
import { cn } from '@/lib/cn';
import {
  examTracker,
  getActiveAd,
  getCompany,
  getFeedPost,
  getFeedSidebar,
  listEmployerJobs,
  listFeed,
  trendingHashtags,
} from '@/lib/db';
import { pageAds } from '@/lib/ads';
import { getViewer } from '@/lib/session';
import type { FeedView, Technology } from '@/lib/types';

export const dynamic = 'force-dynamic';

const VIEWS: FeedView[] = ['all', 'network', 'tech', 'exam', 'tips', 'site', 'poly', 'qa', 'saved', 'mine'];
const LOGIN_VIEWS: FeedView[] = ['network', 'saved', 'mine'];

type Search = { view?: string; tag?: string; tech?: string; post?: string };

const one = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

export async function generateMetadata(props: { searchParams: Promise<Search> }): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const tag = one(searchParams.tag)?.replace(/^#/, '');
  return {
    title: tag ? `#${tag} — Social Feed` : 'Social Feed — Diploma Engineers Community',
    description: 'Diploma engineer-দের community: SAE exam note, job tip, site life, poll আর প্রশ্ন-উত্তর।',
    // One canonical feed page; filtered views are not separate pages for search engines.
    alternates: { canonical: '/feed' },
    robots: searchParams.view || searchParams.tag || searchParams.post ? { index: false } : undefined,
  };
}

/** Social Feed (README 4.6, design 04). `?view=` tab, `?tag=` hashtag, `?post=<id>` share link. */
export default async function FeedPage(props: { searchParams: Promise<Search> }) {
  const searchParams = await props.searchParams;
  const viewer = await getViewer();
  const token = await getSessionToken();
  const user = viewer?.user ?? null;
  const siteUser = user?.role === 'student' || user?.role === 'employer';

  let view: FeedView = VIEWS.includes(searchParams.view as FeedView) ? (searchParams.view as FeedView) : 'all';
  if (!user && LOGIN_VIEWS.includes(view)) view = 'all';
  const tag = one(searchParams.tag)?.replace(/^#/, '').slice(0, 40);
  const techParam = one(searchParams.tech);
  const tech = TECHNOLOGIES.some((t) => t.key === techParam) ? (techParam as Technology) : undefined;
  const postId = one(searchParams.post);

  const profile = viewer?.profile ?? null;
  const adCtx = { technology: profile?.technology, division: user?.division ?? undefined };
  const query = { view, ...(tag ? { tag } : {}), ...(tech ? { tech } : {}) };

  const [page, trending, exams, sidebar, focusPost, company, employerJobs, adF01, adF02] = await Promise.all([
    listFeed(token ?? null, query).catch((e) => {
      console.error('listFeed failed:', (e as Error).message);
      return null;
    }),
    trendingHashtags().catch(() => []),
    examTracker(3).catch(() => []),
    siteUser && token ? getFeedSidebar(token).catch(() => null) : null,
    postId ? getFeedPost(token ?? null, postId).catch(() => null) : null,
    user?.role === 'employer' && user.companyId ? getCompany(user.companyId).catch(() => null) : null,
    user?.role === 'employer' && token ? listEmployerJobs(token).catch(() => []) : [],
    getActiveAd('F-01', adCtx),
    getActiveAd('F-02', adCtx),
  ]);
  const [adF01View, adF02View] = pageAds(adF01, adF02);

  const technology = page?.context.technology ?? null;
  const institute = page?.context.institute ?? null;
  const navItems = feedNavItems({ loggedIn: Boolean(user), technology: profile?.technology ?? null, institute: profile?.institute ?? null });

  // Top tabs (design 04); on smaller screens the left nav's extra entries join the row.
  const tabs: { view: FeedView; label: string; wide?: boolean }[] = [
    { view: 'all', label: 'For You' },
    ...(technology && !tech ? [{ view: 'tech' as const, label: TECHNOLOGY_BY_KEY[technology].label }] : []),
    { view: 'exam', label: 'Exam Prep' },
    { view: 'tips', label: 'Job Tips' },
    { view: 'site', label: 'Site Life' },
    ...(institute ? [{ view: 'poly' as const, label: 'My Polytechnic' }] : []),
    ...navItems
      .filter((n) => ['network', 'qa', 'saved', 'mine'].includes(n.view))
      .map((n) => ({ view: n.view, label: n.label, wide: true })),
  ];
  const activeTab = tag || postId ? null : view;

  // Under the composer (design 04): tabs, then what the list is filtered by.
  const listHeader = (
    <>
      <nav aria-label="Feed tabs" className="-mx-4 overflow-x-auto px-4 scrollbar-hide sm:mx-0 sm:px-0">
        <ul className="flex gap-2">
          {tabs.map((t) => (
            <li key={t.view} className={cn(t.wide && 'xl:hidden')}>
              <Link
                href={feedHref(t.view)}
                aria-current={activeTab === t.view ? 'page' : undefined}
                className={cn(
                  'inline-flex h-[38px] items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors',
                  activeTab === t.view ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink-soft hover:bg-brand-50',
                )}
              >
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {(tag || tech) && (
        <div className="flex items-center justify-between rounded-2xl bg-brand-100 px-5 py-3">
          <p className="font-semibold text-ink">
            {tag ? (
              <>
                Posts with <span className="text-brand-700">#{tag}</span>
              </>
            ) : (
              <>{TECHNOLOGY_BY_KEY[tech!].label} posts</>
            )}
          </p>
          <Link href="/feed" className="inline-flex items-center gap-1 text-sm font-semibold text-ink-muted hover:text-ink">
            <X className="h-4 w-4" aria-hidden /> Clear
          </Link>
        </div>
      )}
      {view === 'poly' && institute && !tag && (
        <p className="text-sm text-ink-muted">{shortInstitute(institute)}-এর student ও alumni-দের post।</p>
      )}
      {postId && !focusPost && (
        <p role="status" className="rounded-2xl border border-line bg-white px-5 py-3 text-sm text-ink-muted">
          এই post-টি আর নেই — হয়তো মুছে ফেলা হয়েছে।
        </p>
      )}
    </>
  );

  const empty = emptyFor(view, { loggedIn: Boolean(user), hasProfile: Boolean(profile), tag });
  const shareable = (employerJobs ?? []).filter((j) => j.status === 'active').map((j) => ({ id: j.id, title: j.title }));

  return (
    <div className="flex-1 bg-page py-6 lg:py-8">
      <Container className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[290px_minmax(0,1fr)_320px]">
        {/* Left rail */}
        <aside className="hidden space-y-5 xl:block" aria-label="Your profile">
          {user ? (
            <FeedProfileCard user={user} profile={profile} company={company} stats={sidebar?.stats ?? null} />
          ) : (
            <FeedJoinCard />
          )}
          <FeedNav items={navItems} active={activeTab} />
        </aside>

        {/* Feed */}
        <section aria-label="Posts" className="min-w-0 space-y-5">
          {page ? (
            <FeedStream
              key={`${view}|${tag ?? ''}|${tech ?? ''}|${postId ?? ''}`}
              initial={page}
              query={query}
              viewer={{ loggedIn: Boolean(user), canWrite: siteUser, name: user?.name ?? '', avatar: user?.avatar ?? null }}
              focusPost={focusPost}
              jobs={shareable}
              ad={adF01View}
              empty={empty}
              header={listHeader}
              showComposer={!tag && ['all', 'network', 'mine', 'exam', 'tips', 'qa', 'site', 'tech', 'poly'].includes(view)}
            />
          ) : (
            <>
              {listHeader}
              <EmptyState title="Feed load করা গেল না" description="Server-এ সমস্যা। একটু পরে আবার চেষ্টা করো।" />
            </>
          )}
        </section>

        {/* Right rail */}
        <aside className="space-y-5" aria-label="Trending and suggestions">
          <TrendingCard tags={trending} active={tag} />
          <ExamCalendarCard items={exams} />
          {sidebar && <FollowSuggestions items={sidebar.suggestions} />}
          <AdSlot slotId="F-02" sizeLabel="300×250" layout="sidebar" ad={adF02View} />
        </aside>
      </Container>
    </div>
  );
}

function emptyFor(view: FeedView, ctx: { loggedIn: boolean; hasProfile: boolean; tag?: string }) {
  if (ctx.tag) return { title: `#${ctx.tag} দিয়ে কোনো post নেই`, description: 'প্রথম post-টা তুমি করো — hashtag লিখে দাও।' };
  switch (view) {
    case 'network':
      return {
        title: 'Network-এ এখনো কোনো post নেই',
        description: '"Add to your feed" থেকে diploma engineer আর company follow করো — তাদের post এখানে আসবে।',
      };
    case 'saved':
      return { title: 'কোনো post save করা নেই', description: 'Post-এর নিচে Save চাপলে এখানে থাকবে।' };
    case 'mine':
      return { title: 'তুমি এখনো post করোনি', description: 'উপরে লিখে প্রথম post করো।' };
    case 'tech':
    case 'poly':
      return ctx.hasProfile || !ctx.loggedIn
        ? { title: 'এখানে এখনো কোনো post নেই', description: 'প্রথম post-টা তুমি করো।' }
        : {
            title: 'Diploma details দাও',
            description: 'Technology আর polytechnic দিলে তোমার group-এর post দেখাবো।',
            action: (
              <Button href="/onboarding?step=diploma&next=/feed" size="md">
                Profile setup
              </Button>
            ),
          };
    default:
      return { title: 'এখানে এখনো কোনো post নেই', description: 'প্রথম post-টা তুমি করো।' };
  }
}
