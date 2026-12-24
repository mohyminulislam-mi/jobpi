'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bell, Briefcase, Download, GraduationCap, ShieldCheck, Users, X } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import { TECHNOLOGIES, TECHNOLOGY_BY_KEY } from '@/lib/constants';
import type { Technology } from '@/lib/types';
import { UserAvatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { SIDEBAR_BADGES_EVENT } from '@/components/layout/Sidebar';
import {
  AdminHeader,
  cardHeadClass,
  cardTitleClass,
  inputClass,
  KpiCard,
  Notice,
  Pager,
  Panel,
  RowMenu,
  SearchInput,
  StatusTabs,
  StatusText,
  selectClass,
  shortDate,
  tdClass,
  thClass,
  theadClass,
  useDebounced,
  type Kpi,
  type NoticeState,
} from './adminUi';

type Tab = 'all' | 'queue' | 'ready' | 'students' | 'banned';
type Bteb = 'none' | 'pending' | 'verified' | 'rejected';

interface Row {
  id: string;
  name: string;
  username: string;
  phone: string;
  email: string;
  image: string;
  banned: boolean;
  joinedAt: string;
  technology: Technology | null;
  institute: string;
  status: 'studying' | 'passed' | null;
  semester: number | null;
  passingYear: number | null;
  cgpa: number;
  btebRoll: string;
  bteb: Bteb;
  completeness: number;
  applied: number;
}

interface Detail extends Row {
  division: string | null;
  lastLoginAt: string | null;
  regNo: string;
  btebNote: string;
  skills: string[];
  headline: string;
  cvUrl: string | null;
  applications: { id: string; jobId: string; title: string; company: string; stage: string; createdAt: string }[];
}

interface ListData {
  items: Row[];
  total: number;
  page: number;
  pages: number;
  counts: Record<Tab, number>;
  kpis: { total: Kpi; verified: Kpi; students: Kpi; ready: Kpi };
  institutes: string[];
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'queue', label: 'Verification queue' },
  { key: 'ready', label: 'Job-ready' },
  { key: 'students', label: 'Students' },
  { key: 'banned', label: 'Banned' },
];

function btebCell(c: Row) {
  if (c.banned) return <StatusText tone="red">Banned</StatusText>;
  if (c.bteb === 'verified') return <StatusText tone="green">BTEB verified</StatusText>;
  if (c.bteb === 'pending') return <StatusText tone="amber">Pending</StatusText>;
  if (c.bteb === 'rejected') return <StatusText tone="red">Rejected</StatusText>;
  return <StatusText tone="gray">Not submitted</StatusText>;
}

function studyCell(c: Row) {
  if (!c.status) return '—';
  if (c.status === 'studying') return c.semester ? `${c.semester}th Sem` : 'Studying';
  return `${c.cgpa ? c.cgpa.toFixed(2) : '—'} · ${c.passingYear ?? '—'}`;
}

/* --------------------------------------------------------- side panel */

