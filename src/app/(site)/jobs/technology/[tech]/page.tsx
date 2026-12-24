import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JobLanding } from '@/components/jobs/landing/JobLanding';
import { landingMetadata, parseTech } from '@/components/jobs/landing/shared';

type Props = { params: Promise<{ tech: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const technology = parseTech((await params).tech);
  return technology ? landingMetadata({ technology }) : { title: 'Not found' };
}

/** /jobs/technology/civil */
export default async function TechnologyJobsPage({ params }: Props) {
  const technology = parseTech((await params).tech);
  if (!technology) notFound();
  return <JobLanding landing={{ technology }} />;
}
