'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ArrowLeft, ArrowRight, Info, Plus, Sparkles, Trash2 } from 'lucide-react';
import { JobCard } from '@/components/jobs/JobCard';
import type { JobCardData } from '@/components/jobs/jobCardData';
import { Button, Card, Checkbox, Field, Input, SegmentedControl, Select, Stepper, Textarea, Toggle } from '@/components/ui';
import { cn } from '@/lib/cn';
import { DIVISIONS, EMPLOYMENT_TYPE_LABEL, EXPERIENCE_LEVELS, JOB_FACILITIES, JOB_SHIFTS, JOB_WORKPLACES, TECHNOLOGIES, technologyLabel, workTags } from '@/lib/constants';
import type { EmployerJob } from '@/lib/db';
import { deadlineText, formatSalaryRange } from '@/lib/format';
import type { Division, EmploymentType, Experience, JobFacility, JobPoster, JobShift, JobWorkplace, ScreeningQuestion, Swatch, Technology } from '@/lib/types';
import { employerFetch } from './shared';

/* ------------------------------------------------------------------ form */

type QType = ScreeningQuestion['type'];
interface QDraft {
  key: string;
  id?: string;
  question: string;
  type: QType;
  options: string;
  required: boolean;
}

interface Form {
  title: string;
  employmentType: EmploymentType;
  vacancies: string;
  deadline: string; // YYYY-MM-DD (Dhaka)
  division: Division;
  area: string;
  workplace: JobWorkplace | '';
  shift: JobShift | '';
  facilities: JobFacility[];
  postedBy: JobPoster;
  salaryMin: string;
  salaryMax: string;
  negotiable: boolean;
  technology: Technology[];
  experience: Experience;
  minCgpa: string;
  passingYearFrom: string;
  passingYearTo: string;
  ageMax: string;
  fresherAllowed: boolean;
  summary: string;
  responsibilities: string;
  requirements: string;
  skills: string;
  benefits: string;
  questions: QDraft[];
  boost: { featured: boolean; urgent: boolean; smsBlast: boolean };
}

export interface WizardCompany {
  name: string;
  initials: string;
  color: Swatch;
  division: Division;
}

const STEPS = ['Job Details', 'Requirements', 'Screening', 'Boost & Publish'];
const BOOSTS = [
  { key: 'featured', label: 'Featured', price: 499, note: 'Home-এ top + list-এ উপরে, ৭ দিন' },
  { key: 'urgent', label: 'Urgent badge', price: 199, note: 'Laal "Urgent" tag' },
  { key: 'smsBlast', label: 'SMS blast', price: 999, note: 'Matching candidate-দের SMS' },
] as const;
const Q_TYPES: { value: QType; label: string }[] = [
  { value: 'yesno', label: 'Yes / No' },
  { value: 'text', label: 'Short text' },
  { value: 'number', label: 'Number' },
  { value: 'choice', label: 'Multiple choice' },
  { value: 'date', label: 'Date' },
];

const dhakaDate = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
const addDays = (n: number) => dhakaDate(new Date(Date.now() + n * 86_400_000));
const str = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n));
let qSeq = 0;
const qKey = () => `k${Date.now().toString(36)}${qSeq++}`;

