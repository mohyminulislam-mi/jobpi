'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ExternalLink, MoreHorizontal, Search, ShieldCheck } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { TECHNOLOGIES, technologyLabel } from '@/lib/constants';
import { cn } from '@/lib/cn';
import type { JobKind, Technology } from '@/lib/types';
import { CompanyAvatar, type AvatarColor } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { SIDEBAR_BADGES_EVENT } from '@/components/layout/Sidebar';
import { ReportsPanel } from './ReportsPanel';

/* ------------------------------------------------------------------ types */

type Tab = 'all' | 'live' | 'pending' | 'flagged' | 'expired' | 'rejected';
type Action = 'approve' | 'reject' | 'feature' | 'unfeature' | 'renew' | 'delete';
type Status = 'pending' | 'flagged' | 'active' | 'paused' | 'closed' | 'rejected';

interface AdminJob {
  id: string;
  slug: string;
  title: string;
  kind: JobKind;
  technology: Technology[];
  division: string;
  area: string;
  tags: string[];
  deadline: string;
  views: number;
  status: Status;
  expired: boolean;
  ruleIssue: string;
  company: { id: string; name: string; initials: string; color: AvatarColor } | null;
}

interface ListResult {
  items: AdminJob[];
  total: number;
  page: number;
  pages: number;
  counts: Record<Tab, number>;
}

/* ------------------------------------------------------------- constants */

const TABS: { key: Tab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'live', label: 'Live' },
  { key: 'pending', label: 'Pending' },
  { key: 'flagged', label: 'Flagged' },
  { key: 'expired', label: 'Expired' },
  { key: 'rejected', label: 'Rejected' },
];

const KIND_LABEL: Record<JobKind, string> = {
  private: 'Private',
  govt: 'Govt',
  internship: 'Internship',
  ngo: 'NGO',
};

const TECH_CHIP: Partial<Record<Technology, string>> = {
  civil: 'bg-brand-50 text-brand-700',
  electrical: 'bg-amber-50 text-amber-700',
  mechanical: 'bg-teal-50 text-teal-700',
  computer: 'bg-violet-50 text-violet-700',
  electronics: 'bg-pink-50 text-pink-700',
};

const CONFIRM: Partial<Record<Action, string>> = {
  reject: 'Reject করলে job site-এ দেখাবে না। Continue?',
  delete: 'Delete করলে job আর ফেরত আনা যাবে না। Continue?',
};

const shortDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ------------------------------------------------------------ small bits */

function StatusCell({ job }: { job: AdminJob }) {
  const [dot, text, label] = (() => {
    if (job.status === 'flagged') return ['bg-danger', 'text-danger', job.ruleIssue ? `Flagged: ${job.ruleIssue}` : 'Flagged'];
    if (job.status === 'pending') return ['bg-amber-500', 'text-amber-600', 'Pending review'];
    if (job.status === 'rejected') return ['bg-danger', 'text-danger', 'Rejected'];
    if (job.expired) return ['bg-ink-subtle', 'text-ink-muted', 'Expired'];
    if (job.status === 'active') return ['bg-brand-600', 'text-brand-700', 'Live'];
    return ['bg-ink-subtle', 'text-ink-muted', titleCase(job.status)];
  })();

  return (
    <span className={cn('flex items-start gap-1.5 text-sm font-semibold', text)}>
      <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', dot)} aria-hidden />
      <span className="max-w-[9rem]">{label}</span>
    </span>
  );
}

function BoostCell({ tags }: { tags: string[] }) {
  if (tags.includes('featured')) {
    return <span className="rounded-lg bg-lime px-2.5 py-1 text-xs font-bold text-forest">Featured</span>;
  }
  if (tags.includes('urgent')) {
    return <span className="rounded-lg bg-danger-soft px-2.5 py-1 text-xs font-bold text-danger">Urgent</span>;
  }
  return <span className="text-ink-subtle">—</span>;
}

