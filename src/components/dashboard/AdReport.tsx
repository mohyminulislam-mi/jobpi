'use client';

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import { compactNumber } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { tdClass, thClass } from './adminUi';

/* Advertiser report (README §7): daily views / clicks / CTR from jobfy-server /api/admin/ads/:id/report. */

interface Totals {
  views: number;
  clicks: number;
  ctr: number;
}

interface Report {
  ad: { id: string; name: string; advertiser: string; slots: string[] };
  days: number;
  from: string;
  to: string;
  period: Totals;
  lifetime: Totals;
  daily: ({ day: string } & Totals)[];
  slots: ({ slotId: string } & Totals)[];
}

const RANGES = [7, 14, 30, 90];
const dayLabel = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const pct = (n: number) => `${n.toFixed(2)}%`;

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-line bg-page px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{label}</p>
      <p className="mt-1 text-2xl font-extrabold text-ink">{value}</p>
      {sub && <p className="text-xs text-ink-muted">{sub}</p>}
    </div>
  );
}

/** Daily views as thin bars; hover / focus a day for views, clicks and CTR. One series, so no legend. */
function DailyBars({ daily }: { daily: Report['daily'] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...daily.map((d) => d.views));
  const shown = hover === null ? null : daily[hover];
  return (
    <div>
      <div className="mb-2 flex h-5 items-center justify-between text-xs text-ink-muted">
        <span>Daily views</span>
        {shown && (
          <span className="font-semibold text-ink">
            {dayLabel(shown.day)} · {shown.views.toLocaleString('en-US')} views · {shown.clicks.toLocaleString('en-US')} clicks · CTR {pct(shown.ctr)}
          </span>
        )}
      </div>
      <div className="relative flex h-40 items-end gap-[2px] border-b border-line" onMouseLeave={() => setHover(null)}>
        <span className="pointer-events-none absolute left-0 top-0 text-[10px] text-ink-subtle">{compactNumber(max)}</span>
        {daily.map((d, i) => (
          <button
            key={d.day}
            type="button"
            aria-label={`${dayLabel(d.day)}: ${d.views} views, ${d.clicks} clicks, CTR ${pct(d.ctr)}`}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            className="flex h-full min-w-0 flex-1 items-end focus:outline-none"
          >
            <span
              className={cn('block w-full rounded-t-[4px] transition-colors', hover === i ? 'bg-forest' : 'bg-brand-600')}
              style={{ height: `${Math.max(d.views ? 2 : 0, (d.views / max) * 100)}%` }}
            />
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-ink-subtle">
        <span>{daily[0] && dayLabel(daily[0].day)}</span>
        <span>{daily.length > 1 && dayLabel(daily[daily.length - 1].day)}</span>
      </div>
    </div>
  );
}

export function AdReportModal({ adId, onClose }: { adId: string | null; onClose: () => void }) {
  const [days, setDays] = useState(30);
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const [table, setTable] = useState(false);

  useEffect(() => {
    if (!adId) return;
    let live = true;
    setError('');
    apiRequest(`/admin/ads/${adId}/report?days=${days}`)
      .then((r: { data: Report }) => live && setReport(r.data))
      .catch((e: Error) => live && setError(e.message || 'Report load হয়নি।'));
    return () => {
      live = false;
    };
  }, [adId, days]);

  useEffect(() => {
    if (!adId) setReport(null);
  }, [adId]);

  const r = report?.ad.id === adId ? report : null;

  return (
    <Modal
      open={!!adId}
      onClose={onClose}
      size="lg"
      title={r ? `${r.ad.name} — report` : 'Campaign report'}
      description={r ? `${r.ad.advertiser} · ${r.ad.slots.join(' + ')} · ${dayLabel(r.from)} – ${dayLabel(r.to)}` : undefined}
      footer={
        <>
          {adId && (
            <Button variant="outline" href={`/api/dash/admin/ads/${adId}/report/export?days=${days}`} icon={Download} prefetch={false}>
              Export CSV
            </Button>
          )}
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {RANGES.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDays(d)}
            className={cn(
              'cursor-pointer rounded-lg border px-3 py-1 text-sm font-semibold',
              days === d ? 'border-forest bg-forest text-white' : 'border-line text-ink-muted hover:text-ink',
            )}
          >
            {d} দিন
          </button>
        ))}
        <button type="button" onClick={() => setTable((t) => !t)} className="ml-auto cursor-pointer text-sm font-semibold text-brand-700 hover:underline">
          {table ? 'Chart দেখো' : 'Table দেখো'}
        </button>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : !r ? (
        <p className="text-sm text-ink-muted">Loading…</p>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Views" value={r.period.views.toLocaleString('en-US')} sub={`Lifetime ${compactNumber(r.lifetime.views)}`} />
            <Stat label="Clicks" value={r.period.clicks.toLocaleString('en-US')} sub={`Lifetime ${compactNumber(r.lifetime.clicks)}`} />
            <Stat label="CTR" value={pct(r.period.ctr)} sub={`Lifetime ${pct(r.lifetime.ctr)}`} />
          </div>

          {table ? (
            <div className="max-h-72 overflow-auto rounded-xl border border-line">
              <table className="w-full text-left">
                <thead className="sticky top-0 bg-page">
                  <tr>
                    <th className={thClass}>Date</th>
                    <th className={thClass}>Views</th>
                    <th className={thClass}>Clicks</th>
                    <th className={thClass}>CTR</th>
                  </tr>
                </thead>
                <tbody>
                  {[...r.daily].reverse().map((d) => (
                    <tr key={d.day} className="border-t border-line">
                      <td className={cn(tdClass, 'text-sm')}>{dayLabel(d.day)}</td>
                      <td className={cn(tdClass, 'text-sm')}>{d.views.toLocaleString('en-US')}</td>
                      <td className={cn(tdClass, 'text-sm')}>{d.clicks.toLocaleString('en-US')}</td>
                      <td className={cn(tdClass, 'text-sm')}>{pct(d.ctr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <DailyBars daily={r.daily} />
          )}

          {r.slots.length > 1 && (
            <div className="relative overflow-x-auto">
              <p className="mb-2 text-sm font-bold text-ink">Slot অনুযায়ী</p>
              <table className="w-full text-left">
                <thead className="bg-page">
                  <tr>
                    <th className={thClass}>Slot</th>
                    <th className={thClass}>Views</th>
                    <th className={thClass}>Clicks</th>
                    <th className={thClass}>CTR</th>
                  </tr>
                </thead>
                <tbody>
                  {r.slots.map((s) => (
                    <tr key={s.slotId} className="border-t border-line">
                      <td className={cn(tdClass, 'text-sm font-semibold')}>{s.slotId}</td>
                      <td className={cn(tdClass, 'text-sm')}>{s.views.toLocaleString('en-US')}</td>
                      <td className={cn(tdClass, 'text-sm')}>{s.clicks.toLocaleString('en-US')}</td>
                      <td className={cn(tdClass, 'text-sm')}>{pct(s.ctr)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
