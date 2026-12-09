import { Briefcase, Building2, GraduationCap, Landmark, Users, type LucideIcon } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { formatCount } from '@/lib/format';

interface Stats {
  liveJobs: number;
  govtCircularsOpen: number;
  companies: number;
  diplomaEngineers: number;
  polytechnics: number;
}

/** Dark strip under the hero (design 01). */
export function StatsStrip({ stats }: { stats: Stats }) {
  const items: { icon: LucideIcon; value: string; label: string }[] = [
    { icon: Briefcase, value: formatCount(stats.liveJobs, true), label: 'Live Jobs' },
    { icon: Landmark, value: formatCount(stats.govtCircularsOpen), label: 'Govt Circulars' },
    { icon: Building2, value: formatCount(stats.companies, true), label: 'Companies' },
    { icon: Users, value: formatCount(stats.diplomaEngineers, true), label: 'Diploma Engineers' },
    { icon: GraduationCap, value: formatCount(stats.polytechnics, true), label: 'Polytechnic Institutes' },
  ];
  return (
    <section className="bg-forest text-white">
      <Container>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-8 py-10 sm:grid-cols-3 lg:grid-cols-5">
          {items.map(({ icon: Icon, value, label }) => (
            <div key={label} className="flex items-center gap-3 sm:gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lime sm:h-12 sm:w-12">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <dd className="text-xl font-extrabold leading-none sm:text-3xl">{value}</dd>
                <dt className="mt-1 text-xs text-white/60">{label}</dt>
              </div>
            </div>
          ))}
        </dl>
      </Container>
    </section>
  );
}
