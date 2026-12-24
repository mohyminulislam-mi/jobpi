'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Notice, type NoticeState } from './adminUi';

type TargetType = 'job' | 'company' | 'internship' | 'circular';
type Reason = 'askingMoney' | 'fakeJob' | 'wrongInfo' | 'other';

interface ReportGroup {
  targetType: TargetType;
  targetId: string;
  title: string;
  slug: string;
  status: string;
  count: number;
  lastAt: string;
  reasons: Partial<Record<Reason, number>>;
  notes: string[];
}

const REASON: Record<Reason, string> = { askingMoney: 'টাকা চাইছে', fakeJob: 'ভুয়া', wrongInfo: 'তথ্য ভুল', other: 'অন্য কিছু' };

/** Public page of a reported item; hidden jobs open in the admin list instead. */
function viewHref(r: ReportGroup) {
  if (r.targetType === 'internship') return '/internship';
  if (!r.slug) return null;
  if (r.targetType === 'job') return r.status === 'active' ? `/jobs/${r.slug}` : `/dashboard/jobs?q=${encodeURIComponent(r.title)}`;
  return r.targetType === 'company' ? `/company/${r.slug}` : `/govt-circular/${r.slug}`;
}

/** Open user reports on jobs, companies, internships and circulars, most reported first. Hidden when there are none. */
export function ReportsPanel() {
  const [rows, setRows] = useState<ReportGroup[]>([]);
  const [busy, setBusy] = useState('');
  const [notice, setNotice] = useState<NoticeState>(null);

  const load = useCallback(
    () =>
      apiRequest('/admin/reports')
        .then((r) => setRows(r.data))
        .catch((e: Error) => setNotice({ tone: 'error', text: e.message })),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  async function close(r: ReportGroup, status: 'dismissed' | 'actioned') {
    setBusy(r.targetId);
    try {
      const res = await apiRequest('/admin/reports/close', { method: 'POST', body: { targetType: r.targetType, targetId: r.targetId, status } });
      setNotice({ tone: 'ok', text: res.message });
      await load();
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    } finally {
      setBusy('');
    }
  }

  if (!rows.length) return <Notice notice={notice} />;
  return (
    <section aria-labelledby="reports" className="rounded-2xl border border-line bg-white p-6 shadow-card">
      <h2 id="reports" className="text-lg font-bold text-ink">
        User report ({rows.length})
      </h2>
      <p className="mt-1 text-sm text-ink-muted">Job বা company-র বিরুদ্ধে ব্যবস্থা নিচের তালিকা / Companies page থেকে নাও, তারপর এখানে close করো।</p>
      <Notice notice={notice} />
      <ul className="mt-3 divide-y divide-line">
        {rows.map((r) => {
          const href = viewHref(r);
          return (
            <li key={`${r.targetType}-${r.targetId}`} className="flex flex-wrap items-start gap-4 py-4">
              <span className="rounded-lg bg-danger-soft px-2.5 py-1 text-sm font-bold text-danger">{r.count}</span>
              <div className="min-w-0 flex-1">
                <p className="font-bold text-ink">
                  {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="hover:underline">
                      {r.title}
                    </a>
                  ) : (
                    r.title
                  )}
                  <span className="ml-2 text-xs font-semibold uppercase text-ink-muted">
                    {r.targetType}
                    {r.status && ` · ${r.status}`}
                  </span>
                </p>
                <p className="text-sm text-ink-muted">
                  {(Object.keys(r.reasons) as Reason[]).map((k) => `${REASON[k]} ×${r.reasons[k]}`).join(' · ')}
                </p>
                {r.notes.map((n, i) => (
                  <p key={i} className="mt-1 text-sm text-ink">
                    “{n}”
                  </p>
                ))}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={busy === r.targetId} onClick={() => void close(r, 'dismissed')}>
                  ঠিক আছে
                </Button>
                <Button size="sm" disabled={busy === r.targetId} onClick={() => void close(r, 'actioned')}>
                  ব্যবস্থা নিয়েছি
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
