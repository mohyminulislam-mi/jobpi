import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Banknote, Building2, Clock, MapPin, MessageCircle, Heart, Star, Users } from 'lucide-react';
import { CompanyActions, JobAlertCard } from '@/components/company/CompanyActions';
import { ReviewForm } from '@/components/company/ReviewForm';
import { Container } from '@/components/site/Container';
import { SafetyNote } from '@/components/site/SafetyNote';
import { VerifiedBadge } from '@/components/site/VerifiedBadge';
import { AdSlot, Badge, CompanyAvatar, EmptyState, UserAvatar, avatarColors } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { DIVISION_LABEL, technologyLabel } from '@/lib/constants';
import { getActiveAd, getCompanyPage } from '@/lib/db';
import { toAdView } from '@/lib/ads';
import { compactNumber, formatSalaryRange, timeAgo } from '@/lib/format';
import type { CompanyPage, CompanyReview } from '@/lib/types';

type Tab = 'overview' | 'jobs' | 'internships' | 'reviews' | 'posts';
const TABS: Tab[] = ['overview', 'jobs', 'internships', 'reviews', 'posts'];
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string }> };

export const dynamic = 'force-dynamic';

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const page = await getCompanyPage(params.slug, await getSessionToken());
  if (!page) return { title: 'Company not found' };
  const { company, jobs } = page;
  return {
    title: `${company.name} — Jobs & Reviews`,
    description: `${company.name} (${company.industry}, ${company.area}) — ${jobs.length}টি open job, diploma engineer-দের review ও company info।`,
    alternates: { canonical: `/company/${company.slug}` },
  };
}

/** "2h ago" style for the job rows. */
const shortAgo = (iso: string) =>
  timeAgo(iso)
    .replace(/ minutes? ago/, 'm ago')
    .replace(/ hours? ago/, 'h ago')
    .replace(/ days ago/, 'd ago');

function websiteHost(url: string) {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('inline-flex', className)} aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden className={cn('h-3.5 w-3.5', n <= Math.round(value) ? 'fill-amber-500 text-amber-500' : 'text-line')} />
      ))}
    </span>
  );
}

/** One "Open Positions" row: job (→ Job Details / apply) or internship (→ Internship list). */
function PositionRow({ page, item }: { page: CompanyPage; item: { kind: 'job' | 'internship'; id: string; title: string; area: string; pay: string; postedAt: string; href: string } }) {
  return (
    <li className="relative flex items-center gap-4 rounded-2xl border border-line bg-white px-5 py-[19px] shadow-card transition-colors hover:border-brand-300">
      <CompanyAvatar name={page.company.name} initials={page.company.initials} color={page.company.color} size="md" className="!text-base" />
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-semibold leading-[22px] text-ink">
          <Link href={item.href} className="after:absolute after:inset-0">
            {item.title}
          </Link>
        </h3>
        <p className="mt-0.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-[18px] text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden /> {item.area}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Banknote className="h-3.5 w-3.5 text-brand-600" aria-hidden /> {item.pay}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-brand-600" aria-hidden /> {shortAgo(item.postedAt)}
          </span>
        </p>
      </div>
      <span className="relative hidden h-9 items-center rounded-[10px] bg-brand-600 px-3.5 text-sm font-semibold text-white sm:flex" aria-hidden>
        Apply
      </span>
    </li>
  );
}

