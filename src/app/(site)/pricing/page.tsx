import type { Metadata } from 'next';
import Link from 'next/link';
import { PricingPlans } from '@/components/marketing/PricingPlans';
import { Container } from '@/components/site/Container';
import { Breadcrumb } from '@/components/ui';
import { getCompany, getPricing, getSiteStats } from '@/lib/db';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = {
  title: 'Pricing — Hire Diploma Engineers',
  description: 'Students-der jonno sob free. Company-der jonno Free, Starter, Premium ar Enterprise plan; ad o sponsor rate.',
  alternates: { canonical: '/pricing' },
};
export const dynamic = 'force-dynamic';

const amount = (n: number) => `৳${n.toLocaleString('en-US')}`;

/** Pricing (README 3.6, design 25): plan cards, Monthly / Yearly, ad price table. */
export default async function PricingPage() {
  const [pricing, stats, user] = await Promise.all([getPricing(), getSiteStats().catch(() => null), getSessionUser()]);
  const company = user?.role === 'employer' && user.companyId ? await getCompany(user.companyId) : null;
  const freeHref = user?.role === 'employer' ? '/employer/jobs/new' : '/register?role=employer';
  const reach = stats?.diplomaEngineers ? `${stats.diplomaEngineers.toLocaleString('en-US')}+` : 'hajar hajar';

  return (
    <div className="flex-1 bg-page">
      <section className="relative overflow-hidden bg-hero-forest pb-48 pt-14 text-white">
        <span aria-hidden className="pointer-events-none absolute -bottom-10 right-[6%] select-none font-serif text-[300px] font-bold leading-none text-white/[0.05]">
          π
        </span>
        <Container className="relative text-center">
          <Breadcrumb tone="dark" items={[{ label: 'Employers', href: '/employer' }, { label: 'Pricing' }]} className="flex justify-center" />
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight md:text-6xl">Hire diploma engineers, faster</h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-white/70">Students-দের জন্য সবকিছু free। Company-দের জন্য সহজ plan।</p>
        </Container>
      </section>

      <Container className="-mt-40 pb-20">
        <PricingPlans
          plans={pricing.plans}
          yearlyDiscount={pricing.yearlyDiscount}
          currentPlan={company?.plan ?? null}
          freeHref={freeHref}
        />
        <p className="mt-6 text-center text-sm text-ink-muted">
          Online payment (bKash / SSLCommerz) shighroi ashche — ekhon plan choose korle amader team call kore activate kore debe.
        </p>

        <section id="advertise" aria-labelledby="advertise-title" className="mt-24 grid scroll-mt-24 items-center gap-10 lg:grid-cols-[1fr_1.15fr]">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand-600">Advertise & Sponsor</p>
            <h2 id="advertise-title" className="mt-3 text-4xl font-extrabold tracking-tight text-forest md:text-5xl">
              Reach {reach} diploma engineers
            </h2>
            <p className="mt-4 text-lg text-ink-muted">
              Coaching center, polytechnic institute, book publisher বা training — technology, division ও polytechnic অনুযায়ী target করে ad দিন।
            </p>
            <Link
              href="/contact?type=advertise&subject=advertise"
              className="mt-8 inline-flex h-12 items-center rounded-xl bg-brand-600 px-6 font-bold text-white hover:bg-brand-700"
            >
              Request ad slot
            </Link>
          </div>
          <div className="overflow-x-auto rounded-3xl border border-line bg-white shadow-card">
            <table className="w-full min-w-[30rem] text-left">
              <thead className="bg-page text-xs font-bold uppercase tracking-wider text-ink-muted">
                <tr>
                  <th scope="col" className="px-6 py-4">Ad slot</th>
                  <th scope="col" className="px-6 py-4">Size</th>
                  <th scope="col" className="px-6 py-4">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pricing.adRates.map((r) => (
                  <tr key={r.label}>
                    <th scope="row" className="px-6 py-5 font-bold text-forest">{r.label}</th>
                    <td className="px-6 py-5 text-ink">{r.size}</td>
                    <td className="px-6 py-5 font-bold text-brand-600">
                      {amount(r.price)} / {r.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </Container>
    </div>
  );
}
