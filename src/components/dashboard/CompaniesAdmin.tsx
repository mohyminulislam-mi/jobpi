'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, ExternalLink, FileText, Loader2, Plus } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import { DIVISIONS } from '@/lib/constants';
import { CompanyAvatar, type AvatarColor } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SIDEBAR_BADGES_EVENT } from '@/components/layout/Sidebar';
import {
  AdminHeader,
  Notice,
  Pager,
  Panel,
  RowMenu,
  SearchInput,
  StatusTabs,
  StatusText,
  shortDate,
  tdClass,
  thClass,
  useDebounced,
  type NoticeState,
} from './adminUi';

type Tab = 'all' | 'verified' | 'pending' | 'premium' | 'suspended';
type Status = 'pending' | 'verified' | 'suspended';
type Plan = 'free' | 'starter' | 'premium' | 'enterprise';
type Action = 'verify' | 'request' | 'reject' | 'suspend' | 'restore';

interface Row {
  id: string;
  slug: string;
  name: string;
  initials: string;
  color: AvatarColor;
  industry: string;
  division: string;
  area: string;
  status: Status;
  plan: Plan;
  planExpiresAt: string | null;
  docsSubmittedAt: string | null;
  jobs: number;
  applicants: number;
}

interface Detail extends Row {
  website: string;
  about: string;
  documents: { kind: string; name: string; url: string; uploadedAt: string | null }[];
  adminNote: string;
  requestNote: string;
  verifiedAt: string | null;
  hr: { id: string; name: string; email: string; phone: string; designation: string; active: boolean }[];
  payments: { id: string; invoice: string; item: string; amount: number; status: string; createdAt: string }[];
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'verified', label: 'Verified' },
  { key: 'pending', label: 'Pending' },
  { key: 'premium', label: 'Premium' },
  { key: 'suspended', label: 'Suspended' },
];

