import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Banknote, CalendarClock, CalendarDays, Check, ExternalLink, FileText, GraduationCap, Receipt, Sparkles, Users, X } from 'lucide-react';
import { RemindButton } from '@/components/jobs/BookmarkButton';
import { ShareButton } from '@/components/jobs/ShareButton';
import { CircularCard } from '@/components/circulars/CircularCard';
import { circularDate, circularDateLong, circularSteps, effectiveStage, hasPdf, orgName, orgPath } from '@/components/circulars/shared';
import { Countdown } from '@/components/home/Countdown';
import { Container } from '@/components/site/Container';
import { PageHero } from '@/components/site/PageHero';
import { ReportButton } from '@/components/site/ReportButton';
import { AdSlot, Badge, Button, Card, Stepper } from '@/components/ui';
import { cn } from '@/lib/cn';
import { TECHNOLOGY_BY_KEY, technologyLabel } from '@/lib/constants';
import { getActiveAd, getCircularBySlug, listCirculars, listSavedIds } from '@/lib/db';
import { toAdView } from '@/lib/ads';
import { getViewer, type Viewer } from '@/lib/session';
import type { GovtCircular } from '@/lib/types';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const c = await getCircularBySlug(params.slug);
  if (!c) return { title: 'Circular not found' };
  const title = `${c.title} — ${c.org} Circular`;
  const description =
    c.metaDescription ||
    `${c.org} ${c.title}: ${c.posts} posts, ${c.grade}, ${c.salary}. Deadline ${circularDateLong(c.deadline)}. Apply guide, admit card ও exam update।`.slice(0, 160);
  const url = `/govt-circular/${c.slug}`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, type: 'website', url } };
}

/** schema.org JobPosting while the circular takes applications. */
function circularPostingLd(c: GovtCircular) {
  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: c.title,
    description: [`${c.org} — ${c.posts} posts, ${c.grade}. Diploma in ${technologyLabel(c.technology)}.`, ...c.applyGuide].join('\n'),
    datePosted: c.applyStart,
    validThrough: c.deadline,
    employmentType: 'FULL_TIME',
    hiringOrganization: { '@type': 'GovernmentOrganization', name: c.org },
    applicantLocationRequirements: { '@type': 'Country', name: 'Bangladesh' },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', addressCountry: 'BD' } },
    educationRequirements: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'associate degree' },
    totalJobOpenings: c.posts,
  };
}

/** Years old on a date. */
function ageOn(dob: string, on: Date) {
  const b = new Date(dob);
  let age = on.getFullYear() - b.getFullYear();
  if (on.getMonth() < b.getMonth() || (on.getMonth() === b.getMonth() && on.getDate() < b.getDate())) age--;
  return age;
}

