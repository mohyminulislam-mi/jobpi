'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Banknote, Building2, Clock, FileDown, Plus, Star } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import { CompanyAvatar, type AvatarColor } from '@/components/ui/Avatar';
import { Toggle } from '@/components/ui/Choice';
import { Modal } from '@/components/ui/Modal';
import { AdminHeader, KpiCard, Notice, Pager, Panel, RowMenu, SearchInput, StatusText, shortDate, tdClass, thClass, useDebounced, type Kpi, type NoticeState } from './adminUi';

/* Plans & Payments (design 38). Server: /api/admin/payments. Employers pay from /employer/billing (SSLCommerz auto, bKash TrxID → Mark paid here); admins can also enter payments. */

type PayType = 'subscription' | 'advertising' | 'boost';
type Method = 'bkash' | 'nagad' | 'sslcommerz' | 'bank' | 'cash';
type PayStatus = 'paid' | 'unpaid' | 'failed';

interface Payment {
  id: string;
  invoice: string;
  companyId: string | null;
  customer: string;
  type: PayType;
  item: string;
  amount: number;
  method: Method;
  reference: string;
  status: PayStatus;
  createdAt: string;
  paidAt: string | null;
  note: string;
  company: { initials: string; color: AvatarColor } | null;
}

interface Plan {
  id: 'free' | 'starter' | 'premium' | 'enterprise';
  name: string;
  tagline: string;
  price: number | null;
  listingDays: number | null;
  features: string[];
  popular?: boolean;
  limits: { activeJobs: number | null };
  companies: number;
}

const TYPE_LABEL: Record<PayType, string> = { subscription: 'Subscription', advertising: 'Advertising', boost: 'Boost' };
const METHOD: Record<Method, { label: string; tone: string }> = {
  bkash: { label: 'bKash', tone: 'bg-pink-50 text-pink-600' },
  nagad: { label: 'Nagad', tone: 'bg-amber-50 text-amber-700' },
  sslcommerz: { label: 'Card', tone: 'bg-violet-50 text-violet-700' },
  bank: { label: 'Bank', tone: 'bg-sky-50 text-sky-700' },
  cash: { label: 'Cash', tone: 'bg-page text-ink' },
};
const GATEWAYS: { key: 'bkash' | 'nagad' | 'sslcommerz' | 'bank'; label: string }[] = [
  { key: 'bkash', label: 'bKash' },
  { key: 'nagad', label: 'Nagad' },
  { key: 'sslcommerz', label: 'SSLCommerz (cards)' },
  { key: 'bank', label: 'Bank transfer (manual)' },
];

/** "৳4.82L" — lakh, the way revenue is read in Bangladesh. */
function taka(n: number) {
  if (n >= 10_000_000) return `৳${(n / 10_000_000).toFixed(2)}Cr`;
  if (n >= 100_000) return `৳${(n / 100_000).toFixed(2)}L`;
  return `৳${n.toLocaleString('en-US')}`;
}

/** Last 12 months, newest first: [{ key: "2026-12", label: "December 2026" }] */
function months() {
  const d = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    return {
      key: `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`,
      label: m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
    };
  });
}

const statusCell = (s: PayStatus) =>
  s === 'paid' ? <StatusText tone="green">Paid</StatusText> : s === 'unpaid' ? <StatusText tone="amber">Unpaid</StatusText> : <StatusText tone="red">Failed</StatusText>;

/* ------------------------------------------------------ new payment modal */

function NewPaymentModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: (msg: string) => void }) {
  const [type, setType] = useState<PayType>('subscription');
  const [companyQ, setCompanyQ] = useState('');
  const q = useDebounced(companyQ.trim());
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [companyId, setCompanyId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !q) return setCompanies([]);
    apiRequest(`/admin/companies?q=${encodeURIComponent(q)}`)
      .then((r) => setCompanies(r.data.items.map((c: { id: string; name: string }) => ({ id: c.id, name: c.name }))))
      .catch(() => setCompanies([]));
  }, [q, open]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body: Record<string, unknown> = Object.fromEntries(new FormData(e.currentTarget));
    body.type = type;
    body.companyId = companyId || null;
    body.months = Number(body.months) || 0;
    body.amount = Number(body.amount);
    setBusy(true);
    setError('');
    try {
      const r = await apiRequest('/admin/payments', { method: 'POST', body });
      onSaved(r.message);
      setCompanyId('');
      setCompanyQ('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const input = 'mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-brand-400 focus:outline-none';
  return (
    <Modal open={open} onClose={onClose} title="Payment entry" description="bKash / bank-e taka pele ekhane lekho. Paid subscription company-r plan chalu kore." size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TYPE_LABEL) as PayType[]).map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setType(t)}
              className={cn('rounded-xl border px-4 py-2 text-sm font-semibold', type === t ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink')}
            >
              {TYPE_LABEL[t]}
            </button>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-ink">
            Company {type !== 'subscription' && <span className="font-normal text-ink-muted">(optional)</span>}
            <input value={companyQ} onChange={(e) => { setCompanyQ(e.target.value); setCompanyId(''); }} placeholder="Search company" className={input} />
            {companies.length > 0 && !companyId && (
              <ul className="mt-1 max-h-40 overflow-auto rounded-xl border border-line bg-white">
                {companies.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setCompanyId(c.id);
                        setCompanyQ(c.name);
                      }}
                      className="w-full px-3 py-2 text-left text-sm hover:bg-page"
                    >
                      {c.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </label>
          <label className="block text-sm font-semibold text-ink">
            Customer name {companyId && <span className="font-normal text-ink-muted">(faka = company)</span>}
            <input name="customer" maxLength={150} placeholder="Edu Care Coaching" className={input} />
          </label>
        </div>
        {type === 'subscription' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-ink">
              Plan
              <select name="plan" defaultValue="starter" className={input}>
                <option value="starter">Starter</option>
                <option value="premium">Premium</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </label>
            <label className="block text-sm font-semibold text-ink">
              Months
              <select name="months" defaultValue="1" className={input}>
                {[1, 3, 6, 12].map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </div>
        ) : (
          <label className="block text-sm font-semibold text-ink">
            Item
            <input name="item" maxLength={120} placeholder={type === 'advertising' ? 'H-01 + G-01 · 2 weeks' : 'Featured boost ×3'} className={input} />
          </label>
        )}
        <div className="grid gap-4 sm:grid-cols-4">
          <label className="block text-sm font-semibold text-ink">
            Amount (৳)
            <input name="amount" required inputMode="numeric" pattern="\d+" className={input} />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Method
            <select name="method" defaultValue="bkash" className={input}>
              {(Object.keys(METHOD) as Method[]).map((m) => (
                <option key={m} value={m}>
                  {m === 'sslcommerz' ? 'SSLCommerz' : METHOD[m].label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold text-ink">
            TrxID / ref
            <input name="reference" maxLength={60} className={input} />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Status
            <select name="status" defaultValue="paid" className={input}>
              <option value="paid">Paid</option>
              <option value="unpaid">Unpaid (invoice)</option>
            </select>
          </label>
        </div>
        <label className="block text-sm font-semibold text-ink">
          Note
          <input name="note" maxLength={500} className={input} />
        </label>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            Save payment
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* --------------------------------------------------------- plan editor */

function PlanModal({ plan, onClose, onSaved }: { plan: Plan | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => setError(''), [plan]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!plan) return;
    const fd = new FormData(e.currentTarget);
    const body = {
      name: fd.get('name'),
      tagline: fd.get('tagline'),
      price: plan.id === 'free' ? 0 : fd.get('price') || null,
      listingDays: fd.get('listingDays') || null,
      features: String(fd.get('features') ?? '').split('\n'),
      popular: fd.get('popular') === 'on',
    };
    setBusy(true);
    try {
      const r = await apiRequest(`/admin/payments/plans/${plan.id}`, { method: 'PUT', body });
      onSaved(r.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const input = 'mt-1.5 h-11 w-full rounded-xl border border-line px-3 text-sm focus:border-brand-400 focus:outline-none';
  return (
    <Modal open={!!plan} onClose={onClose} title={plan ? `Edit ${plan.name}` : ''} description="Pricing page-e dekhabe. Job limit (active job sonkha) code-e thake." size="lg">
      {plan && (
        <form key={plan.id} onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-ink">
              Name
              <input name="name" defaultValue={plan.name} required maxLength={40} className={input} />
            </label>
            <label className="block text-sm font-semibold text-ink">
              Tagline
              <input name="tagline" defaultValue={plan.tagline} maxLength={60} className={input} />
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-ink">
              Monthly price (৳) {plan.id !== 'free' && <span className="font-normal text-ink-muted">— faka = Custom</span>}
              <input name="price" defaultValue={plan.price ?? ''} disabled={plan.id === 'free'} inputMode="numeric" pattern="\d*" className={input} />
            </label>
            <label className="block text-sm font-semibold text-ink">
              Listing days <span className="font-normal text-ink-muted">— faka = unlimited</span>
              <input name="listingDays" defaultValue={plan.listingDays ?? ''} inputMode="numeric" pattern="\d*" className={input} />
            </label>
          </div>
          <label className="block text-sm font-semibold text-ink">
            Features <span className="font-normal text-ink-muted">(protita line ekta)</span>
            <textarea name="features" defaultValue={plan.features.join('\n')} rows={6} className="mt-1.5 w-full rounded-xl border border-line px-3 py-2 text-sm focus:border-brand-400 focus:outline-none" />
          </label>
          <label className="flex items-center gap-2 text-sm font-semibold text-ink">
            <input type="checkbox" name="popular" defaultChecked={!!plan.popular} className="h-4 w-4 accent-brand-600" />
            &ldquo;Most popular&rdquo; badge
          </label>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              Save plan
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}

/* ------------------------------------------------------------------ page */

export default function PaymentsAdmin() {
  const monthList = useMemo(months, []);
  const [month, setMonth] = useState(monthList[0].key);
  const [query, setQuery] = useState('');
  const search = useDebounced(query.trim());
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: Payment[]; total: number; page: number; pages: number; kpis: Record<'revenue' | 'payingCompanies' | 'adRevenue', Kpi> & { unpaid: Kpi & { count: number } } } | null>(null);
  const [setup, setSetup] = useState<{ plans: Plan[]; gateways: Record<string, boolean> } | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [reload, setReload] = useState(0);
  const [adding, setAdding] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('new')) setAdding(true);
  }, []);

  useEffect(() => setPage(1), [month, search, status]);

  const params = useMemo(() => {
    const p = new URLSearchParams({ month, page: String(page) });
    if (search) p.set('q', search);
    if (status) p.set('status', status);
    return p;
  }, [month, page, search, status]);

  const load = useCallback(async () => {
    try {
      const r = await apiRequest(`/admin/payments?${params}`);
      setData(r.data);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }, [params]);

  useEffect(() => {
    void load();
  }, [load, reload]);

  useEffect(() => {
    apiRequest('/admin/payments/setup')
      .then((r) => setSetup(r.data))
      .catch((e: Error) => setNotice({ tone: 'error', text: e.message }));
  }, [reload]);

  async function setPayStatus(p: Payment, next: PayStatus) {
    try {
      const r = await apiRequest(`/admin/payments/${p.id}`, { method: 'PATCH', body: { status: next } });
      setNotice({ tone: 'ok', text: r.message });
      setReload((n) => n + 1);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }

  async function toggleGateway(key: string, on: boolean) {
    setSetup((s) => (s ? { ...s, gateways: { ...s.gateways, [key]: on } } : s));
    try {
      await apiRequest('/admin/payments/gateways', { method: 'PUT', body: { [key]: on } });
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
      setReload((n) => n + 1);
    }
  }

  const saved = (msg: string) => {
    setNotice({ tone: 'ok', text: msg });
    setReload((n) => n + 1);
  };

  const exportParams = new URLSearchParams(params);
  exportParams.delete('page');

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <AdminHeader
        crumb="Monetize › Payments"
        title="Plans & Payments"
        actions={
          <>
            <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Month" className="h-10 rounded-xl border border-line bg-white px-4 text-sm font-semibold">
              {monthList.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
            <Button variant="outline" icon={FileDown} href={`/api/dash/admin/payments/export?${exportParams}`} prefetch={false}>
              Export
            </Button>
            <Button icon={Plus} onClick={() => setAdding(true)}>
              Payment entry
            </Button>
          </>
        }
      />

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {data ? (
          <>
            <KpiCard icon={Banknote} tone="bg-brand-50 text-brand-600" kpi={data.kpis.revenue} label="Revenue this month" period="vs last month" format={taka} />
            <KpiCard icon={Building2} tone="bg-violet-50 text-violet-600" kpi={data.kpis.payingCompanies} label="Paying companies" period="vs last month" />
            <KpiCard icon={Star} tone="bg-amber-50 text-amber-500" kpi={data.kpis.adRevenue} label="Ad revenue" period="vs last month" format={taka} />
            <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-danger-soft text-danger">
                  <Clock className="h-6 w-6" aria-hidden />
                </span>
                <span className="text-sm text-ink-muted">vs last month</span>
              </div>
              <p className="mt-5 flex items-baseline gap-2">
                <span className="text-4xl font-extrabold tracking-tight text-forest">{taka(data.kpis.unpaid.value)}</span>
                {data.kpis.unpaid.change !== 0 && (
                  <span className={cn('text-sm font-bold', data.kpis.unpaid.change > 0 ? 'text-danger' : 'text-brand-600')}>
                    {data.kpis.unpaid.change > 0 ? '▲' : '▼'} {Math.abs(data.kpis.unpaid.change)}
                  </span>
                )}
              </p>
              <p className="mt-1 text-ink-muted">Unpaid invoices ({data.kpis.unpaid.count})</p>
            </div>
          </>
        ) : (
          [0, 1, 2, 3].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-white" />)
        )}
      </div>

      <Notice notice={notice} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <h2 className="text-lg font-bold text-ink">Transactions</h2>
            <div className="flex flex-wrap gap-3">
              <SearchInput value={query} onChange={setQuery} placeholder="Invoice, company" className="w-60" />
              <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status" className="h-11 rounded-xl border border-line bg-white px-3 text-sm">
                <option value="">All status</option>
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[860px]">
              <thead className="bg-page">
                <tr>
                  <th className={thClass}>Invoice</th>
                  <th className={thClass}>Customer</th>
                  <th className={thClass}>Type</th>
                  <th className={thClass}>Amount</th>
                  <th className={thClass}>Method</th>
                  <th className={thClass}>Status</th>
                  <th className={thClass}>Date</th>
                  <th className={thClass}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {!data ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-ink-muted">
                      Loading…
                    </td>
                  </tr>
                ) : data.items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-ink-muted">
                      Ei mash-e kono transaction nei.
                    </td>
                  </tr>
                ) : (
                  data.items.map((p) => (
                    <tr key={p.id}>
                      <td className={cn(tdClass, 'whitespace-nowrap text-sm')}>#{p.invoice}</td>
                      <td className={tdClass}>
                        <div className="flex items-center gap-3">
                          <CompanyAvatar name={p.customer} initials={p.company?.initials} color={p.company?.color} />
                          <div className="min-w-0">
                            <p className="font-bold text-ink">{p.customer}</p>
                            {p.item && <p className="text-sm text-ink-muted">{p.item}</p>}
                          </div>
                        </div>
                      </td>
                      <td className={tdClass}>{TYPE_LABEL[p.type]}</td>
                      <td className={cn(tdClass, 'whitespace-nowrap')}>৳{p.amount.toLocaleString('en-US')}</td>
                      <td className={tdClass}>
                        {p.status === 'unpaid' ? '—' : <span className={cn('rounded-lg px-2.5 py-1 text-sm font-bold', METHOD[p.method].tone)}>{METHOD[p.method].label}</span>}
                      </td>
                      <td className={tdClass}>{statusCell(p.status)}</td>
                      <td className={cn(tdClass, 'whitespace-nowrap text-sm')}>{shortDate(p.paidAt ?? p.createdAt)}</td>
                      <td className={tdClass}>
                        <RowMenu
                          label={`Actions for ${p.invoice}`}
                          items={[
                            { label: 'Mark paid', onClick: () => setPayStatus(p, 'paid'), hidden: p.status === 'paid' },
                            { label: 'Mark failed', onClick: () => setPayStatus(p, 'failed'), danger: true, hidden: p.status !== 'unpaid' },
                            { label: 'Mark unpaid', onClick: () => setPayStatus(p, 'unpaid'), hidden: p.status !== 'failed' },
                          ]}
                        />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
        </section>

        <div className="space-y-6 xl:sticky xl:top-24">
          <Panel title="Employer plans">
            {!setup ? (
              <div className="h-48 animate-pulse rounded-xl bg-page" />
            ) : (
              <ul className="divide-y divide-line">
                {setup.plans.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-4">
                    <div className="min-w-0">
                      <p className="text-lg font-bold text-ink">
                        {p.name}
                        {p.popular && <span className="ml-2 rounded-md bg-lime px-1.5 py-0.5 align-middle text-xs font-bold text-forest">Popular</span>}
                      </p>
                      <p className="text-sm text-ink-muted">
                        {p.price === null ? 'Custom' : `৳${p.price.toLocaleString('en-US')}`} · {p.limits.activeJobs === null ? 'Unlimited' : `${p.limits.activeJobs} job${p.limits.activeJobs > 1 ? 's' : ''}`}
                      </p>
                    </div>
                    <span className="text-sm text-ink-muted">{p.companies.toLocaleString('en-US')} cos.</span>
                    <Button size="sm" variant="ghost" className="text-brand-700" onClick={() => setEditingPlan(p)}>
                      Edit
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Payment gateways">
            {setup &&
              GATEWAYS.map((g) => (
                <Toggle key={g.key} label={g.label} checked={!!setup.gateways[g.key]} onChange={(v) => toggleGateway(g.key, v)} className="border-b border-line py-3 last:border-0" />
              ))}
            <p className="mt-3 text-xs text-ink-muted">Employer Billing-e ei gateway gulo dekhay. SSLCommerz-er jonno server-e SSLCZ_STORE_ID / SSLCZ_STORE_PASSWORD, bKash-er jonno BKASH_NUMBER lagbe. bKash TrxID jama porle ekhane "Checking" (unpaid) → statement mile Mark paid.</p>
          </Panel>
        </div>
      </div>

      <NewPaymentModal
        open={adding}
        onClose={() => setAdding(false)}
        onSaved={(msg) => {
          setAdding(false);
          saved(msg);
        }}
      />
      <PlanModal
        plan={editingPlan}
        onClose={() => setEditingPlan(null)}
        onSaved={(msg) => {
          setEditingPlan(null);
          saved(msg);
        }}
      />
    </div>
  );
}
