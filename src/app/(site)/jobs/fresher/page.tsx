import type { Metadata } from 'next';
import { JobLanding } from '@/components/jobs/landing/JobLanding';
import { landingMetadata } from '@/components/jobs/landing/shared';

export const generateMetadata = (): Promise<Metadata> => landingMetadata({ fresher: true });

/** /jobs/fresher */
export default function FresherJobsPage() {
  return <JobLanding landing={{ fresher: true }} />;
}
