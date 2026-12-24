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

export const metadata: Metadata = { title: 'Employer Dashboard | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

const RANGE_LABEL: Record<number, string> = { 7: '7 din', 30: '30 din', 90: '90 din', 365: '12 mash' };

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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-ink-muted">{greeting()} 👋</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-forest sm:text-4xl">Employer Dashboard</h1>
        </div>
        <RangeSelect days={o.days} />
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Active jobs" value={o.kpis.activeJobs} />
        <StatCard label={`Applicants (${RANGE_LABEL[o.days]})`} value={o.kpis.applicants} />
        <StatCard label="Shortlisted" value={o.kpis.shortlisted} accent />
        <StatCard label="Interviews this week" value={o.kpis.interviewsThisWeek} highlight />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-lg font-bold text-ink">Applications over time</h2>
            <span className="text-sm text-ink-muted">{o.monthly.year}</span>
          </div>
          <ApplicationsChart counts={o.monthly.counts} current={o.monthly.current} year={o.monthly.year} />
        </Card>

        <Card className="flex flex-col">
          <h2 className="mb-5 text-lg font-bold text-ink">Applicants by technology</h2>
          {totalTech === 0 ? (
            <p className="text-sm text-ink-muted">Ei somoye kono application ashe nai.</p>
          ) : (
            <ul className="space-y-4">
              {o.byTechnology.map((t) => {
                const pct = Math.round((t.count / totalTech) * 100);
                const label = t.key === 'others' ? 'Others' : TECHNOLOGY_BY_KEY[t.key].label;
                return (
                  <li key={t.key}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="text-ink">{label}</span>
                      <span className="font-bold text-ink">{pct}%</span>
                    </div>
                    <ProgressBar value={pct} tone={t.key === 'others' ? 'slate' : 'brand'} label={`${label} ${pct}%`} />
                  </li>
                );
              })}
            </ul>
          )}
          <div className="mt-auto pt-6"><p className="rounded-xl bg-brand-50 p-4 text-sm text-ink">
            <span className="font-bold">Plan:</span> {planName} ·{' '}
            {o.plan.left === null ? 'unlimited job posts' : `${o.plan.left} job post${o.plan.left === 1 ? '' : 's'} left`}
            {renews && ` · renews ${renews}`}
          </p></div>
        </Card>
      </div>

      <Card padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between p-6">
          <h2 className="text-lg font-bold text-ink">My Jobs</h2>
          <Link href="/employer/jobs" className="text-sm font-semibold text-brand-600 hover:underline">
            View all
          </Link>
        </div>
        {o.jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            className="mx-6 mb-6"
            title="Ekhono kono job post koroni"
            description="Prothom job post koro — admin review-er por site-e dekhabe."
            action={<Button href="/employer/jobs/new">Post a Job</Button>}
          />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-page text-xs uppercase tracking-wide text-ink-muted">
                <tr>
                  <th className="px-6 py-3 font-semibold">Job</th>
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
                    <td className="px-6 py-4 font-bold text-ink">
                      {j.title} {j.tags.includes('featured') && <Badge variant="featured">Featured</Badge>}
                    </td>
                    <td className="px-4 py-4">
                      <JobStatusDot status={j.status} deadline={j.deadline} />
                    </td>
                    <td className="px-4 py-4">{j.counts.applied}</td>
                    <td className="px-4 py-4">{j.counts.shortlisted}</td>
                    <td className="px-4 py-4">{j.counts.interview}</td>
                    <td className="px-6 py-4 text-right">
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
