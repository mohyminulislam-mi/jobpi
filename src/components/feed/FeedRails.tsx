import Link from 'next/link';
import {
  Bookmark,
  CalendarDays,
  GraduationCap,
  HelpCircle,
  House,
  PenLine,
  Ruler,
  ShieldCheck,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { Button, CompanyAvatar, UserAvatar } from '@/components/ui';
import type { ExamTrackerItem } from '@/lib/db';
import { TECHNOLOGY_BY_KEY } from '@/lib/constants';
import { cn } from '@/lib/cn';
import type { CandidateProfile, Company, FeedView, PublicUser, Technology, TrendingTag } from '@/lib/types';

/** "Dhaka Polytechnic Institute" → "Dhaka Polytechnic". */
export const shortInstitute = (name: string) => name.replace(/\s+Institute$/i, '').trim();

export interface FeedNavItem {
  view: FeedView;
  label: string;
  icon: LucideIcon;
}

/** Left nav (design 04). Group entries only when the viewer has a diploma profile. */
export function feedNavItems(ctx: { loggedIn: boolean; technology: Technology | null; institute: string | null }): FeedNavItem[] {
  const items: (FeedNavItem | null)[] = [
    { view: 'all', label: 'Home Feed', icon: House },
    ctx.loggedIn ? { view: 'network', label: 'My Network', icon: Users } : null,
    ctx.institute ? { view: 'poly', label: `${shortInstitute(ctx.institute)} Group`, icon: GraduationCap } : null,
    ctx.technology ? { view: 'tech', label: `${TECHNOLOGY_BY_KEY[ctx.technology].label} Engineers BD`, icon: Ruler } : null,
    { view: 'qa', label: 'Exam Q&A', icon: HelpCircle },
    ctx.loggedIn ? { view: 'saved', label: 'Saved Posts', icon: Bookmark } : null,
    ctx.loggedIn ? { view: 'mine', label: 'My Posts', icon: PenLine } : null,
  ];
  return items.filter((x): x is FeedNavItem => x != null);
}

export const feedHref = (view: FeedView) => (view === 'all' ? '/feed' : `/feed?view=${view}`);

export function FeedNav({ items, active }: { items: FeedNavItem[]; active: FeedView | null }) {
  return (
    <nav aria-label="Feed" className="rounded-2xl border border-line bg-white p-3 shadow-card">
      <ul className="space-y-1">
        {items.map((it) => (
          <li key={it.view}>
            <Link
              href={feedHref(it.view)}
              aria-current={active === it.view ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-semibold transition-colors',
                active === it.view ? 'bg-brand-100 text-brand-700' : 'text-ink hover:bg-page',
              )}
            >
              <it.icon className="h-5 w-5 text-brand-600" aria-hidden />
              <span className="truncate">{it.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Cover() {
  return (
    <div className="relative h-24 bg-gradient-to-br from-forest to-brand-700">
      <span className="absolute right-5 top-1 select-none font-serif text-7xl font-bold text-brand-500/40" aria-hidden>
        π
      </span>
    </div>
  );
}

function StatRows({ rows }: { rows: [string, number | undefined][] }) {
  return (
    <dl className="space-y-3 border-t border-line px-6 py-5">
      {rows.map(([label, n]) => (
        <div key={label} className="flex items-center justify-between text-[15px]">
          <dt className="text-ink">{label}</dt>
          <dd className="font-bold text-brand-600">{n ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Left profile card: student (diploma line, BTEB chip, numbers) or employer (company). */
export function FeedProfileCard({
  user,
  profile,
  company,
  stats,
}: {
  user: PublicUser;
  profile: CandidateProfile | null;
  company: Company | null;
  stats: Record<string, number> | null;
}) {
  if (user.role === 'employer') {
    return (
      <section className="overflow-hidden rounded-2xl border border-line bg-white text-center shadow-card">
        <Cover />
        <div className="-mt-12 flex justify-center">
          <CompanyAvatar name={company?.name ?? user.name} initials={company?.initials} color={company?.color} size="xl" className="border-4 border-white" />
        </div>
        <div className="px-6 pb-5 pt-3">
          <p className="text-xl font-bold text-ink">{company?.name ?? user.name}</p>
          <p className="mt-1 text-sm text-ink-muted">{user.name} · Employer</p>
        </div>
        <StatRows rows={[['Followers', stats?.followers], ['Active jobs', stats?.activeJobs], ['Applicants', stats?.applicants]]} />
        <div className="px-6 pb-6">
          <Button href="/employer" variant="outline" fullWidth>
            Employer Dashboard
          </Button>
        </div>
      </section>
    );
  }

  const tech = profile ? TECHNOLOGY_BY_KEY[profile.technology].label : null;
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-white text-center shadow-card">
      <Cover />
      <div className="-mt-12 flex justify-center">
        <UserAvatar name={user.name} src={user.avatar} size="xl" className="rounded-full border-4 border-white" />
      </div>
      <div className="px-6 pb-5 pt-3">
        <p className="text-xl font-bold text-ink">{user.name}</p>
        {profile ? (
          <>
            <p className="mt-1 text-sm text-ink-muted">
              Diploma in {tech} · {shortInstitute(profile.institute)}
            </p>
            <p className="text-sm text-ink-muted">
              {[profile.session && `Session ${profile.session.replace('-', '–')}`, profile.cgpa ? `CGPA ${profile.cgpa.toFixed(2)}` : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
            {profile.btebVerified && (
              <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-brand-100 px-3 py-1 text-xs font-bold text-brand-700">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> BTEB Verified
              </span>
            )}
          </>
        ) : (
          <p className="mt-1 text-sm text-ink-muted">Diploma details dile tomar technology ar polytechnic group dekhbe.</p>
        )}
      </div>
      {user.role === 'student' && (
        <StatRows rows={[['Followers', stats?.followers], ['Recruiter views', stats?.recruiterViews], ['Applications', stats?.applications]]} />
      )}
      <div className="px-6 pb-6">
        <Button href={profile ? '/profile' : '/onboarding?next=/feed'} variant="outline" fullWidth>
          {profile ? 'My Profile' : 'Complete profile'}
        </Button>
      </div>
    </section>
  );
}

/** Logged-out left card. */
export function FeedJoinCard() {
  return (
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <Cover />
      <div className="p-6">
        <p className="text-lg font-bold text-ink">Diploma engineer-der community</p>
        <p className="mt-1 text-sm text-ink-muted">Exam note, job tip, site-er golpo — post koro, prosno koro, follow koro.</p>
        <div className="mt-4 grid gap-2">
          <Button href="/register?next=/feed">Join free</Button>
          <Button href="/login?next=/feed" variant="outline">
            Login
          </Button>
        </div>
      </div>
    </section>
  );
}

export function TrendingCard({ tags, active }: { tags: TrendingTag[]; active?: string }) {
  return (
    <section aria-labelledby="trending" className="rounded-2xl border border-line bg-white p-6 shadow-card">
      <div className="mb-2 flex items-center justify-between">
        <h2 id="trending" className="text-lg font-bold text-ink">
          Trending on Jobpi
        </h2>
        <TrendingUp className="h-5 w-5 text-ink" aria-hidden />
      </div>
      {tags.length === 0 ? (
        <p className="py-2 text-sm text-ink-muted">Ekhono kono hashtag nei.</p>
      ) : (
        <ul className="divide-y divide-line">
          {tags.map((t) => (
            <li key={t.tag}>
              <Link
                href={`/feed?tag=${encodeURIComponent(t.tag)}`}
                aria-current={active?.toLowerCase() === t.tag.toLowerCase() ? 'page' : undefined}
                className="block py-3 hover:text-brand-700"
              >
                <span className="block font-bold text-ink">#{t.tag}</span>
                <span className="text-sm text-ink-muted">
                  {t.posts.toLocaleString('en-US')} post{t.posts === 1 ? '' : 's'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const STAGE: Record<ExamTrackerItem['stage'], string> = { admit: 'Admit card', exam: 'Exam', result: 'Result' };

/** Dark "Exam Calendar" (design 04): next admit / exam dates, Practice MCQ with AI. */
export function ExamCalendarCard({ items }: { items: ExamTrackerItem[] }) {
  return (
    <section aria-labelledby="exam-calendar" className="rounded-2xl bg-forest p-6 text-white">
      <div className="mb-2 flex items-center justify-between">
        <h2 id="exam-calendar" className="text-lg font-bold">
          Exam Calendar
        </h2>
        <CalendarDays className="h-5 w-5" aria-hidden />
      </div>
      {items.length === 0 ? (
        <p className="py-2 text-sm text-white/70">Samne kono exam date nei.</p>
      ) : (
        <ul className="divide-y divide-white/10">
          {items.map((e) => (
            <li key={`${e.href}-${e.stage}`}>
              <Link href={e.href} className="block py-3 hover:text-lime">
                <span className="block font-bold">{e.title}</span>
                <span className="text-sm text-white/70">
                  {e.date
                    ? new Date(e.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dhaka' })
                    : 'Date TBA'}{' '}
                  · {STAGE[e.stage]}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Button href="/ai" variant="lime" fullWidth className="mt-3">
        Practice MCQ with AI
      </Button>
    </section>
  );
}
