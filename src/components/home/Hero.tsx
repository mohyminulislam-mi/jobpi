import Link from 'next/link';
import { Check, Cpu, Landmark, Briefcase, Ruler, Zap, Snowflake } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { Badge, SearchBar } from '@/components/ui';
import { TECHNOLOGIES } from '@/lib/constants';
import { formatCount } from '@/lib/format';

export interface HeroConfig {
  headline: string;
  /** Part of the headline drawn in green with the lime underline. */
  highlight: string;
  subtitleBn: string;
  popularTags: string[];
}

interface HeroProps {
  config: HeroConfig;
  stats: { liveJobs: number; govtCircularsOpen: number; hiredToday: number };
}

const techOptions = TECHNOLOGIES.map((t) => ({ value: t.key, label: t.label }));

function Headline({ text, highlight }: { text: string; highlight: string }) {
  const i = highlight ? text.indexOf(highlight) : -1;
  if (i === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="relative whitespace-nowrap text-brand-600">
        <span aria-hidden className="absolute inset-x-0 bottom-[0.08em] -z-10 h-[0.28em] rounded-sm bg-lime" />
        {highlight}
      </span>
      {text.slice(i + highlight.length)}
    </>
  );
}

/** Home hero (design 01): headline, search, popular chips, orbit illustration with floating stats. */
export function Hero({ config, stats }: HeroProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-brand-50 via-white to-page">
      <Container className="grid items-center gap-12 py-14 lg:grid-cols-[1.3fr_1fr] lg:py-20">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-xs font-medium text-ink shadow-card">
            <Badge variant="new" size="sm" className="rounded-full">
              New
            </Badge>
            শুধুমাত্র Diploma ও Polytechnic চাকরি
          </p>

          <h1 className="relative z-0 mt-6 max-w-xl text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            <Headline text={config.headline} highlight={config.highlight} />
          </h1>
          <p className="mt-5 max-w-lg text-base text-ink-muted sm:text-lg">{config.subtitleBn}</p>

          <SearchBar
            action="/jobs"
            technologyOptions={techOptions}
            className="mt-8 max-w-2xl"
          />

          {config.popularTags.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-medium text-ink-muted">Popular:</span>
              {config.popularTags.map((tag) => (
                <Link
                  key={tag}
                  href={`/jobs?q=${encodeURIComponent(tag)}`}
                  className="rounded-full border border-line bg-white px-3 py-1.5 font-medium text-ink transition-colors hover:border-brand-500 hover:text-brand-700"
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}
        </div>

        <Orbit stats={stats} />
      </Container>
    </section>
  );
}

const orbitIcons = [
  { Icon: Ruler, pos: 'left-[22%] top-[10%]', tile: 'bg-brand-600 -rotate-12' },
  { Icon: Zap, pos: 'right-[12%] top-[22%]', tile: 'bg-amber-500 rotate-12' },
  { Icon: Cpu, pos: 'left-[8%] top-[52%]', tile: 'bg-violet-500 -rotate-6' },
  { Icon: Snowflake, pos: 'right-[16%] bottom-[14%]', tile: 'bg-teal-600 rotate-6' },
];

/** Decorative; hidden below lg. Numbers inside are real links to the matching pages. */
function Orbit({ stats }: Pick<HeroProps, 'stats'>) {
  return (
    <div className="relative mx-auto hidden aspect-square w-full max-w-[460px] lg:block">
      <div aria-hidden className="absolute inset-[6%] rounded-full border border-brand-200/70" />
      <div aria-hidden className="absolute inset-[22%] rounded-full border border-brand-200" />

      {orbitIcons.map(({ Icon, pos, tile }) => (
        <span
          key={pos}
          aria-hidden
          className={`absolute ${pos} flex h-12 w-12 items-center justify-center rounded-xl text-white shadow-soft-lg ${tile}`}
        >
          <Icon className="h-5 w-5" />
        </span>
      ))}

      <Link
        href="/jobs"
        className="absolute left-1/2 top-1/2 flex h-40 w-40 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-800 text-white shadow-[0_20px_60px_-10px_rgba(0,168,107,0.55)] ring-[14px] ring-brand-100/70 transition-transform hover:scale-105"
      >
        <span className="font-serif text-5xl font-bold leading-none text-lime">π</span>
        <span className="mt-2 text-sm font-semibold">Find Jobs</span>
      </Link>

      <Link
        href="/jobs"
        className="absolute -right-4 top-0 flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-soft-lg"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Briefcase className="h-5 w-5" aria-hidden />
        </span>
        <span>
          <span className="block text-xl font-extrabold leading-none text-ink">{formatCount(stats.liveJobs, true)}</span>
          <span className="text-xs text-ink-muted">Live Diploma Jobs</span>
        </span>
      </Link>

      <p className="absolute -right-2 top-[46%] flex items-center gap-2 rounded-full bg-forest py-2 pl-2 pr-4 text-sm font-semibold text-white shadow-soft-lg">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lime text-forest">
          <Check className="h-4 w-4" aria-hidden />
        </span>
        {formatCount(stats.hiredToday)} Hired Today
      </p>

      <Link
        href="/govt-circular"
        className="absolute bottom-[8%] left-[-4%] flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3 shadow-soft-lg"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
          <Landmark className="h-5 w-5" aria-hidden />
        </span>
        <span>
          <span className="block text-xl font-extrabold leading-none text-ink">{stats.govtCircularsOpen}</span>
          <span className="text-xs text-ink-muted">Govt Circulars open</span>
        </span>
      </Link>
    </div>
  );
}
