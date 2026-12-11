import type { Metadata } from 'next';
import Link from 'next/link';
import { SearchX } from 'lucide-react';
import type { ApplyState } from '@/components/internships/InternshipApply';
import { InternshipCard } from '@/components/internships/InternshipCard';
import { CompanyInternCta, HowItWorks } from '@/components/internships/Sidebar';
import { INTERNSHIP_CHIPS, internshipHref, parseInternshipQuery, type InternshipQuery } from '@/components/internships/shared';
import { Container } from '@/components/site/Container';
import { PageHero } from '@/components/site/PageHero';
import { AdSlot, Button, EmptyState, Pagination, SearchBar, type Ad as AdView } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { DIVISIONS, DIVISION_LABEL, TECHNOLOGIES, TECHNOLOGY_BY_KEY, technologyLabel } from '@/lib/constants';
import { getActiveAd, listInternships, listMyInternshipApplications, listSavedIds, type InternshipWithCompany } from '@/lib/db';
import { formatCount } from '@/lib/format';
import { getViewer, type Viewer } from '@/lib/session';
import type { Ad, Division } from '@/lib/types';

export const metadata: Metadata = {
  title: 'Industrial Attachment & Internship for Diploma Students | jobpi',
  description: 'BTEB-এর ৭ম/৮ম সেমিস্টারের industrial attachment — verified company, stipend, hostel আর certificate সহ।',
};

const PAGE_SIZE = 12;

type SearchParams = Record<string, string | string[] | undefined>;

const toAdView = (ad: Ad | null): AdView | null =>
  ad && { advertiser: ad.advertiser, initials: ad.advertiserInitials, title: ad.title, subtitle: ad.subtitle, cta: ad.cta, href: ad.url };

const ordinal = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;

/** Apply button state for one card, from the viewer (README 3.5). */
function applyState(i: InternshipWithCompany, viewer: Viewer | null, applied: Set<string>, here: string): ApplyState {
  if (!viewer) return { kind: 'login', href: `/login?next=${encodeURIComponent(here)}` };
  if (viewer.user.role !== 'student') return { kind: 'hidden' };
  if (!viewer.profile) return { kind: 'onboarding', href: `/onboarding?step=diploma&next=${encodeURIComponent(here)}` };
  if (applied.has(i.id)) return { kind: 'applied' };
  if (i.seatsLeft <= 0) return { kind: 'full' };
  const p = viewer.profile;
  const parts = [viewer.user.name, `Diploma in ${TECHNOLOGY_BY_KEY[p.technology].label}`];
  if (p.status === 'studying' && p.semester) parts.push(`${ordinal(p.semester)} semester`);
  if (p.institute) parts.push(p.institute);
  return {
    kind: 'ready',
    applyingAs: parts.join(' · '),
    techMismatch:
      i.technology.length && !i.technology.includes(p.technology)
        ? `Ei attachment ${technologyLabel(i.technology)}-er jonno; tomar technology ${TECHNOLOGY_BY_KEY[p.technology].label}.`
        : null,
    passed: p.status === 'passed',
  };
}

