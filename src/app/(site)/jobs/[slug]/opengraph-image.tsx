import { getJobBySlug } from '@/lib/db';
import { formatDate, formatSalaryRange } from '@/lib/format';
import { ogImage } from '@/lib/og';

export const alt = 'Job on jobpi.com.bd';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Share picture of a job: title, company, salary, deadline. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const job = await getJobBySlug((await params).slug);
  if (!job || job.status !== 'active') return ogImage({ eyebrow: 'Diploma engineers', title: 'Diploma Jobs in Bangladesh' });
  return ogImage({
    eyebrow: job.kind === 'internship' ? 'Internship' : 'Diploma job',
    title: job.title,
    subtitle: job.company.name,
    facts: [
      { label: job.kind === 'internship' ? 'Stipend' : 'Salary', value: formatSalaryRange(job.salaryMin, job.salaryMax) },
      { label: 'Location', value: job.area },
      { label: 'Deadline', value: formatDate(job.deadline) },
    ],
  });
}