function TechChip({ tech }: { tech: Technology[] }) {
  if (tech.length === 0) {
    return <span className="rounded-lg bg-page px-2.5 py-1 text-xs font-semibold text-ink-muted">—</span>;
  }
  const tone = tech.length > 1 ? 'bg-violet-50 text-violet-700' : TECH_CHIP[tech[0]] ?? 'bg-sky-50 text-sky-700';
  return (
    <span className={cn('inline-block rounded-lg px-2.5 py-1 text-xs font-semibold', tone)}>
      {tech.length > 2 ? `${technologyLabel(tech.slice(0, 2))} +${tech.length - 2}` : technologyLabel(tech)}
    </span>
  );
}

function RowMenu({ job, onAction }: { job: AdminJob; onAction: (action: Action) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  const featured = job.tags.includes('featured');
  const canReject = ['pending', 'flagged', 'active', 'paused'].includes(job.status);
  const items: { action: Action; label: string; danger?: boolean }[] = [
    { action: featured ? 'unfeature' : 'feature', label: featured ? 'Remove featured' : 'Feature' },
    ...(canReject ? [{ action: 'reject' as const, label: job.status === 'active' ? 'Take down' : 'Reject', danger: true }] : []),
    { action: 'delete', label: 'Delete', danger: true },
  ];
  const isPublic = ['active', 'paused', 'closed'].includes(job.status);

  return (
    <div className="relative" ref={ref}>
      <Button variant="outline" size="icon" aria-label={`More actions for ${job.title}`} onClick={() => setOpen((o) => !o)}>
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      {open && (
        <div role="menu" className="absolute right-0 z-10 mt-1 w-44 rounded-xl border border-line bg-white py-1 shadow-soft-lg">
          {isPublic && (
            <Link
              href={`/jobs/${job.slug}`}
              target="_blank"
              role="menuitem"
              className="flex items-center gap-2 px-4 py-2 text-sm text-ink hover:bg-page"
            >
              View on site <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          {items.map((item) => (
            <button
              key={item.action}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onAction(item.action);
              }}
              className={cn(
                'block w-full px-4 py-2 text-left text-sm hover:bg-page',
                item.danger ? 'text-danger' : 'text-ink',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------- the page */

export default function JobsAdmin({ initialQuery = '', initialTab = 'all' }: { initialQuery?: string; initialTab?: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.key === initialTab) ? (initialTab as Tab) : 'all');
  const [query, setQuery] = useState(initialQuery);
  const [search, setSearch] = useState(initialQuery); // applied after a short pause
  const [technology, setTechnology] = useState('');
  const [kind, setKind] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState<ListResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  // Topbar search lands here as ?q=
  useEffect(() => {
    setQuery(initialQuery);
    setSearch(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const t = setTimeout(() => setSearch(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  // A new filter starts again from page 1 with nothing selected.
  useEffect(() => {
    setPage(1);
    setSelected(new Set());
  }, [tab, search, technology, kind]);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ tab, page: String(page) });
    if (search) params.set('q', search);
    if (technology) params.set('technology', technology);
    if (kind) params.set('kind', kind);

    setLoading(true);
    try {
      const res = await apiRequest(`/admin/jobs?${params}`);
      setData(res.data);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load jobs.');
    } finally {
      setLoading(false);
    }
  }, [tab, page, search, technology, kind]);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(action: Action, ids: string[]) {
    if (ids.length === 0) return;
    const confirmText = CONFIRM[action];
    if (confirmText && !window.confirm(confirmText)) return;

    setBusy(true);
    setNotice(null);
    try {
      const res = await apiRequest('/admin/jobs/bulk', { method: 'POST', body: { ids, action } });
      setNotice({ tone: 'ok', text: res.message || 'Done.' });
      setSelected(new Set());
      window.dispatchEvent(new Event(SIDEBAR_BADGES_EVENT));
      await load();
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Action failed.' });
    } finally {
      setBusy(false);
    }
  }

  const items = data?.items ?? [];
  const allChecked = items.length > 0 && items.every((j) => selected.has(j.id));
  const toggleAll = () => setSelected(allChecked ? new Set() : new Set(items.map((j) => j.id)));
  const toggleOne = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const selectedIds = Array.from(selected);

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-muted">Content › Jobs</p>
          <h1 className="text-3xl font-bold text-ink">Jobs</h1>
        </div>
      </div>

      {/* Tabs + bulk bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Job status">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                'rounded-xl border px-4 py-2.5 text-sm font-semibold transition',
                tab === t.key
                  ? 'border-forest bg-forest text-white'
                  : 'border-line bg-white text-ink-muted hover:text-ink',
              )}
            >
              {t.label}
              {data && ` (${data.counts[t.key].toLocaleString('en-US')})`}
            </button>
          ))}
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2 rounded-2xl bg-forest p-2 pl-4 text-white">
            <span className="mr-1 text-sm font-semibold">{selectedIds.length} selected</span>
            <Button variant="lime" disabled={busy} onClick={() => run('approve', selectedIds)}>
              Approve
            </Button>
            <Button className="bg-forest-600 text-white hover:bg-forest-700" disabled={busy} onClick={() => run('feature', selectedIds)}>
              Feature
            </Button>
            <Button className="bg-forest-600 text-white hover:bg-forest-700" disabled={busy} onClick={() => run('delete', selectedIds)}>
              Delete
            </Button>
          </div>
        )}
      </div>

      {notice && (
        <p
          role="status"
          className={cn(
            'rounded-xl px-4 py-3 text-sm font-medium',
            notice.tone === 'ok' ? 'bg-brand-50 text-brand-800' : 'bg-danger-soft text-danger',
          )}
        >
          {notice.text}
        </p>
      )}

      <ReportsPanel />

      {/* Listing card */}
      <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-5">
          <h2 className="text-lg font-bold text-ink">Job listings</h2>
          <div className="flex flex-wrap gap-2">
            <label className="flex h-11 w-64 items-center gap-2 rounded-xl border border-line px-3 focus-within:border-brand-500">
              <Search className="h-4 w-4 text-ink-subtle" aria-hidden />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (initialQuery) router.replace('/dashboard/jobs'); // drop the stale ?q=
                }}
                placeholder="Search job title, company"
                aria-label="Search job title or company"
                className="w-full bg-transparent text-sm outline-none placeholder:text-ink-subtle"
              />
            </label>
            <select
              value={technology}
              onChange={(e) => setTechnology(e.target.value)}
              aria-label="Technology"
              className="h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink"
            >
              <option value="">Technology</option>
              {TECHNOLOGIES.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
              <option value="none">None (rule)</option>
            </select>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value)}
              aria-label="Type"
              className="h-11 rounded-xl border border-line bg-white px-3 text-sm text-ink"
            >
              <option value="">Type</option>
              {Object.entries(KIND_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="bg-page text-xs font-semibold uppercase tracking-wider text-ink-muted">
              <tr>
                <th className="w-12 py-3.5 pl-6">
                  <input
                    type="checkbox"
                    checked={allChecked}
                    onChange={toggleAll}
                    aria-label="Select all jobs on this page"
                    className="h-5 w-5 cursor-pointer rounded-md accent-brand-600"
                  />
                </th>
                <th className="px-3 py-3.5">Job</th>
                <th className="px-3 py-3.5">Technology</th>
                <th className="px-3 py-3.5">Type</th>
                <th className="px-3 py-3.5">Location</th>
                <th className="px-3 py-3.5">Status</th>
                <th className="px-3 py-3.5">Boost</th>
                <th className="px-3 py-3.5">Views</th>
                <th className="px-3 py-3.5">Deadline</th>
                <th className="px-3 py-3.5 pr-6">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {error ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center text-danger">
                    {error}{' '}
                    <button type="button" onClick={() => void load()} className="font-semibold underline">
                      Retry
                    </button>
                  </td>
                </tr>
              ) : !data && loading ? (
                [1, 2, 3, 4].map((i) => (
                  <tr key={i}>
                    <td colSpan={10} className="px-6 py-4">
                      <div className="h-12 animate-pulse rounded-xl bg-page" />
                    </td>
                  </tr>
                ))
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center text-ink-muted">
                    No jobs here.
                  </td>
                </tr>
              ) : (
                items.map((job) => {
                  const needsReview = job.status === 'pending' || job.status === 'flagged';
                  return (
                    <tr key={job.id} className={cn(loading && 'opacity-60', selected.has(job.id) && 'bg-brand-50/40')}>
                      <td className="py-4 pl-6">
                        <input
                          type="checkbox"
                          checked={selected.has(job.id)}
                          onChange={() => toggleOne(job.id)}
                          aria-label={`Select ${job.title}`}
                          className="h-5 w-5 cursor-pointer rounded-md accent-brand-600"
                        />
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-3">
                          <CompanyAvatar
                            name={job.company?.name ?? '?'}
                            initials={job.company?.initials || undefined}
                            color={job.company?.color}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="max-w-[14rem] font-semibold text-ink">{job.title}</p>
                            <p className="text-xs text-ink-muted">{job.company?.name ?? 'Unknown company'}</p>
                            {job.ruleIssue && job.status !== 'flagged' && (
                              <p className="mt-0.5 text-xs font-medium text-amber-600">Rule: {job.ruleIssue}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-4">
                        <TechChip tech={job.technology} />
                      </td>
                      <td className="px-3 py-4 text-ink">{KIND_LABEL[job.kind]}</td>
                      <td className="px-3 py-4 text-ink">{titleCase(job.division)}</td>
                      <td className="px-3 py-4">
                        <StatusCell job={job} />
                      </td>
                      <td className="px-3 py-4">
                        <BoostCell tags={job.tags} />
                      </td>
                      <td className="px-3 py-4 text-ink">{job.views.toLocaleString('en-US')}</td>
                      <td className={cn('px-3 py-4', job.expired ? 'text-ink-muted' : 'text-ink')}>{shortDate(job.deadline)}</td>
                      <td className="px-3 py-4 pr-6">
                        <div className="flex justify-end gap-2">
                          {needsReview || job.status === 'rejected' ? (
                            <>
                              <Button size="md" disabled={busy} onClick={() => run('approve', [job.id])}>
                                Approve
                              </Button>
                              {job.status !== 'rejected' && (
                                <Button variant="outline" disabled={busy} onClick={() => run('reject', [job.id])}>
                                  Reject
                                </Button>
                              )}
                            </>
                          ) : job.expired ? (
                            <Button variant="outline" disabled={busy} onClick={() => run('renew', [job.id])}>
                              Renew
                            </Button>
                          ) : null}
                          <RowMenu job={job} onAction={(action) => run(action, [job.id])} />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {data && data.pages > 1 && (
          <div className="flex items-center justify-between border-t border-line px-6 py-4 text-sm text-ink-muted">
            <span>
              {data.total.toLocaleString('en-US')} jobs · page {data.page} of {data.pages}
            </span>
            <div className="flex gap-2">
              <Button variant="outline" disabled={loading || data.page <= 1} onClick={() => setPage(data.page - 1)}>
                Previous
              </Button>
              <Button variant="outline" disabled={loading || data.page >= data.pages} onClick={() => setPage(data.page + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Rule banner */}
      <section className="flex items-center gap-4 rounded-2xl border border-brand-200 bg-brand-100/60 px-6 py-5">
        <ShieldCheck className="h-7 w-7 shrink-0 text-forest" aria-hidden />
        <div>
          <h2 className="text-lg font-bold text-ink">Diploma-only rule</h2>
          <p className="text-sm text-ink">
            Technology field খালি বা B.Sc/BBA keyword থাকলে job auto “Flagged” হবে — admin approve না করলে publish হবে না।
          </p>
        </div>
      </section>
    </div>
  );
}
