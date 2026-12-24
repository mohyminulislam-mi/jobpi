'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Banknote,
  Briefcase,
  Building2,
  ChevronDown,
  ChevronRight,
  Flag,
  Landmark,
  MessageCircle,
  Plus,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users,
  type LucideIcon,
} from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import { compactNumber } from '@/lib/format';
import { KpiCard } from './adminUi';
import { SearchMissesCard } from './SearchMissesCard';

/* ------------------------------------------------------------------ types */

interface Kpi {
  value: number;
  change: number;
}

interface Overview {
  days: number;
  kpis: { liveJobs: Kpi; engineers: Kpi; companies: Kpi; revenue: Kpi };
  monthly: { label: string; applications: number; jobs: number }[];
  pending: { jobs: number; companies: number; bteb: number; reportedPosts: number };
  byTechnology: { key: string; label: string; jobs: number }[];
  topDivisions: { key: string; label: string; jobs: number; share: number }[];
  activity: { kind: 'job' | 'company' | 'report' | 'payment'; text: string; at: string; href: string }[];
}

const RANGES = [
  { days: 7, label: 'Last 7 days' },
  { days: 30, label: 'Last 30 days' },
  { days: 90, label: 'Last 90 days' },
];

const ACTIVITY_ICON: Record<Overview['activity'][number]['kind'], { icon: LucideIcon; tone: string }> = {
  job: { icon: Briefcase, tone: 'text-brand-600' },
  company: { icon: Building2, tone: 'text-sky-600' },
  report: { icon: MessageCircle, tone: 'text-danger' },
  payment: { icon: Banknote, tone: 'text-brand-600' },
};

/** "৳4.82L" — lakh, the way revenue is read in Bangladesh. */
function taka(n: number) {
  if (n >= 10_000_000) return `৳${(n / 10_000_000).toFixed(2)}Cr`;
  if (n >= 100_000) return `৳${(n / 100_000).toFixed(2)}L`;
  return `৳${n.toLocaleString('en-US')}`;
}

function ago(iso: string) {
  const min = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
  if (min < 60) return `${min || 1}m`;
  if (min < 1440) return `${Math.floor(min / 60)}h`;
  return `${Math.floor(min / 1440)}d`;
}

/* ------------------------------------------------------------ small bits */