function CandidatePanel({ id, onClose, onDone }: { id: string; onClose: () => void; onDone: (msg: string) => void }) {
  const [c, setC] = useState<Detail | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setC(null);
    setError('');
    apiRequest(`/admin/candidates/${id}`)
      .then((r) => {
        setC(r.data);
        setNote(r.data.btebNote ?? '');
      })
      .catch((e: Error) => setError(e.message));
  }, [id]);

  async function post(path: string, body: object) {
    setBusy(true);
    setError('');
    try {
      const r = await apiRequest(`/admin/candidates/${id}/${path}`, { method: 'POST', body });
      window.dispatchEvent(new Event(SIDEBAR_BADGES_EVENT));
      onDone(r.message);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const close = (
    <button type="button" onClick={onClose} aria-label="Panel বন্ধ করো" className="rounded-lg p-1.5 text-ink-muted hover:bg-page">
      <X className="h-5 w-5" aria-hidden />
    </button>
  );

  if (!c) {
    return (
      <Panel title="Candidate" aside={close}>
        {error ? <p className="text-sm text-danger">{error}</p> : <div className="h-40 animate-pulse rounded-xl bg-page" />}
      </Panel>
    );
  }

  return (
    <Panel title="Candidate" aside={close}>
      <div className="flex items-center gap-3">
        <UserAvatar name={c.name} src={c.image || null} size="md" />
        <div className="min-w-0">
          <p className="text-base font-semibold leading-5 text-ink">{c.name}</p>
          <p className="truncate text-[13px] leading-[18px] text-ink-muted">{[c.phone, c.email].filter(Boolean).join(' · ') || '—'}</p>
        </div>
      </div>
      {c.headline && <p className="mt-3 text-sm text-ink">{c.headline}</p>}

      <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
        <div>
          <dt className="text-ink-muted">Technology</dt>
          <dd className="font-semibold text-ink">{c.technology ? TECHNOLOGY_BY_KEY[c.technology].label : '—'}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Institute</dt>
          <dd className="font-semibold text-ink">{c.institute || '—'}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">CGPA / Year</dt>
          <dd className="font-semibold text-ink">{studyCell(c)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Profile</dt>
          <dd className="font-semibold text-ink">{c.completeness}%</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Joined</dt>
          <dd className="font-semibold text-ink">{shortDate(c.joinedAt)}</dd>
        </div>
        <div>
          <dt className="text-ink-muted">Last login</dt>
          <dd className="font-semibold text-ink">{shortDate(c.lastLoginAt)}</dd>
        </div>
      </dl>

      <div className="mt-6 rounded-xl border border-line p-4">
        <div className="flex items-center justify-between">
          <p className="font-bold text-ink">BTEB result</p>
          {btebCell({ ...c, banned: false })}
        </div>
        {c.btebRoll ? (
          <>
            <p className="mt-2 text-sm text-ink">
              Roll <span className="font-mono font-semibold">{c.btebRoll}</span>
              {c.regNo && (
                <>
                  {' '}
                  · Reg <span className="font-mono font-semibold">{c.regNo}</span>
                </>
              )}
            </p>
            <a
              href="https://bteb.gov.bd/"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-sm font-semibold text-brand-700 hover:underline"
            >
              BTEB result site-এ মিলিয়ে দেখো →
            </a>
            <label className="mt-3 block">
              <span className="sr-only">Reject করার কারণ</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={300}
                placeholder="Reject করলে কারণ (student দেখবে)"
                className="h-10 w-full rounded-xl border border-line px-3 text-sm focus:border-brand-400 focus:outline-none"
              />
            </label>
            <div className="mt-3 flex gap-2">
              <Button size="sm" disabled={busy || c.bteb === 'verified'} onClick={() => post('bteb', { action: 'verify' })}>
                Verify
              </Button>
              <Button size="sm" variant="outline" disabled={busy || !note.trim()} onClick={() => post('bteb', { action: 'reject', note })} className="text-danger">
                Reject
              </Button>
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm text-ink-muted">এই candidate এখনো roll / registration দেয়নি।</p>
        )}
      </div>

      {c.skills.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-sm font-semibold text-ink">Skills</p>
          <div className="flex flex-wrap gap-1.5">
            {c.skills.map((s) => (
              <span key={s} className="rounded-lg bg-page px-2 py-1 text-xs font-medium text-ink">
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5">
        <p className="mb-2 text-sm font-semibold text-ink">Applications ({c.applied})</p>
        {c.applications.length ? (
          <ul className="space-y-2">
            {c.applications.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                  <span className="font-semibold text-ink">{a.title}</span>
                  {a.company && <span className="text-ink-muted"> · {a.company}</span>}
                </span>
                <span className="shrink-0 rounded bg-page px-2 py-0.5 text-xs font-semibold capitalize text-ink">{a.stage}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-muted">এখনো কোনো job-এ apply করেনি।</p>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-5">
        {c.username && (
          <a href={`/u/${c.username}`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand-700 hover:underline">
            Public profile →
          </a>
        )}
        {c.cvUrl && (
          <a href={c.cvUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand-700 hover:underline">
            CV →
          </a>
        )}
        <Button
          size="sm"
          variant={c.banned ? 'outline' : 'danger'}
          className="ml-auto"
          disabled={busy}
          onClick={() => {
            if (c.banned || window.confirm(`${c.name}-কে ban করবে? সব device থেকে logout হয়ে যাবে।`)) void post('ban', { banned: !c.banned });
          }}
        >
          {c.banned ? 'Unban' : 'Ban'}
        </Button>
      </div>
    </Panel>
  );
}

/* --------------------------------------------------------- notice modal */

function NoticeModal({
  open,
  onClose,
  filters,
  audience,
  onSent,
}: {
  open: boolean;
  onClose: () => void;
  filters: Record<string, string>;
  audience: string;
  onSent: (msg: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setBusy(true);
    setError('');
    try {
      const r = await apiRequest('/admin/candidates/notice', { method: 'POST', body: { ...filters, ...form } });
      onSent(r.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open={open} onClose={onClose} title="Send notice" description={`পাবে: ${audience}, banned বাদে। Notification-এ দেখাবে।`}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold text-ink">
          Title
          <input name="title" required minLength={3} maxLength={120} className={inputClass} />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Message
          <textarea name="body" rows={3} maxLength={500} className={cn(inputClass, '!h-auto py-3')} />
        </label>
        <label className="block text-sm font-semibold text-ink">
          Link <span className="font-normal text-ink-muted">(optional, যেমন /govt-circular)</span>
          <input name="href" maxLength={300} pattern="/[^/].*" className={inputClass} />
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
          <Button type="submit" icon={Bell} disabled={busy}>
            {busy ? 'পাঠানো হচ্ছে…' : 'Send'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

/* --------------------------------------------------------------- page */

export default function CandidatesAdmin({ initialTab = 'all', initialQuery = '' }: { initialTab?: string; initialQuery?: string }) {
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.key === initialTab) ? (initialTab as Tab) : 'all');
  const [query, setQuery] = useState(initialQuery);
  const search = useDebounced(query.trim());
  const [technology, setTechnology] = useState('');
  const [institute, setInstitute] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ListData | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [sending, setSending] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => setPage(1), [tab, search, technology, institute]);

  const filters: Record<string, string> = { tab };
  if (search) filters.q = search;
  if (technology) filters.technology = technology;
  if (institute) filters.institute = institute;
  const filterKey = new URLSearchParams(filters).toString();

  const load = useCallback(async () => {
    try {
      const r = await apiRequest(`/admin/candidates?${filterKey}&page=${page}`);
      setData(r.data);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }, [filterKey, page]);

  useEffect(() => {
    void load();
  }, [load, reload]);

  async function quick(id: string, path: 'bteb' | 'ban', body: object) {
    try {
      const r = await apiRequest(`/admin/candidates/${id}/${path}`, { method: 'POST', body });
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

  const audience = `${(tab === 'banned' ? 0 : (data?.total ?? 0)).toLocaleString('en-US')} জন (${TABS.find((t) => t.key === tab)?.label}${technology ? ` · ${TECHNOLOGY_BY_KEY[technology as Technology].label}` : ''}${institute ? ` · ${institute}` : ''}${search ? ` · "${search}"` : ''})`;

  return (
    <div className="mx-auto max-w-[1400px] space-y-[22px]">
      <AdminHeader
        crumb="Content › Candidates"
        title="Candidates"
        actions={
          <>
            <a
              href={`/api/dash/admin/candidates/export?${filterKey}`}
              className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-line bg-white px-3.5 text-sm font-semibold text-ink hover:bg-page"
            >
              <Download className="h-4 w-4" aria-hidden /> Export
            </a>
            <Button size="sm" icon={Bell} onClick={() => setSending(true)} disabled={tab === 'banned'}>
              Send notice
            </Button>
          </>
        }
      />

      {data && (
        <div className="grid gap-[18px] sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard icon={Users} tone="bg-brand-600/10 text-brand-600" kpi={data.kpis.total} label="Total engineers" period="vs last month" />
          <KpiCard icon={ShieldCheck} tone="bg-teal-600/10 text-teal-600" kpi={data.kpis.verified} label="BTEB verified" period="vs last month" />
          <KpiCard icon={GraduationCap} tone="bg-indigo-500/10 text-indigo-500" kpi={data.kpis.students} label="Students (still studying)" period="vs last month" />
          <KpiCard icon={Briefcase} tone="bg-amber-500/10 text-amber-500" kpi={data.kpis.ready} label="Job-ready profiles (80%+)" period="vs last month" />
        </div>
      )}

      <StatusTabs
        tabs={TABS.map((t) => (t.key === 'queue' ? { ...t, label: `Verification queue${data ? ` (${data.counts.queue})` : ''}` } : t))}
        value={tab}
        onChange={setTab}
        label="Candidate filter"
      />
      <Notice notice={notice} />

      <div className={cn('!mt-4 grid grid-cols-1 items-start gap-5', selected && 'xl:grid-cols-[minmax(0,1fr)_354px]')}>
        <section className="min-w-0 overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className={cardHeadClass}>
            <h2 className={cardTitleClass}>Candidates</h2>
            <div className="flex flex-wrap gap-2">
              <SearchInput value={query} onChange={setQuery} placeholder="Name, phone, roll" className="w-60" />
              <select value={technology} onChange={(e) => setTechnology(e.target.value)} aria-label="Technology" className={selectClass}>
                <option value="">Technology</option>
                {TECHNOLOGIES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
              <select value={institute} onChange={(e) => setInstitute(e.target.value)} aria-label="Institute" className={cn(selectClass, 'w-[124px]')}>
                <option value="">Institute</option>
                {data?.institutes.map((i) => (
                  <option key={i} value={i}>
                    {i}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[960px]">
              <thead className={theadClass}>
                <tr>
                  <th className={thClass}>Name</th>
                  <th className={thClass}>Technology</th>
                  <th className={thClass}>Institute</th>
                  <th className={thClass}>CGPA / Year</th>
                  <th className={thClass}>BTEB</th>
                  <th className={thClass}>Profile</th>
                  <th className={thClass}>Applied</th>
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
                      কোনো candidate নেই।
                    </td>
                  </tr>
                ) : (
                  data.items.map((c) => (
                    <tr key={c.id} className={cn(selected === c.id && 'bg-brand-50/50')}>
                      <td className={tdClass}>
                        <div className="flex items-center gap-2.5">
                          <UserAvatar name={c.name} src={c.image || null} size="sm" />
                          <div className="min-w-0">
                            <p className="whitespace-nowrap font-semibold leading-[18px] text-ink">{c.name}</p>
                            <p className="text-xs leading-4 text-ink-muted">{c.phone || '—'}</p>
                          </div>
                        </div>
                      </td>
                      <td className={tdClass}>{c.technology ? TECHNOLOGY_BY_KEY[c.technology].label : '—'}</td>
                      <td className={cn(tdClass, 'max-w-[190px] truncate')} title={c.institute}>{c.institute ? c.institute.replace(/ Polytechnic Institute$/, ' Polytechnic') : '—'}</td>
                      <td className={cn(tdClass, 'whitespace-nowrap')}>{studyCell(c)}</td>
                      <td className={cn(tdClass, 'whitespace-nowrap')}>{btebCell(c)}</td>
                      <td className={tdClass}>{c.completeness}%</td>
                      <td className={tdClass}>{c.applied}</td>
                      <td className={tdClass}>
                        <div className="flex items-center justify-end gap-2">
                          {c.banned ? (
                            <Button size="sm" variant="outline" onClick={() => quick(c.id, 'ban', { banned: false })}>
                              Unban
                            </Button>
                          ) : c.bteb === 'pending' ? (
                            <Button size="sm" onClick={() => setSelected(c.id)}>
                              Verify
                            </Button>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => setSelected(c.id)}>
                              View
                            </Button>
                          )}
                          <RowMenu
                            label={`More actions for ${c.name}`}
                            items={[
                              { label: 'View details', onClick: () => setSelected(c.id) },
                              { label: 'Public profile', onClick: () => window.open(`/u/${c.username}`, '_blank'), hidden: !c.username },
                              {
                                label: 'Ban',
                                danger: true,
                                hidden: c.banned,
                                onClick: () => window.confirm(`${c.name}-কে ban করবে?`) && quick(c.id, 'ban', { banned: true }),
                              },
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

        {selected && (
          <div className="xl:sticky xl:top-[90px]">
            <CandidatePanel key={`${selected}-${reload}`} id={selected} onClose={() => setSelected(null)} onDone={done} />
          </div>
        )}
      </div>

      <NoticeModal
        open={sending}
        onClose={() => setSending(false)}
        filters={filters}
        audience={audience}
        onSent={(msg) => {
          setSending(false);
          done(msg);
        }}
      />
    </div>
  );
}