function ReviewItem({ r }: { r: CompanyReview }) {
  return (
    <li className="flex gap-3.5">
      <UserAvatar name={r.author.name} src={r.author.avatar} size="md" className="[&>span]:h-11 [&>span]:w-11" />
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-1.5">
          <span className="text-[15px] font-semibold text-ink">{r.author.name}</span>
          <Stars value={r.rating} />
          {r.mine && <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">তোমার review</span>}
        </p>
        <p className="text-[15px] leading-6 text-ink-soft">{r.text}</p>
        <p className="mt-0.5 text-xs text-ink-muted">{timeAgo(r.createdAt)}</p>
      </div>
    </li>
  );
}

/** Company Profile (README 3.9, design 21). Tabs live in the URL (?tab=jobs) so each view can be linked. */
export default async function CompanyProfilePage(props: Props) {
  const params = await props.params;
  const searchParams = await props.searchParams;
  const [page, adC01] = await Promise.all([getCompanyPage(params.slug, await getSessionToken()), getActiveAd('C-01')]);
  if (!page) notFound();
  const { company, jobs, internships, reviews, posts, stats, viewer } = page;
  const tab: Tab = TABS.includes(searchParams.tab as Tab) ? (searchParams.tab as Tab) : 'overview';
  const base = `/company/${company.slug}`;

  const positions = [
    ...jobs.map((j) => ({
      kind: 'job' as const,
      id: j.id,
      title: j.title,
      area: j.area || DIVISION_LABEL[j.division] || '',
      pay: formatSalaryRange(j.salaryMin, j.salaryMax).replace('BDT ', ''),
      postedAt: j.postedAt,
      href: `/jobs/${j.slug}`,
    })),
    ...internships.map((i) => ({
      kind: 'internship' as const,
      id: i.id,
      title: i.title,
      area: i.area || DIVISION_LABEL[i.division] || '',
      pay: i.stipend ? `Stipend ${compactNumber(i.stipend)}` : 'Unpaid',
      postedAt: i.postedAt,
      href: `/internship?q=${encodeURIComponent(company.name)}`,
    })),
  ];
  const openCount = positions.length;
  const host = websiteHost(company.website);
  const location = company.area || DIVISION_LABEL[company.division] || '';

  const info: [string, React.ReactNode][] = [
    ...(company.founded ? [['Founded', company.founded] as [string, React.ReactNode]] : []),
    ...(stats.offers ? [['Offers via jobpi', `${stats.offers}`] as [string, React.ReactNode]] : []),
    ...(company.avgResponseDays ? [['Avg. response', `${company.avgResponseDays} day${company.avgResponseDays === 1 ? '' : 's'}`] as [string, React.ReactNode]] : []),
    ...(host
      ? [[
          'Website',
          <a key="w" href={company.website} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-brand-600 hover:underline">
            {host}
          </a>,
        ] as [string, React.ReactNode]]
      : []),
    ...(stats.hiringFor.length ? [['Hiring for', technologyLabel(stats.hiringFor)] as [string, React.ReactNode]] : []),
    ['Followers', compactNumber(stats.followers)],
  ];

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'jobs', label: `Open Jobs (${jobs.length})` },
    { key: 'internships', label: `Internship (${internships.length})` },
    { key: 'reviews', label: `Reviews (${company.reviewCount})` },
    { key: 'posts', label: 'Posts' },
  ];

  const reviewBlock = (list: CompanyReview[], title: string) => (
    <section aria-labelledby="reviews" className="rounded-2xl border border-line bg-white p-5 shadow-card md:p-[30px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="reviews" className="text-lg font-bold text-ink">
          {title}
        </h2>
        {viewer.canReview && <ReviewForm companyId={company.id} initial={viewer.myReview} />}
      </div>
      {list.length ? (
        <ul className="mt-4 space-y-5">
          {list.map((r) => (
            <ReviewItem key={r.id} r={r} />
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-ink-muted">এখনো কোনো review নেই।{viewer.canReview ? ' প্রথম review তুমি লেখো!' : ''}</p>
      )}
    </section>
  );

  const positionList = (list: typeof positions) =>
    list.length ? (
      <ul className="space-y-[13px]">
        {list.map((p) => (
          <PositionRow key={`${p.kind}-${p.id}`} page={page} item={p} />
        ))}
      </ul>
    ) : (
      <EmptyState title="এখন কোনো open position নেই" description="“Get job alerts” চালু রাখো — নতুন job আসলেই জানাবো।" />
    );

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: company.name,
    url: company.website || undefined,
    foundingDate: company.founded ? String(company.founded) : undefined,
    address: { '@type': 'PostalAddress', addressLocality: location, addressCountry: 'BD' },
    ...(company.reviewCount
      ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: company.rating, reviewCount: company.reviewCount, bestRating: 5 } }
      : {}),
  };

  return (
    <div className="flex-1 bg-page">
      {!company.isDemo && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />}
      <Container className="pb-24">
        {/* Cover */}
        <div
          aria-hidden
          className="h-40 rounded-b-3xl bg-[repeating-linear-gradient(45deg,rgba(255,255,255,.05)_0_2px,transparent_2px_28px),linear-gradient(120deg,#0A5A3F_0%,#00A86B_55%,#13A59A_100%)] md:h-[221px]"
        />

        <header className="flex flex-col gap-4 px-2 md:px-[30px] lg:flex-row lg:items-end lg:gap-[26px]">
          <div className="-mt-14 w-fit shrink-0 rounded-3xl border-[5px] border-white bg-white shadow-soft md:-mt-[60px]">
            <span
              className={cn(
                'flex h-24 w-24 items-center justify-center rounded-[19px] text-4xl font-extrabold text-white md:h-[130px] md:w-[130px] md:text-5xl',
                avatarColors[company.color] ?? avatarColors.green,
              )}
            >
              {company.initials || company.name.slice(0, 2).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0 flex-1 lg:pb-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.03em] text-ink md:text-[33px] md:leading-10">{company.name}</h1>
              {company.status === 'verified' && (
                <VerifiedBadge label="Verified" />
              )}
              {company.plan !== 'free' && (
                <Badge variant="featured" className="capitalize">{company.plan}</Badge>
              )}
            </div>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-muted">
              {company.industry && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 self-start text-brand-600" aria-hidden /> {company.industry}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-brand-600" aria-hidden /> {location}
              </span>
              {company.size && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-brand-600" aria-hidden /> {company.size}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Star className="h-4 w-4 text-brand-600" aria-hidden />
                {company.reviewCount ? `${company.rating.toFixed(1)} (${company.reviewCount} review${company.reviewCount === 1 ? '' : 's'})` : 'No reviews yet'}
              </span>
            </p>
          </div>
          <div className="lg:pb-2.5">
            <CompanyActions
              companyId={company.id}
              loggedIn={viewer.loggedIn}
              following={viewer.following}
              canFollow={viewer.canFollow}
              canMessage={viewer.canMessage}
              isStaff={viewer.isStaff}
            />
          </div>
        </header>

        <nav aria-label="Company sections" className="mt-6 flex gap-1 overflow-x-auto border-b border-line scrollbar-hide">
          {tabs.map((t) => (
            <Link
              key={t.key}
              href={t.key === 'overview' ? base : `${base}?tab=${t.key}`}
              scroll={false}
              aria-current={tab === t.key ? 'page' : undefined}
              className={cn(
                '-mb-px shrink-0 border-b-[3px] px-[18px] py-3.5 text-base font-semibold transition-colors',
                tab === t.key ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-muted hover:text-ink',
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-5">
            {tab === 'overview' && (
              <>
                <section aria-labelledby="about" className="rounded-2xl border border-line bg-white p-5 shadow-card md:p-[30px]">
                  <h2 id="about" className="text-lg font-bold text-ink">
                    About the company
                  </h2>
                  <p className="mt-2 whitespace-pre-line text-[15px] leading-[27px] text-ink-soft">{company.about || 'Company এখনো details দেয়নি।'}</p>
                  <div className="mt-[18px] grid grid-cols-3 gap-2.5">
                    {company.photos.length
                      ? company.photos.slice(0, 3).map((src) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={src} src={src} alt={`${company.name} office`} loading="lazy" className="h-20 w-full rounded-[14px] object-cover sm:h-[120px]" />
                        ))
                      : ['bg-[linear-gradient(135deg,#00A86B,#0D9488)]', 'bg-[repeating-linear-gradient(45deg,#BDF3DB_0_10px,#D0F9E5_10px_20px)]', 'bg-forest'].map((c) => (
                          <div key={c} aria-hidden className={cn('h-20 rounded-[14px] sm:h-[120px]', c)} />
                        ))}
                  </div>
                </section>

                <section aria-labelledby="positions">
                  <div className="mb-3 mt-2 flex items-center justify-between">
                    <h2 id="positions" className="text-lg font-bold text-ink">
                      Open Positions
                    </h2>
                    {openCount > 0 && (
                      <Link href={`${base}?tab=jobs`} scroll={false} className="inline-flex items-center gap-1 text-[15px] font-semibold text-brand-600 hover:underline">
                        View all <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                    )}
                  </div>
                  {positionList(positions.slice(0, 4))}
                </section>

                {reviewBlock(reviews.slice(0, 2), 'What employees say')}
              </>
            )}

            {tab === 'jobs' && (
              <section aria-label="Open jobs">{positionList(positions.filter((p) => p.kind === 'job'))}</section>
            )}
            {tab === 'internships' && (
              <section aria-label="Internships">{positionList(positions.filter((p) => p.kind === 'internship'))}</section>
            )}
            {tab === 'reviews' && reviewBlock(reviews, `Reviews (${company.reviewCount})`)}
            {tab === 'posts' && (
              <section aria-label="Company posts" className="flex flex-col gap-4">
                {posts.length ? (
                  posts.map((p) => (
                    <article key={p.id} className="relative rounded-2xl border border-line bg-white p-6 shadow-card hover:border-brand-300">
                      <p className="text-xs text-ink-muted">{timeAgo(p.createdAt)}</p>
                      <p className="mt-2 whitespace-pre-line text-ink">
                        <Link href={`/feed?post=${p.id}`} className="after:absolute after:inset-0">
                          {p.content}
                        </Link>
                      </p>
                      <p className="mt-3 flex gap-5 text-sm text-ink-muted">
                        <span className="inline-flex items-center gap-1.5">
                          <Heart className="h-4 w-4" aria-hidden /> {p.reactions}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MessageCircle className="h-4 w-4" aria-hidden /> {p.comments}
                        </span>
                      </p>
                    </article>
                  ))
                ) : (
                  <EmptyState title="এখনো কোনো post নেই" description="Company Social Feed-এ post করলে এখানে দেখাবে।" />
                )}
              </section>
            )}
          </div>

          <aside className="flex flex-col gap-5">
            <section aria-labelledby="info" className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <h2 id="info" className="text-base font-bold text-ink">
                Company Info
              </h2>
              <dl className="divide-y divide-dashed divide-line text-sm">
                {info.map(([k, v]) => (
                  <div key={k} className="flex min-h-10 items-center justify-between gap-4 py-2">
                    <dt className="text-ink-muted">{k}</dt>
                    <dd className="text-right font-semibold text-ink">{v}</dd>
                  </div>
                ))}
              </dl>
            </section>
            {!viewer.isStaff && (
              <JobAlertCard companyId={company.id} loggedIn={viewer.loggedIn} following={viewer.following} canFollow={viewer.canFollow} openJobs={openCount} />
            )}
            <AdSlot slotId="C-01" sizeLabel="300×250" layout="sidebar" ad={toAdView(adC01)} />
          </aside>
        </div>
      </Container>
    </div>
  );
}
