'use client';

import { useMemo, useState } from 'react';
import { Bookmark, Inbox, Landmark, Search } from 'lucide-react';
import { Button, EmptyState, Input, StatCard } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { ApplicationWithJob, InternshipApplicationWithInternship } from '@/lib/db';
import { ApplicationCard } from './ApplicationCard';
import { InternshipAppCard } from './InternshipAppCard';
import { CircularTrackCard, SavedInternshipCard, SavedJobCard } from './SavedCards';
import {
  TABS,
  hasReached,
  internshipClosed,
  isClosed,
  type SavedCircular,
  type SavedInternship,
  type SavedJob,
  type TabKey,
} from './shared';

interface Props {
  applications: ApplicationWithJob[];
  internshipApps: InternshipApplicationWithInternship[];
  savedJobs: SavedJob[];
  savedInternships: SavedInternship[];
  savedCirculars: SavedCircular[];
  initialTab: TabKey;
  initialQuery: string;
}

const has = (q: string, ...texts: string[]) => texts.some((t) => t.toLowerCase().includes(q));

/** Stat cards, tabs + search (kept in the URL), and the list (design 14). */
export function ApplicationsBoard({
  applications,
  internshipApps,
  savedJobs,
  savedInternships,
  savedCirculars,
  initialTab,
  initialQuery,
}: Props) {
  const [tab, setTab] = useState<TabKey>(initialTab);
  const [query, setQuery] = useState(initialQuery);

  // Shareable / back-button friendly without a server round trip.
  const syncUrl = (next: { tab?: TabKey; q?: string }) => {
    const url = new URL(window.location.href);
    const t = next.tab ?? tab;
    const q = (next.q ?? query).trim();
    if (t === 'all') url.searchParams.delete('tab');
    else url.searchParams.set('tab', t);
    if (q) url.searchParams.set('q', q);
    else url.searchParams.delete('q');
    window.history.replaceState(null, '', url);
  };

  const groups: Record<TabKey, number> = {
    all: applications.length + internshipApps.length,
    active: applications.filter((a) => !isClosed(a)).length + internshipApps.filter((a) => !internshipClosed(a)).length,
    interview: applications.filter((a) => a.stage === 'interview').length,
    govt: applications.filter((a) => a.job.kind === 'govt').length + savedCirculars.length,
    saved: savedJobs.length + savedInternships.length,
    closed: applications.filter(isClosed).length + internshipApps.filter(internshipClosed).length,
  };

  const q = query.trim().toLowerCase();
  const list = useMemo(() => {
    const apps = (() => {
      switch (tab) {
        case 'active':
          return applications.filter((a) => !isClosed(a));
        case 'interview':
          return applications.filter((a) => a.stage === 'interview');
        case 'closed':
          return applications.filter(isClosed);
        case 'govt':
          return applications.filter((a) => a.job.kind === 'govt');
        case 'saved':
          return [];
        default:
          return applications;
      }
    })().filter((a) => !q || has(q, a.job.title, a.job.company.name));
    const interns = (() => {
      switch (tab) {
        case 'all':
          return internshipApps;
        case 'active':
          return internshipApps.filter((a) => !internshipClosed(a));
        case 'closed':
          return internshipApps.filter(internshipClosed);
        default:
          return [];
      }
    })().filter((a) => !q || has(q, a.internship.title, a.internship.company.name));
    const saved = tab === 'saved';
    return {
      apps,
      interns,
      jobs: saved ? savedJobs.filter((s) => !q || has(q, s.job.title, s.job.company.name)) : [],
      savedInterns: saved ? savedInternships.filter((s) => !q || has(q, s.internship.title, s.internship.company.name)) : [],
      circulars: tab === 'govt' ? savedCirculars.filter((s) => !q || has(q, s.circular.title, s.circular.org)) : [],
    };
  }, [tab, q, applications, internshipApps, savedJobs, savedInternships, savedCirculars]);

  const appliedIds = useMemo(
    () => new Set([...applications.map((a) => a.jobId), ...internshipApps.map((a) => a.internshipId)]),
    [applications, internshipApps],
  );
  const empty = Object.values(list).every((l) => l.length === 0);
  // Newest first across jobs and internships.
  const cards = [
    ...list.apps.map((a) => ({ at: a.createdAt, el: <ApplicationCard key={a.id} app={a} /> })),
    ...list.interns.map((a) => ({ at: a.createdAt, el: <InternshipAppCard key={a.id} app={a} /> })),
  ].sort((x, y) => y.at.localeCompare(x.at));

  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total Applied" value={applications.length + internshipApps.length} />
        <StatCard
          label="Viewed"
          value={applications.filter((a) => hasReached(a, 'viewed')).length + internshipApps.filter((a) => a.history.some((h) => h.stage === 'viewed')).length}
        />
        <StatCard label="Shortlisted" value={applications.filter((a) => hasReached(a, 'shortlisted')).length} accent />
        <StatCard label="Interviews" value={groups.interview} highlight />
        <StatCard label="Saved Jobs" value={groups.saved} />
      </div>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Filter applications" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:px-0 lg:pb-0">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => {
                setTab(t.key);
                syncUrl({ tab: t.key });
              }}
              className={cn(
                'shrink-0 cursor-pointer rounded-[10px] border px-3.5 py-2 text-sm font-semibold transition-colors',
                tab === t.key ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink-muted hover:text-ink',
              )}
            >
              {t.label} ({groups[t.key]})
            </button>
          ))}
        </div>
        <Input
          type="search"
          icon={Search}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            syncUrl({ q: e.target.value });
          }}
          placeholder="Search applications"
          aria-label="Search applications"
          className="!h-10"
          wrapperClassName="lg:w-60"
        />
      </div>

      <div className="mt-4 space-y-4" role="tabpanel">
        {cards.map((c) => c.el)}
        {list.circulars.map((s) => (
          <CircularTrackCard key={s.targetId} entry={s} />
        ))}
        {list.jobs.map((s) => (
          <SavedJobCard key={s.targetId} entry={s} applied={appliedIds.has(s.targetId)} />
        ))}
        {list.savedInterns.map((s) => (
          <SavedInternshipCard key={s.targetId} entry={s} applied={appliedIds.has(s.targetId)} />
        ))}
        {empty && <Empty tab={tab} searching={!!q} />}
      </div>
    </>
  );
}

function Empty({ tab, searching }: { tab: TabKey; searching: boolean }) {
  if (searching) return <EmptyState icon={Search} title="কিছু পাওয়া যায়নি" description="অন্য নাম বা company দিয়ে search করো।" />;
  if (tab === 'saved') {
    return (
      <EmptyState
        icon={Bookmark}
        title="কোনো saved job নেই"
        description="Job list-এ bookmark icon চাপলে job এখানে জমা হবে।"
        action={<Button href="/jobs">Find Jobs</Button>}
      />
    );
  }
  if (tab === 'govt') {
    return (
      <EmptyState
        icon={Landmark}
        title="কোনো govt circular track করছো না"
        description="Circular save করলে admit card, exam আর result-এর update এখানে দেখবে।"
        action={<Button href="/govt-circular">Govt Circulars</Button>}
      />
    );
  }
  if (tab === 'all') {
    return (
      <EmptyState
        icon={Inbox}
        title="এখনো কোথাও apply করোনি"
        description="তোমার diploma-র সাথে মিলে এমন job খুঁজে apply করো, status এখানে দেখবে।"
        action={<Button href="/jobs?sort=match">Find matching jobs</Button>}
      />
    );
  }
  return <EmptyState icon={Inbox} title="এই tab-এ কিছু নেই" />;
}
