import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JobLanding } from '@/components/jobs/landing/JobLanding';
import { landingMetadata, parsePlace } from '@/components/jobs/landing/shared';

type Props = { params: Promise<{ place: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const place = parsePlace((await params).place);
  return place ? landingMetadata({ place }) : { title: 'Not found' };
}

/** /jobs/location/gazipur */
export default async function LocationJobsPage({ params }: Props) {
  const place = parsePlace((await params).place);
  if (!place) notFound();
  return <JobLanding landing={{ place }} />;
}
