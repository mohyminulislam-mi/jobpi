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

const toneText = { danger: 'text-danger', warn: 'text-amber-700', ok: 'text-brand-600' } as const;

/**
 * "Govt Job Circulars" (design 01): the circular closing soonest as a big dark
 * card with a countdown, and the next ones as a list.
 */
export function GovtCirculars({ circulars, now }: { circulars: GovtCircular[]; now: Date }) {
  if (circulars.length === 0) return null;
  const [top] = circulars;
  const closingSoon = daysLeft(top.deadline, now) <= 7;
  const outlineDark =
    'inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white/10 px-5 text-[15px] font-semibold text-white transition-colors hover:bg-white/20';

  return (
    <section className="pb-14 lg:pb-[84px]">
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

        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <article className="relative min-w-0 overflow-hidden rounded-3xl bg-forest p-6 text-white sm:p-9">
            <span aria-hidden className="absolute -right-20 -top-20 h-[300px] w-[300px] rounded-full bg-lime/[0.09]" />
            <div className="relative">
              {closingSoon && (
                <span className="inline-flex rounded-lg bg-danger px-[9px] py-1 text-xs font-semibold text-white">
                  Closing Soon
                </span>
              )}
              <h3 className="mt-4 max-w-[400px] text-2xl font-extrabold leading-[1.18] tracking-[-0.02em] sm:text-[30px]">
                {top.title} — {top.posts} Posts
              </h3>
              <p className="mt-2.5 text-base text-white/65">
                {top.org} ({top.orgShort}) · {top.grade}
              </p>

              <div className="mt-5">
                <Countdown to={top.deadline} serverNow={now.toISOString()} />
              </div>

              <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-2 text-sm text-white/80">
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

          <ul className="flex min-w-0 flex-col gap-3 self-start">
            {circulars.map((c) => {
              const tone = deadlineTone(c.deadline, now);
              return (
                <li key={c.id}>
                  <Link
                    href={`/govt-circular/${c.slug}`}
                    className="flex items-center gap-4 rounded-2xl border border-line bg-white px-[18px] py-4 transition-shadow hover:shadow-soft"
                  >
                    <CompanyAvatar name={c.org} initials={avatarInitials(c.orgShort)} color={c.color} size="md" className="text-base" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-bold leading-6 text-ink">{c.title}</span>
                      <span className="block truncate text-sm leading-[18px] text-ink-muted">
                        {c.org} · {c.posts} posts
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className={cn('block text-[15px] font-bold leading-6', toneText[tone])}>{deadlineLabel(c.deadline, now)}</span>
                      <span className="block text-[13px] leading-[18px] text-ink-muted">Deadline</span>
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
