import type { Metadata } from 'next';
import { BillingApp, type BillingData } from '@/components/employer/BillingApp';
import { getSessionToken } from '@/lib/auth';
import { api } from '@/lib/server';

export const metadata: Metadata = { title: 'Billing & Plan', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ plan?: string; cycle?: string; payment?: string; invoice?: string }> };

/** Employer Billing & Plan (Step 24): current plan, buy / renew (SSLCommerz or bKash), invoices. */
export default async function BillingPage(props: Props) {
  const searchParams = await props.searchParams;
  const data = await api<BillingData>('/employer/billing', { token: await getSessionToken() });
  return (
    <BillingApp
      initial={data}
      preselect={typeof searchParams.plan === 'string' ? searchParams.plan : undefined}
      preselectCycle={searchParams.cycle === 'yearly' ? 'yearly' : 'monthly'}
      result={typeof searchParams.payment === 'string' ? searchParams.payment : undefined}
      invoice={typeof searchParams.invoice === 'string' ? searchParams.invoice.slice(0, 20) : undefined}
    />
  );
}
