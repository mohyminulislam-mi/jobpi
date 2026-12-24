import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowRight,
  Banknote,
  Briefcase,
  CalendarDays,
  Check,
  Clock,
  Eye,
  FileText,
  GraduationCap,
  MapPin,
  Sparkles,
  Star,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { BookmarkButton } from '@/components/jobs/BookmarkButton';
import { EligibilityCard } from '@/components/jobs/EligibilityCard';
import { ShareButton } from '@/components/jobs/ShareButton';
import { Container } from '@/components/site/Container';
import { SafetyNote } from '@/components/site/SafetyNote';
import { VerifiedBadge } from '@/components/site/VerifiedBadge';
import {
  AdSlot,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CompanyAvatar,
  VerticalStepper,
  type BadgeVariant,
  type Step,
} from '@/components/ui';
import { cn } from '@/lib/cn';
import { DIVISION_LABEL, EMPLOYMENT_TYPE_LABEL, TECHNOLOGY_BY_KEY, technologyLabel, workTags } from '@/lib/constants';
import {
  getMyApplication,
  getActiveAd,
  getJobBySlug,
  listSavedIds,
  recordJobView,
  similarJobs,
  type JobWithCompany,
} from '@/lib/db';
import { toAdView } from '@/lib/ads';
import { daysLeft, deadlineLabel, formatDate, formatSalaryRange } from '@/lib/format';
import { matchProfile } from '@/lib/match';
import { getSessionToken } from '@/lib/auth';
import { getViewer } from '@/lib/session';
import { SITE_URL } from '@/lib/site';
import type { Experience } from '@/lib/types';

type Props = { params: Promise<{ slug: string }> };

const EXPERIENCE_TEXT: Record<Experience, string> = {
  fresher: 'Fresher OK',
  '1-2': '1 – 2 years',
  '3-5': '3 – 5 years',
  '5+': '5+ years',
};

async function load(slug: string) {
  const job = await getJobBySlug(slug);
  return job && job.status === 'active' ? job : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const job = await load(params.slug);
  if (!job) return { title: 'Job not found' };
  const title = `${job.title} — ${job.company.name}`;
  const description = `${job.title} at ${job.company.name}, ${job.area}. ${formatSalaryRange(job.salaryMin, job.salaryMax)}. ${job.summary}`.slice(0, 160);
  return { title, description, alternates: { canonical: `/jobs/${job.slug}` }, openGraph: { title, description, type: 'website', url: `/jobs/${job.slug}` } };
}

/** schema.org JobPosting so Google for Jobs can list it. */
function jobPostingLd(job: JobWithCompany) {
  return {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title,
    description: [job.summary, ...job.responsibilities, ...job.requirements].join('\n'),
    datePosted: job.postedAt,
    validThrough: job.deadline,
    url: `${SITE_URL}/jobs/${job.slug}`,
    identifier: { '@type': 'PropertyValue', name: job.company.name, value: job.id },
    directApply: true,
    employmentType: { 'full-time': 'FULL_TIME', 'part-time': 'PART_TIME', contract: 'CONTRACTOR', shift: 'FULL_TIME', internship: 'INTERN' }[
      job.employmentType
    ],
    hiringOrganization: {
      '@type': 'Organization',
      name: job.company.name,
      ...(job.company.website && { sameAs: job.company.website }),
    },
    jobLocation: {
      '@type': 'Place',
      address: { '@type': 'PostalAddress', addressLocality: job.area, addressRegion: DIVISION_LABEL[job.division], addressCountry: 'BD' },
    },
    educationRequirements: { '@type': 'EducationalOccupationalCredential', credentialCategory: 'associate degree' },
    totalJobOpenings: job.vacancies,
    ...(job.salaryMin != null && {
      baseSalary: {
        '@type': 'MonetaryAmount',
        currency: 'BDT',
        value: { '@type': 'QuantitativeValue', minValue: job.salaryMin, maxValue: job.salaryMax ?? job.salaryMin, unitText: 'MONTH' },
      },
    }),
  };
}

