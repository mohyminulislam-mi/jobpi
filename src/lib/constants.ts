import {
  Building2,
  Car,
  Cog,
  Cpu,
  FlaskConical,
  Radio,
  Ruler,
  Shirt,
  Snowflake,
  Zap,
  PlugZap,
  type LucideIcon,
} from 'lucide-react';
import type {
  ApplicationStage,
  ArticleTechnology,
  CircularStage,
  Division,
  EmploymentType,
  Experience,
  InternshipPerk,
  JobFacility,
  JobKind,
  JobPoster,
  JobShift,
  JobWorkplace,
  Technology,
} from './types';

/* ----------------------------------------------------------- Technology */

export interface TechnologyMeta {
  key: Technology;
  label: string;
  labelBn: string;
  icon: LucideIcon;
  /** Soft icon tile on white cards (Home "Browse by Department"). */
  tile: string;
}

/** Order = order on Home "Browse by Department" (design 01). */
export const TECHNOLOGIES: TechnologyMeta[] = [
  { key: 'civil', label: 'Civil', labelBn: 'সিভিল', icon: Ruler, tile: 'bg-brand-600/10 text-brand-600' },
  { key: 'electrical', label: 'Electrical', labelBn: 'ইলেকট্রিক্যাল', icon: Zap, tile: 'bg-amber-500/10 text-amber-500' },
  { key: 'mechanical', label: 'Mechanical', labelBn: 'মেকানিক্যাল', icon: Cog, tile: 'bg-teal-600/10 text-teal-600' },
  { key: 'computer', label: 'Computer', labelBn: 'কম্পিউটার', icon: Cpu, tile: 'bg-indigo-500/10 text-indigo-500' },
  { key: 'electronics', label: 'Electronics', labelBn: 'ইলেকট্রনিক্স', icon: Radio, tile: 'bg-pink-500/10 text-pink-500' },
  { key: 'power', label: 'Power', labelBn: 'পাওয়ার', icon: PlugZap, tile: 'bg-red-500/10 text-red-500' },
  { key: 'rac', label: 'RAC', labelBn: 'আরএসি', icon: Snowflake, tile: 'bg-sky-500/10 text-sky-500' },
  { key: 'automobile', label: 'Automobile', labelBn: 'অটোমোবাইল', icon: Car, tile: 'bg-violet-500/10 text-violet-500' },
  { key: 'chemical', label: 'Chemical', labelBn: 'কেমিক্যাল', icon: FlaskConical, tile: 'bg-teal-500/10 text-teal-500' },
  { key: 'textile', label: 'Textile', labelBn: 'টেক্সটাইল', icon: Shirt, tile: 'bg-orange-500/10 text-orange-500' },
  { key: 'architecture', label: 'Architecture', labelBn: 'আর্কিটেকচার', icon: Building2, tile: 'bg-stone-100 text-stone-600' },
];

/** Technologies an article can be about. */
export const ARTICLE_TECHNOLOGIES: { key: ArticleTechnology; label: string }[] = TECHNOLOGIES.map(({ key, label }) => ({ key, label }));

/* ---------------------------------------------------- Job work details */

export const JOB_WORKPLACES: { key: JobWorkplace; label: string }[] = [
  { key: 'site', label: 'Site' },
  { key: 'office', label: 'Office' },
  { key: 'factory', label: 'Factory' },
];
export const JOB_SHIFTS: { key: JobShift; label: string }[] = [
  { key: 'day', label: 'Day shift' },
  { key: 'night', label: 'Night shift' },
  { key: 'rotating', label: 'Rotating shift' },
];
export const JOB_FACILITIES: { key: JobFacility; label: string }[] = [
  { key: 'housing', label: 'থাকা' },
  { key: 'food', label: 'খাওয়া' },
  { key: 'transport', label: 'যাতায়াত' },
  { key: 'overtime', label: 'Overtime' },
];

/** Tags on job cards and the job page: "Site", "Day shift", "থাকা", "Agency". */
export function workTags(j: { workplace?: JobWorkplace | ''; shift?: JobShift | ''; facilities?: JobFacility[]; postedBy?: JobPoster }): string[] {
  const label = <K extends string>(list: { key: K; label: string }[], key: K | '' | undefined) => list.find((x) => x.key === key)?.label;
  return [
    label(JOB_WORKPLACES, j.workplace),
    label(JOB_SHIFTS, j.shift),
    ...(j.facilities ?? []).map((f) => label(JOB_FACILITIES, f)),
    j.postedBy === 'agency' ? 'Agency' : undefined,
  ].filter((x): x is string => !!x);
}

export const TECHNOLOGY_BY_KEY = Object.fromEntries(TECHNOLOGIES.map((t) => [t.key, t])) as Record<
  Technology,
  TechnologyMeta
>;

/** "civil" → "Civil"; empty list or every technology → "Any". */
export function technologyLabel(tech: Technology | Technology[]): string {
  const list = Array.isArray(tech) ? tech : [tech];
  if (list.length === 0 || list.length === TECHNOLOGIES.length) return 'Any';
  return list.map((t) => TECHNOLOGY_BY_KEY[t].label).join(', ');
}

/* ------------------------------------------------------------- Division */

