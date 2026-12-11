import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { CheckCircle2, Clock } from 'lucide-react';
import { ApplyWizard } from '@/components/apply/ApplyWizard';
import { Container } from '@/components/site/Container';
import { Breadcrumb, Button, Card } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { getActiveAd, getJobBySlug, getMyApplication } from '@/lib/db';
import { daysLeft, formatDate } from '@/lib/format';
import { matchProfile } from '@/lib/match';
import { getViewer } from '@/lib/session';

export const metadata: Metadata = { title: 'Apply | jobpi', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Props = { params: { slug: string } };

function Notice({ icon: Icon, title, text, href, cta }: { icon: typeof Clock; title: string; text: string; href: string; cta: string }) {
  return (
    <Card padding="lg" className="mx-auto mt-6 max-w-2xl p-8 text-center sm:p-12">
      <Icon className="mx-auto h-12 w-12 text-brand-600" aria-hidden />
      <h1 className="mt-4 text-2xl font-extrabold text-forest">{title}</h1>
      <p className="mt-2 text-ink-muted">{text}</p>
      <Button href={href} size="lg" className="mt-6">
        {cta}
      </Button>
    </Card>
  );
}

/** Job Apply (README 4.4, design 13). Students with a diploma profile only. */
export default async function ApplyPage({ params }: Props) {
  const path = `/jobs/${params.slug}/apply`;
  const viewer = await getViewer();
  const token = getSessionToken();
  if (!viewer || !token) redirect(`/login?next=${encodeURIComponent(path)}`);

  const job = await getJobBySlug(params.slug);
  if (!job) notFound();
  const jobPath = `/jobs/${job.slug}`;

  // Employers and staff can read jobs but not apply.
  if (viewer.user.role !== 'student') redirect(jobPath);
  if (!viewer.profile) redirect(`/onboarding?step=diploma&next=${encodeURIComponent(path)}`);

  const [application, ad] = await Promise.all([
    getMyApplication(token, job.id),
    getActiveAd('D-02', { technology: job.technology[0], division: job.division }),
  ]);

  const crumbs = [
    { label: 'Find Jobs', href: '/jobs' },
    { label: job.title, href: jobPath },
    { label: 'Apply' },
  ];

  let body: React.ReactNode;
  if (application) {
    body = (
      <Notice
        icon={CheckCircle2}
        title="Already applied"
        text={`Tumi ${formatDate(application.createdAt)}-e ei job-e apply korecho. Status: ${application.stage}.`}
        href="/applications"
        cta="My Applications"
      />
    );
  } else if (job.status !== 'active' || daysLeft(job.deadline) < 0) {
    body = (
      <Notice
        icon={Clock}
        title="Application closed"
        text="Ei job-e ar apply kora jabe na. Notun job dekho."
        href="/jobs?sort=match"
        cta="Find more jobs"
      />
    );
  } else {
    body = (
      <ApplyWizard
        ctx={{
          job,
          profile: viewer.profile,
          account: { name: viewer.user.name, avatar: viewer.user.avatar },
          match: matchProfile({ ...viewer.profile, dob: viewer.user.dob }, job),
          applyPath: path,
        }}
        ad={
          ad && {
            advertiser: ad.advertiser,
            initials: ad.advertiserInitials,
            title: ad.title,
            subtitle: ad.subtitle,
            cta: ad.cta,
            href: ad.url,
          }
        }
      />
    );
  }

  return (
    <div className="flex-1 bg-page pb-16 pt-6 sm:pt-8">
      <Container>
        <Breadcrumb items={crumbs} />
        {body}
      </Container>
    </div>
  );
}
