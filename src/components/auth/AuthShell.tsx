import type { ReactNode } from 'react';
import { Logo } from '@/components/site/Logo';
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
      <aside className="relative hidden flex-col overflow-hidden bg-hero-forest px-14 py-12 text-white lg:flex xl:px-20">
        <Logo tone="dark" />

        <div className="mt-24">
          <h1 className="text-5xl font-extrabold leading-[1.05] tracking-tight xl:text-6xl">
            Your diploma.
            <br />
            <span className="text-lime">Your career.</span>
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/70">
            {jobs ? `${toBanglaDigits(jobs)}টি diploma job, govt circular` : 'Diploma job, govt circular'} আর industrial attachment — সব এক জায়গায়।
          </p>
          {numbers.length > 0 && (
            <dl className="mt-10 flex gap-10">
              {numbers.map((s) => (
                <div key={s.label} className="flex flex-col-reverse">
                  <dt className="text-sm text-white/60">{s.label}</dt>
                  <dd className="text-3xl font-extrabold text-lime">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        <span
          className="pointer-events-none absolute -bottom-24 right-0 select-none font-serif text-[22rem] font-bold leading-none text-white/[0.04]"
          aria-hidden
        >
          π
        </span>
      </aside>

      <section className="flex flex-col justify-center bg-white px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-md">
          <Logo className="mb-10 lg:hidden" />
          {children}
        </div>
      </section>
    </div>
  );
}
