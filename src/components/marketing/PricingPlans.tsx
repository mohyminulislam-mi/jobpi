'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { Plan, PlanId } from '@/lib/types';

const taka = (n: number) => `৳${n.toLocaleString('en-US')}`;

/**
 * Plan cards with the Monthly / Yearly (-20%) switch (design 25). Paid plans
 * go to the Contact form with the plan picked until online payment (Step 24).
 */
export function PricingPlans({
  plans,
  yearlyDiscount,
  currentPlan,
  freeHref,
}: {
  plans: Plan[];
  yearlyDiscount: number;
  /** The logged-in employer's plan: its button says "Current plan". */
  currentPlan: PlanId | null;
  /** Free: sign up as employer, or Post a Job when already one. */
  freeHref: string;
}) {
  const [yearly, setYearly] = useState(false);
  const off = Math.round(yearlyDiscount * 100);

  return (
    <>
      <div className="flex justify-center">
        <div role="group" aria-label="Billing period" className="inline-flex rounded-2xl bg-white/10 p-1.5">
          {[false, true].map((y) => (
            <button
              key={String(y)}
              type="button"
              aria-pressed={yearly === y}
              onClick={() => setYearly(y)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition-colors',
                yearly === y ? 'bg-white text-forest shadow' : 'text-white hover:bg-white/10',
              )}
            >
              {y ? 'Yearly' : 'Monthly'}
              {y && <span className="rounded-md bg-lime px-2 py-0.5 text-xs text-forest">-{off}%</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="relative z-10 mt-12 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => {
          const dark = Boolean(p.popular);
          const monthly = p.price != null && p.price > 0 && yearly ? Math.round(p.price * (1 - yearlyDiscount)) : p.price;
          const current = currentPlan === p.id;
          const href =
            p.id === 'free'
              ? freeHref
              : currentPlan && p.price != null && p.price > 0
                ? `/employer/billing?plan=${p.id}` // logged-in employer: pay online (Step 24)
                : `/contact?type=employer&subject=plan&plan=${p.id}`;
          return (
            <section
              key={p.id}
              aria-labelledby={`plan-${p.id}`}
              className={cn(
                'flex flex-col rounded-3xl p-8 shadow-card',
                dark ? 'bg-forest text-white xl:-mt-4 xl:mb-4' : 'border border-line bg-white text-forest',
              )}
            >
              {dark && <span className="mb-3 self-start rounded-lg bg-lime px-2.5 py-1 text-xs font-bold text-forest">Most popular</span>}
              <h2 id={`plan-${p.id}`} className="text-2xl font-extrabold">
                {p.name}
              </h2>
              <p className={cn('text-sm', dark ? 'text-white/60' : 'text-ink-muted')}>{p.tagline}</p>
              <p className="mt-6 flex items-baseline gap-1">
                {monthly == null ? (
                  <span className="text-5xl font-extrabold tracking-tight">Custom</span>
                ) : (
                  <>
                    <span className="text-5xl font-extrabold tracking-tight">{taka(monthly)}</span>
                    <span className={cn('text-sm', dark ? 'text-white/60' : 'text-ink-muted')}>/{p.price ? 'month' : 'forever'}</span>
                  </>
                )}
              </p>
              <p className={cn('mt-1 h-5 text-xs', dark ? 'text-white/60' : 'text-ink-muted')}>
                {yearly && p.price ? `${taka(monthly! * 12)} billed yearly` : ''}
              </p>
              <ul className="mt-6 flex flex-1 flex-col gap-3">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-3 text-[15px]">
                    <Check className={cn('mt-0.5 h-5 w-5 shrink-0', dark ? 'text-lime' : 'text-brand-600')} aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
              {current ? (
                <span
                  className={cn(
                    'mt-8 flex h-14 items-center justify-center rounded-xl font-bold',
                    dark ? 'bg-white/10 text-white' : 'bg-brand-50 text-brand-700',
                  )}
                >
                  Current plan
                </span>
              ) : (
                <Link
                  href={href}
                  className={cn(
                    'mt-8 flex h-14 items-center justify-center rounded-xl font-bold transition-colors',
                    dark ? 'bg-lime text-forest hover:bg-lime-dark' : 'border border-line bg-white text-forest hover:bg-page',
                  )}
                >
                  {p.price == null ? 'Contact sales' : `Choose ${p.name}`}
                </Link>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
