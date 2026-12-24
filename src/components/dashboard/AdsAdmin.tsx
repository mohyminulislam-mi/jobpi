'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { BellRing, ImagePlus, Plus } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import { compactNumber } from '@/lib/format';
import { DIVISIONS, TECHNOLOGIES } from '@/lib/constants';
import { Button } from '@/components/ui/Button';
import { CompanyAvatar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import { AdReportModal } from './AdReport';
import { AdminHeader, Notice, Panel, RowMenu, SearchInput, StatusTabs, StatusText, tdClass, thClass, useDebounced, type NoticeState } from './adminUi';

/* Ads & Sponsors (design 37). Server: /api/admin/ads. Site delivery + view / click counting: AdSlot (Step 23); per-campaign report: AdReport. */

type Tab = 'all' | 'running' | 'scheduled' | 'awaiting' | 'expiring' | 'paused' | 'ended';
type State = 'awaiting' | 'paused' | 'scheduled' | 'running' | 'ended';

interface Slot {
  id: string;
  name: string;
  size: string;
  capacity: number;
  filled: number;
}

interface Campaign {
  id: string;
  advertiser: string;
  advertiserInitials: string;
  name: string;
  title: string;
  subtitle: string;
  cta: string;
  url: string;
  image: { url: string };
  slots: string[];
  startsAt: string;
  endsAt: string;
  targeting: { technology: string[]; divisions: string[] };
  price: number;
  status: 'awaiting' | 'active' | 'paused';
  state: State;
  views: number;
  clicks: number;
}

/** Click-through rate, as in the advertiser report. */
const ctrOf = (c: { views: number; clicks: number }) => (c.views ? `${((c.clicks / c.views) * 100).toFixed(2)}%` : '—');

const TABS: { key: Tab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'running', label: 'Running' },
  { key: 'expiring', label: 'Expiring' },
  { key: 'scheduled', label: 'Scheduled' },
  { key: 'awaiting', label: 'Awaiting payment' },
  { key: 'paused', label: 'Paused' },
  { key: 'ended', label: 'Ended' },
];

const METHODS = [
  { key: 'bkash', label: 'bKash' },
  { key: 'nagad', label: 'Nagad' },
  { key: 'sslcommerz', label: 'SSLCommerz' },
  { key: 'bank', label: 'Bank' },
  { key: 'cash', label: 'Cash' },
];

const DAY = 86_400_000;
const md = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'Asia/Dhaka' });
const ymd = (d: string | number | Date) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
const techLabel = (k: string) => TECHNOLOGIES.find((t) => t.key === k)?.label.slice(0, 5) ?? k;
const divLabel = (k: string) => DIVISIONS.find((d) => d.key === k)?.label ?? k;

function stateCell(c: Campaign) {
  const left = Math.ceil((new Date(c.endsAt).getTime() - Date.now()) / DAY);
  if (c.state === 'running' && left <= 7) return <StatusText tone="amber">Expires in {left} day{left === 1 ? '' : 's'}</StatusText>;
  if (c.state === 'running') return <StatusText tone="green">Running</StatusText>;
  if (c.state === 'scheduled') return <StatusText tone="green">Starts {md(c.startsAt)}</StatusText>;
  if (c.state === 'awaiting') return <StatusText tone="gray">Awaiting payment</StatusText>;
  if (c.state === 'paused') return <StatusText tone="gray">Paused</StatusText>;
  return <StatusText tone="red">Ended</StatusText>;
}

function targetChip(c: Campaign) {
  const parts = [...c.targeting.technology.map(techLabel), ...c.targeting.divisions.map(divLabel)];
  return (
    <span className={cn('rounded-lg px-2.5 py-1 text-sm font-semibold', parts.length ? 'bg-brand-50 text-brand-700' : 'bg-page text-ink')}>
      {parts.length ? parts.slice(0, 2).join(', ') + (parts.length > 2 ? ` +${parts.length - 2}` : '') : 'All'}
    </span>
  );
}

/* --------------------------------------------------------- campaign form */

