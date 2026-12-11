'use client';

import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { AdSlot, Button, Card, Stepper, type Ad } from '@/components/ui';
import type { Application } from '@/lib/types';
import type { ApplyJob } from './shared';

const TRACK = ['Applied', 'Viewed', 'Shortlisted', 'Interview', 'Offer'];

/** After Submit: confirmation, the 5-stage tracker, D-02 after-apply banner. */
export function ApplySuccess({ job, application, ad }: { job: ApplyJob; application: Application; ad: Ad | null }) {
  return (
    <div className="mx-auto mt-6 max-w-3xl">
      <Card padding="lg" className="p-8 text-center sm:p-12">
        <CheckCircle2 className="mx-auto h-16 w-16 text-brand-600" aria-hidden />
        <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-forest">Application submitted!</h2>
        <p className="mt-2 text-ink-muted">
          <span className="font-semibold text-ink">{job.company.name}</span>-er <span className="font-semibold text-ink">{job.title}</span> pode
          tomar application gese. Employer dekhle ekhane status bodlabe.
        </p>
        <div className="mx-auto mt-8 max-w-xl">
          <Stepper
            variant="tracker"
            steps={TRACK.map((label, i) => ({ label, status: i === 0 ? 'done' : i === 1 ? 'current' : 'upcoming' }))}
          />
        </div>
        <p className="mt-6 text-sm text-ink-muted">
          Profile match {application.matchScore}% · Reference {application.id.slice(-8).toUpperCase()}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button href="/jobs?sort=match" size="lg" iconRight={ArrowRight}>
            Find more jobs
          </Button>
          <Button href={`/jobs/${job.slug}`} variant="outline" size="lg">
            Back to job
          </Button>
        </div>
      </Card>
      <AdSlot slotId="D-02" sizeLabel="728×90" layout="banner" ad={ad} className="mt-6" />
    </div>
  );
}
