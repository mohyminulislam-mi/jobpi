import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Banknote, BadgeCheck, Building2, Clock, MapPin, MessageCircle, Heart, Star, Users } from 'lucide-react';
import { CompanyActions, JobAlertCard } from '@/components/company/CompanyActions';
import { ReviewForm } from '@/components/company/ReviewForm';
import { Container } from '@/components/site/Container';
import { AdSlot, CompanyAvatar, EmptyState, UserAvatar, avatarColors } from '@/components/ui';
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
  const page = await getCompanyPage(params.slug, (await getSessionToken()));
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
        <Star key={n} aria-hidden className={cn('h-4 w-4', n <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-line')} />
      ))}
    </span>
  );
}

/** One "Open Positions" row: job (→ Job Details / apply) or internship (→ Internship list). */
function PositionRow({ page, item }: { page: CompanyPage; item: { kind: 'job' | 'internship'; id: string; title: string; area: string; pay: string; postedAt: string; href: string } }) {
  return (
    <li className="relative flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-card transition-colors hover:border-brand-300">
      <CompanyAvatar name={page.company.name} initials={page.company.initials} color={page.company.color} size="lg" />
      <div className="min-w-0 flex-1">
        <h3 className="text-lg font-bold text-forest">
          <Link href={item.href} className="after:absolute after:inset-0">
            {item.title}
          </Link>
        </h3>
        <p className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-brand-600" aria-hidden /> {item.area}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Banknote className="h-4 w-4 text-brand-600" aria-hidden /> {item.pay}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-brand-600" aria-hidden /> {shortAgo(item.postedAt)}
          </span>
        </p>
      </div>
      <span className="relative hidden rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white sm:block" aria-hidden>
        Apply
      </span>
    </li>
  );
}

