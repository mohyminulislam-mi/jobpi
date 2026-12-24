import Link from 'next/link';
import { BadgeCheck, Banknote, Check, ChevronDown, Clock, GraduationCap, MapPin, Sparkles, X, type LucideIcon } from 'lucide-react';
import { Badge, Button, CompanyAvatar, MatchRing, type BadgeVariant } from '@/components/ui';
import { cn } from '@/lib/cn';
import { EMPLOYMENT_TYPE_LABEL, EXPERIENCE_LEVELS, avatarInitials, technologyLabel, workTags } from '@/lib/constants';
import type { Listing } from '@/lib/db';
import { daysLeft, deadlineText, deadlineTone, formatSalaryRange, parseSalary, shortDate } from '@/lib/format';
import type { Swatch } from '@/lib/types';
import { BookmarkButton } from './BookmarkButton';

/** What one wide card renders, whatever the listing type. */
interface CardModel {
  target: { type: 'job' | 'circular'; id: string };
  href: string;
  applyHref: string;
  askAiHref: string;
  title: string;
  org: string;
  orgHref?: string;
  verified: boolean;
  initials: string;
  color: Swatch;
  badges: { label: string; variant: BadgeVariant }[];
  meta: { icon: LucideIcon; text: string }[];
  summary: string;
  chips: string[];
  posted: string;
  deadline: string;
  /** Work details: "Site", "Day shift", "থাকা"… */
  tags: string[];
}

/** Text colour of the deadline: red in the last week. */
const toneText = { danger: 'text-danger', warn: 'text-amber-700', ok: 'text-ink-muted' } as const;

function model(l: Listing, now: Date): CardModel {
  if (l.type === 'job') {
    const j = l.job;
    const badges: CardModel['badges'] = [];
    if (j.tags.includes('urgent')) badges.push({ label: 'Urgent', variant: 'urgent' });
    if (j.tags.includes('fresher')) badges.push({ label: 'Fresher', variant: 'fresher' });
    if (j.tags.includes('featured')) badges.push({ label: 'Featured', variant: 'featured' });
    if (j.tags.includes('remote')) badges.push({ label: 'Remote', variant: 'remote' });
    if (j.kind === 'internship') badges.push({ label: 'Internship', variant: 'internship' });

    const internship = j.kind === 'internship';
    return {
      target: { type: 'job', id: j.id },
      href: `/jobs/${j.slug}`,
      applyHref: `/jobs/${j.slug}/apply`,
      askAiHref: `/ai?job=${j.slug}`,
      title: j.title,
      org: j.company.name,
      orgHref: `/company/${j.company.slug}`,
      verified: j.company.status === 'verified',
      initials: j.company.initials,
      color: j.company.color,
      badges,
      meta: [
        { icon: MapPin, text: j.area },
        { icon: Clock, text: EMPLOYMENT_TYPE_LABEL[j.employmentType] },
        {
          icon: Banknote,
          text: internship && j.salaryMin ? `Stipend BDT ${j.salaryMin.toLocaleString('en-US')}` : formatSalaryRange(j.salaryMin, j.salaryMax),
        },
        {
          icon: GraduationCap,
          text: internship
            ? '7th/8th Sem'
            : j.experience === 'fresher'
              ? 'Fresher OK'
              : EXPERIENCE_LEVELS.find((e) => e.key === j.experience)!.label,
        },
      ],
      summary: j.summary,
      chips: internship ? j.benefits : j.skills,
      posted: shortDate(j.postedAt),
      deadline: j.deadline,
      tags: workTags(j),
    };
  }

  const c = l.circular;
  const range = parseSalary(c.salary);
  const tech = technologyLabel(c.technology);
  return {
    target: { type: 'circular', id: c.id },
    href: `/govt-circular/${c.slug}`,
    applyHref: `/govt-circular/${c.slug}`,
    askAiHref: `/ai?circular=${c.slug}`,
    title: `${c.title} — ${c.posts} Posts`,
    org: c.org,
    verified: true,
    initials: avatarInitials(c.orgShort),
    color: c.color,
    badges: [{ label: 'Govt', variant: 'govt' }],
    meta: [
      { icon: MapPin, text: 'All Bangladesh' },
      { icon: Clock, text: `Govt · ${c.grade}` },
      { icon: Banknote, text: range ? formatSalaryRange(range[0], range[1]) : c.salary },
      { icon: GraduationCap, text: `Age ≤ ${c.ageMax}` },
    ],
    summary: `Diploma in ${tech} পাস প্রার্থীরা online-এ আবেদন করতে পারবেন। MCQ + written + viva exam হবে।`,
    chips: [`Diploma in ${tech}`, 'Online Apply', `Fee BDT ${c.fee}`],
    posted: shortDate(c.applyStart),
    deadline: c.deadline,
    tags: [],
  };
}

interface JobListCardProps {
  listing: Listing;
  saved: boolean;
  loggedIn: boolean;
  now: Date;
  /** Login link target for "see your match" when logged out. */
  loginHref: string;
  /** Green border: the top result when sorted by match (design 02). */
  highlight?: boolean;
}

