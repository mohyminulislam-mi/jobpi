import type { Metadata } from 'next';
import Link from 'next/link';
import { GraduationCap, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { PiMark } from '@/components/site/PiMark';
import { getSiteStats } from '@/lib/db';
import { statText } from '@/lib/stats';

export const metadata: Metadata = {
  title: 'About — Diploma Engineer-দের job platform',
  description:
    'Polytechnic Info-এর অভিজ্ঞতা থেকে তৈরি jobpi.com.bd — শুধু diploma ও polytechnic graduate-দের জন্য job, internship আর govt circular।',
  alternates: { canonical: '/about' },
};
export const revalidate = 3600;

const VALUES = [
  {
    icon: ShieldCheck,
    tile: 'bg-brand-600/10 text-brand-600',
    title: 'Only Diploma Jobs',
    text: 'প্রতিটা job manually check হয় — শুধু diploma ও polytechnic relevant job publish হয়।',
  },
  {
    icon: Users,
    tile: 'bg-teal-600/10 text-teal-600',
    title: 'Community First',
    text: 'Polytechnic student, alumni আর recruiter — সবাই এক platform-এ connected।',
  },
  {
    icon: Sparkles,
    tile: 'bg-amber-500/10 text-amber-500',
    title: 'AI for Everyone',
    text: 'Bangla-তে career guidance, CV আর exam prep — students-দের জন্য free।',
  },
];

const TIMELINE = [
  { year: '2023', text: 'Polytechnic Info শুরু — Facebook page ও website' },
  { year: '2025', text: 'Internship company listing চালু' },
  { year: '2026', text: 'jobpi.com.bd launch — job, feed ও AI' },
  { year: '2027', text: 'Mobile app ও employer ATS' },
];

// Real people only. The section stays hidden while the list is empty, e.g.
// { name: 'Full Name', initials: 'FN', role: 'Founder & CEO', color: 'bg-brand-600' }
const TEAM: { name: string; initials: string; role: string; color: string }[] = [];

/** About (README 3.7, design 08). Numbers are live counts; small ones are left out (lib/stats.ts). */
export default async function AboutPage() {
  const stats = await getSiteStats().catch(() => null);
  const cards = [
    { value: statText(stats?.diplomaEngineers), label: 'Diploma Engineers' },
    { value: statText(stats?.companies), label: 'Hiring Companies' },
    { value: statText(stats?.polytechnics), label: 'Polytechnic Institutes' },
    { value: statText(stats?.hired), label: 'Successful Hires' },
  ].filter((c) => c.value !== null);

  return (
    <div className="flex-1 bg-page">
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(38%_100%_at_50%_0%,#D1FAE5_0%,rgba(209,250,229,0)_100%)]" />
        <Container className="relative pb-14 pt-16 text-center sm:pt-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1 text-[13px] font-semibold text-forest">
            <GraduationCap className="h-4 w-4" aria-hidden /> About jobpi.com.bd
          </span>
          <h1 className="mx-auto mt-5 max-w-[920px] text-4xl font-extrabold leading-[1.06] tracking-[-0.035em] text-forest sm:text-5xl lg:text-[62px]">
            We connect <span className="text-brand-600 lg:whitespace-nowrap">Diploma Engineers</span> with the jobs that build Bangladesh
          </h1>
          <p className="mx-auto mt-5 max-w-[720px] text-base text-ink-muted sm:text-lg sm:leading-[31px]">
            Polytechnic Info-এর অভিজ্ঞতা থেকে তৈরি jobpi — দেশের প্রথম platform যেখানে শুধুমাত্র diploma ও polytechnic graduates-দের জন্য job, internship আর govt circular।
          </p>
        </Container>
      </section>

      <Container className="pb-24">
        {cards.length > 1 && <ul className="mb-[90px] grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
          {cards.map((c) => (
            <li key={c.label} className="rounded-2xl border border-line bg-white px-4 py-7 text-center shadow-card sm:px-6 sm:pb-12">
              <p className="text-3xl font-extrabold leading-[48px] tracking-[-0.02em] text-brand-600 sm:text-[40px]">{c.value}</p>
              <p className="mt-3 text-[15px] text-ink-muted">{c.label}</p>
            </li>
          ))}
        </ul>}

        <section aria-labelledby="mission" className="grid items-center gap-10 lg:grid-cols-2 lg:gap-[50px]">
          <div>
            <p className="text-[13px] font-bold uppercase tracking-[0.1em] text-brand-600">Our Mission</p>
            <h2 id="mission" className="mt-2 text-3xl font-extrabold leading-[1.22] tracking-[-0.03em] text-forest sm:text-[40px]">
              Every diploma engineer deserves the right first job
            </h2>
            <p className="mt-4 text-base leading-[29px] text-ink-muted sm:text-[17px]">
              সাধারণ job site-এ diploma job হারিয়ে যায় B.Sc ও general job-এর ভিড়ে। আমরা technology-wise job, govt circular reminder, industrial attachment আর verified profile দিয়ে এই সমস্যার সমাধান করছি।
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/jobs" className="inline-flex h-11 items-center rounded-xl bg-brand-600 px-5 text-[15px] font-semibold text-white hover:bg-brand-700">
                Find Jobs
              </Link>
              <Link href="/pricing" className="inline-flex h-11 items-center rounded-xl border border-line bg-white px-5 text-[15px] font-semibold text-forest hover:bg-page">
                Hire Diploma Engineers
              </Link>
            </div>
          </div>
          <figure className="relative overflow-hidden rounded-3xl bg-forest p-7 text-white sm:p-9 lg:min-h-[420px]">
            <PiMark className="pointer-events-none absolute -bottom-28 -right-20 h-[250px] text-lime/[0.12] lg:-bottom-24" />
            <span className="rounded-lg bg-lime px-[9px] py-1 text-xs font-bold text-forest">Our Slogan</span>
            <blockquote className="relative mt-16 max-w-[280px] text-2xl font-extrabold leading-[1.35] sm:text-[30px]">“ডিপ্লোমা ইঞ্জিনিয়ার, দেশ গড়ার হাতিয়ার”</blockquote>
            <figcaption className="relative mt-4 text-[15px] text-white/65">— Polytechnic Info &amp; jobpi.com.bd</figcaption>
          </figure>
        </section>

        <section aria-labelledby="values" className="mt-[90px]">
          <p className="text-[13px] font-bold uppercase tracking-[0.1em] text-brand-600">What we stand for</p>
          <h2 id="values" className="mt-2 text-3xl font-extrabold leading-[1.22] tracking-[-0.03em] text-forest sm:text-[40px]">Our Values</h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {VALUES.map((v) => (
              <li key={v.title} className="rounded-2xl border border-line bg-white p-7 shadow-card">
                <span className={`flex h-[52px] w-[52px] items-center justify-center rounded-[14px] ${v.tile}`}>
                  <v.icon className="h-6 w-6" aria-hidden />
                </span>
                <h3 className="mt-5 text-[19px] font-bold text-forest">{v.title}</h3>
                <p className="mt-1.5 text-[15px] leading-[26px] text-ink-muted">{v.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="journey" className="mt-[90px]">
          <p className="text-[13px] font-bold uppercase tracking-[0.1em] text-brand-600">Journey</p>
          <h2 id="journey" className="mt-2 text-3xl font-extrabold leading-[1.22] tracking-[-0.03em] text-forest sm:text-[40px]">How we got here</h2>
          <ol className="relative mt-11 grid gap-8 border-l-[3px] border-brand-600 pl-8 md:grid-cols-4 md:gap-0 md:border-l-0 md:border-t-[3px] md:pl-0 md:pt-[18px]">
            {TIMELINE.map((t) => (
              <li key={t.year} className="relative md:pr-10">
                <span aria-hidden className="absolute -left-[43px] top-1 h-5 w-5 rounded-full border-[3px] border-brand-600 bg-lime md:-top-[27px] md:left-0" />
                <p className="text-base font-extrabold text-forest">{t.year}</p>
                <p className="mt-1 text-sm text-ink-muted">{t.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {TEAM.length > 0 && <section aria-labelledby="team" className="mt-[90px]">
          <p className="text-[13px] font-bold uppercase tracking-[0.1em] text-brand-600">The People</p>
          <h2 id="team" className="mt-2 text-3xl font-extrabold leading-[1.22] tracking-[-0.03em] text-forest sm:text-[40px]">Meet the Team</h2>
          <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {TEAM.map((m) => (
              <li key={m.name} className="rounded-2xl border border-line bg-white p-8 text-center shadow-card">
                <span className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full text-3xl font-extrabold text-white ${m.color}`} aria-hidden>
                  {m.initials}
                </span>
                <p className="mt-5 text-lg font-bold text-forest">{m.name}</p>
                <p className="text-sm text-ink-muted">{m.role}</p>
              </li>
            ))}
          </ul>
        </section>}
      </Container>
    </div>
  );
}