/** Industrial Attachment & Internship (design 11). Filters in the URL: /internship?tech=civil&div=dhaka&f=paid. */
export default async function InternshipPage({ searchParams }: { searchParams: SearchParams }) {
  const query = parseInternshipQuery(searchParams);
  const here = internshipHref(query);
  const viewer = await getViewer();
  const token = viewer?.user.role === 'student' ? getSessionToken() : null;

  // "Near me" = the viewer's division (profile Basic Info).
  const myDivision: Division | undefined = viewer?.user.division ?? undefined;
  const nearMissing = query.chip === 'near' && !myDivision;
  const division = query.chip === 'near' ? myDivision : query.division;

  const [page, savedIds, mine, ad] = await Promise.all([
    nearMissing
      ? Promise.resolve(null)
      : listInternships({
          q: query.q,
          technology: query.technology,
          division,
          paid: query.chip === 'paid' ? true : undefined,
          perk: query.chip === 'hostel' ? 'hostel' : undefined,
          page: query.page,
          limit: PAGE_SIZE,
        }),
    listSavedIds(),
    token ? listMyInternshipApplications(token).catch(() => []) : Promise.resolve([]),
    getActiveAd('I-01', { technology: query.technology ?? viewer?.profile?.technology, division }),
  ]);
  const saved = new Set(savedIds);
  const applied = new Set(mine.map((a) => a.internshipId));
  const total = page?.total ?? 0;
  const chipHref = (chip: InternshipQuery['chip']) =>
    internshipHref({ ...query, chip, page: 1, division: chip === 'near' ? undefined : query.division });

  return (
    <div className="bg-page pb-20">
      <PageHero
        breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Internship' }]}
        title="Industrial Attachment & Internship"
        subtitle="BTEB-এর ৭ম/৮ম সেমিস্টারের industrial attachment — verified company, stipend, hostel আর certificate সহ।"
      >
        <SearchBar
          action="/internship"
          keywordPlaceholder="Company or keyword"
          technologyPlaceholder="All Technology"
          technologyOptions={TECHNOLOGIES.map((t) => ({ value: t.key, label: t.label }))}
          locationPlaceholder="Any division"
          locationOptions={DIVISIONS.map((d) => ({ value: d.key, label: d.label }))}
          defaults={{ q: query.q, tech: query.technology, div: query.division }}
          hidden={query.chip !== 'all' && query.chip !== 'near' ? { f: query.chip } : {}}
          className="max-w-4xl"
        />
      </PageHero>

      <Container className="pt-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section aria-label="Internships" className="min-w-0">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-ink">
                  {formatCount(total)} Internship {total === 1 ? 'Opportunity' : 'Opportunities'}
                </h2>
                {query.chip === 'near' && myDivision && <p className="text-sm text-ink-muted">{DIVISION_LABEL[myDivision]} division-e</p>}
              </div>
              <nav aria-label="Quick filters" className="flex flex-wrap gap-2">
                {INTERNSHIP_CHIPS.map((c) => (
                  <Link
                    key={c.key}
                    href={chipHref(c.key)}
                    aria-current={query.chip === c.key ? 'page' : undefined}
                    className={cn(
                      'rounded-xl border px-4 py-2 text-sm font-semibold transition-colors',
                      query.chip === c.key ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink-muted hover:text-ink',
                    )}
                  >
                    {c.label}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="mt-5">
              {nearMissing ? (
                <EmptyState
                  title="Tomar division jana nei"
                  description="Near me dekhate profile-e division dao."
                  action={
                    <Button href={viewer ? '/onboarding?step=basic' : `/login?next=${encodeURIComponent(here)}`}>
                      {viewer ? 'Division add koro' : 'Login'}
                    </Button>
                  }
                />
              ) : !page || page.items.length === 0 ? (
                <EmptyState
                  icon={SearchX}
                  title="Kono internship pawa jay nai"
                  description="Filter kom kore dekho, ba onno division / technology try koro."
                  action={
                    <Button href="/internship" variant="outline">
                      Sob filter muche felo
                    </Button>
                  }
                />
              ) : (
                <>
                  <ul className="grid gap-5 md:grid-cols-2">
                    {page.items.map((i) => (
                      <li key={i.id}>
                        <InternshipCard internship={i} saved={saved.has(i.id)} loggedIn={!!viewer} apply={applyState(i, viewer, applied, here)} />
                      </li>
                    ))}
                  </ul>
                  <Pagination
                    className="mt-10"
                    page={page.page}
                    totalPages={page.pageCount}
                    hrefFor={(p) => internshipHref({ ...query, page: p })}
                  />
                </>
              )}
            </div>
          </section>

          <aside className="flex flex-col gap-5">
            <HowItWorks />
            <AdSlot slotId="I-01" sizeLabel="300×250" layout="sidebar" ad={toAdView(ad)} />
            <CompanyInternCta employer={viewer?.user.role === 'employer'} />
          </aside>
        </div>
      </Container>
    </div>
  );
}
