import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JobLanding } from '@/components/jobs/landing/JobLanding';
import { landingMetadata, parsePlace, parseTech } from '@/components/jobs/landing/shared';

type Props = { params: Promise<{ tech: string; place: string }> };

async function read(params: Props['params']) {
  const p = await params;
  const technology = parseTech(p.tech);
  const place = parsePlace(p.place);
  return technology && place ? { technology, place } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const landing = await read(params);
  return landing ? landingMetadata(landing) : { title: 'Not found' };
}

/** /jobs/technology/electrical/gazipur */
export default async function TechnologyPlaceJobsPage({ params }: Props) {
  const landing = await read(params);
  if (!landing) notFound();
  return <JobLanding landing={landing} />;
}