function ReviewItem({ r }: { r: CompanyReview }) {
  return (
    <li className="flex gap-4">
      <UserAvatar name={r.author.name} src={r.author.avatar} size="lg" />
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-forest">{r.author.name}</span>
          <Stars value={r.rating} />
          {r.mine && <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">Tomar review</span>}
        </p>
        <p className="mt-1 text-ink">{r.text}</p>
        <p className="mt-1 text-xs text-ink-muted">{timeAgo(r.createdAt)}</p>
      </div>
    </li>
  );
}

/** Company Profile (README 3.9, design 21). Tabs live in the URL (?tab=jobs) so each view can be linked. */
export default async function CompanyProfilePage(props: Props) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const [page, adC01] = await Promise.all([getCompanyPage(params.slug, (await getSessionToken())), getActiveAd('C-01')]);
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
          <a key="w" href={company.website} target="_blank" rel="noopener noreferrer nofollow" className="font-bold text-brand-700 hover:underline">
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
    <section aria-labelledby="reviews" className="rounded-3xl border border-line bg-white p-6 shadow-card md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="reviews" className="text-xl font-bold text-forest">
          {title}
        </h2>
        {viewer.canReview && <ReviewForm companyId={company.id} initial={viewer.myReview} />}
      </div>
      {list.length ? (
        <ul className="mt-6 space-y-6">
          {list.map((r) => (
            <ReviewItem key={r.id} r={r} />
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-ink-muted">Ekhono kono review nei.{viewer.canReview ? ' Prothom review tumi likho!' : ''}</p>
      )}
    </section>
  );

  const positionList = (list: typeof positions) =>
    list.length ? (
      <ul className="space-y-4">
        {list.map((p) => (
          <PositionRow key={`${p.kind}-${p.id}`} page={page} item={p} />
        ))}
      </ul>
    ) : (
      <EmptyState title="Ekhon kono open position nei" description="“Get job alerts” chalu rakho — notun job ashlei janabo." />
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Container className="pb-24">
        {/* Cover */}
        <div
          aria-hidden
          className="h-44 rounded-b-3xl bg-[repeating-linear-gradient(135deg,rgba(255,255,255,.05)_0_2px,transparent_2px_28px),linear-gradient(120deg,#0A5A3F_0%,#00A86B_55%,#13A59A_100%)] md:h-72"
        />

        <header className="flex flex-col gap-5 px-2 md:flex-row md:items-end md:gap-8 md:px-8">
          <div className="-mt-14 shrink-0 rounded-3xl border-4 border-white bg-white shadow-soft md:-mt-20">
            <span
              className={cn(
                'flex h-24 w-24 items-center justify-center rounded-[20px] text-4xl font-extrabold text-white md:h-32 md:w-32 md:text-5xl',
                avatarColors[company.color] ?? avatarColors.green,
              )}
            >
              {company.initials || company.name.slice(0, 2).toUpperCase()}
            </span>
          </div>
          <div className="min-w-0 flex-1 md:pb-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-forest md:text-4xl">{company.name}</h1>
              {company.status === 'verified' && (
                <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 px-2.5 py-1 text-sm font-semibold text-brand-700">
                  <BadgeCheck className="h-4 w-4" aria-hidden /> Verified
                </span>
              )}
              {company.plan !== 'free' && (
                <span className="rounded-md bg-lime px-2.5 py-1 text-sm font-bold capitalize text-forest">{company.plan}</span>
              )}
            </div>
            <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-ink-muted">
              {company.industry && (
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-brand-600" aria-hidden /> {company.industry}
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
          <div className="md:pb-2">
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

        <nav aria-label="Company sections" className="mt-8 flex gap-2 overflow-x-auto border-b border-line scrollbar-hide">
          {tabs.map((t) => (
            <Link
              key={t.key}
              href={t.key === 'overview' ? base : `${base}?tab=${t.key}`}
              scroll={false}
              aria-current={tab === t.key ? 'page' : undefined}
              className={cn(
                '-mb-px shrink-0 border-b-2 px-5 py-4 text-lg font-semibold transition-colors',
                tab === t.key ? 'border-brand-600 text-brand-700' : 'border-transparent text-ink-muted hover:text-ink',
              )}
            >
              {t.label}
            </Link>
          ))}
        </nav>

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_340px]">
          <div className="flex min-w-0 flex-col gap-8">
            {tab === 'overview' && (
              <>
                <section aria-labelledby="about" className="rounded-3xl border border-line bg-white p-6 shadow-card md:p-8">
                  <h2 id="about" className="text-xl font-bold text-forest">
                    About the company
                  </h2>
                  <p className="mt-3 whitespace-pre-line text-lg leading-relaxed text-ink">{company.about || 'Company ekhono details deyni.'}</p>
                  <div className="mt-6 grid grid-cols-3 gap-3">
                    {company.photos.length
                      ? company.photos.slice(0, 3).map((src) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={src} src={src} alt={`${company.name} office`} loading="lazy" className="aspect-[2.3/1] w-full rounded-2xl object-cover" />
                        ))
                      : ['bg-[linear-gradient(135deg,#0F9F7A,#109A8C)]', 'bg-[repeating-linear-gradient(135deg,#C9F5E2_0_14px,#DDFBEF_14px_28px)]', 'bg-forest'].map((c) => (
                          <div key={c} aria-hidden className={cn('aspect-[2.3/1] rounded-2xl', c)} />
                        ))}
                  </div>
                </section>

                <section aria-labelledby="positions">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 id="positions" className="text-xl font-bold text-forest">
                      Open Positions
                    </h2>
                    {openCount > 4 && (
                      <Link href={`${base}?tab=jobs`} scroll={false} className="inline-flex items-center gap-1 font-bold text-brand-700 hover:underline">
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
                    <article key={p.id} className="relative rounded-3xl border border-line bg-white p-6 shadow-card hover:border-brand-300">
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
                  <EmptyState title="Ekhono kono post nei" description="Company Social Feed-e post korle ekhane dekhabe." />
                )}
              </section>
            )}
          </div>

          <aside className="flex flex-col gap-6">
            <section aria-labelledby="info" className="rounded-3xl border border-line bg-white p-6 shadow-card">
              <h2 id="info" className="text-lg font-bold text-forest">
                Company Info
              </h2>
              <dl className="mt-3 divide-y divide-dashed divide-line">
                {info.map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-ink-muted">{k}</dt>
                    <dd className="text-right font-bold text-ink">{v}</dd>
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
