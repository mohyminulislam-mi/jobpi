import Link from 'next/link';
import { ArrowRight, Banknote, Bell, CalendarDays, FileText, GraduationCap } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { Button, CompanyAvatar, SectionHeading } from '@/components/ui';
import { cn } from '@/lib/cn';
import { avatarInitials, technologyLabel } from '@/lib/constants';
import { daysLeft, deadlineLabel, deadlineTone } from '@/lib/format';
import { hasPdf } from '@/components/circulars/shared';
import type { GovtCircular } from '@/lib/types';
import { Countdown } from './Countdown';

const toneText = { danger: 'text-danger', warn: 'text-amber-600', ok: 'text-brand-600' } as const;

/**
 * "Govt Job Circulars" (design 01): the circular closing soonest as a big dark
 * card with a countdown, and the next ones as a list.
 */
export function GovtCirculars({ circulars, now }: { circulars: GovtCircular[]; now: Date }) {
  if (circulars.length === 0) return null;
  const [top] = circulars;
  const closingSoon = daysLeft(top.deadline, now) <= 7;
  const outlineDark =
    'inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-white/20 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/10';

  return (
    <section className="pb-16 lg:pb-20">
      <Container>
        <SectionHeading
          eyebrow="Sarkari chakri"
          title="Govt Job Circulars"
          action={
            <Button href="/govt-circular" variant="outline" iconRight={ArrowRight}>
              View All Circulars
            </Button>
          }
        />

        <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
          <article className="relative min-w-0 overflow-hidden rounded-3xl bg-forest p-7 text-white sm:p-8">
            <span aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/[0.04]" />
            <div className="relative">
              {closingSoon && (
                <span className="inline-flex rounded-md bg-danger px-2 py-0.5 text-[11px] font-semibold text-white">
                  Closing Soon
                </span>
              )}
              <h3 className="mt-4 text-2xl font-extrabold leading-tight sm:text-3xl">
                {top.title} — {top.posts} Posts
              </h3>
              <p className="mt-2 text-sm text-white/60">
                {top.org} ({top.orgShort}) · {top.grade}
              </p>

              <div className="mt-6">
                <Countdown to={top.deadline} serverNow={now.toISOString()} />
              </div>

              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-white/80">
                <li className="flex items-center gap-1.5">
                  <Banknote className="h-4 w-4" aria-hidden /> {top.salary}
                </li>
                <li className="flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4" aria-hidden /> Diploma in {technologyLabel(top.technology)}
                </li>
                <li className="flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4" aria-hidden /> Age ≤ {top.ageMax}
                </li>
              </ul>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button href={`/govt-circular/${top.slug}`} variant="lime" iconRight={ArrowRight}>
                  Apply Guide
                </Button>
                {hasPdf(top) && (
                  <a href={top.pdfUrl} target="_blank" rel="noopener noreferrer" className={outlineDark}>
                    <FileText className="h-4 w-4" aria-hidden /> Circular PDF
                  </a>
                )}
                <Link href={`/govt-circular/${top.slug}#remind`} className={outlineDark}>
                  <Bell className="h-4 w-4" aria-hidden /> Remind me
                </Link>
              </div>
            </div>
          </article>

          <ul className="flex min-w-0 flex-col gap-3">
            {circulars.map((c) => {
              const tone = deadlineTone(c.deadline, now);
              return (
                <li key={c.id}>
                  <Link
                    href={`/govt-circular/${c.slug}`}
                    className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 transition-shadow hover:shadow-soft"
                  >
                    <CompanyAvatar name={c.org} initials={avatarInitials(c.orgShort)} color={c.color} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-ink">{c.title}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        {c.org} · {c.posts} posts
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className={cn('block text-sm font-bold', toneText[tone])}>{deadlineLabel(c.deadline, now)}</span>
                      <span className="text-[11px] text-ink-subtle">Deadline</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </Container>
    </section>
  );
}
