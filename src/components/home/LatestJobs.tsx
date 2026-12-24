'use client';

import { useState, type ReactNode } from 'react';
import { ArrowRight, Briefcase } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { JobCard } from '@/components/jobs/JobCard';
import type { JobCardData } from '@/components/jobs/jobCardData';
import { Button, EmptyState, FilterChips, SectionHeading } from '@/components/ui';
import { formatCount } from '@/lib/format';

type Tab = 'all' | 'private' | 'govt' | 'internship' | 'fresher';

const tabs: { value: Tab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'private', label: 'Private' },
  { value: 'govt', label: 'Govt' },
  { value: 'internship', label: 'Internship' },
  { value: 'fresher', label: 'Fresher' },
];

/** Where "View all" goes for each tab. */
const viewAllHref: Record<Tab, string> = {
  all: '/jobs',
  private: '/jobs?kind=private',
  govt: '/govt-circular',
  internship: '/internship',
  fresher: '/jobs?exp=fresher',
};

const filter = (cards: JobCardData[], tab: Tab) =>
  tab === 'all' ? cards : tab === 'fresher' ? cards.filter((c) => c.fresher) : cards.filter((c) => c.group === tab);

/**
 * "Latest Diploma Jobs" (design 01). The server sends a pool of recent jobs and
 * circulars; tabs filter it on the client and show the first `limit`.
 */
export function LatestJobs({
  cards,
  totalJobs,
  limit = 6,
  ad,
}: {
  cards: JobCardData[];
  totalJobs: number;
  limit?: number;
  /** H-02 native ad under the grid (server-rendered AdSlot). */
  ad?: ReactNode;
}) {
  const [tab, setTab] = useState<Tab>('all');
  const shown = filter(cards, tab).slice(0, limit);

  return (
    <section className="pb-14 lg:pb-[84px]">
      <Container>
        <SectionHeading
          eyebrow="Fresh opportunities"
          title="Latest Diploma Jobs"
          action={
            <FilterChips
              options={tabs}
              value={tab}
              onChange={setTab}
              aria-label="Filter latest jobs"
              className="max-w-full flex-nowrap overflow-x-auto gap-1 rounded-[14px] border border-line bg-white p-[5px] [&>button]:h-[37px] [&>button]:shrink-0 [&>button]:rounded-[10px] [&>button]:border-0 [&>button]:px-[18px] [&>button]:text-[15px]"
            />
          }
        />

        {shown.length > 0 ? (
          <div className="grid gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Briefcase}
            title="এই category-তে এখন কোনো job নেই"
            description="নতুন job আসলে notification পেতে Job Alert চালু করো।"
            action={
              <Button href="/jobs" variant="outline">
                সব job দেখো
              </Button>
            }
          />
        )}

        {ad && <div className="mt-8">{ad}</div>}

        <div className="mt-9 flex justify-center">
          <Button href={viewAllHref[tab]} variant="dark" size="lg" iconRight={ArrowRight}>
            {tab === 'all' && totalJobs > 0 ? `View All ${formatCount(totalJobs)} Jobs` : 'View All'}
          </Button>
        </div>
      </Container>
    </section>
  );
}
