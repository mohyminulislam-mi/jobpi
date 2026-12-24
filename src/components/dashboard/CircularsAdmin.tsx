'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import { TECHNOLOGIES } from '@/lib/constants';
import { Button } from '@/components/ui/Button';
import { CompanyAvatar, type AvatarColor } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import {
  AdminHeader,
  cardHeadClass,
  cardTitleClass,
  Notice,
  Pager,
  RowMenu,
  SearchInput,
  selectClass,
  StatusTabs,
  StatusText,
  shortDate,
  tdClass,
  thClass,
  theadClass,
  useDebounced,
  type NoticeState,
} from './adminUi';

type Tab = 'all' | 'open' | 'admit' | 'exam' | 'result' | 'expired' | 'draft';
type Stage = 'open' | 'admit' | 'exam' | 'result' | 'expired';

interface Row {
  id: string;
  slug: string;
  title: string;
  org: string;
  orgShort: string;
  color: AvatarColor;
  posts: number;
  technology: string[];
  deadline: string;
  stage: Stage;
  examDate: string | null;
  draft: boolean;
  urgent: boolean;
  featured: boolean;
  updatedAt: string;
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'open', label: 'Open' },
  { key: 'admit', label: 'Admit Card' },
  { key: 'exam', label: 'Exam Date' },
  { key: 'result', label: 'Result' },
  { key: 'expired', label: 'Expired' },
  { key: 'draft', label: 'Drafts' },
];

export const STAGE_LABEL: Record<Stage, string> = { open: 'Open', admit: 'Admit card', exam: 'Exam', result: 'Result', expired: 'Expired' };
const techLabel = (k: string) => TECHNOLOGIES.find((t) => t.key === k)?.label ?? k;

function stageCell(c: Row) {
  if (c.draft) return <StatusText tone="gray">Draft</StatusText>;
  const past = c.stage === 'open' && new Date(c.deadline) < new Date();
  if (past || c.stage === 'expired') return <StatusText tone="red">Expired</StatusText>;
  if (c.stage === 'open') return <StatusText tone="green">Open</StatusText>;
  return (
    <StatusText tone="amber">
      {STAGE_LABEL[c.stage]}
      {c.examDate && <span className="block text-xs font-normal text-ink-muted">{shortDate(c.examDate)}</span>}
    </StatusText>
  );
}

