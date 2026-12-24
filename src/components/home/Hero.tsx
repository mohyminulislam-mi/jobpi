import Link from 'next/link';
import { Cpu, Landmark, Briefcase, Cog, Ruler, Zap } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { PiMark } from '@/components/site/PiMark';
import { Badge, SearchBar } from '@/components/ui';
import { TECHNOLOGIES } from '@/lib/constants';
import { formatCount } from '@/lib/format';
import { statText } from '@/lib/stats';

export interface HeroConfig {
  headline: string;
  /** Part of the headline drawn in green with the lime underline. */
  highlight: string;
  subtitleBn: string;
  popularTags: string[];
}

interface HeroProps {
  config: HeroConfig;
  stats: { liveJobs: number; govtCircularsOpen: number };
}

const techOptions = TECHNOLOGIES.map((t) => ({ value: t.key, label: t.label }));

function Headline({ text, highlight }: { text: string; highlight: string }) {
  const i = highlight ? text.indexOf(highlight) : -1;
  if (i === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <span className="relative whitespace-nowrap text-brand-600">
        <span aria-hidden className="absolute inset-x-0 bottom-[0.1em] -z-10 h-[0.22em] bg-lime" />
        {highlight}
      </span>
      {text.slice(i + highlight.length)}
    </>
  );
}

/** Home hero (design 01): headline, search, popular chips, orbit illustration with floating stats. */
export function Hero({ config, stats }: HeroProps) {
  return (
    <section className="relative overflow-hidden bg-page bg-[radial-gradient(60%_90%_at_92%_12%,#D1FAE5_0%,rgba(209,250,229,0)_100%)]">
      <Container className="grid items-center gap-10 py-12 lg:grid-cols-[minmax(0,720px)_minmax(0,1fr)] lg:pb-16 lg:pt-[70px]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-line bg-white py-1.5 pl-1.5 pr-3.5 text-sm font-medium text-ink shadow-card">
            <Badge variant="new" size="sm" className="rounded-full px-2.5 text-[11px]">
              New
            </Badge>
            শুধুমাত্র Diploma ও Polytechnic চাকরি
          </p>

          <h1 className="relative z-0 mt-5 max-w-xl text-[40px] font-extrabold leading-[1.03] tracking-[-0.04em] text-ink sm:text-6xl lg:text-[68px]">
            <Headline text={config.headline} highlight={config.highlight} />
          </h1>
          <p className="mt-5 max-w-[580px] text-base text-ink-muted sm:text-lg sm:leading-[30px]">{config.subtitleBn}</p>

          <SearchBar
            action="/jobs"
            technologyOptions={techOptions}
            className="mt-8 shadow-[0_18px_40px_-12px_rgba(5,46,34,0.18)]"
          />

          {config.popularTags.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2.5 text-sm">
              <span className="font-medium text-ink-muted">Popular:</span>
              {config.popularTags.map((tag) => (
                <Link
                  key={tag}
                  href={`/jobs?q=${encodeURIComponent(tag)}`}
                  className="rounded-full border border-line bg-white px-3 py-[7px] font-semibold leading-5 text-ink transition-colors hover:border-brand-500 hover:text-brand-700"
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
  { Icon: Ruler, pos: 'left-[13%] top-[9%]', tile: 'bg-brand-600 -rotate-12' },
  { Icon: Zap, pos: 'right-[7%] top-[23%]', tile: 'bg-amber-500 rotate-12' },
  { Icon: Cpu, pos: 'left-0 top-[58%]', tile: 'bg-indigo-500 rotate-6' },
  { Icon: Cog, pos: 'right-[19%] bottom-[5%]', tile: 'bg-teal-600 rotate-[-8deg]' },
];

/** Decorative; hidden below lg. Numbers inside are real links to the matching pages. */
function Orbit({ stats }: Pick<HeroProps, 'stats'>) {
  const jobs = statText(stats.liveJobs);
  return (
    <div className="relative mx-auto hidden aspect-square w-full max-w-[430px] lg:block">
      <div aria-hidden className="absolute inset-0 rounded-full border border-dashed border-forest/25" />
      <div aria-hidden className="absolute inset-[16.5%] rounded-full border border-dashed border-forest/15" />

      {orbitIcons.map(({ Icon, pos, tile }) => (
        <span
          key={pos}
          aria-hidden
          className={`absolute ${pos} flex h-[52px] w-[52px] items-center justify-center rounded-[14px] text-white shadow-[0_12px_24px_-8px_rgba(5,46,34,0.35)] ${tile}`}
        >
          <Icon className="h-6 w-6" />
        </span>
      ))}

      <Link
        href="/jobs"
        className="absolute left-1/2 top-1/2 flex h-[150px] w-[150px] -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#13C784_0%,#00A86B_55%,#00935E_100%)] text-white shadow-[0_24px_50px_-12px_rgba(0,168,107,0.6)] ring-[16px] ring-brand-600/15 transition-transform hover:scale-105"
      >
        <PiMark bold className="h-7 text-lime" />
        <span className="mt-3 text-sm font-bold">Find Jobs</span>
      </Link>

      <Link
        href="/jobs"
        className="absolute -right-11 -top-9 flex items-center gap-3 rounded-2xl border border-line bg-white p-[18px] py-[14px] shadow-soft-lg"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-600">
          <Briefcase className="h-5 w-5" aria-hidden />
        </span>
        <span>
          {jobs && <span className="block text-2xl font-extrabold leading-7 text-ink">{jobs}</span>}
          <span className={jobs ? 'block text-[13px] text-ink-muted' : 'text-sm font-bold text-ink'}>Live Diploma Jobs</span>
        </span>
      </Link>

      <Link
        href="/govt-circular"
        className="absolute -bottom-4 -left-14 flex items-center gap-3 rounded-2xl border border-line bg-white p-[18px] py-[14px] shadow-soft-lg"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
          <Landmark className="h-5 w-5" aria-hidden />
        </span>
        <span>
          {stats.govtCircularsOpen > 0 && <span className="block text-2xl font-extrabold leading-7 text-ink">{formatCount(stats.govtCircularsOpen)}</span>}
          <span className={stats.govtCircularsOpen > 0 ? 'block text-[13px] text-ink-muted' : 'text-sm font-bold text-ink'}>
            Govt Circulars{stats.govtCircularsOpen > 0 && ' open'}
          </span>
        </span>
      </Link>
    </div>
  );
}
