import { avatarInitials, EMPLOYMENT_TYPE_LABEL, technologyLabel, workTags } from '@/lib/constants';
import type { JobWithCompany } from '@/lib/db';
import { deadlineText, formatSalaryRange, shortDate } from '@/lib/format';
import type { GovtCircular, Swatch } from '@/lib/types';
import type { BadgeVariant } from '@/components/ui';

/**
 * Everything a grid JobCard shows. Plain data (serializable) so a server page
 * can build it and pass it to client tabs.
 */
export interface JobCardData {
  id: string;
  href: string;
  title: string;
  org: string;
  initials: string;
  color: Swatch;
  location: string;
  type: string;
  technology: string;
  salary: string;
  badges: { label: string; variant: BadgeVariant }[];
  /** "24 Dec · ৩ দিন বাকি" */
  deadline: string;
  /** "13 Dec" */
  posted: string;
  /** "Site", "Day shift", "থাকা"… */
  workTags: string[];
  /** For Home "Latest Diploma Jobs" tabs. */
  group: 'private' | 'govt' | 'internship' | 'ngo';
  fresher: boolean;
}

/** "Mirpur, Dhaka" → "Dhaka". Cards show the city only. */
const city = (area: string) => area.split(',').pop()!.trim();

export function jobToCard(j: JobWithCompany, now: Date = new Date()): JobCardData {
  const badges: JobCardData['badges'] = [];
  if (j.tags.includes('urgent')) badges.push({ label: 'Urgent', variant: 'urgent' });
  if (j.tags.includes('fresher')) badges.push({ label: 'Fresher OK', variant: 'fresher' });
  if (j.tags.includes('featured')) badges.push({ label: 'Featured', variant: 'featured' });
  if (j.tags.includes('remote')) badges.push({ label: 'Remote', variant: 'remote' });
  if (j.kind === 'internship') badges.push({ label: 'Internship', variant: 'internship' });

  const salary =
    j.kind === 'internship' && j.salaryMin != null
      ? `Stipend BDT ${j.salaryMin.toLocaleString('en-US')}/month`
      : formatSalaryRange(j.salaryMin, j.salaryMax, { full: true });

  return {
    id: j.id,
    href: `/jobs/${j.slug}`,
    title: j.title,
    org: j.company.name,
    initials: j.company.initials,
    color: j.company.color,
    location: city(j.area),
    type: EMPLOYMENT_TYPE_LABEL[j.employmentType],
    technology: technologyLabel(j.technology),
    salary,
    badges,
    deadline: deadlineText(j.deadline, now),
    posted: shortDate(j.postedAt),
    workTags: workTags(j),
    group: j.kind,
    fresher: j.experience === 'fresher',
  };
}

export function circularToCard(c: GovtCircular, now: Date = new Date()): JobCardData {
  return {
    id: c.id,
    href: `/govt-circular/${c.slug}`,
    title: c.title,
    org: c.org,
    initials: avatarInitials(c.orgShort),
    color: c.color,
    location: 'All Bangladesh',
    type: `Govt · ${c.grade}`,
    technology: technologyLabel(c.technology),
    salary: c.salary,
    badges: [{ label: 'Govt', variant: 'govt' }],
    deadline: deadlineText(c.deadline, now),
    posted: shortDate(c.applyStart),
    workTags: [],
    group: 'govt',
    fresher: true,
  };
}
