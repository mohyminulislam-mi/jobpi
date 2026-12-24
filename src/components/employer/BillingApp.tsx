'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, CreditCard, Smartphone } from 'lucide-react';
import { Badge, Button, Card, Input, Modal, SegmentedControl } from '@/components/ui';
import { cn } from '@/lib/cn';
import { employerFetch, shortDay } from './shared';

/* Billing & Plan (README 8.4, Step 24). Server: jobfy-server /api/employer/billing. */

type Cycle = 'monthly' | 'yearly';
type Method = 'sslcommerz' | 'bkash';

export interface BillingData {
  current: { id: string; expiresAt: string | null; limits: { activeJobs: number | null } };
  plans: { id: string; name: string; tagline: string; price: number | null; yearly: number | null; features: string[]; popular: boolean; buyable: boolean }[];
  gateways: { sslcommerz: boolean; bkash: boolean; bkashNumber: string | null };
  yearlyDiscount: number;
  history: {
    id: string;
    invoice: string;
    item: string;
    amount: number;
    method: string;
    reference: string;
    status: 'paid' | 'unpaid' | 'failed';
    createdAt: string;
    paidAt: string | null;
  }[];
}

const taka = (n: number) => `৳${n.toLocaleString('en-US')}`;

const RESULT: Record<string, { tone: 'success' | 'error' | 'info'; text: string }> = {
  success: { tone: 'success', text: 'Payment sofol — plan chalu hoyeche. Dhonnobad!' },
  review: { tone: 'info', text: 'Payment pawa geche, kintu jobpi team ekbar check korbe — kichukkhoner moddhe plan chalu hobe.' },
  failed: { tone: 'error', text: 'Payment hoyni. Taka kete thakle bank / bKash 3–7 din-e ferot dey — na hole support-e invoice number diye jogajog koro.' },
  cancelled: { tone: 'info', text: 'Payment cancel kora hoyeche — kono taka kata hoyni.' },
};

const METHOD_LABEL: Record<string, string> = { sslcommerz: 'Online (SSLCommerz)', bkash: 'bKash', nagad: 'Nagad', bank: 'Bank', cash: 'Cash' };

