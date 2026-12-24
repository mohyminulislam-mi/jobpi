'use client';

import { useRouter } from 'next/navigation';
import { useId, useState, useTransition, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  CalendarDays,
  Check,
  Eye,
  GraduationCap,
  Info,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { Badge, Breadcrumb, Button, Card, Checkbox, CompanyAvatar, Field, Input, Modal, Select, Stepper } from '@/components/ui';
import { cn } from '@/lib/cn';
import { DIVISIONS, EMPLOYMENT_TYPE_LABEL, EXPERIENCE_LEVELS, JOB_FACILITIES, JOB_SHIFTS, JOB_WORKPLACES, TECHNOLOGIES, technologyLabel, workTags } from '@/lib/constants';
import type { EmployerJob } from '@/lib/db';
import { formatSalaryRange } from '@/lib/format';
import type { Division, EmploymentType, Experience, JobFacility, JobPoster, JobShift, JobWorkplace, ScreeningQuestion, Swatch, Technology } from '@/lib/types';
import { employerFetch, shortDay } from './shared';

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
  { key: 'featured', label: 'Featured (7 days)', price: 499, note: 'Home & top of list' },
  { key: 'urgent', label: 'Urgent badge', price: 199, note: 'Red “Urgent” tag' },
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

const commaList = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);

function toBody(f: Form, publish: boolean) {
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
    if (f.title.trim().length < 3) out.push('Job title দাও।');
    if (!f.area.trim()) out.push('Location দাও।');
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

/** Numbered section card: "1 Basic Details" (design 22). */
function Section({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <Card padding="lg" className="flex flex-col gap-4">
      <h2 className="mb-1 flex items-center gap-3 text-[19px] font-bold leading-8 tracking-[-0.01em] text-ink">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-brand-100 text-[15px] text-brand-700" aria-hidden>
          {n}
        </span>
        {title}
      </h2>
      {children}
    </Card>
  );
}

const rangeInput =
  'w-full min-w-0 flex-1 bg-transparent text-ink placeholder:text-ink-subtle focus:outline-none [appearance:textfield] ' +
  '[&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none';

/** Two numbers in one box: "22,000 – 30,000", "2022 – 2026". */
function RangeField({
  label,
  icon: Icon,
  hint,
  from,
  to,
}: {
  label: string;
  icon?: LucideIcon;
  hint?: ReactNode;
  from: ComponentPropsWithoutRef<'input'>;
  to: ComponentPropsWithoutRef<'input'>;
}) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id} hint={hint}>
      <div className="flex h-12 items-center gap-2 rounded-xl border border-line bg-white px-3.5 text-sm transition-shadow focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
        {Icon && <Icon className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden />}
        <input id={id} type="number" aria-label={`${label}: from`} className={rangeInput} {...from} />
        <span aria-hidden className="text-ink-muted">
          –
        </span>
        <input type="number" aria-label={`${label}: to`} className={rangeInput} {...to} />
      </div>
    </Field>
  );
}

const boostTotal = (boost: Form['boost']) => BOOSTS.reduce((s, b) => s + (boost[b.key] ? b.price : 0), 0);

