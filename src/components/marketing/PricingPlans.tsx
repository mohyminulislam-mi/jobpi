'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui';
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
        <div role="group" aria-label="Billing period" className="inline-flex h-11 rounded-[14px] bg-white/10 p-1">
          {[false, true].map((y) => (
            <button
              key={String(y)}
              type="button"
              aria-pressed={yearly === y}
              onClick={() => setYearly(y)}
              className={cn(
                'inline-flex cursor-pointer items-center gap-2 rounded-[10px] px-3.5 text-sm font-semibold transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime',
                yearly === y ? 'bg-white text-ink' : 'text-white hover:bg-white/10',
              )}
            >
              {y ? 'Yearly' : 'Monthly'}
              {y && <span className="rounded-lg bg-lime px-2 py-0.5 text-xs text-forest">-{off}%</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-[50px] grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => {
          const dark = Boolean(p.popular);
          const monthly = p.price != null && p.price > 0 && yearly ? Math.round(p.price * (1 - yearlyDiscount)) : p.price;
          const current = currentPlan === p.id;
          const cycle = yearly && p.price ? '&cycle=yearly' : '';
          const href =
            p.id === 'free'
              ? freeHref
              : currentPlan && p.price != null && p.price > 0
                ? `/employer/billing?plan=${p.id}${cycle}` // logged-in employer: pay online (Step 24)
                : `/contact?type=employer&subject=plan&plan=${p.id}${cycle}`;
          return (
            <section
              key={p.id}
              aria-labelledby={`plan-${p.id}`}
              className={cn(
                'flex flex-col rounded-2xl p-[29px] shadow-card',
                dark ? 'bg-forest text-white xl:-mt-3 xl:mb-3' : 'border border-line bg-white text-ink',
              )}
            >
              {dark && <Badge variant="featured" className="mb-2 self-start">Most popular</Badge>}
              <h2 id={`plan-${p.id}`} className="text-xl font-bold leading-[26px]">
                {p.name}
              </h2>
              <p className={cn('text-[13px] leading-[18px]', dark ? 'text-white/60' : 'text-ink-muted')}>{p.tagline}</p>
              <p className="mt-4 flex items-baseline gap-1 leading-[52px]">
                {monthly == null ? (
                  <span className="text-[42px] font-extrabold tracking-[-0.03em]">Custom</span>
                ) : (
                  <>
                    <span className="text-[42px] font-extrabold tracking-[-0.03em]">{taka(monthly)}</span>
                    <span className={cn('text-[13px] tracking-tight', dark ? 'text-white/60' : 'text-ink-muted')}>/{p.price ? 'month' : 'forever'}</span>
                  </>
                )}
              </p>
              <p className={cn('h-[18px] text-xs leading-[18px]', dark ? 'text-white/60' : 'text-ink-muted')}>
                {yearly && p.price ? `${taka(Math.round(p.price * 12 * (1 - yearlyDiscount)))} billed yearly` : ''}
              </p>
              <ul className="flex flex-1 flex-col gap-2">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-sm leading-5">
                    <Check className={cn('mt-0.5 h-4 w-4 shrink-0', dark ? 'text-lime' : 'text-brand-600')} aria-hidden />
                    {f}
                  </li>
                ))}
              </ul>
              {current ? (
                <span
                  className={cn(
                    'mt-8 flex h-11 items-center justify-center rounded-xl text-[15px] font-semibold',
                    dark ? 'bg-white/10 text-white' : 'bg-brand-50 text-brand-700',
                  )}
                >
                  Current plan
                </span>
              ) : (
                <Link
                  href={href}
                  className={cn(
                    'mt-8 flex h-11 items-center justify-center rounded-xl text-[15px] font-semibold transition-colors',
                    dark ? 'bg-lime text-forest hover:bg-lime-dark' : 'border border-line bg-white text-ink hover:bg-page',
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
