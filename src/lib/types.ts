/**
 * Domain types for jobpi. Shape follows the design (README §2).
 * Dates are ISO strings so the same objects work in JSON API responses and,
 * later, Prisma rows mapped through the same db.ts functions.
 */

export type ID = string;
export type ISODate = string;

/** Colour keys for initials avatars. Same keys as `avatarColors` in components/ui/Avatar. */
export type Swatch =
  | 'green' | 'teal' | 'orange' | 'purple' | 'indigo' | 'blue'
  | 'navy' | 'pink' | 'red' | 'brown' | 'slate';

export type Technology =
  | 'civil' | 'electrical' | 'mechanical' | 'computer' | 'electronics'
  | 'power' | 'rac' | 'automobile' | 'chemical' | 'textile';

export type Division =
  | 'dhaka' | 'chattogram' | 'rajshahi' | 'khulna' | 'sylhet'
  | 'barishal' | 'rangpur' | 'mymensingh';

export type Experience = 'fresher' | '1-2' | '3-5' | '5+';

/* ---------------------------------------------------------------- Jobs */

export type JobKind = 'private' | 'govt' | 'internship' | 'ngo';
export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'shift' | 'internship';
export type JobTag = 'urgent' | 'fresher' | 'featured' | 'remote';
// flagged = broke the diploma-only rule; rejected = an admin said no. Neither is public.
export type JobStatus = 'pending' | 'flagged' | 'active' | 'paused' | 'closed' | 'rejected';

export interface ScreeningQuestion {
  id: ID;
  question: string;
  type: 'yesno' | 'text' | 'number';
  required: boolean;
}

export interface Job {
  id: ID;
  slug: string;
  title: string;
  companyId: ID;
  kind: JobKind;
  /** Empty array = "Any technology". */
  technology: Technology[];
  division: Division;
  area: string;
  employmentType: EmploymentType;
  /** Monthly BDT. null = not shown (e.g. "Negotiable" with no range). */
  salaryMin: number | null;
  salaryMax: number | null;
  negotiable: boolean;
  experience: Experience;
  minCgpa: number | null;
  passingYearFrom: number | null;
  passingYearTo: number | null;
  ageMax: number | null;
  vacancies: number;
  /** Short description shown on list cards. */
  summary: string;
  benefits: string[];
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  tags: JobTag[];
  deadline: ISODate;
  views: number;
  postedAt: ISODate;
  screeningQuestions: ScreeningQuestion[];
  status: JobStatus;
}

/* ----------------------------------------------------------- Companies */

export type CompanyStatus = 'pending' | 'verified' | 'suspended';
export type PlanId = 'free' | 'starter' | 'premium' | 'enterprise';

export interface CompanyDocument {
  kind: 'tradeLicense' | 'tin' | 'officePhoto' | 'other';
  name: string;
  url: string;
}

export interface Company {
  id: ID;
  slug: string;
  name: string;
  initials: string;
  color: Swatch;
  industry: string;
  division: Division;
  area: string;
  size: string;
  founded: number;
  website: string;
  about: string;
  photos: string[];
  rating: number;
  reviewCount: number;
  avgResponseDays: number;
  status: CompanyStatus;
  documents: CompanyDocument[];
  plan: PlanId;
  planExpiresAt: ISODate | null;
}

export interface CompanyReview {
  id: ID;
  companyId: ID;
  userId: ID;
  rating: number;
  text: string;
  createdAt: ISODate;
}

/* -------------------------------------------------------- Govt circular */

export type CircularStage = 'open' | 'admit' | 'exam' | 'result' | 'expired';

export interface GovtCircular {
  id: ID;
  slug: string;
  title: string;
  org: string;
  orgShort: string;
  color: Swatch;
  posts: number;
  grade: string;
  ageMax: number;
  technology: Technology[];
  salary: string;
  /** Application fee in BDT. */
  fee: number;
  applyStart: ISODate;
  deadline: ISODate;
  pdfUrl: string;
  applyUrl: string;
  stage: CircularStage;
  examDate?: ISODate;
  /** Bangla step-by-step apply guide. */
  applyGuide: string[];
}

/* ----------------------------------------------------------- Internship */

export type InternshipPerk = 'hostel' | 'transport' | 'lunch' | 'certificate' | 'remote' | 'siteTraining' | 'placement';

export interface Internship {
  id: ID;
  slug: string;
  title: string;
  companyId: ID;
  technology: Technology[];
  division: Division;
  area: string;
  durationMonths: number;
  /** Monthly BDT, null = unpaid. */
  stipend: number | null;
  seatsLeft: number;
  perks: InternshipPerk[];
  deadline: ISODate;
  postedAt: ISODate;
}

/* ---------------------------------------------------------------- Users */

/** student / employer: site users. admin / manager: dashboard staff. */
export type Role = 'student' | 'employer' | 'admin' | 'manager';
export type Gender = 'male' | 'female' | 'other';

export interface User {
  id: ID;
  username: string;
  role: Role;
  name: string;
  nameBn: string;
  phone: string;
  phoneVerified: boolean;
  email: string;
  passwordHash: string;
  avatar: string | null;
  dob: ISODate | null;
  gender: Gender | null;
  division: Division | null;
  twoFactor: boolean;
  status: 'active' | 'banned';
  /** Employers only: the company they post for. */
  companyId?: ID;
  createdAt: ISODate;
}

/** User without secrets — safe to send to the browser. */
export type PublicUser = Omit<User, 'passwordHash'>;

