import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { ArrowRight, Bookmark, Briefcase, Building2, MapPin, Search, Sparkles, Users, Wallet } from 'lucide-react';
import {
  AdSlot,
  Badge,
  Breadcrumb,
  Button,
  Card,
  CardHeader,
  Checkbox,
  CompanyAvatar,
  EmptyState,
  FilterChips,
  Input,
  JobCardSkeleton,
  MatchRing,
  Pagination,
  ProgressBar,
  RadioCards,
  RangeSlider,
  SearchBar,
  SectionHeading,
  SegmentedControl,
  Select,
  Skeleton,
  StatCard,
  StatusDot,
  Stepper,
  Textarea,
  Toggle,
  UserAvatar,
  VerticalStepper,
} from '@/components/ui';
import { Navbar } from '@/components/site/Navbar';
import { PageHero } from '@/components/site/PageHero';
import { ModalDemo } from './ModalDemo';

export const metadata = { title: 'UI kit (dev)', robots: { index: false } };

const technologies = ['Civil', 'Electrical', 'Mechanical', 'Computer', 'Electronics', 'Power', 'RAC', 'Automobile', 'Chemical', 'Textile'].map(
  (t) => ({ value: t.toLowerCase(), label: t }),
);

const sampleAd = {
  advertiser: 'Edu Care Coaching',
  initials: 'EC',
  title: 'AutoCAD Civil Course — Job Ready in 6 Weeks',
  subtitle: 'Certificate সহ · ৪০% ছাড় এই মাসে',
  href: 'https://example.com',
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <h2 className="border-b border-line pb-2 text-sm font-bold uppercase tracking-[0.15em] text-ink-muted">{title}</h2>
      {children}
    </section>
  );
}

const swatches = [
  ['brand-600', 'bg-brand-600'],
  ['brand-100', 'bg-brand-100'],
  ['brand-50', 'bg-brand-50'],
  ['forest', 'bg-forest'],
  ['lime', 'bg-lime'],
  ['page', 'bg-page'],
  ['ink', 'bg-ink'],
  ['line', 'bg-line'],
  ['ad', 'bg-ad-card'],
  ['danger', 'bg-danger'],
] as const;