/** Govt Circular details: apply guide, timeline, eligibility (linked from the list, Home, Find Jobs). */
export default async function CircularDetailsPage(props: Props) {
  const params = await props.params;
  const c = await getCircularBySlug(params.slug);
  if (!c) notFound();

  const now = new Date();
  const stage = effectiveStage(c, now);
  const path = `/govt-circular/${c.slug}`;
  const viewer = await getViewer();
  const [savedIds, similar, ad] = await Promise.all([
    listSavedIds(),
    c.technology.length ? listCirculars({ stage: 'open', technology: c.technology[0], limit: 4 }) : Promise.resolve([]),
    getActiveAd('G-02', { technology: c.technology[0], division: viewer?.user.division ?? undefined }),
  ]);
  const saved = new Set(savedIds);
  const others = similar.filter((s) => s.id !== c.id).slice(0, 3);
  const loggedIn = !!viewer;

  const tiles = [
    { icon: Users, label: 'Total posts', value: String(c.posts) },
    { icon: GraduationCap, label: 'Technology', value: `Diploma in ${technologyLabel(c.technology)}` },
    { icon: Banknote, label: 'Salary', value: [c.salary, c.grade].filter(Boolean).join(' · ') },
    { icon: CalendarDays, label: 'Age limit', value: c.ageMax ? `≤ ${c.ageMax} years` : 'Circular দেখো' },
    { icon: Receipt, label: 'Application fee', value: c.fee ? `৳${c.fee}` : 'Free' },
    { icon: CalendarClock, label: 'Apply window', value: `${circularDate(c.applyStart)} – ${circularDateLong(c.deadline)}` },
  ];

  const outlineDark =
    'inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/20 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10';

  return (
    <div className="bg-page pb-20">
      {stage === 'open' && !c.isDemo && (
        <script
          type="application/ld+json" // `<` escaped so admin text can never close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(circularPostingLd(c)).replace(/</g, '\\u003c') }}
        />
      )}
      <PageHero
        breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Govt Circular', href: '/govt-circular' }, { label: orgName(c), href: orgPath(c) }, { label: c.title }]}
        title={c.title}
        subtitle={`${c.org} · ${c.posts} posts${c.grade ? ` · ${c.grade}` : ''}`}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="govt">Govt</Badge>
          {c.technology.map((t) => (
            <Badge key={t} variant="success">
              {TECHNOLOGY_BY_KEY[t].label}
            </Badge>
          ))}
          <StageBadge stage={stage} />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {stage === 'open' && c.applyUrl && (
            <Button href={c.applyUrl} target="_blank" rel="noopener noreferrer" variant="lime" iconRight={ExternalLink}>
              Apply Online
            </Button>
          )}
          {hasPdf(c) && (
            <a href={c.pdfUrl} target="_blank" rel="noopener noreferrer" className={outlineDark}>
              <FileText className="h-4 w-4" aria-hidden /> Circular PDF
            </a>
          )}
          <ShareButton title={c.title} path={path} />
        </div>
      </PageHero>

      <Container className="pt-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-6">
            <Card padding="lg">
              <h2 className="text-xl font-bold text-ink">Circular overview</h2>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {tiles.map((t) => (
                  <div key={t.label} className="flex gap-3 rounded-xl bg-page p-4">
                    <t.icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden />
                    <div className="min-w-0">
                      <dt className="text-xs text-ink-muted">{t.label}</dt>
                      <dd className="font-semibold text-ink">{t.value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </Card>

            <Card padding="lg">
              <h2 className="text-xl font-bold text-ink">Timeline</h2>
              <Stepper variant="tracker" steps={circularSteps(c, now)} className="mt-6" />
              <ul className="mt-6 grid gap-2 text-sm sm:grid-cols-3">
                <li>
                  <span className="text-ink-muted">Apply start</span>
                  <span className="block font-semibold text-ink">{circularDateLong(c.applyStart)}</span>
                </li>
                <li>
                  <span className="text-ink-muted">Apply deadline</span>
                  <span className="block font-semibold text-ink">{circularDateLong(c.deadline)}</span>
                </li>
                <li>
                  <span className="text-ink-muted">Exam date</span>
                  <span className="block font-semibold text-ink">{c.examDate ? circularDateLong(c.examDate) : 'পরে জানানো হবে'}</span>
                </li>
              </ul>
            </Card>

            {c.applyGuide.length > 0 && (
              <Card padding="lg" id="guide">
                <h2 className="text-xl font-bold text-ink">Apply Guide</h2>
                <p className="mt-1 text-sm text-ink-muted">Online-এ apply — ধাপে ধাপে।</p>
                <ol className="mt-5 space-y-4">
                  {c.applyGuide.map((step, i) => (
                    <li key={i} className="flex gap-4">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-sm font-bold text-lime">{i + 1}</span>
                      <p className="pt-1 text-[15px] text-ink">{step}</p>
                    </li>
                  ))}
                </ol>
                {stage === 'open' && c.applyUrl && (
                  <Button href={c.applyUrl} target="_blank" rel="noopener noreferrer" iconRight={ExternalLink} className="mt-6">
                    Official site-এ apply করো
                  </Button>
                )}
              </Card>
            )}

            <div className="flex flex-col gap-4 rounded-2xl bg-brand-50 p-6 sm:flex-row sm:items-center">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
                <Sparkles className="h-5 w-5" aria-hidden />
              </span>
              <div className="flex-1">
                <p className="font-bold text-ink">Prepare with AI</p>
                <p className="text-sm text-ink-muted">এই post-এর syllabus, previous year MCQ আর viva প্রশ্ন Jobpi AI-কে জিজ্ঞেস করো।</p>
              </div>
              <Button href={`/ai?circular=${encodeURIComponent(c.slug)}`} variant="dark">
                Start prep
              </Button>
            </div>

            {others.length > 0 && (
              <section>
                <h2 className="mb-4 text-xl font-bold text-ink">More {technologyLabel(c.technology)} circulars</h2>
                <ol className="flex flex-col gap-4">
                  {others.map((o) => (
                    <li key={o.id}>
                      <CircularCard circular={o} saved={saved.has(o.id)} loggedIn={loggedIn} now={now} />
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>

          <aside className="flex flex-col gap-5">
            <DeadlineCard circular={c} stage={stage} now={now} saved={saved.has(c.id)} loggedIn={loggedIn} />
            <EligibilityCard circular={c} viewer={viewer} loginHref={`/login?next=${encodeURIComponent(path)}`} />
            <SourceCard circular={c} loggedIn={loggedIn} />
            <AdSlot slotId="G-02" sizeLabel="300×600" layout="tall" ad={toAdView(ad)} />
          </aside>
        </div>
      </Container>
    </div>
  );
}

function StageBadge({ stage }: { stage: GovtCircular['stage'] }) {
  const map = {
    open: ['Apply open', 'bg-lime text-forest'],
    admit: ['Admit card out', 'bg-sky-100 text-sky-700'],
    exam: ['Exam scheduled', 'bg-violet-100 text-violet-700'],
    result: ['Result published', 'bg-brand-100 text-brand-700'],
    expired: ['Expired', 'bg-white/15 text-white'],
  } as const;
  const [label, cls] = map[stage];
  return <span className={cn('rounded-md px-2 py-0.5 text-xs font-semibold', cls)}>{label}</span>;
}

/** Dark card with the countdown to the next date, and Remind (#remind from Home). */
function DeadlineCard({
  circular: c,
  stage,
  now,
  saved,
  loggedIn,
}: {
  circular: GovtCircular;
  stage: GovtCircular['stage'];
  now: Date;
  saved: boolean;
  loggedIn: boolean;
}) {
  const examAhead = c.examDate && new Date(c.examDate) > now ? c.examDate : null;
  const target = stage === 'open' ? { to: c.deadline, label: 'Apply deadline' } : examAhead ? { to: examAhead, label: 'Exam' } : null;
  const trackable = stage !== 'expired' && stage !== 'result';

  return (
    <Card tone="dark" id="remind" className="scroll-mt-24">
      {target ? (
        <>
          <p className="text-sm text-white/70">{target.label}</p>
          <p className="text-2xl font-extrabold">{circularDateLong(target.to)}</p>
          <div className="mt-4">
            <Countdown to={target.to} serverNow={now.toISOString()} />
          </div>
        </>
      ) : (
        <>
          <p className="text-sm text-white/70">{stage === 'result' ? 'Result' : 'Application'}</p>
          <p className="text-2xl font-extrabold">{stage === 'result' ? 'Published' : 'Closed'}</p>
          <p className="mt-2 text-sm text-white/70">
            {stage === 'result' ? 'Official site-এ roll number দিয়ে result দেখো।' : `Deadline ছিল ${circularDateLong(c.deadline)}.`}
          </p>
        </>
      )}
      {trackable && (
        <>
          <p className="mt-5 text-sm text-white/70">Remind চাপলে deadline, admit card আর exam-এর update My Applications-এ track হবে।</p>
          <RemindButton circularId={c.id} initialSaved={saved} loggedIn={loggedIn} className="mt-3 w-full" />
        </>
      )}
    </Card>
  );
}

/** Where the information comes from and when our team last checked it. */
function SourceCard({ circular: c, loggedIn }: { circular: GovtCircular; loggedIn: boolean }) {
  const pdf = hasPdf(c);
  return (
    <Card>
      <p className="font-bold text-ink">তথ্যের উৎস</p>
      <ul className="mt-3 space-y-2 text-sm">
        {c.sourceUrl && (
          <li>
            <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline">
              <ExternalLink className="h-4 w-4" aria-hidden /> Official notice
            </a>
          </li>
        )}
        {pdf && (
          <li>
            <a href={c.pdfUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-brand-700 hover:underline">
              <FileText className="h-4 w-4" aria-hidden /> Circular PDF
            </a>
          </li>
        )}
        {!c.sourceUrl && !pdf && <li className="text-ink-muted">Official link এখনো যোগ করা হয়নি। Apply-এর আগে {c.orgShort || c.org}-এর website-এ মিলিয়ে নাও।</li>}
      </ul>
      {c.lastCheckedAt && <p className="mt-3 text-sm text-ink-muted">শেষ যাচাই: {circularDateLong(c.lastCheckedAt)}</p>}
      <ReportButton targetType="circular" targetId={c.id} loggedIn={loggedIn} className="mt-4" />
    </Card>
  );
}

/** Technology and age against the viewer's profile. */
function EligibilityCard({ circular: c, viewer, loginHref }: { circular: GovtCircular; viewer: Viewer | null; loginHref: string }) {
  if (!viewer) {
    return (
      <Card>
        <p className="font-bold text-ink">তুমি কি eligible?</p>
        <p className="mt-1 text-sm text-ink-muted">Login করলে তোমার technology আর বয়স circular-এর সাথে মিলিয়ে দেখাবো।</p>
        <Button href={loginHref} variant="outline" fullWidth className="mt-4">
          Login
        </Button>
      </Card>
    );
  }
  if (viewer.user.role !== 'student') return null;
  const p = viewer.profile;
  if (!p) {
    return (
      <Card>
        <p className="font-bold text-ink">তুমি কি eligible?</p>
        <p className="mt-1 text-sm text-ink-muted">Diploma profile setup করলে eligibility দেখাবে।</p>
        <Button href="/onboarding?step=diploma" variant="outline" fullWidth className="mt-4">
          Setup Profile
        </Button>
      </Card>
    );
  }

  const rows: { label: string; detail: string; ok: boolean | null }[] = [
    {
      label: 'Technology',
      detail: `তোমার: ${TECHNOLOGY_BY_KEY[p.technology].label}`,
      ok: c.technology.length === 0 || c.technology.includes(p.technology),
    },
  ];
  if (c.ageMax) {
    const age = viewer.user.dob ? ageOn(viewer.user.dob, new Date(c.deadline)) : null;
    rows.push({
      label: `Age ≤ ${c.ageMax}`,
      detail: age !== null ? `Deadline-এ তোমার বয়স ${age}` : 'Profile-এ জন্ম তারিখ নেই',
      ok: age !== null ? age <= c.ageMax : null,
    });
  }
  if (p.status === 'studying') {
    rows.push({ label: 'Diploma pass', detail: 'তুমি এখনো পড়ছো — result-এর পর apply করো', ok: false });
  }

  return (
    <Card>
      <p className="mb-3 font-bold text-ink">Eligibility check</p>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.label} className="flex items-start gap-3">
            <span
              className={cn(
                'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                r.ok === null ? 'bg-slate-100 text-ink-muted' : r.ok ? 'bg-brand-50 text-brand-600' : 'bg-danger-soft text-danger',
              )}
            >
              {r.ok === false ? <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden /> : <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}
            </span>
            <span className="text-sm">
              <span className="block font-semibold text-ink">{r.label}</span>
              <span className="text-ink-muted">{r.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      {!viewer.user.dob && c.ageMax ? (
        <Link href="/onboarding?step=basic" className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:underline">
          জন্ম তারিখ add করো →
        </Link>
      ) : null}
    </Card>
  );
}
