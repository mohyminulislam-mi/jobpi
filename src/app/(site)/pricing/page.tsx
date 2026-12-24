import type { Metadata } from 'next';
import { PricingPlans } from '@/components/marketing/PricingPlans';
import { Container } from '@/components/site/Container';
import { PageHero } from '@/components/site/PageHero';
import { Button } from '@/components/ui';
import { getCompany, getPricing, getSiteStats } from '@/lib/db';
import { statText } from '@/lib/stats';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = {
  title: 'Pricing — Hire Diploma Engineers',
  description: 'Student-দের জন্য সব free। Company-দের জন্য Free, Starter, Premium আর Enterprise plan; ad ও sponsor rate।',
  alternates: { canonical: '/pricing' },
};
export const dynamic = 'force-dynamic';

const amount = (n: number) => `৳${n.toLocaleString('en-US')}`;

/** Pricing (README 3.6, design 25): plan cards, Monthly / Yearly, ad price table. */
export default async function PricingPage() {
  const [pricing, stats, user] = await Promise.all([getPricing(), getSiteStats().catch(() => null), getSessionUser()]);
  const company = user?.role === 'employer' && user.companyId ? await getCompany(user.companyId) : null;
  const freeHref = user?.role === 'employer' ? '/employer/jobs/new' : '/register?role=employer';
  const reach = statText(stats?.diplomaEngineers);

  return (
    <div className="flex-1 bg-page">
      <PageHero
        align="center"
        overlap
        breadcrumb={[{ label: 'Employers', href: '/employer' }, { label: 'Pricing' }]}
        title="Hire diploma engineers, faster"
        subtitle="Students-দের জন্য সবকিছু free। Company-দের জন্য সহজ plan।"
      >
        {/* Room for the Monthly / Yearly switch, which PricingPlans pulls up over the hero. */}
        <div aria-hidden className="h-[51px]" />
      </PageHero>

      <Container className="relative z-10 -mt-[153px] pb-20">
        <PricingPlans
          plans={pricing.plans}
          yearlyDiscount={pricing.yearlyDiscount}
          currentPlan={company?.plan ?? null}
          freeHref={freeHref}
        />
        <p className="mt-5 text-center text-[13px] text-ink-muted">
          Online payment (bKash / SSLCommerz) শীঘ্রই আসছে — এখন plan choose করলে আমাদের team call করে activate করে দেবে।
        </p>

        <section id="advertise" aria-labelledby="advertise-title" className="mt-[52px] grid scroll-mt-24 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_707px] lg:gap-14">
          <div>
            <p className="text-[13px] font-bold uppercase tracking-[0.1em] text-brand-600">Advertise & Sponsor</p>
            <h2 id="advertise-title" className="mt-2 text-3xl font-extrabold leading-[1.2] tracking-[-0.03em] text-ink md:text-[40px]">
              Reach {reach && `${reach} `}diploma engineers
            </h2>
            <p className="mt-2.5 text-base leading-[26px] text-ink-muted">
              Coaching center, polytechnic institute, book publisher বা training — technology, division ও polytechnic অনুযায়ী target করে ad দিন।
            </p>
            <Button href="/contact?type=advertise&subject=advertise" className="mt-[18px]">
              Request ad slot
            </Button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
            <table className="w-full min-w-[30rem] text-left text-sm">
              <thead className="border-b border-line bg-page text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-semibold">Ad slot</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Size</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pricing.adRates.map((r) => (
                  <tr key={r.label}>
                    <th scope="row" className="px-4 py-4 font-semibold text-ink">{r.label}</th>
                    <td className="px-4 py-4 text-ink-soft">{r.size}</td>
                    <td className="px-4 py-4 font-semibold text-brand-600">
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
