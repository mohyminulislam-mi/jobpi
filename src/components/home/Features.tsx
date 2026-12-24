import Link from 'next/link';
import { Bell, ShieldCheck, Sparkles, Users, type LucideIcon } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { SectionHeading } from '@/components/ui';
import { cn } from '@/lib/cn';

const features: {
  icon: LucideIcon;
  title: string;
  body: string;
  href: string;
  card: string;
  tile: string;
  text: string;
}[] = [
  {
    icon: Sparkles,
    title: 'Ask Jobpi AI',
    body: 'CV review, viva prep, SAE exam MCQ practice — Bangla-তেও প্রশ্ন করা যাবে।',
    href: '/ai',
    card: 'bg-forest text-white',
    tile: 'bg-lime text-forest',
    text: 'text-white/70',
  },
  {
    icon: Users,
    title: 'Social Feed',
    body: 'Diploma engineers-দের community — site photo, job tips, exam question share করো।',
    href: '/feed',
    card: 'bg-brand-100 text-ink',
    tile: 'bg-brand-600 text-white',
    text: 'text-ink-muted',
  },
  {
    icon: ShieldCheck,
    title: 'Verified Diploma',
    body: 'BTEB roll দিয়ে verify করো — recruiter-রা আগে দেখবে verified profile।',
    href: '/onboarding',
    card: 'bg-white border border-line text-ink',
    tile: 'bg-brand-100 text-brand-600',
    text: 'text-ink-muted',
  },
  {
    icon: Bell,
    title: 'Smart Alerts',
    body: 'তোমার technology-র নতুন job বা govt circular আসলেই notification + SMS।',
    href: '/notifications',
    card: 'bg-lime text-forest',
    tile: 'bg-forest text-lime',
    text: 'text-forest/70',
  },
];

/** "Built for Diploma Engineers" (design 01). */
export function Features() {
  return (
    <section className="pb-14 lg:pb-[90px]">
      <Container>
        <SectionHeading eyebrow="More than a job board" title="Built for Diploma Engineers" />
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, body, href, card, tile, text }) => (
            <li key={title}>
              <Link
                href={href}
                className={cn(
                  'flex h-full min-h-[250px] flex-col rounded-3xl p-7 transition-transform hover:-translate-y-1',
                  card,
                )}
              >
                <span className={cn('flex h-[54px] w-[54px] items-center justify-center rounded-2xl', tile)}>
                  <Icon className="h-[26px] w-[26px]" aria-hidden />
                </span>
                <span className="mt-auto pt-8 text-xl font-bold tracking-[-0.01em]">{title}</span>
                <span className={cn('mt-1.5 text-[15px] leading-[23px]', text)}>{body}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