function initialForm(job: EmployerJob | undefined, company: WizardCompany): Form {
  if (!job) {
    return {
      title: '',
      employmentType: 'full-time',
      vacancies: '1',
      deadline: addDays(21),
      division: company.division,
      area: '',
      workplace: '',
      shift: '',
      facilities: [],
      postedBy: 'company',
      salaryMin: '',
      salaryMax: '',
      negotiable: false,
      technology: [],
      experience: 'fresher',
      minCgpa: '',
      passingYearFrom: '',
      passingYearTo: '',
      ageMax: '',
      fresherAllowed: true,
      summary: '',
      responsibilities: '',
      requirements: '',
      skills: '',
      benefits: '',
      questions: [],
      boost: { featured: false, urgent: false, smsBlast: false },
    };
  }
  const b = job.boostRequest;
  return {
    title: job.title,
    employmentType: job.employmentType,
    vacancies: String(job.vacancies),
    deadline: dhakaDate(new Date(job.deadline)),
    division: job.division,
    area: job.area,
    workplace: job.workplace ?? '',
    shift: job.shift ?? '',
    facilities: job.facilities ?? [],
    postedBy: job.postedBy ?? 'company',
    salaryMin: str(job.salaryMin),
    salaryMax: str(job.salaryMax),
    negotiable: job.negotiable,
    technology: job.technology,
    experience: job.experience,
    minCgpa: str(job.minCgpa),
    passingYearFrom: str(job.passingYearFrom),
    passingYearTo: str(job.passingYearTo),
    ageMax: str(job.ageMax),
    fresherAllowed: job.tags.includes('fresher'),
    summary: job.summary,
    responsibilities: job.responsibilities.join('\n'),
    requirements: job.requirements.join('\n'),
    skills: job.skills.join(', '),
    benefits: job.benefits.join(', '),
    questions: job.screeningQuestions.map((q) => ({
      key: qKey(),
      id: q.id,
      question: q.question,
      type: q.type,
      options: (q.options ?? []).join(', '),
      required: q.required,
    })),
    boost: { featured: !!b?.featured, urgent: !!b?.urgent, smsBlast: !!b?.smsBlast },
  };
}

function toBody(f: Form, publish: boolean) {
  const commaList = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
  return {
    publish,
    title: f.title,
    employmentType: f.employmentType,
    vacancies: f.vacancies,
    // Noon in Dhaka; the server moves it to the end of that day.
    deadline: f.deadline ? `${f.deadline}T12:00:00+06:00` : null,
    division: f.division,
    area: f.area,
    workplace: f.workplace,
    shift: f.shift,
    facilities: f.facilities,
    postedBy: f.postedBy,
    salaryMin: f.salaryMin,
    salaryMax: f.salaryMax,
    negotiable: f.negotiable,
    technology: f.technology,
    experience: f.experience,
    minCgpa: f.minCgpa,
    passingYearFrom: f.passingYearFrom,
    passingYearTo: f.passingYearTo,
    ageMax: f.ageMax,
    fresherAllowed: f.fresherAllowed,
    summary: f.summary,
    responsibilities: f.responsibilities,
    requirements: f.requirements,
    skills: commaList(f.skills),
    benefits: commaList(f.benefits),
    screeningQuestions: f.questions.map((q) => ({
      id: q.id,
      question: q.question,
      type: q.type,
      required: q.required,
      ...(q.type === 'choice' ? { options: commaList(q.options) } : {}),
    })),
    boost: f.boost,
  };
}

/** Problems that block publishing, per step (the server checks the same and more). */
function stepIssues(f: Form, step: number): string[] {
  const out: string[] = [];
  if (step === 0) {
    if (f.title.trim().length < 3) out.push('Job title dao.');
    if (!f.area.trim()) out.push('Location (area) dao.');
    if (!f.deadline || f.deadline < addDays(1)) out.push('Deadline কমপক্ষে কাল থেকে হতে হবে।');
    if (f.deadline > addDays(90)) out.push('Deadline ৯০ দিনের বেশি না।');
    if (f.salaryMin && f.salaryMax && Number(f.salaryMin) > Number(f.salaryMax)) out.push('Salary minimum, maximum-এর বেশি।');
  }
  if (step === 1) {
    if (!f.technology.length) out.push('কমপক্ষে একটা technology বাছাই করো (diploma-only rule)।');
    if (!f.summary.trim() && !f.responsibilities.trim()) out.push('Job description বা responsibilities লেখো।');
    if (f.passingYearFrom && f.passingYearTo && Number(f.passingYearFrom) > Number(f.passingYearTo)) {
      out.push('Passing year: শুরুর বছর শেষের আগে হবে।');
    }
  }
  if (step === 2) {
    f.questions.forEach((q, i) => {
      if (!q.question.trim()) out.push(`Question ${i + 1}: প্রশ্ন লেখো।`);
      if (q.type === 'choice' && q.options.split(',').filter((x) => x.trim()).length < 2) {
        out.push(`Question ${i + 1}: কমপক্ষে ২টা option দাও।`);
      }
    });
  }
  return out;
}

