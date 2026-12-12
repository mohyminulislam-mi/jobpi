import type { Metadata } from 'next';
import Link from 'next/link';
import { GraduationCap, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { getSiteStats } from '@/lib/db';
import { compactNumber } from '@/lib/format';

export const metadata: Metadata = {
  title: 'About — Diploma Engineers-er job platform',
  description:
    'Polytechnic Info-er obhiggota theke toiri jobpi.com.bd — shudhu diploma o polytechnic graduate-der jonno job, internship ar govt circular.',
  alternates: { canonical: '/about' },
};
export const revalidate = 3600;

const VALUES = [
  {
    icon: ShieldCheck,
    tile: 'bg-brand-50 text-brand-600',
    title: 'Only Diploma Jobs',
    text: 'প্রতিটা job manually check হয় — শুধু diploma ও polytechnic relevant job publish হয়।',
  },
  {
    icon: Users,
    tile: 'bg-teal-50 text-teal-600',
    title: 'Community First',
    text: 'Polytechnic student, alumni আর recruiter — সবাই এক platform-এ connected।',
  },
  {
    icon: Sparkles,
    tile: 'bg-amber-50 text-amber-500',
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

// Placeholder names until the team page content comes from the dashboard (Blog & Pages, Step 22).
const TEAM = [
  { initials: 'FO', role: 'Founder & CEO', color: 'bg-brand-600' },
  { initials: 'PR', role: 'Product', color: 'bg-teal-600' },
  { initials: 'LE', role: 'Engineering', color: 'bg-indigo-500' },
  { initials: 'CO', role: 'Community', color: 'bg-amber-500' },
];

const plus = (n: number) => `${compactNumber(n).toUpperCase()}+`;

/** About (README 3.7, design 08). Numbers come from the site's marketing stats. */
export default async function AboutPage() {
  const stats = await getSiteStats().catch(() => null);
  const cards = [
    { value: stats ? plus(stats.diplomaEngineers) : '—', label: 'Diploma Engineers' },
    { value: stats ? plus(stats.companies) : '—', label: 'Hiring Companies' },
    { value: stats ? plus(stats.polytechnics) : '—', label: 'Polytechnic Institutes' },
    { value: stats ? plus(stats.hired) : '—', label: 'Successful Hires' },
  ];

  return (
    <div className="flex-1 bg-page">
      <section className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-72 w-[40rem] -translate-x-1/2 rounded-full bg-brand-100/70 blur-3xl" />
        <Container className="relative pb-16 pt-16 text-center sm:pt-20">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-1.5 text-sm font-semibold text-forest">
            <GraduationCap className="h-4 w-4" aria-hidden /> About jobpi.com.bd
          </span>
          <h1 className="mx-auto mt-6 max-w-5xl text-4xl font-extrabold tracking-tight text-forest sm:text-6xl lg:text-7xl">
            We connect <span className="text-brand-600">Diploma Engineers</span> with the jobs that build Bangladesh
          </h1>
          <p className="mx-auto mt-6 max-w-3xl text-lg text-ink-muted">
            Polytechnic Info-এর অভিজ্ঞতা থেকে তৈরি jobpi — দেশের প্রথম platform যেখানে শুধুমাত্র diploma ও polytechnic graduates-দের জন্য job, internship আর govt circular।
          </p>
        </Container>
      </section>

      <Container className="pb-24">
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
          {cards.map((c) => (
            <li key={c.label} className="rounded-3xl border border-line bg-white px-6 py-10 text-center shadow-card">
              <p className="text-4xl font-extrabold tracking-tight text-brand-600 sm:text-5xl">{c.value}</p>
              <p className="mt-3 text-ink-muted">{c.label}</p>
            </li>
          ))}
        </ul>

        <section aria-labelledby="mission" className="mt-24 grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand-600">Our Mission</p>
            <h2 id="mission" className="mt-3 text-3xl font-extrabold tracking-tight text-forest sm:text-5xl">
              Every diploma engineer deserves the right first job
            </h2>
            <p className="mt-5 text-lg text-ink-muted">
              সাধারণ job site-এ diploma job হারিয়ে যায় B.Sc ও general job-এর ভিড়ে। আমরা technology-wise job, govt circular reminder, industrial attachment আর verified profile দিয়ে এই সমস্যার সমাধান করছি।
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/jobs" className="inline-flex h-12 items-center rounded-xl bg-brand-600 px-6 font-bold text-white hover:bg-brand-700">
                Find Jobs
              </Link>
              <Link href="/pricing" className="inline-flex h-12 items-center rounded-xl border border-line bg-white px-6 font-bold text-forest hover:bg-page">
                Hire Diploma Engineers
              </Link>
            </div>
          </div>
          <figure className="relative overflow-hidden rounded-3xl bg-forest p-10 text-white sm:p-12 lg:min-h-[24rem]">
            <span aria-hidden className="pointer-events-none absolute -bottom-16 right-0 select-none font-serif text-[260px] font-bold leading-none text-brand-500/20">
              π
            </span>
            <span className="rounded-lg bg-lime px-2.5 py-1 text-xs font-bold text-forest">Our Slogan</span>
            <blockquote className="relative mt-16 text-3xl font-extrabold leading-snug sm:text-4xl">“ডিপ্লোমা ইঞ্জিনিয়ার, দেশ গড়ার হাতিয়ার”</blockquote>
            <figcaption className="relative mt-4 text-white/70">— Polytechnic Info &amp; jobpi.com.bd</figcaption>
          </figure>
        </section>

        <section aria-labelledby="values" className="mt-24">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand-600">What we stand for</p>
          <h2 id="values" className="mt-3 text-3xl font-extrabold tracking-tight text-forest sm:text-5xl">Our Values</h2>
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {VALUES.map((v) => (
              <li key={v.title} className="rounded-3xl border border-line bg-white p-8 shadow-card">
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${v.tile}`}>
                  <v.icon className="h-6 w-6" aria-hidden />
                </span>
                <h3 className="mt-6 text-xl font-bold text-forest">{v.title}</h3>
                <p className="mt-2 text-ink-muted">{v.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="journey" className="mt-24">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand-600">Journey</p>
          <h2 id="journey" className="mt-3 text-3xl font-extrabold tracking-tight text-forest sm:text-5xl">How we got here</h2>
          <ol className="relative mt-12 grid gap-8 border-l-2 border-brand-500 pl-8 md:grid-cols-4 md:border-l-0 md:border-t-2 md:pl-0 md:pt-8">
            {TIMELINE.map((t) => (
              <li key={t.year} className="relative">
                <span aria-hidden className="absolute -left-[2.6rem] top-1 h-5 w-5 rounded-full border-4 border-brand-600 bg-lime md:-top-[2.65rem] md:left-0" />
                <p className="text-lg font-extrabold text-forest">{t.year}</p>
                <p className="mt-1 text-sm text-ink-muted">{t.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="team" className="mt-24">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand-600">The People</p>
          <h2 id="team" className="mt-3 text-3xl font-extrabold tracking-tight text-forest sm:text-5xl">Meet the Team</h2>
          <ul className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {TEAM.map((m) => (
              <li key={m.role} className="rounded-3xl border border-line bg-white p-8 text-center shadow-card">
                <span className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full text-3xl font-extrabold text-white ${m.color}`} aria-hidden>
                  {m.initials}
                </span>
                <p className="mt-5 text-lg font-bold text-forest">Team Member</p>
                <p className="text-sm text-ink-muted">{m.role}</p>
              </li>
            ))}
          </ul>
        </section>
      </Container>
    </div>
  );
}