export interface ExperienceEntry {
  title: string;
  company: string;
  kind: 'job' | 'attachment' | 'internship';
  from: ISODate;
  to: ISODate | null;
  description: string;
}

export interface EducationEntry {
  level: 'diploma' | 'ssc' | 'hsc' | 'bsc';
  institute: string;
  subject: string;
  result: string;
  year: number;
}

export interface Certificate {
  name: string;
  issuer: string;
  year: number;
  url?: string;
}

export interface CandidateProfile {
  userId: ID;
  btebRoll: string;
  regNo: string;
  btebVerified: boolean;
  technology: Technology;
  institute: string;
  session: string;
  status: 'studying' | 'passed';
  semester?: number;
  passingYear: number;
  cgpa: number;
  bscOngoing: boolean;
  experience: ExperienceEntry[];
  skills: string[];
  certificates: Certificate[];
  education: EducationEntry[];
  headline: string;
  about: string;
  openToWork: boolean;
  links: { facebook?: string; linkedin?: string };
  cvUrl: string | null;
  preferences: { salaryMin: number; salaryMax: number; divisions: Division[] };
  /** 0–100, recomputed on save. */
  completeness: number;
}

/* ---------------------------------------------------------- Applications */

export type ApplicationStage = 'applied' | 'viewed' | 'shortlisted' | 'interview' | 'offer' | 'rejected';

export interface Application {
  id: ID;
  jobId: ID;
  userId: ID;
  answers: Record<ID, string>;
  expectedSalary: number | null;
  coverNote: string;
  cvUrl: string | null;
  stage: ApplicationStage;
  interviewAt?: ISODate;
  history: { stage: ApplicationStage; at: ISODate }[];
  createdAt: ISODate;
}

/** Bookmark on a job or govt circular (Find Jobs, My Applications "Saved" tab). */
export interface SavedItem {
  userId: ID;
  targetType: 'job' | 'circular';
  targetId: ID;
  createdAt: ISODate;
}

/* ----------------------------------------------------------------- Feed */

export type PostType = 'text' | 'photo' | 'jobTip' | 'question' | 'poll' | 'jobShare';

export interface Attachment {
  kind: 'image' | 'pdf';
  name: string;
  url: string;
  meta?: string;
}

export interface Poll {
  options: { label: string; votes: number }[];
  endsAt: ISODate;
}

export interface Post {
  id: ID;
  authorId: ID;
  type: PostType;
  content: string;
  hashtags: string[];
  attachments: Attachment[];
  poll?: Poll;
  jobId?: ID;
  reactions: number;
  comments: number;
  shares: number;
  createdAt: ISODate;
  status: 'visible' | 'hidden' | 'removed';
}

export interface Report {
  id: ID;
  postId: ID;
  reporterId: ID;
  reason: 'spam' | 'fakeJob' | 'harassment';
  /** 0–1 spam/abuse probability from the AI filter. */
  aiScore: number;
  createdAt: ISODate;
}

/* -------------------------------------------------------------- Messages */

export interface Conversation {
  id: ID;
  participantIds: ID[];
  /** "Regarding job" banner. */
  jobId?: ID;
  kind: 'recruiter' | 'direct' | 'group';
  title?: string;
  updatedAt: ISODate;
}

export interface Message {
  id: ID;
  conversationId: ID;
  senderId: ID;
  kind: 'text' | 'file' | 'interviewInvite';
  text: string;
  file?: Attachment;
  invite?: { at: ISODate; place: string; status: 'pending' | 'accepted' | 'reschedule' };
  jobId?: ID;
  readBy: ID[];
  createdAt: ISODate;
}

/* --------------------------------------------------------- Notifications */

export type NotificationCategory = 'jobs' | 'govt' | 'applications' | 'social' | 'ai';

export interface Notification {
  id: ID;
  userId: ID;
  category: NotificationCategory;
  title: string;
  body?: string;
  read: boolean;
  action?: { label: string; href: string };
  createdAt: ISODate;
}

/* ------------------------------------------------------ Monetization */

export interface Ad {
  id: ID;
  slotId: string;
  advertiser: string;
  advertiserInitials: string;
  title: string;
  subtitle: string;
  cta: string;
  url: string;
  startsAt: ISODate;
  endsAt: ISODate;
  targeting: { technology: Technology[]; divisions: Division[] };
  views: number;
  clicks: number;
}

export interface Plan {
  id: PlanId;
  name: string;
  tagline: string;
  /** Monthly BDT. null = custom ("Contact sales"). Yearly = 20% off. */
  price: number | null;
  /** null = unlimited. */
  limits: { activeJobs: number | null; listingDays: number | null; featuredJobs: number | null; smsBlasts: number | null };
  features: string[];
}

/* -------------------------------------------------------------- Content */

export interface BlogPost {
  id: ID;
  slug: string;
  title: string;
  excerpt: string;
  cover: string | null;
  body: string;
  category: 'exam-prep' | 'career' | 'internship' | 'salary' | 'interview' | 'govt-job';
  tags: string[];
  author: string;
  readMinutes: number;
  views: number;
  publishedAt: ISODate;
}

export type HomeSectionKey =
  | 'hero' | 'stats' | 'adH01' | 'departments' | 'govtCirculars'
  | 'latestJobs' | 'features' | 'employerCta';

export interface SiteSettings {
  homeSections: { key: HomeSectionKey; visible: boolean; order: number; config: Record<string, unknown> }[];
  branding: { siteName: string; primaryColor: string; logo: string | null; favicon: string | null };
  blockedKeywords: string[];
}
