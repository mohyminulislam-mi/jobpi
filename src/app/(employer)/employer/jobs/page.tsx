import type { Metadata } from 'next';
import { Plus } from 'lucide-react';
import { MyJobsList } from '@/components/employer/MyJobsList';
import { Button } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { listEmployerJobs } from '@/lib/db';

export const metadata: Metadata = { title: 'My Jobs | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function EmployerJobsPage() {
  const jobs = await listEmployerJobs((await getSessionToken())!);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-forest">My Jobs</h1>
          <p className="mt-1 text-ink-muted">Tomar shob job post, status ar applicant ek jaygay.</p>
        </div>
        <Button href="/employer/jobs/new">
          <Plus className="h-4 w-4" aria-hidden /> Post a Job
        </Button>
      </div>
      <MyJobsList jobs={jobs} />
    </div>
  );
}