const PLAN_CHIP: Record<Plan, string> = {
  free: 'bg-page text-ink',
  starter: 'bg-brand-50 text-brand-700',
  premium: 'bg-lime text-forest',
  enterprise: 'bg-forest text-lime',
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function hostOf(url: string) {
  try {
    return new URL(url.startsWith("http") ? url : `https://${url}`).host;
  } catch {
    return url;
  }
}

function statusCell(c: Row) {
  if (c.status === 'verified') return <StatusText tone="green">Verified</StatusText>;
  if (c.status === 'suspended') return <StatusText tone="red">Suspended</StatusText>;
  return <StatusText tone="amber">{c.docsSubmittedAt ? 'Docs submitted' : 'No documents'}</StatusText>;
}

/* ------------------------------------------------------- side panel */

function VerificationPanel({ id, onDone }: { id: string; onDone: (msg: string) => void }) {
  const [c, setC] = useState<Detail | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState<Plan>('starter');
  const [months, setMonths] = useState(1);

  useEffect(() => {
    setC(null);
    setError('');
    setNote('');
    apiRequest(`/admin/companies/${id}`)
      .then((r) => {
        setC(r.data);
        setAdminNote(r.data.adminNote ?? '');
        setPlan(r.data.plan === 'free' ? 'starter' : r.data.plan);
      })
      .catch((e: Error) => setError(e.message));
  }, [id]);

  async function act(action: Action) {
    setBusy(action);
    setError('');
    try {
      const r = await apiRequest(`/admin/companies/${id}/action`, { method: 'POST', body: { action, note, adminNote } });
      window.dispatchEvent(new Event(SIDEBAR_BADGES_EVENT));
      onDone(r.message);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function saveNote() {
    setBusy('note');
    try {
      await apiRequest(`/admin/companies/${id}/note`, { method: 'PUT', body: { adminNote } });
      setError('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function savePlan() {
    setBusy('plan');
    setError('');
    try {
      const r = await apiRequest(`/admin/companies/${id}/plan`, { method: 'PUT', body: { plan, months } });
      onDone(r.message);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  if (!c) {
    return (
      <Panel title="Company">
        {error ? <p className="text-sm text-danger">{error}</p> : <div className="h-40 animate-pulse rounded-xl bg-page" />}
      </Panel>
    );
  }

  const pending = c.status === 'pending';
  return (
    <Panel
      title={pending ? 'Verification request' : 'Company'}
      aside={
        <span className={cn('rounded-lg px-2.5 py-1 text-sm font-semibold', pending ? 'bg-amber-50 text-amber-700' : c.status === 'verified' ? 'bg-brand-50 text-brand-700' : 'bg-danger-soft text-danger')}>
          {cap(c.status)}
        </span>
      }
    >
      <div className="flex items-center gap-3">
        <CompanyAvatar name={c.name} initials={c.initials} color={c.color} size="lg" />
        <div className="min-w-0">
          <p className="text-lg font-bold text-ink">{c.name}</p>
          <p className="truncate text-sm text-ink-muted">
            {[c.website && hostOf(c.website), c.area || cap(c.division)].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-2">
        {c.documents.length ? (
          c.documents.map((d, i) => (
            <div key={i} className="flex items-center gap-3 rounded-xl border border-line px-4 py-3">
              <FileText className="h-5 w-5 text-danger" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-sm text-ink">{d.name}</span>
              <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-sm font-bold text-brand-700 hover:underline">
                View
              </a>
            </div>
          ))
        ) : (
          <p className="rounded-xl bg-page px-4 py-3 text-sm text-ink-muted">Company ekhono kono kagoj upload koreni.</p>
        )}
      </div>

      {c.hr.length > 0 && (
        <div className="mt-5">
          <p className="mb-1 text-sm font-semibold text-ink">HR account</p>
          {c.hr.map((u) => (
            <p key={u.id} className="text-sm text-ink-muted">
              {u.name} · {u.email || u.phone}
            </p>
          ))}
        </div>
      )}

      {c.requestNote && (
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="font-semibold">Company-ke bola hoyeche:</span> {c.requestNote}
        </p>
      )}

      <label className="mt-5 block">
        <span className="text-sm font-semibold text-ink">Admin note</span>
        <textarea
          value={adminNote}
          onChange={(e) => setAdminNote(e.target.value)}
          onBlur={() => adminNote !== (c.adminNote ?? '') && saveNote()}
          rows={3}
          maxLength={1000}
          placeholder="Internal note… (company dekhbe na)"
          className="mt-2 w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-brand-400 focus:outline-none"
        />
      </label>

      <label className="mt-3 block">
        <span className="text-sm font-semibold text-ink">Message to company</span>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={2}
          maxLength={500}
          placeholder="Request more / reject / suspend-e karon (company notification pabe)"
          className="mt-2 w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-brand-400 focus:outline-none"
        />
      </label>

      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        {pending && (
          <>
            <Button onClick={() => act('verify')} disabled={!!busy} icon={Check}>
              Approve & Verify
            </Button>
            <Button variant="outline" onClick={() => act('request')} disabled={!!busy || !note.trim()}>
              Request more
            </Button>
            <Button variant="ghost" onClick={() => act('reject')} disabled={!!busy || !note.trim()} className="text-danger">
              Reject
            </Button>
          </>
        )}
        {c.status === 'verified' && (
          <Button variant="outline" onClick={() => act('suspend')} disabled={!!busy || !note.trim()} className="text-danger">
            Suspend
          </Button>
        )}
        {c.status === 'suspended' && (
          <Button variant="outline" onClick={() => act('restore')} disabled={!!busy}>
            Restore
          </Button>
        )}
        {busy && <Loader2 className="h-5 w-5 animate-spin self-center text-brand-600" aria-hidden />}
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <p className="text-sm font-semibold text-ink">
          Plan: {cap(c.plan)}
          {c.planExpiresAt && <span className="font-normal text-ink-muted"> · expires {shortDate(c.planExpiresAt)}</span>}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select value={plan} onChange={(e) => setPlan(e.target.value as Plan)} aria-label="Plan" className="h-10 rounded-xl border border-line bg-white px-3 text-sm">
            {(['starter', 'premium', 'enterprise', 'free'] as Plan[]).map((p) => (
              <option key={p} value={p}>
                {cap(p)}
              </option>
            ))}
          </select>
          {plan !== 'free' && (
            <select value={months} onChange={(e) => setMonths(Number(e.target.value))} aria-label="Months" className="h-10 rounded-xl border border-line bg-white px-3 text-sm">
              {[1, 3, 6, 12].map((m) => (
                <option key={m} value={m}>
                  {m} month{m > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          )}
          <Button size="sm" variant="outline" onClick={savePlan} disabled={!!busy}>
            Set plan
          </Button>
        </div>
        <p className="mt-2 text-xs text-ink-muted">Payment entry Plans & Payments-e dao; ekhane shudhu plan chalu / bondho hoy.</p>
      </div>

      <a href={`/company/${c.slug}`} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
        Public page <ExternalLink className="h-3.5 w-3.5" aria-hidden />
      </a>
    </Panel>
  );
}

/* ---------------------------------------------------------- add modal */

function AddCompanyModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (msg: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError('');
    try {
      const r = await apiRequest('/admin/companies', { method: 'POST', body });
      onCreated(r.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const input = 'mt-1.5 h-11 w-full rounded-xl border border-line px-3 text-sm focus:border-brand-400 focus:outline-none';
  return (
    <Modal open={open} onClose={onClose} title="Add Company">
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold text-ink">
          Company name
          <input name="name" required maxLength={150} className={input} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-ink">
            Division
            <select name="division" required className={input} defaultValue="">
              <option value="" disabled>
                Select
              </option>
              {DIVISIONS.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold text-ink">
            Area
            <input name="area" maxLength={150} placeholder="Mirpur, Dhaka" className={input} />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold text-ink">
            Industry
            <input name="industry" maxLength={100} className={input} />
          </label>
          <label className="block text-sm font-semibold text-ink">
            Website
            <input name="website" maxLength={300} className={input} />
          </label>
        </div>
        <label className="block text-sm font-semibold text-ink">
          HR account email <span className="font-normal text-ink-muted">(optional — already registered employer)</span>
          <input name="hrEmail" type="email" maxLength={254} className={input} />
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
            Create (verified)
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* --------------------------------------------------------------- page */

export default function CompaniesAdmin({ initialTab = 'all' }: { initialTab?: string }) {
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.key === initialTab) ? (initialTab as Tab) : 'all');
  const [query, setQuery] = useState('');
  const search = useDebounced(query.trim());
  const [industry, setIndustry] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: Row[]; total: number; page: number; pages: number; counts: Record<Tab, number>; industries: string[] } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [adding, setAdding] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => setPage(1), [tab, search, industry]);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ tab, page: String(page) });
    if (search) params.set('q', search);
    if (industry) params.set('industry', industry);
    try {
      const r = await apiRequest(`/admin/companies?${params}`);
      setData(r.data);
      // The pending queue opens its first request in the panel
      setSelected((cur) => cur ?? r.data.items.find((c: Row) => c.status === 'pending')?.id ?? r.data.items[0]?.id ?? null);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }, [tab, page, search, industry]);

  useEffect(() => {
    void load();
  }, [load, reload]);

  async function quick(id: string, action: Action) {
    if (action !== 'verify' && action !== 'restore') {
      setSelected(id);
      setNotice({ tone: 'error', text: 'Karon likhte panel-e "Message to company" bhoro, tarpor button chapo.' });
      return;
    }
    try {
      const r = await apiRequest(`/admin/companies/${id}/action`, { method: 'POST', body: { action } });
      setNotice({ tone: 'ok', text: r.message });
      window.dispatchEvent(new Event(SIDEBAR_BADGES_EVENT));
      setReload((n) => n + 1);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }

  const done = (msg: string) => {
    setNotice({ tone: 'ok', text: msg });
    setReload((n) => n + 1);
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <AdminHeader
        crumb="Content › Companies"
        title="Companies"
        actions={
          <Button icon={Plus} onClick={() => setAdding(true)}>
            Add Company
          </Button>
        }
      />
      <StatusTabs tabs={TABS} value={tab} counts={data?.counts} onChange={setTab} label="Company status" />
      <Notice notice={notice} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <h2 className="text-lg font-bold text-ink">Companies</h2>
            <div className="flex flex-wrap gap-3">
              <SearchInput value={query} onChange={setQuery} placeholder="Search company" className="w-64" />
              <select value={industry} onChange={(e) => setIndustry(e.target.value)} aria-label="Industry" className="h-11 rounded-xl border border-line bg-white px-3 text-sm">
                <option value="">Industry</option>
                {data?.industries.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[820px]">
              <thead className="bg-page">
                <tr>
                  <th className={thClass}>Company</th>
                  <th className={thClass}>Plan</th>
                  <th className={thClass}>Jobs</th>
                  <th className={thClass}>Applicants</th>
                  <th className={thClass}>Status</th>
                  <th className={thClass}>Plan expires</th>
                  <th className={thClass}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {!data ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-ink-muted">
                      Loading…
                    </td>
                  </tr>
                ) : data.items.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-ink-muted">
                      Kono company nei.
                    </td>
                  </tr>
                ) : (
                  data.items.map((c) => (
                    <tr key={c.id} className={cn(selected === c.id && 'bg-brand-50/50')}>
                      <td className={tdClass}>
                        <div className="flex items-center gap-3">
                          <CompanyAvatar name={c.name} initials={c.initials} color={c.color} />
                          <div>
                            <p className="font-bold text-ink">{c.name}</p>
                            <p className="text-sm text-ink-muted">{[c.industry, c.area || cap(c.division)].filter(Boolean).join(' · ')}</p>
                          </div>
                        </div>
                      </td>
                      <td className={tdClass}>
                        <span className={cn('rounded-lg px-2.5 py-1 text-sm font-bold', PLAN_CHIP[c.plan])}>{cap(c.plan)}</span>
                      </td>
                      <td className={tdClass}>{c.jobs}</td>
                      <td className={tdClass}>{c.applicants.toLocaleString('en-US')}</td>
                      <td className={tdClass}>{statusCell(c)}</td>
                      <td className={cn(tdClass, 'text-sm')}>{c.plan === 'free' ? '—' : shortDate(c.planExpiresAt)}</td>
                      <td className={tdClass}>
                        <div className="flex items-center justify-end gap-2">
                          {c.status === 'pending' ? (
                            <>
                              <Button size="sm" onClick={() => quick(c.id, 'verify')} disabled={!c.docsSubmittedAt} title={c.docsSubmittedAt ? undefined : 'Kono document nei'}>
                                Verify
                              </Button>
                              <Button size="sm" variant="outline" onClick={() => setSelected(c.id)}>
                                Review
                              </Button>
                            </>
                          ) : c.status === 'suspended' ? (
                            <Button size="sm" variant="outline" onClick={() => quick(c.id, 'restore')}>
                              Restore
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => setSelected(c.id)}>
                              View
                            </Button>
                          )}
                          <RowMenu
                            label={`More actions for ${c.name}`}
                            items={[
                              { label: 'Open public page', onClick: () => window.open(`/company/${c.slug}`, '_blank') },
                              { label: 'Suspend', onClick: () => quick(c.id, 'suspend'), danger: true, hidden: c.status !== 'verified' },
                              { label: 'Reject', onClick: () => quick(c.id, 'reject'), danger: true, hidden: c.status !== 'pending' },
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
          {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
        </section>

        <div className="xl:sticky xl:top-24">
          {selected ? (
            <VerificationPanel key={`${selected}-${reload}`} id={selected} onDone={done} />
          ) : (
            <Panel title="Company">
              <p className="text-sm text-ink-muted">Ekta company select koro.</p>
            </Panel>
          )}
        </div>
      </div>

      <AddCompanyModal
        open={adding}
        onClose={() => setAdding(false)}
        onCreated={(msg) => {
          setAdding(false);
          done(msg);
        }}
      />
    </div>
  );
}