/** Template draft: "Generate with AI" uses it when the AI is off or fails. */
function templateDraft(f: Form) {
  const tech = f.technology.length ? technologyLabel(f.technology) : 'diploma';
  const role = f.title.trim() || 'this role';
  return {
    summary:
      f.summary ||
      `We are looking for a ${tech} diploma engineer to join our team as ${role}. You will work with senior engineers on day-to-day site / plant work and grow with hands-on training.`,
    responsibilities:
      f.responsibilities ||
      [
        `Carry out daily ${tech} tasks as ${role} following company standards`,
        'Prepare simple reports, measurements and checklists',
        'Follow safety rules and keep the work area tidy',
        'Coordinate with supervisors and the maintenance team',
      ].join('\n'),
    requirements:
      f.requirements ||
      [
        `Diploma in ${tech} engineering (BTEB)`,
        'Basic computer skills (MS Office)',
        'Willing to work in shifts when needed',
      ].join('\n'),
  };
}

/* ------------------------------------------------------------------- UI */

export function JobWizard({ company, job }: { company: WizardCompany; job?: EmployerJob }) {
  const router = useRouter();
  const [f, setF] = useState<Form>(() => initialForm(job, company));
  const [step, setStep] = useState(0);
  const [issues, setIssues] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState('');

  // "Generate with AI" (Step 19): AI-written summary / responsibilities / requirements; the template if the AI is off.
  const generate = async () => {
    if (!f.title.trim()) {
      setAiNote('আগে job title লেখো।');
      return;
    }
    if ((f.summary || f.responsibilities || f.requirements) && !window.confirm('এখনকার description-এর বদলে AI draft বসাবে?')) return;
    setAiBusy(true);
    setAiNote('');
    try {
      const d = await employerFetch<{ summary: string; responsibilities: string[]; requirements: string[] }>('ai/job-description', {
        method: 'POST',
        body: {
          title: f.title,
          technology: f.technology,
          experience: f.experience,
          employmentType: f.employmentType,
          division: f.division,
          skills: f.skills.split(',').map((x) => x.trim()).filter(Boolean),
        },
      });
      setF((p) => ({ ...p, summary: d.summary, responsibilities: d.responsibilities.join('\n'), requirements: d.requirements.join('\n') }));
      setAiNote('AI draft — পরীক্ষা করে edit করো।');
    } catch (e) {
      setF((p) => ({ ...p, ...templateDraft({ ...p, summary: '', responsibilities: '', requirements: '' }) }));
      setAiNote(`${(e as Error).message} Template draft দেওয়া হলো।`);
    } finally {
      setAiBusy(false);
    }
  };
  const live = job && ['active', 'paused', 'pending'].includes(job.status);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const setQ = (key: string, patch: Partial<QDraft>) =>
    setF((p) => ({ ...p, questions: p.questions.map((q) => (q.key === key ? { ...q, ...patch } : q)) }));

  const next = () => {
    const found = stepIssues(f, step);
    setIssues(found);
    if (!found.length) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const submit = (publish: boolean) => {
    setError('');
    if (publish) {
      for (let s = 0; s < 3; s++) {
        const found = stepIssues(f, s);
        if (found.length) {
          setStep(s);
          setIssues(found);
          return;
        }
      }
    } else if (f.title.trim().length < 3) {
      setStep(0);
      setIssues(['Draft save করতে কমপক্ষে job title দাও।']);
      return;
    }
    setIssues([]);
    start(async () => {
      try {
        const body = toBody(f, publish);
        if (job) await employerFetch(`jobs/${job.id}`, { method: 'PUT', body });
        else await employerFetch('jobs', { method: 'POST', body });
        router.push('/employer/jobs');
        router.refresh();
      } catch (e) {
        setError((e as Error).message);
      }
    });
  };

  const boostTotal = BOOSTS.reduce((s, b) => s + (f.boost[b.key] ? b.price : 0), 0);
  const preview: JobCardData = {
    id: 'preview',
    href: '#preview',
    title: f.title || 'Job title',
    org: company.name,
    initials: company.initials,
    color: company.color,
    location: (f.area || DIVISIONS.find((d) => d.key === f.division)!.label).split(',').pop()!.trim(),
    type: EMPLOYMENT_TYPE_LABEL[f.employmentType],
    technology: technologyLabel(f.technology),
    salary: formatSalaryRange(f.salaryMin ? Number(f.salaryMin) : null, f.salaryMax ? Number(f.salaryMax) : null, { full: true }),
    badges: [
      ...(f.boost.urgent ? [{ label: 'Urgent', variant: 'urgent' as const }] : []),
      ...(f.fresherAllowed || f.experience === 'fresher' ? [{ label: 'Fresher OK', variant: 'fresher' as const }] : []),
      ...(f.boost.featured ? [{ label: 'Featured', variant: 'featured' as const }] : []),
    ],
    deadline: f.deadline ? deadlineText(`${f.deadline}T23:59:00+06:00`) : '—',
    posted: 'today',
    workTags: workTags(f),
    group: 'private',
    fresher: f.experience === 'fresher',
  };

  return (
    <div className="flex flex-col gap-6">
      <Card padding="md">
        <Stepper
          steps={STEPS.map((label, i) => ({ label, status: i < step ? 'done' : i === step ? 'current' : 'upcoming' }))}
        />
      </Card>

      {live && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          এই job এখন live/review-এ আছে। Edit করে publish করলে আবার admin review-এ যাবে।
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card padding="lg" className="flex flex-col gap-5">
          <h2 className="text-xl font-bold text-ink">{STEPS[step]}</h2>

          {step === 0 && (
            <>
              <Input label="Job title" required value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Junior Site Engineer (Civil)" maxLength={150} />
              <div className="grid gap-4 sm:grid-cols-3">
                <Select
                  label="Employment type"
                  value={f.employmentType}
                  onChange={(e) => set('employmentType', e.target.value as EmploymentType)}
                  options={(Object.keys(EMPLOYMENT_TYPE_LABEL) as EmploymentType[])
                    .filter((t) => t !== 'internship')
                    .map((t) => ({ value: t, label: EMPLOYMENT_TYPE_LABEL[t] }))}
                />
                <Input label="Vacancies" type="number" min={1} max={999} value={f.vacancies} onChange={(e) => set('vacancies', e.target.value)} />
                <Input
                  label="Deadline"
                  required
                  type="date"
                  min={addDays(1)}
                  max={addDays(90)}
                  value={f.deadline}
                  onChange={(e) => set('deadline', e.target.value)}
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
                <Select
                  label="Division"
                  value={f.division}
                  onChange={(e) => set('division', e.target.value as Division)}
                  options={DIVISIONS.map((d) => ({ value: d.key, label: d.label }))}
                />
                <Input label="Area / location" required value={f.area} onChange={(e) => set('area', e.target.value)} placeholder="e.g. Tongi, Gazipur" maxLength={150} />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <Select
                  label="Workplace"
                  value={f.workplace}
                  onChange={(e) => set('workplace', e.target.value as Form['workplace'])}
                  options={[{ value: '', label: 'Select' }, ...JOB_WORKPLACES.map((x) => ({ value: x.key, label: x.label }))]}
                />
                <Select
                  label="Shift"
                  value={f.shift}
                  onChange={(e) => set('shift', e.target.value as Form['shift'])}
                  options={[{ value: '', label: 'Select' }, ...JOB_SHIFTS.map((x) => ({ value: x.key, label: x.label }))]}
                />
                <Select
                  label="Who is hiring"
                  value={f.postedBy}
                  onChange={(e) => set('postedBy', e.target.value as JobPoster)}
                  options={[
                    { value: 'company', label: 'Our own company' },
                    { value: 'agency', label: 'Agency (for a client)' },
                  ]}
                />
              </div>
              <fieldset className="flex flex-wrap items-center gap-x-6 gap-y-2">
                <legend className="mb-1 text-sm font-semibold text-ink">Company কী কী দেয়</legend>
                {JOB_FACILITIES.map((x) => (
                  <Checkbox
                    key={x.key}
                    label={x.label}
                    checked={f.facilities.includes(x.key)}
                    onChange={(e) => set('facilities', e.target.checked ? [...f.facilities, x.key] : f.facilities.filter((k) => k !== x.key))}
                  />
                ))}
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <Input label="Salary min (BDT / month)" type="number" min={0} value={f.salaryMin} onChange={(e) => set('salaryMin', e.target.value)} />
                <Input label="Salary max" type="number" min={0} value={f.salaryMax} onChange={(e) => set('salaryMax', e.target.value)} />
                <Checkbox label="Negotiable" checked={f.negotiable} onChange={(e) => set('negotiable', e.target.checked)} className="h-[42px]" />
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <Field label="Technology" required hint="কোন diploma technology apply করতে পারবে। একাধিক বাছাই করা যায়।">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Technology">
                  {TECHNOLOGIES.map((t) => {
                    const on = f.technology.includes(t.key);
                    return (
                      <button
                        key={t.key}
                        type="button"
                        aria-pressed={on}
                        onClick={() => set('technology', on ? f.technology.filter((x) => x !== t.key) : [...f.technology, t.key])}
                        className={cn(
                          'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
                          on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink-muted hover:text-ink',
                        )}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </Field>
              <Field label="Experience">
                <SegmentedControl<Experience>
                  aria-label="Experience"
                  value={f.experience}
                  onChange={(v) => set('experience', v)}
                  options={EXPERIENCE_LEVELS.map((e) => ({ value: e.key, label: e.label }))}
                  className="w-full sm:w-auto"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-4">
                <Input label="Min CGPA" type="number" step="0.01" min={0} max={4} value={f.minCgpa} onChange={(e) => set('minCgpa', e.target.value)} placeholder="e.g. 3.00" />
                <Input label="Passing year from" type="number" min={1990} max={2035} value={f.passingYearFrom} onChange={(e) => set('passingYearFrom', e.target.value)} />
                <Input label="Passing year to" type="number" min={1990} max={2035} value={f.passingYearTo} onChange={(e) => set('passingYearTo', e.target.value)} />
                <Input label="Max age" type="number" min={16} max={65} value={f.ageMax} onChange={(e) => set('ageMax', e.target.value)} />
              </div>
              <Toggle
                label="Fresher allowed"
                description='Job-এ "Fresher OK" tag দেখাবে।'
                checked={f.fresherAllowed}
                onChange={(v) => set('fresherAllowed', v)}
              />
              <div className="flex items-center justify-between gap-3 border-t border-line pt-5">
                <p className="text-sm font-semibold text-ink">Job description</p>
                <Button type="button" variant="mint" size="sm" icon={Sparkles} onClick={generate} disabled={aiBusy}>
                  {aiBusy ? 'Writing…' : 'Generate with AI'}
                </Button>
              </div>
              {aiNote && (
                <p role="status" className="-mt-2 text-sm text-ink-muted">
                  {aiNote}
                </p>
              )}
              <Textarea label="Summary" rows={3} value={f.summary} onChange={(e) => set('summary', e.target.value)} maxLength={1000} hint="List card-এ এই text দেখাবে।" />
              <Textarea label="Responsibilities" rows={5} value={f.responsibilities} onChange={(e) => set('responsibilities', e.target.value)} hint="প্রতিটি line-এ একটা।" />
              <Textarea label="Requirements" rows={4} value={f.requirements} onChange={(e) => set('requirements', e.target.value)} hint="প্রতিটি line-এ একটা।" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Skills" value={f.skills} onChange={(e) => set('skills', e.target.value)} placeholder="AutoCAD, Site survey, MS Excel" hint="Comma দিয়ে আলাদা করো।" />
                <Input label="Benefits" value={f.benefits} onChange={(e) => set('benefits', e.target.value)} placeholder="Lunch, Transport, Festival bonus" hint="Comma দিয়ে আলাদা করো।" />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="text-sm text-ink-muted">
                Apply করার সময় candidate এই প্রশ্নগুলো answer করবে (max 5)। না দিলে শুধু profile + CV যাবে।
              </p>
              <ol className="flex flex-col gap-4">
                {f.questions.map((q, i) => (
                  <li key={q.key} className="rounded-xl border border-line p-4">
                    <div className="flex items-start gap-3">
                      <span className="mt-2 text-sm font-bold text-ink-muted">{i + 1}.</span>
                      <div className="flex flex-1 flex-col gap-3">
                        <Input aria-label={`Question ${i + 1}`} value={q.question} onChange={(e) => setQ(q.key, { question: e.target.value })} placeholder="যেমন: AutoCAD-এ কাজ করার অভিজ্ঞতা আছে?" maxLength={300} />
                        <div className="grid gap-3 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-center">
                          <Select aria-label="Answer type" value={q.type} onChange={(e) => setQ(q.key, { type: e.target.value as QType })} options={Q_TYPES} />
                          <Checkbox label="Required" checked={q.required} onChange={(e) => setQ(q.key, { required: e.target.checked })} />
                        </div>
                        {q.type === 'choice' && (
                          <Input aria-label="Options" value={q.options} onChange={(e) => setQ(q.key, { options: e.target.value })} placeholder="Option 1, Option 2, Option 3" hint="Comma দিয়ে ২–৬টা option।" />
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove question ${i + 1}`}
                        onClick={() => set('questions', f.questions.filter((x) => x.key !== q.key))}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  </li>
                ))}
              </ol>
              {f.questions.length < 5 && (
                <Button
                  type="button"
                  variant="outline"
                  icon={Plus}
                  onClick={() => set('questions', [...f.questions, { key: qKey(), question: '', type: 'yesno', options: '', required: true }])}
                  className="self-start"
                >
                  Add question
                </Button>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <p className="text-sm text-ink-muted">Boost optional। Payment পরে (admin approve-এর পর) — এখন শুধু request যাবে।</p>
              <ul className="flex flex-col gap-3">
                {BOOSTS.map((b) => (
                  <li key={b.key}>
                    <label
                      className={cn(
                        'flex cursor-pointer items-center gap-4 rounded-xl border p-4 transition-colors',
                        f.boost[b.key] ? 'border-brand-500 bg-brand-50' : 'border-line hover:border-brand-300',
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={f.boost[b.key]}
                        onChange={(e) => set('boost', { ...f.boost, [b.key]: e.target.checked })}
                        className="h-5 w-5 accent-brand-600"
                      />
                      <span className="flex-1">
                        <span className="block text-sm font-bold text-ink">{b.label}</span>
                        <span className="block text-xs text-ink-muted">{b.note}</span>
                      </span>
                      <span className="text-sm font-bold text-ink">৳{b.price}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <p className="flex justify-between border-t border-line pt-4 text-base font-bold text-ink">
                <span>Total</span>
                <span>৳{boostTotal.toLocaleString('en-US')}</span>
              </p>
              <p className="flex items-start gap-2 rounded-xl bg-page px-4 py-3 text-sm text-ink-muted">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
                Publish করলে job admin review-এ যাবে (সাধারণত ২৪ ঘণ্টার মধ্যে)। শুধু diploma engineer-দের job allowed — B.Sc/BBA লাগবে এমন job flag হবে।
              </p>
            </>
          )}

          {(issues.length > 0 || error) && (
            <ul role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
              {[...issues, ...(error ? [error] : [])].map((m) => (
                <li key={m}>• {m}</li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
            {step > 0 && (
              <Button type="button" variant="ghost" icon={ArrowLeft} onClick={() => { setIssues([]); setStep(step - 1); }} disabled={busy}>
                Back
              </Button>
            )}
            <div className="flex-1" />
            {(!job || job.status === 'draft') && (
              <Button type="button" variant="outline" onClick={() => submit(false)} disabled={busy}>
                Save draft
              </Button>
            )}
            {step < STEPS.length - 1 ? (
              <Button type="button" iconRight={ArrowRight} onClick={next} disabled={busy}>
                Next
              </Button>
            ) : (
              <Button type="button" onClick={() => submit(true)} disabled={busy}>
                {busy ? 'Saving…' : live ? 'Save & resubmit' : 'Publish job'}
              </Button>
            )}
          </div>
        </Card>

        <aside className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-ink-muted">Live preview</p>
          {/* inert: the preview card's links are not real yet. */}
          <div className="pointer-events-none" ref={(el) => el?.setAttribute('inert', '')}>
            <JobCard job={preview} />
          </div>
        </aside>
      </div>
    </div>
  );
}
