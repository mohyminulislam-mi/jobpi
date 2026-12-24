import Link from 'next/link';
import { Bell, CalendarDays, ShieldCheck, UserRound } from 'lucide-react';
import { Button, Card, ProgressBar, UserAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import { DIVISION_LABEL, TECHNOLOGY_BY_KEY } from '@/lib/constants';
import type { DeadlineEvent, JobFilters } from '@/lib/db';
import { daysLeft, dayMonth } from '@/lib/format';
import { filterTitle } from '@/lib/jobQuery';
import type { Viewer } from '@/lib/session';
import { SaveAlertButton } from './SaveAlertButton';

/** Dark card top-right (design 02). Logged out → login prompt; employers/admins see nothing. */
export function ProfileStrengthCard({ viewer, loginHref }: { viewer: Viewer | null; loginHref: string }) {
  if (!viewer) {
    return (
      <Card tone="dark">
        <p className="text-lg font-bold">তোমার match % দেখো</p>
        <p className="mt-2 text-sm text-white/70">Login করলে প্রতিটা job-এ তোমার profile match আর eligibility দেখাবে।</p>
        <div className="mt-5 flex gap-2">
          <Button href={loginHref} variant="lime" className="flex-1">
            Login
          </Button>
          <Link
            href="/register"
            className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-white/20 text-sm font-semibold text-white hover:bg-white/10"
          >
            Sign Up
          </Link>
        </div>
      </Card>
    );
  }
  if (viewer.user.role !== 'student') return null;

  const p = viewer.profile;
  const strength = p?.completeness ?? 10;
  const line = p
    ? `Diploma in ${TECHNOLOGY_BY_KEY[p.technology].label}${viewer.user.division ? ` · ${DIVISION_LABEL[viewer.user.division]}` : ''}`
    : 'Profile setup বাকি';

  const cta = !p
    ? { href: '/onboarding', label: 'Setup Profile', icon: UserRound, text: 'Profile setup করলে job-এর সাথে match % দেখাবে।' }
    : !p.btebVerified
      ? { href: '/onboarding?step=diploma', label: 'Verify Diploma', icon: ShieldCheck, text: 'BTEB roll verify করলে recruiter-রা ৩x বেশি দেখবে।' }
      : strength < 100
        ? { href: '/profile/edit', label: 'Complete Profile', icon: UserRound, text: 'Profile 100% করলে match আরও ঠিক হবে।' }
        : null;

  return (
    <Card tone="dark">
      <div className="flex items-center gap-3">
        <UserAvatar name={viewer.user.name} src={viewer.user.avatar} color="teal" size="md" />
        <div className="min-w-0">
          <p className="truncate font-bold">{viewer.user.name}</p>
          <p className="text-xs text-white/70">{line}</p>
          {p?.institute && <p className="truncate text-xs text-white/70">{p.institute}</p>}
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between text-sm">
        <span>Profile strength</span>
        <span className="font-bold text-lime">{strength}%</span>
      </div>
      <ProgressBar value={strength} tone="gradient" track="dark" size="md" className="mt-2" label="Profile strength" />
      {cta && (
        <>
          <p className="mt-4 text-xs text-white/70">{cta.text}</p>
          <Button href={cta.href} variant="lime" icon={cta.icon} fullWidth className="mt-4">
            {cta.label}
          </Button>
        </>
      )}
    </Card>
  );
}

/** Next govt apply closings / exams (design 02). */
export function UpcomingDeadlines({ events, now }: { events: DeadlineEvent[]; now: Date }) {
  if (events.length === 0) return null;
  return (
    <Card>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-lg font-bold text-ink">Upcoming Deadlines</h2>
        <CalendarDays className="h-5 w-5 text-ink-muted" aria-hidden />
      </div>
      <ul className="divide-y divide-line">
        {events.map((e) => {
          const { day, month } = dayMonth(e.date);
          const soon = daysLeft(e.date, now) <= 5;
          return (
            <li key={`${e.href}-${e.note}`}>
              <Link href={e.href} className="flex items-center gap-3 py-[10px] hover:opacity-80">
                <span
                  className={cn(
                    'flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl',
                    soon ? 'bg-danger-soft text-danger' : 'bg-chip text-ink',
                  )}
                >
                  <span className="text-lg font-extrabold leading-none">{day}</span>
                  <span className="mt-0.5 text-[10px] font-semibold uppercase text-ink-soft">{month}</span>
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[15px] font-bold leading-5 text-ink">{e.title}</span>
                  <span className="block text-[13px] leading-[18px] text-ink-muted">{e.note}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** Lime "Job Alert চালু করো" card. With a search on, it saves that search. */
export function JobAlertCard({ filters, loggedIn, loginHref }: { filters: JobFilters; loggedIn: boolean; loginHref: string }) {
  const what = filterTitle(filters);
  return (
    <Card tone="lime">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest text-lime">
        <Bell className="h-5 w-5" aria-hidden />
      </span>
      <p className="mt-4 text-lg font-bold">Job Alert চালু করো</p>
      <p className="mt-2 text-sm text-forest/80">{what || 'তোমার technology'} — নতুন job আসলে notification পাবে।</p>
      {loggedIn && what ? (
        // key: a new search gets a fresh button
        <SaveAlertButton key={what} filters={filters} label={what} />
      ) : (
        <Button href={loggedIn ? '/notifications#settings' : loginHref} variant="dark" size="sm" fullWidth className="mt-4">
          Create Alert
        </Button>
      )}
    </Card>
  );
}
