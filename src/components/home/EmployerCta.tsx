import Link from 'next/link';
import { Container } from '@/components/site/Container';
import { PiMark } from '@/components/site/PiMark';
import { Button } from '@/components/ui';
import { toBanglaDigits } from '@/lib/format';
import { statText } from '@/lib/stats';

/** "Hiring Diploma Engineers?" green band at the bottom of Home (design 01). */
export function EmployerCta({ engineers }: { engineers: number }) {
  const count = statText(engineers);
  return (
    <section className="pb-14 lg:pb-[90px]">
      <Container>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-600 to-teal-600 px-6 py-10 text-white sm:px-[60px] sm:py-[52px]">
          <PiMark className="pointer-events-none absolute right-[27%] top-[75px] h-[178px] text-white/[0.08]" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-3xl font-extrabold leading-[1.2] tracking-[-0.03em] sm:text-[38px]">Hiring Diploma Engineers?</h2>
              <p className="mt-3 text-white/85 sm:text-[17px]">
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
                className="inline-flex h-[52px] items-center justify-center rounded-[14px] bg-white/15 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-white/25"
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
