import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { SectionHeading } from '@/components/ui';
import { cn } from '@/lib/cn';
import { TECHNOLOGIES } from '@/lib/constants';
import type { Technology } from '@/lib/types';

/** "Browse by Your Department" — technology cards, first one green (design 01). */
export function Departments({ counts }: { counts: Partial<Record<Technology, number>> }) {
  return (
    <section className="py-14 lg:py-[60px]">
      <Container>
        <SectionHeading
          eyebrow="Jobs by technology"
          title="Browse by Your Department"
          action={
            <div className="lg:text-right">
              <p className="text-base text-ink-muted">তোমার technology বেছে নাও, শুধু relevant job দেখো।</p>
              <Link
                href="/jobs"
                className="mt-1.5 inline-flex items-center gap-2 text-base font-semibold text-brand-600 hover:text-brand-700"
              >
                All Technologies <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          }
        />

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-[18px] lg:grid-cols-5">
          {TECHNOLOGIES.map(({ key, label, icon: Icon, tile }, i) => {
            const first = i === 0;
            const n = counts[key] ?? 0;
            return (
              <li key={key}>
                <Link
                  href={`/jobs/technology/${key}`}
                  className={cn(
                    'group flex h-full flex-col rounded-2xl border p-4 sm:p-[22px] transition-all hover:-translate-y-0.5 hover:shadow-soft-lg',
                    first ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-ink',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-[52px] w-[52px] items-center justify-center rounded-[14px]',
                      first ? 'bg-white/15 text-lime' : tile,
                    )}
                  >
                    <Icon className="h-[26px] w-[26px]" aria-hidden />
                  </span>
                  <span className="mt-3 text-lg font-bold leading-6">{label}</span>
                  <span className="flex items-center justify-between gap-2 text-[13px] leading-[18px] sm:text-sm sm:leading-[18px]">
                    <span className={first ? 'text-white/80' : 'text-ink-muted'}>
                      {n === 0 ? 'Job alert চালু রাখো' : `${n} ${n === 1 ? 'Job' : 'Jobs'} available`}
                    </span>
                    <ArrowRight
                      className={cn(
                        'h-[18px] w-[18px] shrink-0 transition-transform group-hover:translate-x-0.5',
                        first ? 'text-lime' : 'text-ink-subtle/70',
                      )}
                      aria-hidden
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}