export default function UiKitPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  return (
    <div className="mx-auto w-full max-w-6xl space-y-14 px-4 py-12">
      <header>
        <h1 className="text-4xl font-extrabold tracking-tight">jobpi UI kit</h1>
        <p className="mt-2 text-ink-muted">
          Design: <code>design/*.png</code> · Code: <code>src/components/ui</code> · Production-e ei page 404 dey।
        </p>
      </header>

      <Section title="Site chrome (Navbar, PageHero)">
        <p className="text-sm text-ink-muted">Upore-r Navbar ta real (logged-out ba tomar session). Niche fake user diye logged-in state:</p>
        <div className="space-y-3 overflow-hidden rounded-2xl border border-line [&_header]:static">
          <Navbar user={{ id: 'u1', name: 'Rakib Hasan', role: 'student', subtitle: 'Diploma · Civil' }} messageCount={3} notificationCount={9} />
          <Navbar user={{ id: 'u2', name: 'ABC Builders', role: 'employer' }} messageCount={3} notificationCount={12} />
        </div>
        <div className="overflow-hidden rounded-2xl">
          <PageHero
            breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Internship' }]}
            title="Industrial Attachment & Internship"
            subtitle="BTEB-এর ৭ম/৮ম সেমিস্টারের industrial attachment — verified company, stipend, hostel আর certificate সহ।"
          >
            <SearchBar action="/internship" technologyOptions={technologies} technologyPlaceholder="All Technology" locationPlaceholder="Any division" keywordPlaceholder="Company or keyword" className="max-w-4xl" />
          </PageHero>
        </div>
        <div className="overflow-hidden rounded-2xl">
          <PageHero align="center" overlap breadcrumb={[{ label: 'Employers', href: '/employer' }, { label: 'Pricing' }]} title="Hire diploma engineers, faster" subtitle="Students-দের জন্য সবকিছু free। Company-দের জন্য সহজ plan।" />
          <div className="relative -mt-20 grid gap-4 px-6 pb-6 md:grid-cols-3">
            <Card>overlap card</Card>
            <Card tone="dark">overlap card</Card>
            <Card>overlap card</Card>
          </div>
        </div>
      </Section>

      <Section title="Colors & type">
        <div className="grid grid-cols-5 gap-3 md:grid-cols-10">
          {swatches.map(([name, cls]) => (
            <div key={name}>
              <div className={`h-14 rounded-xl border border-line ${cls}`} />
              <p className="mt-1 text-xs text-ink-muted">{name}</p>
            </div>
          ))}
        </div>
        <p className="text-5xl font-extrabold tracking-tight">
          Find Your Next <span className="text-brand-600">Diploma Job</span>
        </p>
        <p className="text-lg text-ink-muted">ডিপ্লোমা ইঞ্জিনিয়ার, দেশ গড়ার হাতিয়ার — Govt circular, private job আর industrial attachment, সব এক জায়গায়।</p>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Apply Now</Button>
          <Button variant="dark">View All</Button>
          <Button variant="lime">Verify Diploma</Button>
          <Button variant="mint" icon={Sparkles}>
            Write with Jobpi AI
          </Button>
          <Button variant="outline" icon={Sparkles}>
            Ask AI about this
          </Button>
          <Button variant="ghost">Skip for now</Button>
          <Button variant="danger">Delete</Button>
          <Button variant="outline" size="icon" aria-label="Save job">
            <Bookmark className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Small</Button>
          <Button>Medium</Button>
          <Button size="lg" iconRight={ArrowRight}>
            Continue
          </Button>
          <Button href="/jobs" variant="outline" iconRight={ArrowRight}>
            Link button
          </Button>
          <Button disabled>Disabled</Button>
        </div>
      </Section>

      <Section title="Badges">
        <div className="flex flex-wrap gap-2">
          <Badge variant="urgent">Urgent</Badge>
          <Badge variant="fresher">Fresher OK</Badge>
          <Badge variant="featured">Featured</Badge>
          <Badge variant="govt">Govt</Badge>
          <Badge variant="internship">Internship</Badge>
          <Badge variant="remote">Remote</Badge>
          <Badge variant="new" size="sm">
            New
          </Badge>
          <Badge variant="warning">Pending</Badge>
          <Badge variant="danger">5 days left</Badge>
          <Badge variant="neutral">AutoCAD</Badge>
          <Badge variant="dark">AD · H-01</Badge>
        </div>
        <div className="flex gap-6">
          <StatusDot>Live</StatusDot>
          <StatusDot tone="warning">Paused</StatusDot>
          <StatusDot tone="danger">Suspended</StatusDot>
          <StatusDot tone="neutral">Expired</StatusDot>
        </div>
      </Section>

      <Section title="Cards & headings">
        <SectionHeading eyebrow="Jobs by technology" title="Browse by Your Department" action={<Button variant="outline">All Technologies</Button>} />
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader title="Upcoming Deadlines" action={<Badge>3</Badge>} />
            <p className="text-sm text-ink-muted">White card — default.</p>
          </Card>
          <Card tone="dark">
            <CardHeader title="Eligibility Check" subtitle="Based on your Jobpi profile" />
            <ProgressBar value={72} tone="gradient" track="dark" label="Profile strength" />
          </Card>
          <Card tone="lime">
            <CardHeader title="Job Alert চালু করো" />
            <Button variant="dark" fullWidth>
              Create Alert
            </Button>
          </Card>
          <Card tone="mint">
            <p className="font-semibold">Review policy — mint card</p>
          </Card>
        </div>
      </Section>

      <Section title="Form controls">
        <SearchBar action="/jobs" technologyOptions={technologies} keywordPlaceholder="Site supervisor, SAE, technician..." />
        <div className="grid gap-5 md:grid-cols-2">
          <Input label="BTEB Roll No." required placeholder="654321" />
          <Input label="Mobile" icon={Search} placeholder="01XXXXXXXXX" hint="Verified via OTP" />
          <Select label="Polytechnic Institute" required options={[{ value: 'dpi', label: 'Dhaka Polytechnic Institute' }]} placeholder="Choose institute" />
          <Input label="CGPA" error="CGPA 4.00-er beshi hote pare na" defaultValue="4.5" />
          <Textarea label="Cover note (optional)" wrapperClassName="md:col-span-2" placeholder="আমি Dhaka Polytechnic থেকে Civil-এ diploma করেছি..." />
        </div>
      </Section>

      <Section title="Choice controls">
        <div className="grid gap-8 md:grid-cols-2">
          <Card>
            <CardHeader title="Filters" />
            <Checkbox label="Private Job" count={1620} defaultChecked />
            <Checkbox label="Govt Circular" count={38} defaultChecked />
            <Checkbox label="Industrial Attachment" count={184} />
            <p className="mb-2 mt-5 font-semibold">Experience</p>
            <SegmentedControl
              aria-label="Experience"
              defaultValue="fresher"
              options={[
                { value: 'fresher', label: 'Fresher' },
                { value: '1-2', label: '1–2 yr' },
                { value: '3-5', label: '3–5 yr' },
                { value: '5+', label: '5+' },
              ]}
              className="w-full"
            />
            <p className="mb-3 mt-5 font-semibold">Salary (BDT / month)</p>
            <RangeSlider min={5000} max={60000} defaultValue={[15000, 40000]} />
          </Card>
          <div className="space-y-6">
            <FilterChips
              aria-label="Job type"
              defaultValue="all"
              options={['All', 'Private', 'Govt', 'Internship', 'Fresher'].map((l) => ({ value: l.toLowerCase(), label: l }))}
            />
            <FilterChips aria-label="Technology" tone="brand" defaultValue="civil" options={technologies.slice(0, 5)} />
            <RadioCards aria-label="Industrial attachment" indicator defaultValue="yes" options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} />
            <RadioCards aria-label="Technology" columns={5} defaultValue="civil" options={technologies} />
            <Card padding="sm" className="space-y-4">
              <Toggle label="New jobs in my technology" description="Civil" defaultChecked />
              <Toggle label="Social feed activity" description="Likes, comments, follows" />
            </Card>
          </div>
        </div>
      </Section>

      <Section title="Avatars, progress, match">
        <div className="flex flex-wrap items-center gap-3">
          <CompanyAvatar name="ABC Builders Ltd." size="lg" color="green" />
          <CompanyAvatar name="Public Works Department" initials="PWD" size="lg" color="navy" />
          <CompanyAvatar name="Nexa Electronics" size="lg" color="orange" />
          <CompanyAvatar name="Dhaka Net Solutions" size="lg" color="indigo" />
          <CompanyAvatar name="Meghna Steel Mills" size="md" />
          <UserAvatar name="Rakib Hasan" size="lg" color="teal" online />
          <UserAvatar name="Nusrat Akter" size="md" />
          <UserAvatar name="Tanvir Sarkar" size="sm" online />
        </div>
        <div className="grid items-center gap-6 md:grid-cols-3">
          <ProgressBar value={40} label="Profile complete" />
          <ProgressBar value={85} tone="danger" label="Deadline" />
          <div className="flex gap-4">
            <MatchRing value={94} />
            <MatchRing value={71} />
            <MatchRing value={98} size={56} />
          </div>
        </div>
      </Section>

      <Section title="Steppers">
        <Card>
          <Stepper
            steps={[
              { label: 'Your Profile', status: 'done' },
              { label: 'Documents', status: 'done' },
              { label: 'Screening Questions', status: 'current' },
              { label: 'Review & Submit', status: 'upcoming' },
            ]}
          />
        </Card>
        <Card>
          <Stepper
            variant="tracker"
            steps={[
              { label: 'Applied', status: 'done' },
              { label: 'Rejected', status: 'failed' },
              { label: 'Shortlisted', status: 'upcoming' },
              { label: 'Interview', status: 'upcoming' },
              { label: 'Offer', status: 'upcoming' },
            ]}
          />
        </Card>
        <Card className="max-w-sm">
          <VerticalStepper
            steps={[
              { label: 'Basic Info', description: 'Name, phone, photo', status: 'done' },
              { label: 'Diploma Details', description: 'Technology, institute, CGPA', status: 'current' },
              { label: 'Experience', description: 'Attachment, job', status: 'upcoming' },
            ]}
          />
        </Card>
      </Section>

      <Section title="Stat cards">
        <div className="grid gap-4 md:grid-cols-4">
          <StatCard label="Total Applied" value={12} />
          <StatCard label="Shortlisted" value={3} accent />
          <StatCard label="Interviews" value={1} highlight />
          <StatCard label="Saved Jobs" value={9} />
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          <StatCard icon={Briefcase} label="Live jobs" value="2,140" change={12} />
          <StatCard icon={Users} iconTone="violet" label="Registered engineers" value="48,512" change={8.4} />
          <StatCard icon={Building2} iconTone="sky" label="Companies" value={864} change={5} />
          <StatCard icon={Wallet} iconTone="red" label="Unpaid invoices" value="৳18,500" change={-2} changeSuffix="" />
        </div>
      </Section>

      <Section title="Navigation">
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Find Jobs', href: '/jobs' }, { label: 'Civil', href: '/jobs?tech=civil' }, { label: 'Site Supervisor (Civil)' }]} />
        <div className="rounded-2xl bg-forest p-6">
          <Breadcrumb tone="dark" items={[{ label: 'Home', href: '/' }, { label: 'Govt Circular' }]} />
        </div>
        <Pagination page={1} totalPages={83} hrefFor={(p) => `/dev/ui?page=${p}`} />
        <Pagination page={42} totalPages={83} hrefFor={(p) => `/dev/ui?page=${p}`} />
      </Section>

      <Section title="Ad slots">
        <AdSlot slotId="J-01" sizeLabel="In-feed" layout="banner" ad={sampleAd} />
        <div className="grid gap-4 md:grid-cols-3">
          <AdSlot slotId="J-02" sizeLabel="300×250" layout="sidebar" ad={{ ...sampleAd, title: 'Civil Engineering Books', subtitle: 'SAE prep bundle — ঘরে বসে delivery।' }} />
          <AdSlot slotId="G-02" sizeLabel="300×600" layout="tall" ad={{ ...sampleAd, title: 'Govt Job Prep Book Series' }} />
          <Card>
            <p className="text-sm text-ink-muted">
              <code>ad={'{null}'}</code> hole AdSlot kichui render kore na:
            </p>
            <AdSlot slotId="H-01" sizeLabel="970×90" layout="banner" ad={null} />
          </Card>
        </div>
      </Section>

      <Section title="Empty, loading, modal">
        <div className="grid gap-4 md:grid-cols-2">
          <EmptyState icon={MapPin} title="Kono job pawa jay nai" description="Filter kom kore abar try koro, ba Job Alert chalu koro।" action={<Button variant="outline">Reset filters</Button>} />
          <div className="space-y-3">
            <JobCardSkeleton />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
        <ModalDemo />
      </Section>
    </div>
  );
}
