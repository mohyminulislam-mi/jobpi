import type { Metadata } from 'next';
import Link from 'next/link';
import { Briefcase } from 'lucide-react';
import { ApplicationsChart } from '@/components/employer/ApplicationsChart';
import { RangeSelect } from '@/components/employer/RangeSelect';
import { JobStatusDot, greeting } from '@/components/employer/shared';
import { Badge, Button, Card, EmptyState, ProgressBar, StatCard } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { TECHNOLOGY_BY_KEY } from '@/lib/constants';
import { employerOverview } from '@/lib/db';

export const metadata: Metadata = { title: 'Employer Dashboard', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** Bar colours in order of size (design 23); "Others" is always grey. */
const TECH_TONES = ['brand', 'teal', 'amber'] as const;

/** Employer Dashboard (README 5.1, design 23). */
export default async function EmployerDashboardPage(props: { searchParams: Promise<{ days?: string }> }) {
  const searchParams = await props.searchParams;
  const token = (await getSessionToken())!;
  const o = await employerOverview(token, Number(searchParams.days) || 30);
  const totalTech = o.byTechnology.reduce((s, t) => s + t.count, 0);
  const planName = `${o.plan.id[0].toUpperCase()}${o.plan.id.slice(1)}`;
  const renews = o.plan.expiresAt
    ? new Date(o.plan.expiresAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'Asia/Dhaka' })
    : null;

  return (
    <div className="flex flex-col gap-[22px]">
      <div className="flex flex-col gap-4 sm:-mb-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-base leading-[22px] text-ink-muted">{greeting()} 👋</p>
          <h1 className="text-[26px] font-extrabold leading-[34px] tracking-[-0.03em] text-ink sm:text-[30px]">Employer Dashboard</h1>
        </div>
        <RangeSelect days={o.days} />
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard size="lg" label="Active jobs" value={o.kpis.activeJobs} />
        <StatCard size="lg" label="Total applicants" value={o.kpis.applicants} />
        <StatCard size="lg" label="Shortlisted" value={o.kpis.shortlisted} accent />
        <StatCard size="lg" label="Interviews this week" value={o.kpis.interviewsThisWeek} highlight />
      </div>

      <div className="grid grid-cols-1 gap-[22px] xl:grid-cols-[minmax(0,1fr)_377px]">
        <Card className="min-h-[337px]">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[17px] font-bold leading-6 text-ink">Applications over time</h2>
            <span className="text-[13px] text-ink-muted">{o.monthly.year}</span>
          </div>
          <ApplicationsChart counts={o.monthly.counts} current={o.monthly.current} year={o.monthly.year} />
        </Card>

        <Card className="flex flex-col">
          <h2 className="mb-3 text-[17px] font-bold leading-6 text-ink">Applicants by technology</h2>
          {totalTech === 0 ? (
            <p className="text-sm text-ink-muted">এই সময়ে কোনো application আসেনি।</p>
          ) : (
            <ul className="space-y-[13px]">
              {o.byTechnology.map((t, i) => {
                const pct = Math.round((t.count / totalTech) * 100);
                const label = t.key === 'others' ? 'Others' : TECHNOLOGY_BY_KEY[t.key].label;
                return (
                  <li key={t.key}>
                    <div className="mb-1.5 flex justify-between text-[13px] leading-5">
                      <span className="text-ink-soft">{label}</span>
                      <span className="font-semibold text-ink">{pct}%</span>
                    </div>
                    <ProgressBar value={pct} tone={t.key === 'others' ? 'slate' : (TECH_TONES[i] ?? 'brand')} className="!h-2" label={`${label} ${pct}%`} />
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-auto pt-5"><p className="rounded-2xl bg-brand-100 px-3.5 py-3 text-[13px] leading-[17px] text-ink">
            <span className="font-bold">Plan:</span> {planName} ·{' '}
            {o.plan.left === null ? 'unlimited job posts' : `${o.plan.left} job post${o.plan.left === 1 ? '' : 's'} left`}
            {renews && ` · renews ${renews}`}
          </p></div>
        </Card>
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between px-6 py-[18px]">
          <h2 className="text-[17px] font-bold leading-6 text-ink">My Jobs</h2>
          <Link href="/employer/jobs" className="text-sm font-semibold text-brand-600 hover:underline">
            View all
          </Link>
        </div>
        {o.jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            className="mx-6 mb-6"
            title="এখনো কোনো job post করোনি"
            description="প্রথম job post করো — admin review-এর পর site-এ দেখাবে।"
            action={<Button href="/employer/jobs/new">Post a Job</Button>}
          />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line bg-page text-xs uppercase tracking-[0.06em] text-ink-muted">
                <tr>
                  <th className="py-[11px] pl-6 pr-4 font-semibold">Job</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Applied</th>
                  <th className="px-4 py-3 font-semibold">Shortlisted</th>
                  <th className="px-4 py-3 font-semibold">Interview</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {o.jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="py-3.5 pl-6 pr-4 font-semibold text-ink">
                      {j.title} {j.tags.includes('featured') && <Badge variant="featured">Featured</Badge>}
                    </td>
                    <td className="px-4 py-3.5">
                      <JobStatusDot status={j.status} deadline={j.deadline} />
                    </td>
                    <td className="px-4 py-3.5">{j.counts.applied}</td>
                    <td className="px-4 py-3.5">{j.counts.shortlisted}</td>
                    <td className="px-4 py-3.5">{j.counts.interview}</td>
                    <td className="px-6 py-3.5 text-right">
                      <Button href={`/employer/jobs/${j.id}/applicants`} variant="outline" size="sm">
                        Applicants
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