function CheckList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-3">
      {items.map((t) => (
        <li key={t} className="flex gap-3 text-[15px] text-ink">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />
          </span>
          {t}
        </li>
      ))}
    </ul>
  );
}

/** Job Details (design 03). */
export default async function JobDetailsPage(props: Props) {
  const params = await props.params;
  const job = await load(params.slug);
  if (!job) notFound();
  await recordJobView(job.id);

  const now = new Date();
  const viewer = await getViewer();
  const role = viewer?.user.role ?? null;
  const token = viewer?.user.role === 'student' ? await getSessionToken() : null;
  const [similar, savedIds, application, ad] = await Promise.all([
    similarJobs(job, 3),
    listSavedIds(),
    token ? getMyApplication(token, job.id) : Promise.resolve(null),
    getActiveAd('D-01', { technology: job.technology[0], division: job.division }),
  ]);
  const match = viewer?.profile ? matchProfile({ ...viewer.profile, dob: viewer.user.dob }, job, now) : null;

  const path = `/jobs/${job.slug}`;
  const loginHref = `/login?next=${encodeURIComponent(path)}`;
  const applyHref = `${path}/apply`;
  const left = daysLeft(job.deadline, now);
  const closed = left < 0;
  const firstTech = job.technology[0];
  const internship = job.kind === 'internship';
  const salary = internship && job.salaryMin != null ? `Stipend BDT ${job.salaryMin.toLocaleString('en-US')}` : formatSalaryRange(job.salaryMin, job.salaryMax);

  const badges: { label: string; variant: BadgeVariant }[] = [];
  if (job.tags.includes('urgent')) badges.push({ label: 'Urgent', variant: 'urgent' });
  if (job.tags.includes('fresher') || job.experience === 'fresher') badges.push({ label: 'Fresher OK', variant: 'fresher' });
  if (job.tags.includes('featured')) badges.push({ label: 'Featured', variant: 'featured' });
  if (job.tags.includes('remote')) badges.push({ label: 'Remote', variant: 'remote' });
  if (internship) badges.push({ label: 'Internship', variant: 'internship' });

  const meta: { icon: LucideIcon; text: string }[] = [
    { icon: MapPin, text: job.area },
    { icon: Clock, text: EMPLOYMENT_TYPE_LABEL[job.employmentType] },
    { icon: Users, text: `${job.vacancies} ${job.vacancies === 1 ? 'vacancy' : 'vacancies'}` },
    { icon: Eye, text: `${job.views.toLocaleString('en-US')} views` },
    { icon: FileText, text: `${job.applicants} applied` },
  ];

  const overview: { icon: LucideIcon; label: string; value: string }[] = [
    { icon: GraduationCap, label: 'Technology', value: technologyLabel(job.technology) },
    { icon: Briefcase, label: 'Experience', value: EXPERIENCE_TEXT[job.experience] },
    { icon: Star, label: 'Min CGPA', value: job.minCgpa != null ? `${job.minCgpa.toFixed(2)} / 4.00` : 'Any' },
    {
      icon: CalendarDays,
      label: 'Passing Year',
      value:
        job.passingYearFrom && job.passingYearTo
          ? `${job.passingYearFrom} – ${job.passingYearTo}`
          : job.passingYearFrom
            ? `${job.passingYearFrom} or later`
            : internship
              ? '7th / 8th semester'
              : 'Any',
    },
    { icon: Users, label: 'Age', value: job.ageMax ? `Up to ${job.ageMax} years` : 'Any' },
    { icon: Banknote, label: 'Benefits', value: job.benefits.length ? job.benefits.join(', ') : '—' },
  ];

  const profileReady = !!viewer?.profile;
  const steps: Step[] = [
    { label: 'Complete profile', description: 'CV auto-generated from profile', status: profileReady ? 'done' : 'current' },
    { label: 'One-click Apply', description: 'Optional cover note', status: application ? 'done' : profileReady ? 'current' : 'upcoming' },
    { label: 'Track status', description: 'Viewed → Shortlisted → Interview', status: application ? 'current' : 'upcoming' },
  ];

  // Employers and admins can read the job but not apply.
  const canApply = role !== 'employer' && role !== 'admin' && !closed;
  const applyButton = application ? (
    <Button href="/applications" variant="mint" icon={Check} size="lg">
      Applied
    </Button>
  ) : canApply ? (
    <Button href={viewer ? applyHref : `/login?next=${encodeURIComponent(applyHref)}`} size="lg" iconRight={ArrowRight}>
      Apply Now
    </Button>
  ) : closed ? (
    <Button size="lg" disabled>
      Closed
    </Button>
  ) : null;

  return (
    <div className="bg-page pb-28 pt-6 sm:pt-8 lg:pb-20">
      {/* Google rule: no JobPosting for a closed job. Demo jobs are never real openings. */}
      {!closed && !job.isDemo && (
        <script
          type="application/ld+json" // `<` escaped so employer text can never close the script tag.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingLd(job)).replace(/</g, '\\u003c') }}
        />
      )}
      <Container>
        <Breadcrumb
          items={[
            { label: 'Home', href: '/' },
            { label: 'Find Jobs', href: '/jobs' },
            ...(firstTech ? [{ label: TECHNOLOGY_BY_KEY[firstTech].label, href: `/jobs/technology/${firstTech}` }] : []),
            { label: job.title },
          ]}
        />

        {/* Header */}
        <header className="relative mt-5 overflow-hidden rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
          <span aria-hidden className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-brand-600 to-lime" />
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex gap-5">
              <CompanyAvatar
                name={job.company.name}
                initials={job.company.initials}
                color={job.company.color}
                size="xl"
                className="hidden rounded-2xl sm:inline-flex"
              />
              <div className="min-w-0">
                {badges.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {badges.map((b) => (
                      <Badge key={b.label} variant={b.variant} className="px-3 py-1 text-sm">
                        {b.label}
                      </Badge>
                    ))}
                  </div>
                )}
                <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{job.title}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-muted">
                  <Link href={`/company/${job.company.slug}`} className="text-lg font-bold text-brand-600 hover:underline">
                    {job.company.name}
                  </Link>
                  {job.company.status === 'verified' && (
                    <VerifiedBadge />
                  )}
                  {job.company.reviewCount > 0 && (
                    <span className="flex items-center gap-1">
                      · {job.company.rating.toFixed(1)} <Star className="h-4 w-4" aria-label="rating" />
                    </span>
                  )}
                </div>
                <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-muted sm:text-base">
                  {meta.map(({ icon: Icon, text }) => (
                    <li key={text} className="flex items-center gap-1.5">
                      <Icon className="h-4 w-4 text-brand-600" aria-hidden /> {text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-3 lg:items-end">
              <p className="text-3xl font-extrabold text-brand-600">
                {salary}
                {job.salaryMin != null && <span className="text-base font-medium text-ink-muted">/month</span>}
              </p>
              <div className="flex items-center gap-3">
                <BookmarkButton
                  targetType="job"
                  targetId={job.id}
                  initialSaved={savedIds.includes(job.id)}
                  loggedIn={!!viewer}
                  className="h-12 w-12"
                />
                <ShareButton title={job.title} path={path} className="h-12 w-12" />
                <span className="hidden lg:block">{applyButton}</span>
              </div>
              <p className="flex items-center gap-1.5 text-sm text-ink-muted">
                <CalendarDays className="h-4 w-4" aria-hidden /> Deadline: {formatDate(job.deadline)}
                {!closed && left <= 7 && <span className="font-semibold text-danger">· {deadlineLabel(job.deadline, now)}</span>}
                {closed && <span className="font-semibold text-danger">· Closed</span>}
              </p>
            </div>
          </div>
        </header>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-6">
            <Card padding="lg">
              <h2 className="text-2xl font-bold text-ink">Job Overview</h2>
              <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                {overview.map(({ icon: Icon, label, value }) => (
                  <div key={label} className="flex items-center gap-4 rounded-2xl bg-page p-4">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-card">
                      <Icon className="h-5 w-5" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <dt className="text-sm text-ink-muted">{label}</dt>
                      <dd className="font-bold text-ink">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </Card>

            {job.responsibilities.length > 0 && (
              <Card padding="lg">
                <h2 className="mb-5 text-2xl font-bold text-ink">Responsibilities</h2>
                <CheckList items={job.responsibilities} />
              </Card>
            )}

            <Card padding="lg">
              <h2 className="mb-5 text-2xl font-bold text-ink">Requirements</h2>
              <CheckList items={job.requirements} />
              {job.skills.length > 0 && (
                <ul className="mt-5 flex flex-wrap gap-2">
                  {job.skills.map((s) => (
                    <li
                      key={s}
                      className={cn(
                        'rounded-lg px-3.5 py-1.5 text-sm font-semibold',
                        match?.matchedSkills.includes(s) ? 'bg-brand-50 text-brand-700' : 'bg-page text-ink',
                      )}
                    >
                      {match?.matchedSkills.includes(s) && <Check className="mr-1 inline h-3.5 w-3.5" aria-label="you have this" />}
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <section className="flex flex-col gap-5 rounded-2xl border border-brand-200 bg-brand-50 p-6 sm:flex-row sm:items-center sm:p-8">
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-forest text-lime">
                <Sparkles className="h-7 w-7" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold text-ink">Jobpi AI: এই job-এর জন্য prepare হও</h2>
                <p className="mt-1 text-ink-muted">এই পোস্টের জন্য সম্ভাব্য ১০টি viva প্রশ্ন, CV tips আর cover letter এক click-এ।</p>
              </div>
              <Button href={`/ai?job=${job.slug}&mode=prep`} variant="dark" size="lg" icon={Sparkles}>
                Prepare with AI
              </Button>
            </section>
          </div>

          <aside className="flex min-w-0 flex-col gap-6">
            <EligibilityCard match={match} role={role} loginHref={loginHref} />
            <SafetyNote targetType="job" targetId={job.id} loggedIn={!!viewer} />

            <Card>
              <h2 className="mb-5 text-lg font-bold text-ink">How to Apply</h2>
              <VerticalStepper steps={steps} />
            </Card>

            {similar.length > 0 && (
              <Card>
                <h2 className="mb-2 text-lg font-bold text-ink">Similar Jobs</h2>
                <ul className="divide-y divide-line">
                  {similar.map((s) => (
                    <li key={s.id}>
                      <Link href={`/jobs/${s.slug}`} className="flex items-center gap-3 py-4 hover:opacity-80">
                        <CompanyAvatar name={s.company.name} initials={s.company.initials} color={s.company.color} size="md" />
                        <span className="min-w-0">
                          <span className="block truncate font-bold text-ink">{s.title}</span>
                          <span className="block truncate text-sm text-ink-muted">
                            {s.company.name} · {s.area.split(',').pop()!.trim()} ·{' '}
                            {formatSalaryRange(s.salaryMin, s.salaryMax).replace('BDT ', '')}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {firstTech && (
                  <Link
                    href={`/jobs/technology/${firstTech}`}
                    className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
                  >
                    More {TECHNOLOGY_BY_KEY[firstTech].label} jobs <ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                )}
              </Card>
            )}

            <AdSlot slotId="D-01" sizeLabel="300×250" layout="sidebar" ad={toAdView(ad)} />
          </aside>
        </div>
      </Container>

      {/* Mobile: salary + Apply stay reachable at the bottom. */}
      {applyButton && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <span className="min-w-0">
            <span className="block truncate font-extrabold text-brand-600">{salary}</span>
            <span className="text-xs text-ink-muted">Deadline {formatDate(job.deadline)}</span>
          </span>
          {applyButton}
        </div>
      )}
    </div>
  );
}