export function BillingApp({ initial, preselect, result, invoice }: { initial: BillingData; preselect?: string; result?: string; invoice?: string }) {
  const router = useRouter();
  const data = initial;
  const [cycle, setCycle] = useState<Cycle>('monthly');
  const [buying, setBuying] = useState<BillingData['plans'][number] | null>(
    () => data.plans.find((p) => p.id === preselect && p.buyable) ?? null,
  );
  const [method, setMethod] = useState<Method>(data.gateways.sslcommerz ? 'sslcommerz' : 'bkash');
  const [trx, setTrx] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<{ tone: 'success' | 'error' | 'info'; text: string } | null>(
    result && RESULT[result] ? { ...RESULT[result], text: `${invoice ? `${invoice}: ` : ''}${RESULT[result].text}` } : null,
  );

  const current = data.plans.find((p) => p.id === data.current.id);
  const canPay = data.gateways.sslcommerz || data.gateways.bkash;
  const amount = buying ? (cycle === 'yearly' ? buying.yearly : buying.price) ?? 0 : 0;

  async function pay() {
    if (!buying) return;
    setBusy(true);
    setError('');
    try {
      const r = await employerFetch<{ url?: string; invoice?: string }>('billing/checkout', {
        method: 'POST',
        body: { plan: buying.id, cycle, method, ...(method === 'bkash' ? { reference: trx } : {}) },
      });
      if (method === 'sslcommerz' && r?.url) {
        window.location.assign(r.url);
        return;
      }
      setBuying(null);
      setTrx('');
      setNotice({ tone: 'info', text: `${r?.invoice ?? 'Invoice'} jama hoyeche — TrxID mile gele jobpi team plan chalu korbe (shadharonoto 2–6 ghonta).` });
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    }
    setBusy(false);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-forest sm:text-4xl">Billing &amp; Plan</h1>
        <p className="mt-1 text-ink-muted">Plan kino ba renew koro — online card / mobile banking ba bKash Send Money.</p>
      </div>

      {notice && (
        <p
          role="status"
          className={cn(
            'rounded-xl px-4 py-3 text-sm font-medium',
            notice.tone === 'success' && 'bg-brand-50 text-brand-700',
            notice.tone === 'error' && 'bg-danger-soft text-danger',
            notice.tone === 'info' && 'bg-amber-50 text-amber-800',
          )}
        >
          {notice.text}
        </p>
      )}

      <Card className="flex flex-col gap-2 border border-line sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-ink-muted">Current plan</p>
          <p className="text-2xl font-extrabold text-ink">{current?.name ?? data.current.id}</p>
          <p className="text-sm text-ink-muted">
            {data.current.limits.activeJobs === null ? 'Unlimited active job' : `${data.current.limits.activeJobs}ta active job`}
            {data.current.expiresAt ? ` · meyad ${shortDay(data.current.expiresAt)} porjonto` : data.current.id === 'free' ? ' · free, meyad nei' : ''}
          </p>
        </div>
        <SegmentedControl<Cycle>
          aria-label="Billing cycle"
          value={cycle}
          onChange={setCycle}
          options={[
            { value: 'monthly', label: 'Monthly' },
            { value: 'yearly', label: `Yearly −${Math.round(data.yearlyDiscount * 100)}%` },
          ]}
        />
      </Card>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {data.plans.map((p) => {
          const price = cycle === 'yearly' ? p.yearly : p.price;
          const mine = p.id === data.current.id;
          return (
            <Card key={p.id} className={cn('flex flex-col border', p.popular ? 'border-brand-500 ring-2 ring-brand-100' : 'border-line')}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-lg font-bold text-ink">{p.name}</p>
                {p.popular && <Badge variant="featured">Most popular</Badge>}
              </div>
              <p className="text-sm text-ink-muted">{p.tagline}</p>
              <p className="mt-3 text-3xl font-extrabold text-forest">
                {price === null ? 'Custom' : price === 0 ? 'Free' : taka(price)}
                {price ? <span className="text-sm font-semibold text-ink-muted">/{cycle === 'yearly' ? 'year' : 'month'}</span> : null}
              </p>
              <ul className="mt-4 flex flex-1 flex-col gap-2 text-sm text-ink">
                {p.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden /> {f}
                  </li>
                ))}
              </ul>
              <div className="mt-5">
                {p.buyable ? (
                  <Button fullWidth variant={mine ? 'outline' : 'primary'} disabled={!canPay} onClick={() => setBuying(p)} title={canPay ? undefined : 'Online payment ekhon bondho'}>
                    {mine ? 'Renew' : 'Choose plan'}
                  </Button>
                ) : p.price === null ? (
                  <Button fullWidth variant="outline" href={`/contact?type=employer&subject=plan&plan=${p.id}`}>
                    Contact sales
                  </Button>
                ) : (
                  <Button fullWidth variant="ghost" disabled>
                    {mine ? 'Current plan' : 'Free'}
                  </Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
      {!canPay && <p className="text-sm text-ink-muted">Online payment ekhon bondho — plan nite Contact page theke jobpi team-ke jante dao.</p>}

      <Card className="border border-line">
        <h2 className="text-lg font-bold text-ink">Invoices</h2>
        {data.history.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">Ekhono kono payment nei.</p>
        ) : (
          <div className="relative mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="py-2 pr-4">Invoice</th>
                  <th className="py-2 pr-4">Item</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Method</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.history.map((h) => (
                  <tr key={h.id} className="border-t border-line">
                    <td className="py-3 pr-4 font-semibold text-ink">{h.invoice}</td>
                    <td className="py-3 pr-4">{h.item}</td>
                    <td className="py-3 pr-4">{taka(h.amount)}</td>
                    <td className="py-3 pr-4">
                      {METHOD_LABEL[h.method] ?? h.method}
                      {h.reference && <span className="block text-xs text-ink-muted">{h.reference}</span>}
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap">{shortDay(h.paidAt ?? h.createdAt)}</td>
                    <td className="py-3">
                      <Badge variant={h.status === 'paid' ? 'success' : h.status === 'failed' ? 'danger' : 'warning'}>
                        {h.status === 'paid' ? 'Paid' : h.status === 'failed' ? 'Failed' : 'Checking'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={!!buying}
        onClose={() => !busy && setBuying(null)}
        title={buying ? `${buying.name} · ${cycle === 'yearly' ? 'Yearly' : 'Monthly'}` : ''}
        description={buying ? `Mot ${taka(amount)}${cycle === 'yearly' ? ' (12 mash)' : ' (1 mash)'} — ager plan-er meyad thakle tar sathe jog hobe.` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setBuying(null)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void pay()} disabled={busy || (method === 'bkash' && !/^[A-Za-z0-9]{8,12}$/.test(trx.trim()))}>
              {busy ? 'Opekkha koro…' : method === 'sslcommerz' ? `Pay ${taka(amount)}` : 'TrxID jama dao'}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          {data.gateways.sslcommerz && (
            <button
              type="button"
              onClick={() => setMethod('sslcommerz')}
              aria-pressed={method === 'sslcommerz'}
              className={cn('flex items-start gap-3 rounded-xl border p-4 text-left', method === 'sslcommerz' ? 'border-brand-500 bg-brand-50' : 'border-line')}
            >
              <CreditCard className="mt-0.5 h-5 w-5 text-brand-600" aria-hidden />
              <span>
                <span className="block font-semibold text-ink">Card / mobile banking (SSLCommerz)</span>
                <span className="text-sm text-ink-muted">Visa, Mastercard, bKash, Nagad, Rocket — payment-er shathe shathe plan chalu.</span>
              </span>
            </button>
          )}
          {data.gateways.bkash && (
            <button
              type="button"
              onClick={() => setMethod('bkash')}
              aria-pressed={method === 'bkash'}
              className={cn('flex items-start gap-3 rounded-xl border p-4 text-left', method === 'bkash' ? 'border-brand-500 bg-brand-50' : 'border-line')}
            >
              <Smartphone className="mt-0.5 h-5 w-5 text-pink-600" aria-hidden />
              <span>
                <span className="block font-semibold text-ink">bKash Send Money</span>
                <span className="text-sm text-ink-muted">Taka pathiye TrxID dao — team mile dekhe plan chalu korbe.</span>
              </span>
            </button>
          )}
          {method === 'bkash' && data.gateways.bkashNumber && (
            <div className="rounded-xl bg-page p-4 text-sm">
              <ol className="list-decimal space-y-1 pl-5 text-ink">
                <li>
                  bKash app → Send Money → <b>{data.gateways.bkashNumber}</b>
                </li>
                <li>
                  Amount <b>{taka(amount)}</b>, reference-e company-r naam
                </li>
                <li>SMS-er TrxID niche dao</li>
              </ol>
              <Input
                className="mt-3"
                label="bKash TrxID"
                value={trx}
                onChange={(e) => setTrx(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12))}
                placeholder="9BC3XK2M1A"
              />
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      </Modal>
    </div>
  );
}
