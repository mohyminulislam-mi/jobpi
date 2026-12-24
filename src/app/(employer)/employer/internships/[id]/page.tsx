import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { InternshipRequests } from '@/components/employer/InternshipManager';
import { shortDay } from '@/components/employer/shared';
import { Breadcrumb } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { technologyLabel } from '@/lib/constants';
import { listInternshipRequests } from '@/lib/db';

export const metadata: Metadata = { title: 'Internship requests | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function InternshipRequestsPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const data = await listInternshipRequests((await getSessionToken())!, params.id);
  if (!data) notFound();
  const { internship: i, requests } = data;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Breadcrumb items={[{ label: 'Internships', href: '/employer/internships' }, { label: 'Requests' }]} />
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-forest">{i.title}</h1>
        <p className="mt-1 text-sm text-ink-muted">
          {technologyLabel(i.technology)} · Deadline {shortDay(i.deadline)} · <span className="font-semibold text-ink">{i.seatsLeft}</span> seat left
        </p>
      </div>
      <InternshipRequests requests={requests} seatsLeft={i.seatsLeft} />
    </div>
  );
}
