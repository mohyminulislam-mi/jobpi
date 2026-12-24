import { Briefcase, Building2, GraduationCap, Landmark, Users, type LucideIcon } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { formatCount } from '@/lib/format';
import { statText } from '@/lib/stats';

interface Stats {
  liveJobs: number;
  govtCircularsOpen: number;
  companies: number;
  diplomaEngineers: number;
  polytechnics: number;
}

/** Dark strip under the hero (design 01). Small counts are left out; under three numbers the strip is not shown. */
export function StatsStrip({ stats }: { stats: Stats }) {
  const all: { icon: LucideIcon; value: string | null; label: string }[] = [
    { icon: Briefcase, value: statText(stats.liveJobs), label: 'Live Jobs' },
    // A handful of open circulars is normal, so any number is worth showing
    { icon: Landmark, value: stats.govtCircularsOpen > 0 ? formatCount(stats.govtCircularsOpen) : null, label: 'Govt Circulars' },
    { icon: Building2, value: statText(stats.companies), label: 'Companies' },
    { icon: Users, value: statText(stats.diplomaEngineers), label: 'Diploma Engineers' },
    { icon: GraduationCap, value: statText(stats.polytechnics), label: 'Polytechnic Institutes' },
  ];
  const items = all.filter((i) => i.value !== null);
  if (items.length < 3) return null;
  return (
    <section className="bg-forest text-white">
      <Container>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8 py-9 sm:grid-cols-3 lg:flex lg:justify-around">
          {items.map(({ icon: Icon, value, label }) => (
            <div key={label} className="flex items-center gap-3 sm:gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-lime/[0.12] text-lime sm:h-[52px] sm:w-[52px]">
                <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden />
              </span>
              <div>
                <dd className="text-xl font-extrabold leading-none tracking-[-0.02em] sm:text-[30px]">{value}</dd>
                <dt className="mt-1.5 text-xs text-white/60 sm:text-sm">{label}</dt>
              </div>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
