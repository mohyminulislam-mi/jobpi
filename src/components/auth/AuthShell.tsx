import type { ReactNode } from 'react';
import { Logo } from '@/components/site/Logo';
import { UserAvatar } from '@/components/ui';
import type { SiteStats } from '@/lib/db';
import { compactNumber, formatCount, toBanglaDigits } from '@/lib/format';

const big = (n: number) => compactNumber(n).toUpperCase();

/**
 * Login / Register split screen (design 19): dark brand panel on the left
 * (desktop only), form on the right. `stats` is null when the API is down;
 * the numbers are then left out rather than breaking login.
 */
export function AuthShell({ stats, children }: { stats: SiteStats | null; children: ReactNode }) {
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
          {stats && (
            <>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-white/70">
                {toBanglaDigits(formatCount(stats.liveJobs))}+ diploma job, {toBanglaDigits(stats.govtCircularsOpen)}টি govt
                circular আর {toBanglaDigits(stats.internships)}টি industrial attachment তোমার অপেক্ষায়।
              </p>
              <dl className="mt-10 flex gap-10">
                {[
                  { value: big(stats.diplomaEngineers), label: 'Engineers' },
                  { value: `${formatCount(stats.companies)}+`, label: 'Companies' },
                  { value: big(stats.hired ?? 0), label: 'Hired' },
                ].map((s) => (
                  <div key={s.label} className="flex flex-col-reverse">
                    <dt className="text-sm text-white/60">{s.label}</dt>
                    <dd className="text-3xl font-extrabold text-lime">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>

        <figure className="relative z-10 mt-auto rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-sm">
          <blockquote className="text-lg text-white/90">
            “jobpi-তে profile verify করার ২ সপ্তাহের মধ্যে site supervisor-এর job পেয়েছি।”
          </blockquote>
          <figcaption className="mt-4 flex items-center gap-3">
            <UserAvatar name="Tanvir S." color="orange" size="md" />
            <span>
              <span className="block font-bold">Tanvir S.</span>
              <span className="text-sm text-white/60">Diploma in Civil · Rajshahi</span>
            </span>
          </figcaption>
        </figure>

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