export default function CircularsAdmin() {
  const [tab, setTab] = useState<Tab>('all');
  const [query, setQuery] = useState('');
  const search = useDebounced(query.trim());
  const [technology, setTechnology] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ items: Row[]; total: number; page: number; pages: number; counts: Record<Tab, number> } | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [reload, setReload] = useState(0);
  const [deleting, setDeleting] = useState<Row | null>(null);

  useEffect(() => setPage(1), [tab, search, technology]);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ tab, page: String(page) });
    if (search) params.set('q', search);
    if (technology) params.set('technology', technology);
    try {
      const r = await apiRequest(`/admin/circulars?${params}`);
      setData(r.data);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }, [tab, page, search, technology]);

  useEffect(() => {
    void load();
  }, [load, reload]);

  async function run(path: string, init: { method: string; body?: unknown }) {
    try {
      const r = await apiRequest(path, init);
      setNotice({ tone: 'ok', text: r.message });
      setReload((n) => n + 1);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-[18px]">
      <AdminHeader
        crumb="Content › Govt Circulars"
        title="Govt Circulars"
        actions={
          <Button size="sm" href="/dashboard/circulars/new" icon={Plus}>
            Add Circular
          </Button>
        }
      />
      <StatusTabs tabs={TABS} value={tab} counts={data?.counts} onChange={setTab} label="Circular stage" />
      <Notice notice={notice} />

      <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <div className={cardHeadClass}>
          <h2 className={cardTitleClass}>Circulars</h2>
          <div className="flex flex-wrap gap-2">
            <SearchInput value={query} onChange={setQuery} placeholder="Post বা organization" className="w-60" />
            <select value={technology} onChange={(e) => setTechnology(e.target.value)} aria-label="Technology" className={selectClass}>
              <option value="">Technology</option>
              {TECHNOLOGIES.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className={theadClass}>
              <tr>
                <th className={thClass}>Circular</th>
                <th className={thClass}>Technology</th>
                <th className={thClass}>Posts</th>
                <th className={thClass}>Deadline</th>
                <th className={thClass}>Stage</th>
                <th className={thClass}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!data ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-ink-muted">
                    Loading…
                  </td>
                </tr>
              ) : data.items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-ink-muted">
                    কোনো circular নেই।
                  </td>
                </tr>
              ) : (
                data.items.map((c) => (
                  <tr key={c.id}>
                    <td className={tdClass}>
                      <div className="flex items-center gap-2.5">
                        <CompanyAvatar name={c.org || c.title} initials={(c.orgShort || c.org).slice(0, 3)} color={c.color} size="sm" />
                        <div className="min-w-0">
                          <p className="font-semibold leading-[18px] text-ink">
                            {c.title}
                            {c.urgent && <span className="ml-2 rounded-md bg-danger-soft px-1.5 py-0.5 text-xs font-bold text-danger">Urgent</span>}
                            {c.featured && <span className="ml-2 rounded-md bg-lime px-1.5 py-0.5 text-xs font-bold text-forest">Home</span>}
                          </p>
                          <p className="truncate text-xs leading-4 text-ink-muted">{c.org || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className={tdClass}>
                      <div className="flex max-w-[220px] flex-wrap gap-1">
                        {c.technology.length === TECHNOLOGIES.length ? (
                          <span className="rounded-lg bg-brand-100 px-[9px] py-1 text-xs font-semibold text-brand-700">Any</span>
                        ) : (
                          c.technology.slice(0, 3).map((t) => (
                            <span key={t} className="rounded-lg bg-brand-100 px-[9px] py-1 text-xs font-semibold text-brand-700">
                              {techLabel(t)}
                            </span>
                          ))
                        )}
                        {c.technology.length > 3 && c.technology.length < TECHNOLOGIES.length && <span className="text-xs text-ink-muted">+{c.technology.length - 3}</span>}
                      </div>
                    </td>
                    <td className={tdClass}>{c.posts || '—'}</td>
                    <td className={cn(tdClass, 'whitespace-nowrap')}>{shortDate(c.deadline)}</td>
                    <td className={tdClass}>{stageCell(c)}</td>
                    <td className={tdClass}>
                      <div className="flex items-center justify-end gap-2">
                        <Button size="sm" variant="outline" href={`/dashboard/circulars/${c.id}`}>
                          Edit
                        </Button>
                        <RowMenu
                          label={`More actions for ${c.title}`}
                          items={[
                            { label: 'View on site', onClick: () => window.open(`/govt-circular/${c.slug}`, '_blank'), hidden: c.draft },
                            ...(['open', 'admit', 'exam', 'result', 'expired'] as Stage[]).map((s) => ({
                              label: `Stage → ${STAGE_LABEL[s]}`,
                              onClick: () => run(`/admin/circulars/${c.id}/stage`, { method: 'PATCH', body: { stage: s } }),
                              hidden: c.draft || c.stage === s,
                            })),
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
        {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </section>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Circular মুছে ফেলবে?"
        description={deleting ? `${deleting.title} — যারা save করেছে তাদের list থেকেও চলে যাবে।` : undefined}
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
                void run(`/admin/circulars/${c.id}`, { method: 'DELETE' });
              }}
            >
              Delete
            </Button>
          </>
        }
      />
      <p className="text-sm text-ink-muted">
        <Link href="/govt-circular" className="font-semibold text-brand-700 hover:underline" target="_blank">
          Public Govt Circular page
        </Link>{' '}
        — deadline পার হলে open circular নিজে থেকেই Expired ধরা হয়।
      </p>
    </div>
  );
}