/** Wide card for Find Jobs (design 02): private job or govt circular. */
export function JobListCard({ listing, saved, loggedIn, now, loginHref, highlight }: JobListCardProps) {
  const m = model(listing, now);
  const match = listing.match;
  const score = match?.score;
  // Why this %: what fits first, then what does not. Experience is informational.
  const reasons = (match?.checks ?? []).filter((c) => c.key !== 'experience' && c.required !== 'Any');
  const deadline = (
    <span className={cn('block whitespace-nowrap text-[13px] leading-[18px]', toneText[deadlineTone(m.deadline, now)])}>
      Deadline: {deadlineText(m.deadline, now)}
    </span>
  );

  return (
    <article
      className={cn(
        'relative rounded-2xl border bg-white p-5 shadow-card transition-shadow hover:shadow-soft-lg sm:p-6',
        highlight ? 'border-brand-600 shadow-[0_14px_34px_-10px_rgba(0,168,107,0.28)] ring-1 ring-brand-600' : 'border-line',
      )}
    >
      <div className="flex gap-[18px]">
        <CompanyAvatar name={m.org} initials={m.initials} color={m.color} size="lg" className="!hidden !h-[60px] !w-[60px] !rounded-[14px] sm:!inline-flex" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="text-lg font-bold leading-snug text-ink sm:text-[19px] sm:leading-6">
                <Link href={m.href} className="hover:text-brand-700">
                  {m.title}
                </Link>
              </h3>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[15px] font-semibold text-brand-600">
                {m.orgHref ? (
                  <Link href={m.orgHref} className="hover:underline">
                    {m.org}
                  </Link>
                ) : (
                  m.org
                )}
                {m.verified && <BadgeCheck className="h-4 w-4 fill-brand-600 text-white" aria-label="Verified" />}
                <span className="text-[13px] font-normal text-ink-muted"><span className="hidden sm:inline">· </span>Posted {m.posted}</span>
              </p>
            </div>
            <div className="hidden flex-wrap justify-end gap-2 sm:flex">
              {m.badges.map((b) => (
                <Badge key={b.label} variant={b.variant}>
                  {b.label}
                </Badge>
              ))}
            </div>
            <BookmarkButton targetType={m.target.type} targetId={m.target.id} initialSaved={saved} loggedIn={loggedIn} />
          </div>

          {/* Badges move under the title on small screens. */}
          {m.badges.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5 sm:hidden">
              {m.badges.map((b) => (
                <Badge key={b.label} variant={b.variant}>
                  {b.label}
                </Badge>
              ))}
            </div>
          )}

          <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink-muted">
            {m.meta.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-1.5">
                <Icon className="h-4 w-4 text-brand-600" aria-hidden /> {text}
              </li>
            ))}
          </ul>

          <p className="mt-2.5 line-clamp-2 text-[15px] leading-[22px] text-ink-soft">{m.summary}</p>

          {m.tags.length > 0 && (
            <ul aria-label="Work details" className="mt-3 flex flex-wrap gap-2">
              {m.tags.map((t) => (
                <li key={t} className="rounded-lg bg-brand-100 px-2.5 py-1 text-[13px] font-semibold leading-[18px] text-brand-700">
                  {t}
                </li>
              ))}
            </ul>
          )}

          {m.chips.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {m.chips.map((c) => (
                <li key={c} className="rounded-lg bg-chip px-[11px] py-1 text-[13px] font-semibold leading-[18px] text-ink-soft">
                  {c}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-col gap-4 border-t border-line pt-[15px] sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {score != null ? (
                <>
                  <MatchRing value={score} />
                  <div>
                    {reasons.length > 0 ? (
                      <details className="group relative text-sm">
                        <summary
                          title={`কেন ${score}% match?`}
                          className="flex cursor-pointer list-none items-center gap-1 whitespace-nowrap font-semibold leading-5 text-brand-600 hover:text-brand-700 [&::-webkit-details-marker]:hidden"
                        >
                          Profile match
                          <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" aria-hidden />
                        </summary>
                        <ul className="absolute left-0 top-full z-20 mt-2 w-72 space-y-1.5 rounded-xl border border-line bg-white p-3 text-[13px] shadow-soft-lg">
                          {[...reasons].sort((a, b) => Number(b.ok) - Number(a.ok)).map((c) => (
                            <li key={c.key} className={cn('flex items-start gap-1', c.ok ? 'text-ink' : 'text-danger')}>
                              {c.ok ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" aria-label="মিলেছে" /> : <X className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-label="মেলেনি" />}
                              {c.label}: {c.yours || '—'} (চাই {c.required})
                            </li>
                          ))}
                        </ul>
                      </details>
                    ) : (
                      <span className="block text-sm font-semibold leading-5 text-brand-600">Profile match</span>
                    )}
                    {deadline}
                  </div>
                </>
              ) : (
                <span className="text-sm">
                  {!loggedIn && (
                    <Link href={loginHref} className="block whitespace-nowrap font-semibold text-brand-600 hover:underline">
                      Login to see your match
                    </Link>
                  )}
                  {deadline}
                </span>
              )}
            </div>
            <div className="flex gap-2.5">
              <Button href={m.askAiHref} variant="outline" size="sm" icon={Sparkles} className="flex-1 sm:flex-none">
                Ask AI about this
              </Button>
              <Button href={m.applyHref} size="sm" className="flex-1 sm:flex-none">
                Apply Now
              </Button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
