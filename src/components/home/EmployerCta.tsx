import Link from 'next/link';
import { Container } from '@/components/site/Container';
import { Button } from '@/components/ui';
import { toBanglaDigits } from '@/lib/format';
import { statText } from '@/lib/stats';

/** "Hiring Diploma Engineers?" green band at the bottom of Home (design 01). */
export function EmployerCta({ engineers }: { engineers: number }) {
  const count = statText(engineers);
  return (
    <section className="pb-20">
      <Container>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-600 to-teal-600 px-8 py-12 text-white sm:px-12">
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-16 right-[30%] select-none font-serif text-[220px] font-bold leading-none text-white/[0.07]"
          >
            π
          </span>
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Hiring Diploma Engineers?</h2>
              <p className="mt-2 text-white/85">
                Job post করো, technology অনুযায়ী verified candidate filter করো
                {count && <> — {toBanglaDigits(count)} জন diploma engineer অপেক্ষায়</>}।
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button href="/employer/jobs/new" variant="lime" size="lg">
                Post a Job — Free
              </Button>
              <Link
                href="/pricing"
                className="inline-flex h-12 items-center justify-center rounded-xl bg-white/15 px-6 font-semibold text-white transition-colors hover:bg-white/25"
              >
                See Pricing
              </Link>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
