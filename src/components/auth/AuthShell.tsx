import type { ReactNode } from 'react';
import { Logo } from '@/components/site/Logo';
import { PiMark } from '@/components/site/PiMark';
import type { SiteStats } from '@/lib/db';
import { toBanglaDigits } from '@/lib/format';
import { statText } from '@/lib/stats';

/**
 * Login / Register split screen (design 19): dark brand panel on the left
 * (desktop only), form on the right. `stats` is null when the API is down.
 * Numbers that are missing or still small (lib/stats.ts) are left out.
 */
export function AuthShell({ stats, children }: { stats: SiteStats | null; children: ReactNode }) {
  const jobs = statText(stats?.liveJobs);
  const numbers = [
    { value: statText(stats?.diplomaEngineers), label: 'Engineers' },
    { value: statText(stats?.companies), label: 'Companies' },
    { value: statText(stats?.hired), label: 'Hired' },
  ].filter((s) => s.value !== null);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden flex-col overflow-hidden bg-hero-forest px-12 py-[60px] text-white lg:flex xl:px-[70px]">
        <Logo tone="dark" />

        <div className="mt-[88px]">
          <h1 className="text-[42px] font-bold leading-[1.15] tracking-[-0.03em] xl:text-5xl xl:leading-[1.15]">
            Your diploma.
            <br />
            <span className="text-lime">Your career.</span>
          </h1>
          <p className="mt-5 max-w-[470px] text-[17px] leading-[27px] text-white/65">
            {jobs ? `${toBanglaDigits(jobs)}টি diploma job, govt circular` : 'Diploma job, govt circular'} আর industrial attachment — সব এক জায়গায়।
          </p>
          {numbers.length > 0 && (
            <dl className="mt-9 flex gap-8">
              {numbers.map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className="text-[13px] text-white/60">{s.label}</dt>
                  <dd className="text-[28px] font-bold leading-9 text-lime">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <PiMark className="pointer-events-none absolute -bottom-10 -right-9 h-[286px] text-lime/[0.1]" />
      </aside>

      <section className="flex flex-col justify-center bg-white px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-[480px]">
          <Logo className="mb-10 lg:hidden" />
          {children}
        </div>
      </section>
    </div>
  );
}