/** Applications (scaled) + new jobs per month, 12 bars. */
function MonthlyChart({ data }: { data: Overview['monthly'] }) {
  const maxApps = Math.max(1, ...data.map((d) => d.applications));
  const maxJobs = Math.max(1, ...data.map((d) => d.jobs));
  // Applications are many times the jobs; scale each to its own max so both read
  return (
    <div>
      <div className="flex h-72 items-end gap-2 sm:gap-3" role="img" aria-label="Applications and new jobs per month">
        {data.map((d) => (
          <div key={d.label} className="flex h-full flex-1 items-end justify-center gap-1">
            <span
              className="w-1/2 max-w-[28px] rounded-t-md bg-brand-600"
              style={{ height: `${Math.max(2, (d.applications / maxApps) * 100)}%` }}
              title={`${d.label}: ${d.applications} applications`}
            />
            <span
              className="w-1/2 max-w-[28px] rounded-t-md bg-lime"
              style={{ height: `${Math.max(2, (d.jobs / maxJobs) * 60)}%` }}
              title={`${d.label}: ${d.jobs} new jobs`}
            />
          </div>
        ))}
      </div>
      <div className="mt-3 flex gap-2 sm:gap-3">
        {data.map((d) => (
          <span key={d.label} className="min-w-0 flex-1 text-center text-[10px] text-ink-muted sm:text-sm">
            {d.label}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Monthly applications and new jobs</caption>
        <thead>
          <tr>
            <th>Month</th>
            <th>Applications</th>
            <th>New jobs</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <td>{d.label}</td>
              <td>{d.applications}</td>
              <td>{d.jobs}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RangeSelect({ days, onChange }: { days: number; onChange: (d: number) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex h-11 items-center gap-6 rounded-xl border border-line bg-white px-4 text-ink shadow-card"
      >
        {RANGES.find((r) => r.days === days)?.label}
        <ChevronDown className="h-4 w-4 text-ink-muted" aria-hidden />
      </button>
      {open && (
        <ul className="absolute right-0 z-20 mt-2 w-44 rounded-xl border border-line bg-white p-1 shadow-soft-lg">
          {RANGES.map((r) => (
            <li key={r.days}>
              <button
                type="button"
                onClick={() => {
                  onChange(r.days);
                  setOpen(false);
                }}
                className={cn('w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-page', r.days === days && 'font-bold text-brand-700')}
              >
                {r.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QuickAdd() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const items = [
    { href: '/dashboard/circulars/new', label: 'Govt circular', icon: Landmark },
    { href: '/dashboard/blogs/post', label: 'Blog post', icon: MessageCircle },
    { href: '/dashboard/payments?new=1', label: 'Payment entry', icon: Banknote },
  ];
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 font-bold text-white hover:bg-brand-700"
      >
        <Plus className="h-4 w-4" aria-hidden /> Quick add
      </button>
      {open && (
        <ul className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-line bg-white p-1 shadow-soft-lg">
          {items.map((i) => (
            <li key={i.href}>
              <Link href={i.href} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-ink hover:bg-page">
                <i.icon className="h-4 w-4 text-brand-600" aria-hidden /> {i.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ page */

export default function OverviewAdmin() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setError('');
    apiRequest(`/admin/overview?days=${days}`)
      .then((res) => live && setData(res.data))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [days]);

  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: 'short', year: 'numeric' });
  const actions = data
    ? [
        { label: 'Jobs pending review', n: data.pending.jobs, href: '/dashboard/jobs?tab=pending', icon: Briefcase, tone: 'bg-danger-soft text-danger' },
        { label: 'Company verification', n: data.pending.companies, href: '/dashboard/companies?tab=pending', icon: Building2, tone: 'bg-amber-50 text-amber-700' },
        { label: 'BTEB verifications', n: data.pending.bteb, href: '/dashboard/candidates?tab=queue', icon: ShieldCheck, tone: 'bg-amber-50 text-amber-700' },
        { label: 'Reported posts', n: data.pending.reportedPosts, href: '/dashboard/feed', icon: Flag, tone: 'bg-danger-soft text-danger' },
      ]
    : [];
  const maxTech = Math.max(1, ...(data?.byTechnology.map((t) => t.jobs) ?? [1]));

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-ink-muted">Welcome back · {today}</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-forest md:text-4xl">Dashboard Overview</h1>
        </div>
        <div className="flex gap-3">
          <RangeSelect days={days} onChange={setDays} />
          <QuickAdd />
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-danger">
          {error}
        </p>
      )}

      {!data ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4" aria-busy>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-white" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard icon={Briefcase} tone="bg-brand-50 text-brand-600" kpi={data.kpis.liveJobs} label="Live jobs" />
            <KpiCard icon={Users} tone="bg-violet-50 text-violet-600" kpi={data.kpis.engineers} label="Registered engineers" />
            <KpiCard icon={Building2} tone="bg-sky-50 text-sky-600" kpi={data.kpis.companies} label="Companies" />
            <KpiCard icon={Banknote} tone="bg-amber-50 text-amber-600" kpi={data.kpis.revenue} label={`Revenue (${data.days} days)`} format={taka} />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
            <section aria-labelledby="chart" className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <h2 id="chart" className="text-xl font-bold text-forest">
                  Applications & new jobs
                </h2>
                <p className="flex gap-4 text-sm text-ink">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-brand-600" aria-hidden /> Applications
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded-sm bg-lime" aria-hidden /> Jobs
                  </span>
                </p>
              </div>
              <MonthlyChart data={data.monthly} />
            </section>

            <section aria-labelledby="actions" className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <h2 id="actions" className="mb-4 text-xl font-bold text-forest">
                Needs your action
              </h2>
              <ul className="space-y-3">
                {actions.map((a) => (
                  <li key={a.label}>
                    <Link href={a.href} className="flex items-center gap-3 rounded-xl bg-page px-4 py-4 text-ink transition hover:bg-brand-50">
                      <a.icon className="h-5 w-5 text-ink-muted" aria-hidden />
                      <span className="flex-1 font-medium">{a.label}</span>
                      <span className={cn('rounded-lg px-2.5 py-0.5 text-sm font-bold', a.n ? a.tone : 'bg-white text-ink-subtle')}>{a.n}</span>
                      <ChevronRight className="h-4 w-4 text-ink-subtle" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <section aria-labelledby="tech" className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <h2 id="tech" className="mb-4 text-xl font-bold text-forest">
                Jobs by technology
              </h2>
              {data.byTechnology.length ? (
                <ul className="space-y-4">
                  {data.byTechnology.map((t) => (
                    <li key={t.key}>
                      <p className="flex justify-between text-ink">
                        {t.label} <span className="font-bold">{t.jobs}</span>
                      </p>
                      <span className="mt-1.5 block h-2 rounded-full bg-page">
                        <span className="block h-2 rounded-full bg-brand-600" style={{ width: `${(t.jobs / maxTech) * 100}%` }} />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-ink-muted">Kono live job nei.</p>
              )}
            </section>

            <section aria-labelledby="activity" className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <h2 id="activity" className="mb-2 text-xl font-bold text-forest">
                Recent activity
              </h2>
              {data.activity.length ? (
                <ul className="divide-y divide-line">
                  {data.activity.map((a, i) => {
                    const meta = ACTIVITY_ICON[a.kind];
                    return (
                      <li key={i}>
                        <Link href={a.href} className="flex gap-3 py-3.5 hover:text-brand-700">
                          <meta.icon className={cn('mt-0.5 h-5 w-5 shrink-0', meta.tone)} aria-hidden />
                          <span className="flex-1 text-ink">{a.text}</span>
                          <time dateTime={a.at} className="shrink-0 text-sm text-ink-muted">
                            {ago(a.at)}
                          </time>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-ink-muted">Shob shanto.</p>
              )}
            </section>

            <section aria-labelledby="divisions" className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <h2 id="divisions" className="mb-2 text-xl font-bold text-forest">
                Top divisions
              </h2>
              <ul className="divide-y divide-line">
                {data.topDivisions.map((d) => (
                  <li key={d.key} className="flex items-center gap-3 py-3.5">
                    <span className="flex-1 text-ink">{d.label}</span>
                    <span className="font-bold text-ink">{compactNumber(d.jobs)} jobs</span>
                    <span className="w-12 text-right text-ink-muted">{d.share}%</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <SearchMissesCard />
        </>
      )}
    </div>
  );
}