/** Boost checkboxes with the total. Sidebar on the first steps, main card on the last one. */
function BoostOptions({ value, onChange }: { value: Form['boost']; onChange: (v: Form['boost']) => void }) {
  return (
    <>
      <ul className="flex flex-col gap-2.5">
        {BOOSTS.map((b) => {
          const on = value[b.key];
          return (
            <li key={b.key}>
              <label
                className={cn(
                  'relative flex cursor-pointer items-center gap-3 rounded-[14px] border px-4 py-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-400',
                  on ? 'border-brand-600 bg-brand-50/70' : 'border-line hover:border-brand-300',
                )}
              >
                <input type="checkbox" className="sr-only" checked={on} onChange={(e) => onChange({ ...value, [b.key]: e.target.checked })} />
                <span
                  aria-hidden
                  className={cn('flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full', on ? 'bg-brand-600 text-white' : 'border-2 border-line')}
                >
                  {on && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold leading-[18px] text-ink">{b.label}</span>
                  <span className="block text-xs leading-4 text-ink-muted">{b.note}</span>
                </span>
                <span className="text-base font-bold text-ink">৳{b.price}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <p className="mt-2.5 flex items-baseline justify-between border-t border-line pt-3 font-bold text-ink">
        <span className="text-base">Total</span>
        <span className="text-xl text-brand-600">৳{boostTotal(value).toLocaleString('en-US')}</span>
      </p>
    </>
  );
}

/** One text of the description box: small heading over a borderless textarea. */
function DescriptionPart({ label, hint, ...rest }: { label: string; hint: string } & ComponentPropsWithoutRef<'textarea'>) {
  const id = useId();
  return (
    <div className="border-t border-line px-4 pb-1 pt-3 focus-within:bg-brand-50/30">
      <label htmlFor={id} className="flex flex-wrap items-baseline gap-x-2 text-[13px] font-semibold text-ink-soft">
        {label} <span className="text-xs font-normal text-ink-muted">{hint}</span>
      </label>
      <textarea
        id={id}
        className="mt-1 w-full resize-y bg-transparent text-sm leading-6 text-ink placeholder:text-ink-subtle focus:outline-none"
        {...rest}
      />
    </div>
  );
}

const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);

/** The job as candidates will read it (header "Preview" button). */
function PreviewBody({ f }: { f: Form }) {
  const list = (title: string, items: string[]) =>
    items.length > 0 && (
      <div>
        <h3 className="font-bold text-ink">{title}</h3>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-ink-soft">
          {items.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      </div>
    );
  const facts: [string, string][] = [
    ['Salary', formSalary(f)],
    ['Job type', EMPLOYMENT_TYPE_LABEL[f.employmentType]],
    ['Vacancies', f.vacancies || '1'],
    ['Deadline', f.deadline ? shortDay(`${f.deadline}T12:00:00+06:00`) : '—'],
    ['Technology', technologyLabel(f.technology)],
    ['Experience', EXPERIENCE_LEVELS.find((e) => e.key === f.experience)?.label ?? '—'],
  ];
  const empty = !f.summary.trim() && !f.responsibilities.trim() && !f.requirements.trim();
  return (
    <div className="flex max-h-[60vh] flex-col gap-5 overflow-y-auto text-sm">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-ink-muted">{k}</dt>
            <dd className="font-semibold text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      {f.summary.trim() && <p className="whitespace-pre-line leading-6 text-ink-soft">{f.summary}</p>}
      {list('Responsibilities', lines(f.responsibilities))}
      {list('Requirements', lines(f.requirements))}
      {list('Skills', commaList(f.skills))}
      {list('Benefits', [...workTags(f), ...commaList(f.benefits)])}
      {empty && <p className="text-ink-muted">এখনো job description লেখা হয়নি।</p>}
    </div>
  );
}

const formSalary = (f: Form) =>
  formatSalaryRange(f.salaryMin ? Number(f.salaryMin) : null, f.salaryMax ? Number(f.salaryMax) : null, { full: true });
const formPlace = (f: Form) => (f.area || DIVISIONS.find((d) => d.key === f.division)!.label).split(',').pop()!.trim();

/** Small job card in the sidebar, updated while typing. */
function LivePreview({ f, company }: { f: Form; company: WizardCompany }) {
  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="flex items-start justify-between gap-3">
        <CompanyAvatar name={company.name} initials={company.initials} color={company.color} size="md" className="!h-11 !w-11 !text-base" />
        <div className="flex flex-wrap justify-end gap-1.5">
          {f.boost.urgent && <Badge variant="urgent">Urgent</Badge>}
          {f.boost.featured && <Badge variant="featured">Featured</Badge>}
          {!f.boost.urgent && !f.boost.featured && f.fresherAllowed && <Badge variant="fresher">Fresher OK</Badge>}
        </div>
      </div>
      <p className="mt-2.5 break-words text-base font-semibold leading-5 text-ink">{f.title || 'Job title'}</p>
      <p className="text-[13px] leading-[18px] text-ink-muted">{company.name}</p>
      <p className="mt-1 flex flex-wrap gap-x-3.5 gap-y-1 text-[13px] leading-5 text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-brand-600" aria-hidden /> {formPlace(f)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <GraduationCap className="h-3.5 w-3.5 text-brand-600" aria-hidden /> {technologyLabel(f.technology)}
        </span>
      </p>
      <p className="mt-1.5 text-base font-bold text-brand-600">{formSalary(f)}</p>
    </div>
  );
}

const NEXT_LABEL = ['Continue to Screening', 'Continue to Boost'];

/**
 * Post a Job / Edit job (design 22). The first two steps share one screen, as in
 * the design: screen 0 = Job Details + Requirements, 1 = Screening, 2 = Boost & Publish.
 */
export function JobWizard({ company, job }: { company: WizardCompany; job?: EmployerJob }) {
  const router = useRouter();
  const [initial] = useState<Form>(() => initialForm(job, company));
  const [f, setF] = useState<Form>(initial);
  const [screen, setScreen] = useState(0);
  const [issues, setIssues] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();
  const [aiBusy, setAiBusy] = useState(false);
  const [aiNote, setAiNote] = useState('');
  const [preview, setPreview] = useState(false);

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

  const go = (to: number) => {
    setIssues([]);
    setScreen(to);
    window.scrollTo({ top: 0 });
  };
  const next = () => {
    const found = screen === 0 ? [...stepIssues(f, 0), ...stepIssues(f, 1)] : stepIssues(f, 2);
    if (found.length) setIssues(found);
    else go(screen + 1);
  };
  /** From the first screen: leave, after a warning when something was typed. */
  const back = () => {
    if (screen > 0) return go(screen - 1);
    const changed = JSON.stringify(f) !== JSON.stringify(initial);
    if (!changed || window.confirm('Save না করা লেখা হারিয়ে যাবে। তবু বের হবে?')) router.push('/employer/jobs');
  };

  const submit = (publish: boolean) => {
    setError('');
    if (publish) {
      for (let s = 0; s < 3; s++) {
        const found = stepIssues(f, s);
        if (found.length) {
          setScreen(s <= 1 ? 0 : 1);
          setIssues(found);
          return;
        }
      }
    } else if (f.title.trim().length < 3) {
      setScreen(0);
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

  /** Current step of the 4 in the stepper: "Requirements" once the basic details are complete. */
  const step = screen === 0 ? (stepIssues(f, 0).length ? 0 : 1) : screen + 1;
  const allTech = f.technology.length === TECHNOLOGIES.length;
  const chip = (on: boolean) =>
    cn(
      'h-[34px] cursor-pointer rounded-[10px] border px-[15px] text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
      on ? 'border-brand-600 bg-brand-50 text-brand-600' : 'border-line bg-white text-ink-soft hover:border-brand-300',
    );

  return (
    <div className="flex flex-col gap-6 lg:pt-3.5">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Breadcrumb
              items={[{ label: 'Employer', href: '/employer' }, { label: 'Jobs', href: '/employer/jobs' }, { label: job ? 'Edit' : 'New' }]}
              className="[&_[aria-current]]:font-normal [&_[aria-current]]:text-ink-muted"
            />
            <h1 className="mt-1.5 text-[32px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[44px] sm:leading-[52px]">
              {job ? 'Edit job' : 'Post a Diploma Job'}
            </h1>
          </div>
          <div className="flex gap-2.5">
            {(!job || job.status === 'draft') && (
              <Button variant="outline" onClick={() => submit(false)} disabled={busy}>
                Save draft
              </Button>
            )}
            <Button variant="outline" icon={Eye} onClick={() => setPreview(true)}>
              Preview
            </Button>
          </div>
        </div>
        <Card padding="none" className="px-4 py-[23px] sm:px-6">
          <Stepper steps={STEPS.map((label, i) => ({ label, status: i < step ? 'done' : i === step ? 'current' : 'upcoming' }))} />
        </Card>
      </div>

      {live && (
        <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
          এই job এখন live বা review-এ আছে। Edit করে publish করলে আবার admin review-এ যাবে।
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-[26px]">
        <div className="flex min-w-0 flex-col gap-5">
          {screen === 0 && (
            <>
              <Section n={1} title="Basic Details">
                <Input label="Job title" required value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Site Supervisor (Civil)" maxLength={150} />
                <div className="grid gap-x-[18px] gap-y-4 sm:grid-cols-3">
                  <Select
                    label="Job type"
                    required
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
                    icon={CalendarDays}
                    min={addDays(1)}
                    max={addDays(90)}
                    value={f.deadline}
                    onChange={(e) => set('deadline', e.target.value)}
                  />
                </div>
                <div className="grid gap-x-[18px] gap-y-4 sm:grid-cols-2">
                  <Input label="Location" required icon={MapPin} value={f.area} onChange={(e) => set('area', e.target.value)} placeholder="e.g. Mirpur-10, Dhaka" maxLength={150} />
                  <RangeField
                    label="Salary range (BDT)"
                    icon={Banknote}
                    hint="Salary দেখালে candidate-রা সহজে সিদ্ধান্ত নিতে পারে।"
                    from={{ min: 0, placeholder: 'Min', value: f.salaryMin, onChange: (e) => set('salaryMin', e.target.value) }}
                    to={{ min: 0, placeholder: 'Max', value: f.salaryMax, onChange: (e) => set('salaryMax', e.target.value) }}
                  />
                </div>
                <div className="grid gap-x-[18px] gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
                  <Select
                    label="Division"
                    value={f.division}
                    onChange={(e) => set('division', e.target.value as Division)}
                    options={DIVISIONS.map((d) => ({ value: d.key, label: d.label }))}
                  />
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
                      { value: 'company', label: 'Our company' },
                      { value: 'agency', label: 'Agency (client)' },
                    ]}
                  />
                </div>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <fieldset className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <legend className="float-left mr-1 text-sm font-semibold text-ink">Company কী কী দেয়</legend>
                    {JOB_FACILITIES.map((x) => (
                      <Checkbox
                        key={x.key}
                        label={x.label}
                        checked={f.facilities.includes(x.key)}
                        onChange={(e) => set('facilities', e.target.checked ? [...f.facilities, x.key] : f.facilities.filter((k) => k !== x.key))}
                      />
                    ))}
                  </fieldset>
                  <Checkbox label="Salary negotiable" checked={f.negotiable} onChange={(e) => set('negotiable', e.target.checked)} />
                </div>
              </Section>

              <Section n={2} title="Diploma Requirements">
                <Field label="Required technology" required>
                  <div className="flex flex-wrap gap-2" role="group" aria-label="Required technology">
                    {TECHNOLOGIES.map((t) => {
                      const on = !allTech && f.technology.includes(t.key);
                      return (
                        <button
                          key={t.key}
                          type="button"
                          aria-pressed={on}
                          onClick={() => set('technology', allTech ? [t.key] : on ? f.technology.filter((x) => x !== t.key) : [...f.technology, t.key])}
                          className={chip(on)}
                        >
                          {t.label}
                        </button>
                      );
                    })}
                    <button type="button" aria-pressed={allTech} onClick={() => set('technology', allTech ? [] : TECHNOLOGIES.map((t) => t.key))} className={chip(allTech)}>
                      Any
                    </button>
                  </div>
                </Field>
                <div className="grid gap-x-[18px] gap-y-4 sm:grid-cols-3">
                  <Input label="Min CGPA" type="number" step="0.01" min={0} max={4} value={f.minCgpa} onChange={(e) => set('minCgpa', e.target.value)} placeholder="e.g. 2.75" />
                  <RangeField
                    label="Passing year"
                    from={{ min: 1990, max: 2035, placeholder: 'From', value: f.passingYearFrom, onChange: (e) => set('passingYearFrom', e.target.value) }}
                    to={{ min: 1990, max: 2035, placeholder: 'To', value: f.passingYearTo, onChange: (e) => set('passingYearTo', e.target.value) }}
                  />
                  <Select
                    label="Experience"
                    value={f.experience}
                    onChange={(e) => set('experience', e.target.value as Experience)}
                    options={EXPERIENCE_LEVELS.map((e) => ({ value: e.key, label: e.label }))}
                  />
                </div>
                <div className="grid gap-x-[18px] gap-y-4 sm:grid-cols-2">
                  <Input label="Age limit (max)" type="number" min={16} max={65} value={f.ageMax} onChange={(e) => set('ageMax', e.target.value)} placeholder="e.g. 30" />
                  <Select
                    label="Fresher allowed?"
                    value={f.fresherAllowed ? 'yes' : 'no'}
                    onChange={(e) => set('fresherAllowed', e.target.value === 'yes')}
                    options={[
                      { value: 'yes', label: 'Yes' },
                      { value: 'no', label: 'No' },
                    ]}
                  />
                </div>

                <Field label="Job description" required>
                  <div className="overflow-hidden rounded-xl border border-line transition-shadow focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
                    <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 bg-page px-4 py-2">
                      <p role="status" className="text-xs text-ink-muted">
                        {aiNote || 'নিজে লেখো, অথবা AI দিয়ে draft বানিয়ে edit করো।'}
                      </p>
                      <button
                        type="button"
                        onClick={generate}
                        disabled={aiBusy}
                        className="inline-flex h-[30px] cursor-pointer items-center gap-2 rounded-lg bg-brand-100 px-3.5 text-[13px] font-semibold text-brand-700 transition-colors hover:bg-brand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:opacity-50"
                      >
                        <Sparkles className="h-3.5 w-3.5" aria-hidden /> {aiBusy ? 'Writing…' : 'Generate with AI'}
                      </button>
                    </div>
                    <DescriptionPart label="Summary" hint="Job list-এ এই text দেখাবে" rows={2} maxLength={1000} value={f.summary} onChange={(e) => set('summary', e.target.value)} />
                    <DescriptionPart label="Responsibilities" hint="প্রতি line-এ একটা" rows={4} value={f.responsibilities} onChange={(e) => set('responsibilities', e.target.value)} />
                    <DescriptionPart label="Requirements" hint="প্রতি line-এ একটা" rows={3} value={f.requirements} onChange={(e) => set('requirements', e.target.value)} />
                  </div>
                </Field>
                <Input label="Skills (tags)" value={f.skills} onChange={(e) => set('skills', e.target.value)} placeholder="AutoCAD, Estimating, BOQ, Surveying" hint="Comma দিয়ে আলাদা করো।" />
                <Input label="Benefits" value={f.benefits} onChange={(e) => set('benefits', e.target.value)} placeholder="Lunch, Overtime, 2 Festival Bonus" hint="Comma দিয়ে আলাদা করো।" />
              </Section>
            </>
          )}

          {screen === 1 && (
            <Section n={3} title="Screening Questions">
              <p className="-mt-2 text-sm text-ink-muted">
                Apply করার সময় candidate এই প্রশ্নগুলোর উত্তর দেবে (সর্বোচ্চ ৫টা)। প্রশ্ন না দিলে শুধু profile আর CV যাবে।
              </p>
              {f.questions.length > 0 && (
                <ol className="flex flex-col gap-4">
                  {f.questions.map((q, i) => (
                    <li key={q.key} className="rounded-xl border border-line p-4">
                      <div className="flex items-start gap-3">
                        <span className="mt-3.5 text-sm font-bold text-ink-muted">{i + 1}.</span>
                        <div className="flex min-w-0 flex-1 flex-col gap-3">
                          <Input aria-label={`Question ${i + 1}`} value={q.question} onChange={(e) => setQ(q.key, { question: e.target.value })} placeholder="যেমন: AutoCAD-এ কাজ করতে পারো?" maxLength={200} />
                          <div className="grid gap-3 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-center">
                            <Select aria-label="Answer type" value={q.type} onChange={(e) => setQ(q.key, { type: e.target.value as QType })} options={Q_TYPES} />
                            <Checkbox label="Required" checked={q.required} onChange={(e) => setQ(q.key, { required: e.target.checked })} />
                          </div>
                          {q.type === 'choice' && (
                            <Input aria-label="Options" value={q.options} onChange={(e) => setQ(q.key, { options: e.target.value })} placeholder="Option 1, Option 2, Option 3" hint="Comma দিয়ে আলাদা করো।" />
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
              )}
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
            </Section>
          )}

          {screen === 2 && (
            <Section n={4} title="Boost & Publish">
              <p className="-mt-2 text-sm text-ink-muted">Boost optional। Payment পরে (admin approve করার পর), এখন শুধু request যাবে।</p>
              <div>
                <BoostOptions value={f.boost} onChange={(v) => set('boost', v)} />
              </div>
            </Section>
          )}

          {(issues.length > 0 || error) && (
            <ul role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
              {[...issues, ...(error ? [error] : [])].map((m) => (
                <li key={m}>• {m}</li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button variant="outline" icon={ArrowLeft} onClick={back} disabled={busy}>
              Back
            </Button>
            {screen < 2 ? (
              <Button iconRight={ArrowRight} onClick={next} disabled={busy} className="!px-8">
                {NEXT_LABEL[screen]}
              </Button>
            ) : (
              <Button onClick={() => submit(true)} disabled={busy} className="!px-8">
                {busy ? 'Saving…' : live ? 'Save & resubmit' : 'Publish job'}
              </Button>
            )}
          </div>
        </div>

        <aside className="flex flex-col gap-5">
          <Card>
            <h2 className="mb-2.5 text-base font-bold leading-6 text-ink">Live preview</h2>
            <LivePreview f={f} company={company} />
          </Card>
          {screen < 2 && (
            <Card>
              <h2 className="text-base font-bold leading-6 text-ink">Boost your job</h2>
              <p className="mb-3.5 text-[13px] leading-5 text-ink-muted">বেশি candidate পেতে boost যোগ করো</p>
              <BoostOptions value={f.boost} onChange={(v) => set('boost', v)} />
            </Card>
          )}
          <Card tone="mint" className="border border-brand-200">
            <h2 className="flex items-center gap-1.5 text-[15px] font-bold leading-6 text-ink">
              <ShieldCheck className="h-4 w-4" aria-hidden /> Review policy
            </h2>
            <p className="mt-0.5 text-[13px] leading-[22px] text-ink-soft">
              শুধু diploma / polytechnic relevant job approve হয়, B.Sc-only job হয় না। সাধারণত ২৪ ঘণ্টার মধ্যে publish হয়।
            </p>
          </Card>
        </aside>
      </div>

      <Modal
        open={preview}
        onClose={() => setPreview(false)}
        title={f.title || 'Job title'}
        description={`${company.name} · ${f.area || formPlace(f)}`}
        size="lg"
        footer={<Button onClick={() => setPreview(false)}>ঠিক আছে</Button>}
      >
        <PreviewBody f={f} />
      </Modal>
    </div>
  );
}