export const DIVISIONS: { key: Division; label: string; labelBn: string }[] = [
  { key: 'dhaka', label: 'Dhaka', labelBn: 'ঢাকা' },
  { key: 'chattogram', label: 'Chattogram', labelBn: 'চট্টগ্রাম' },
  { key: 'rajshahi', label: 'Rajshahi', labelBn: 'রাজশাহী' },
  { key: 'khulna', label: 'Khulna', labelBn: 'খুলনা' },
  { key: 'sylhet', label: 'Sylhet', labelBn: 'সিলেট' },
  { key: 'barishal', label: 'Barishal', labelBn: 'বরিশাল' },
  { key: 'rangpur', label: 'Rangpur', labelBn: 'রংপুর' },
  { key: 'mymensingh', label: 'Mymensingh', labelBn: 'ময়মনসিংহ' },
];

export const DIVISION_LABEL = Object.fromEntries(DIVISIONS.map((d) => [d.key, d.label])) as Record<Division, string>;

/* ---------------------------------------------------------- Polytechnic */

/** Government polytechnic institutes (BTEB). Used by profile forms and admin filters. */
export const POLYTECHNICS: { name: string; division: Division }[] = [
  { name: 'Dhaka Polytechnic Institute', division: 'dhaka' },
  { name: 'Dhaka Mohila Polytechnic Institute', division: 'dhaka' },
  { name: 'Graphic Arts Institute', division: 'dhaka' },
  { name: 'Narsingdi Polytechnic Institute', division: 'dhaka' },
  { name: 'Tangail Polytechnic Institute', division: 'dhaka' },
  { name: 'Faridpur Polytechnic Institute', division: 'dhaka' },
  { name: 'Gazipur Polytechnic Institute', division: 'dhaka' },
  { name: 'Chattogram Polytechnic Institute', division: 'chattogram' },
  { name: 'Chattogram Mohila Polytechnic Institute', division: 'chattogram' },
  { name: 'Cumilla Polytechnic Institute', division: 'chattogram' },
  { name: 'Feni Polytechnic Institute', division: 'chattogram' },
  { name: 'Bangladesh Sweden Polytechnic Institute', division: 'chattogram' },
  { name: 'Rajshahi Polytechnic Institute', division: 'rajshahi' },
  { name: 'Bogura Polytechnic Institute', division: 'rajshahi' },
  { name: 'Pabna Polytechnic Institute', division: 'rajshahi' },
  { name: 'Sirajganj Polytechnic Institute', division: 'rajshahi' },
  { name: 'Khulna Polytechnic Institute', division: 'khulna' },
  { name: 'Jashore Polytechnic Institute', division: 'khulna' },
  { name: 'Kushtia Polytechnic Institute', division: 'khulna' },
  { name: 'Sylhet Polytechnic Institute', division: 'sylhet' },
  { name: 'Moulvibazar Polytechnic Institute', division: 'sylhet' },
  { name: 'Barishal Polytechnic Institute', division: 'barishal' },
  { name: 'Patuakhali Polytechnic Institute', division: 'barishal' },
  { name: 'Rangpur Polytechnic Institute', division: 'rangpur' },
  { name: 'Dinajpur Polytechnic Institute', division: 'rangpur' },
  { name: 'Mymensingh Polytechnic Institute', division: 'mymensingh' },
];

/** Avatar text for an org short name: "BPDB" → "BP" (4+ letters don't fit the tile), "PWD" stays. */
export const avatarInitials = (short: string) => (short.length > 3 ? short.slice(0, 2) : short);

/* ---------------------------------------------------------------- Enums */

export const JOB_KINDS: { key: JobKind; label: string }[] = [
  { key: 'private', label: 'Private Job' },
  { key: 'govt', label: 'Govt Circular' },
  { key: 'internship', label: 'Industrial Attachment' },
  { key: 'ngo', label: 'NGO / Autonomous' },
];

export const EXPERIENCE_LEVELS: { key: Experience; label: string }[] = [
  { key: 'fresher', label: 'Fresher' },
  { key: '1-2', label: '1–2 yr' },
  { key: '3-5', label: '3–5 yr' },
  { key: '5+', label: '5+' },
];

export const EMPLOYMENT_TYPE_LABEL: Record<EmploymentType, string> = {
  'full-time': 'Full time',
  'part-time': 'Part time',
  contract: 'Contract',
  shift: 'Shift',
  internship: 'Internship',
};

export const INTERNSHIP_PERK_LABEL: Record<InternshipPerk, string> = {
  hostel: 'Hostel',
  transport: 'Transport',
  lunch: 'Lunch',
  certificate: 'Certificate',
  remote: 'Remote option',
  siteTraining: 'Site training',
  placement: 'Placement',
};

export const CIRCULAR_STAGES: { key: CircularStage; label: string }[] = [
  { key: 'open', label: 'Open' },
  { key: 'admit', label: 'Admit Card' },
  { key: 'exam', label: 'Exam Date' },
  { key: 'result', label: 'Result' },
  { key: 'expired', label: 'Expired' },
];

/** Tracker order on My Applications (design 14). `rejected` replaces the step it stopped at. */
export const APPLICATION_STEPS: { key: ApplicationStage; label: string }[] = [
  { key: 'applied', label: 'Applied' },
  { key: 'viewed', label: 'Viewed' },
  { key: 'shortlisted', label: 'Shortlisted' },
  { key: 'interview', label: 'Interview' },
  { key: 'offer', label: 'Offer' },
];