interface FormState {
  advertiser: string;
  name: string;
  title: string;
  subtitle: string;
  cta: string;
  url: string;
  slots: string[];
  startsAt: string;
  endsAt: string;
  technology: string[];
  divisions: string[];
  price: string;
}

const blank = (): FormState => ({
  advertiser: '',
  name: '',
  title: '',
  subtitle: '',
  cta: 'Learn more',
  url: 'https://',
  slots: [],
  startsAt: ymd(Date.now()),
  endsAt: ymd(Date.now() + 14 * DAY),
  technology: [],
  divisions: [],
  price: '',
});

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn('rounded-xl border px-3 py-1.5 text-sm font-semibold transition', on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink hover:border-brand-300')}
    >
      {children}
    </button>
  );
}

function CampaignForm({ slots, editing, onSaved, onCancel }: { slots: Slot[]; editing: Campaign | null; onSaved: (msg: string) => void; onCancel: () => void }) {
  const [f, setF] = useState<FormState>(blank);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setError('');
    setFile(null);
    setF(
      editing
        ? {
            advertiser: editing.advertiser,
            name: editing.name,
            title: editing.title,
            subtitle: editing.subtitle,
            cta: editing.cta,
            url: editing.url,
            slots: editing.slots,
            startsAt: ymd(editing.startsAt),
            endsAt: ymd(editing.endsAt),
            technology: editing.targeting.technology,
            divisions: editing.targeting.divisions,
            price: String(editing.price || ''),
          }
        : blank(),
    );
  }, [editing]);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((cur) => ({ ...cur, [k]: v }));
  const flip = (k: 'slots' | 'technology' | 'divisions', v: string) => set(k, f[k].includes(v) ? f[k].filter((x) => x !== v) : [...f[k], v]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const fd = new FormData();
    fd.append(
      'data',
      JSON.stringify({ ...f, price: Number(f.price) || 0, targeting: { technology: f.technology, divisions: f.divisions } }),
    );
    if (file) fd.append('image', file);
    try {
      const r = editing ? await apiRequest(`/admin/ads/${editing.id}`, { method: 'PUT', body: fd }) : await apiRequest('/admin/ads', { method: 'POST', body: fd });
      onSaved(r.message);
      if (!editing) setF(blank());
      setFile(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const input = 'mt-1.5 h-11 w-full rounded-xl border border-line px-3 text-sm focus:border-brand-400 focus:outline-none';
  const label = 'block text-sm font-semibold text-ink';
  const size = slots.find((s) => s.id === f.slots[0])?.size;

  return (
    <Panel title={editing ? 'Edit campaign' : 'New campaign'} aside={editing && <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>}>
      <form onSubmit={submit} className="space-y-4">
        <label className={label}>
          Advertiser
          <input value={f.advertiser} onChange={(e) => set('advertiser', e.target.value)} required maxLength={120} placeholder="Edu Care Coaching" className={input} />
        </label>
        <label className={label}>
          Campaign name <span className="font-normal text-ink-muted">(admin only)</span>
          <input value={f.name} onChange={(e) => set('name', e.target.value)} maxLength={120} placeholder="SAE Exam Coaching" className={input} />
        </label>
        <fieldset>
          <legend className={label}>Ad slot(s)</legend>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {slots.map((s) => (
              <Chip key={s.id} on={f.slots.includes(s.id)} onClick={() => flip('slots', s.id)}>
                <span title={`${s.name} · ${s.size}`}>{s.id}</span>
              </Chip>
            ))}
          </div>
          {f.slots.length > 0 && <p className="mt-1 text-xs text-ink-muted">{f.slots.map((id) => slots.find((s) => s.id === id)?.name).join(', ')}</p>}
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>
            Start
            <input type="date" value={f.startsAt} onChange={(e) => set('startsAt', e.target.value)} required className={input} />
          </label>
          <label className={label}>
            End
            <input type="date" value={f.endsAt} onChange={(e) => set('endsAt', e.target.value)} required className={input} />
          </label>
        </div>
        <fieldset>
          <legend className={label}>Target technology</legend>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Chip on={!f.technology.length} onClick={() => set('technology', [])}>
              All
            </Chip>
            {TECHNOLOGIES.map((t) => (
              <Chip key={t.key} on={f.technology.includes(t.key)} onClick={() => flip('technology', t.key)}>
                {t.label}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={label}>Target area</legend>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Chip on={!f.divisions.length} onClick={() => set('divisions', [])}>
              All BD
            </Chip>
            {DIVISIONS.map((d) => (
              <Chip key={d.key} on={f.divisions.includes(d.key)} onClick={() => flip('divisions', d.key)}>
                {d.label}
              </Chip>
            ))}
          </div>
        </fieldset>

        <div className="rounded-2xl border border-dashed border-brand-300 p-4">
          <div className="flex items-center gap-3">
            <ImagePlus className="h-6 w-6 text-brand-600" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink">Creative</p>
              <p className="truncate text-xs text-ink-muted">
                {file ? file.name : editing?.image?.url ? 'Image ache — bodlate Upload' : `${size ?? 'Slot size'} JPG/PNG/WebP · or text card`}
              </p>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => fileRef.current?.click()}>
              Upload
            </Button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <input value={f.title} onChange={(e) => set('title', e.target.value)} required maxLength={120} placeholder="Headline (text card)" aria-label="Headline" className={input} />
          <input value={f.subtitle} onChange={(e) => set('subtitle', e.target.value)} maxLength={200} placeholder="Sub-text" aria-label="Sub-text" className={input} />
          <input value={f.cta} onChange={(e) => set('cta', e.target.value)} maxLength={30} placeholder="Button: Learn more" aria-label="Button text" className={input} />
        </div>

        <label className={label}>
          Click URL
          <input value={f.url} onChange={(e) => set('url', e.target.value)} required maxLength={2048} type="url" className={input} />
        </label>
        <label className="flex items-center justify-between gap-3 border-t border-line pt-4 text-lg font-bold text-ink">
          Price
          <span className="flex items-center gap-1 text-brand-700">
            ৳
            <input
              value={f.price}
              onChange={(e) => set('price', e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              placeholder="0"
              aria-label="Price in taka"
              className="h-11 w-32 rounded-xl border border-line px-3 text-right text-lg font-bold focus:border-brand-400 focus:outline-none"
            />
          </span>
        </label>
        <p className="-mt-2 text-xs text-ink-muted">Price thakle campaign &ldquo;Awaiting payment&rdquo;-e thake — taka pele Approve.</p>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <Button type="submit" fullWidth size="lg" disabled={busy}>
          {busy ? 'Saving…' : editing ? 'Save changes' : 'Create & Schedule'}
        </Button>
      </form>
    </Panel>
  );
}

/* ------------------------------------------------------------------ page */

export default function AdsAdmin() {
  const [tab, setTab] = useState<Tab>('all');
  const [query, setQuery] = useState('');
  const search = useDebounced(query.trim());
  const [data, setData] = useState<{ items: Campaign[]; slots: Slot[]; counts: Record<Tab, number>; expiringDays: number } | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [approving, setApproving] = useState<Campaign | null>(null);
  const [renewing, setRenewing] = useState<Campaign | null>(null);
  const [method, setMethod] = useState('bkash');
  const [reference, setReference] = useState('');
  const [renewDays, setRenewDays] = useState(14);
  const [renewPrice, setRenewPrice] = useState('');
  const [deleting, setDeleting] = useState<Campaign | null>(null);
  const [reportId, setReportId] = useState<string | null>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ tab });
    if (search) params.set('q', search);
    try {
      const r = await apiRequest(`/admin/ads?${params}`);
      setData(r.data);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }, [tab, search]);

  useEffect(() => {
    void load();
  }, [load, reload]);

  async function action(c: Campaign, body: Record<string, unknown>) {
    try {
      const r = await apiRequest(`/admin/ads/${c.id}/action`, { method: 'POST', body });
      setNotice({ tone: 'ok', text: r.message });
      setReload((n) => n + 1);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }

  async function remove(c: Campaign) {
    try {
      const r = await apiRequest(`/admin/ads/${c.id}`, { method: 'DELETE' });
      setNotice({ tone: 'ok', text: r.message });
      setReload((n) => n + 1);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }

  const edit = (c: Campaign) => {
    setEditing(c);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <AdminHeader
        crumb="Monetize › Ads"
        title="Ads & Sponsors"
        actions={
          <Button
            icon={Plus}
            onClick={() => {
              setEditing(null);
              formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            New Campaign
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {(data?.slots ?? Array.from({ length: 8 }, () => null)).map((s, i) =>
          s ? (
            <div key={s.id} className="rounded-2xl border border-line bg-white p-5 shadow-card">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-forest px-2.5 py-1 text-sm font-bold text-lime">{s.id}</span>
                <span className="text-sm text-ink-muted">{s.size}</span>
              </div>
              <p className="mt-3 font-bold text-ink">{s.name}</p>
              <p className="text-sm text-ink-muted">
                {s.filled} of {s.capacity} filled
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-page" role="progressbar" aria-valuenow={s.filled} aria-valuemax={s.capacity} aria-label={`${s.id} fill`}>
                <div className={cn('h-full rounded-full', s.filled >= s.capacity ? 'bg-danger' : 'bg-brand-600')} style={{ width: `${Math.min(100, (s.filled / s.capacity) * 100)}%` }} />
              </div>
            </div>
          ) : (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-white" />
          ),
        )}
      </div>

      <Notice notice={notice} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="space-y-6">
          <StatusTabs tabs={TABS} value={tab} counts={data?.counts} onChange={setTab} label="Campaign status" />
          <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3 p-5">
              <h2 className="text-lg font-bold text-ink">Campaigns</h2>
              <SearchInput value={query} onChange={setQuery} placeholder="Search advertiser" className="w-64" />
            </div>
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[900px]">
                <thead className="bg-page">
                  <tr>
                    <th className={thClass}>Campaign</th>
                    <th className={thClass}>Slots</th>
                    <th className={thClass}>Target</th>
                    <th className={thClass}>Duration</th>
                    <th className={thClass}>Status</th>
                    <th className={thClass}>Views / Clicks · CTR</th>
                    <th className={thClass}>Paid</th>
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
                        Kono campaign nei.
                      </td>
                    </tr>
                  ) : (
                    data.items.map((c) => (
                      <tr key={c.id} className={cn(editing?.id === c.id && 'bg-brand-50/50')}>
                        <td className={tdClass}>
                          <div className="flex items-center gap-3">
                            <CompanyAvatar name={c.advertiser} initials={c.advertiserInitials} />
                            <div className="min-w-0">
                              <p className="font-bold text-ink">{c.name}</p>
                              <p className="text-sm text-ink-muted">{c.advertiser}</p>
                            </div>
                          </div>
                        </td>
                        <td className={cn(tdClass, 'text-sm')}>{c.slots.join(', ')}</td>
                        <td className={tdClass}>{targetChip(c)}</td>
                        <td className={cn(tdClass, 'whitespace-nowrap text-sm')}>
                          {md(c.startsAt)} – {md(c.endsAt)}
                        </td>
                        <td className={tdClass}>{stateCell(c)}</td>
                        <td className={cn(tdClass, 'whitespace-nowrap text-sm')}>
                          {c.views || c.clicks ? (
                            <button type="button" onClick={() => setReportId(c.id)} className="text-left hover:underline" title="Report dekho">
                              {compactNumber(c.views)} / {compactNumber(c.clicks)}
                              <span className="block text-xs text-ink-muted">CTR {ctrOf(c)}</span>
                            </button>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className={cn(tdClass, 'whitespace-nowrap')}>{c.price ? `৳${c.price.toLocaleString('en-US')}` : 'Free'}</td>
                        <td className={tdClass}>
                          <div className="flex items-center justify-end gap-2">
                            {c.state === 'awaiting' ? (
                              <Button size="sm" onClick={() => setApproving(c)}>
                                Approve
                              </Button>
                            ) : c.state === 'ended' || (c.state === 'running' && new Date(c.endsAt).getTime() - Date.now() < 7 * DAY) ? (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setRenewPrice('');
                                  setRenewing(c);
                                }}
                              >
                                Renew
                              </Button>
                            ) : (
                              <Button size="sm" variant="outline" onClick={() => edit(c)}>
                                Edit
                              </Button>
                            )}
                            {(c.state === 'running' || c.state === 'scheduled') && (
                              <Button size="sm" variant="outline" onClick={() => action(c, { action: 'pause' })}>
                                Pause
                              </Button>
                            )}
                            {c.state === 'paused' && (
                              <Button size="sm" variant="outline" onClick={() => action(c, { action: 'resume' })}>
                                Resume
                              </Button>
                            )}
                            <RowMenu
                              label={`More actions for ${c.name}`}
                              items={[
                                { label: 'Report', onClick: () => setReportId(c.id), hidden: c.state === 'awaiting' },
                                { label: 'Edit', onClick: () => edit(c) },
                                { label: 'Open link', onClick: () => window.open(c.url, '_blank', 'noopener') },
                                { label: 'Delete', onClick: () => setDeleting(c), danger: true },
                              ]}
                            />
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <BellRing className="h-6 w-6 text-amber-600" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink">Auto-expiry is on</p>
              <p className="text-sm text-ink">End date par hole ad nijei site theke shore jay. Advertiser-ke 7 / 3 / 1 din age reminder — email / SMS gateway-r sathe (Step 24).</p>
            </div>
            <Button variant="dark" onClick={() => setTab('expiring')}>
              Expiring list ({data?.counts.expiring ?? 0})
            </Button>
          </div>
        </div>

        <div ref={formRef} className="scroll-mt-24">
          {data && (
            <CampaignForm
              slots={data.slots}
              editing={editing}
              onCancel={() => setEditing(null)}
              onSaved={(msg) => {
                setNotice({ tone: 'ok', text: msg });
                setEditing(null);
                setReload((n) => n + 1);
              }}
            />
          )}
        </div>
      </div>

      <Modal
        open={!!approving}
        onClose={() => setApproving(null)}
        title="Payment pawa geche?"
        description={approving ? `${approving.advertiser} · ৳${approving.price.toLocaleString('en-US')} — Plans & Payments-e paid invoice toiri hobe, campaign chalu hobe.` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setApproving(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const c = approving!;
                setApproving(null);
                void action(c, { action: 'approve', method, reference });
                setReference('');
              }}
            >
              Approve
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold text-ink">
            Method
            <select value={method} onChange={(e) => setMethod(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm">
              {METHODS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold text-ink">
            TrxID / reference
            <input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={60} className="mt-1.5 h-11 w-full rounded-xl border border-line px-3 text-sm" />
          </label>
        </div>
      </Modal>

      <Modal
        open={!!renewing}
        onClose={() => setRenewing(null)}
        title="Renew campaign"
        description={renewing ? `${renewing.name} · ekhon sesh ${md(renewing.endsAt)}` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setRenewing(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const c = renewing!;
                setRenewing(null);
                void action(c, { action: 'renew', days: renewDays, price: Number(renewPrice) || 0 });
              }}
            >
              Renew
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-semibold text-ink">
            Aro koto din
            <select value={renewDays} onChange={(e) => setRenewDays(Number(e.target.value))} className="mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm">
              {[7, 14, 30, 60, 90].map((d) => (
                <option key={d} value={d}>
                  {d} days
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold text-ink">
            Notun price (৳)
            <input value={renewPrice} onChange={(e) => setRenewPrice(e.target.value.replace(/\D/g, ''))} inputMode="numeric" placeholder="0 = free" className="mt-1.5 h-11 w-full rounded-xl border border-line px-3 text-sm" />
          </label>
        </div>
        <p className="mt-2 text-xs text-ink-muted">Price dile campaign abar Awaiting payment-e jabe.</p>
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Campaign muche felbe?"
        description={deleting ? `${deleting.name} — payment record thakbe.` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const c = deleting!;
                setDeleting(null);
                void remove(c);
              }}
            >
              Delete
            </Button>
          </>
        }
      />
      <AdReportModal adId={reportId} onClose={() => setReportId(null)} />
    </div>
  );
}
