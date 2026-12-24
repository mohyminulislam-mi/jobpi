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
    <section className="py-16 lg:py-20">
      <Container>
        <SectionHeading
          eyebrow="Jobs by technology"
          title="Browse by Your Department"
          action={
            <div className="text-right">
              <p className="text-sm text-ink-muted">তোমার technology বেছে নাও, শুধু relevant job দেখো।</p>
              <Link
                href="/jobs"
                className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
              >
                All Technologies <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          }
        />

        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {TECHNOLOGIES.map(({ key, label, icon: Icon, tile }, i) => {
            const first = i === 0;
            const n = counts[key] ?? 0;
            return (
              <li key={key}>
                <Link
                  href={`/jobs/technology/${key}`}
                  className={cn(
                    'group flex h-full flex-col rounded-2xl border p-5 transition-all hover:-translate-y-0.5 hover:shadow-soft-lg',
                    first ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-ink',
                  )}
                >
                  <span
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-xl',
                      first ? 'bg-white/20 text-white' : tile,
                    )}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="mt-6 font-bold">{label}</span>
                  <span className="mt-0.5 flex items-center justify-between gap-2 text-xs">
                    <span className={first ? 'text-white/80' : 'text-ink-muted'}>
                      {n === 0 ? 'Job alert চালু রাখো' : `${n} ${n === 1 ? 'Job' : 'Jobs'} available`}
                    </span>
                    <ArrowRight
                      className={cn(
                        'h-4 w-4 transition-transform group-hover:translate-x-0.5',
                        first ? 'text-white' : 'text-ink-subtle',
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
