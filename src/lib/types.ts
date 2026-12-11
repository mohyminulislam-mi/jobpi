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
// draft = employer still writing; flagged = broke the diploma-only rule; rejected = an admin said no. None is public.
export type JobStatus = 'draft' | 'pending' | 'flagged' | 'active' | 'paused' | 'closed' | 'rejected';

export interface ScreeningQuestion {
  id: ID;
  question: string;
  /** choice: one of `options`; date: answer is YYYY-MM-DD. */
  type: 'yesno' | 'text' | 'number' | 'choice' | 'date';
  options?: string[];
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
  /** Number of applications. */
  applicants: number;
  postedAt: ISODate;
  screeningQuestions: ScreeningQuestion[];
  status: JobStatus;
  /** Boosts the employer asked for at publish; tags once paid (Step 24). */
  boostRequest?: { featured: boolean; urgent: boolean; smsBlast: boolean; total: number; paid: boolean } | null;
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

/** confirmed = company sent a joining letter; completed = certificate given. */
export type InternshipApplicationStage = 'applied' | 'viewed' | 'confirmed' | 'completed' | 'rejected';

/** A student's request for an industrial attachment seat (Internship page, My Applications). */
export interface InternshipApplication {
  id: ID;
  internshipId: ID;
  userId: ID;
  /** Letter from the polytechnic. */
  letter: { url: string; name: string } | null;
  note: string;
  stage: InternshipApplicationStage;
  history: { stage: InternshipApplicationStage; at: ISODate }[];
  createdAt: ISODate;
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
  /** 0 = not given yet (still studying). */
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
  /** Original file name of the uploaded CV. */
  cvName?: string;
  preferences: { salaryMin: number; salaryMax: number; divisions: Division[] };
  /** 0–100, recomputed on save. */
  completeness: number;
}

/** Setup Profile steps, in order. Also the `?step=` values of /onboarding. */
export type ProfileStep = 'basic' | 'diploma' | 'experience' | 'skills' | 'preferences';

/** jobfy-server `GET /api/me/profile`: the logged-in student's own data. */
export interface MyProfileState {
  account: Pick<User, 'name' | 'nameBn' | 'email' | 'phone' | 'phoneVerified' | 'avatar' | 'gender' | 'division'> & {
    /** YYYY-MM-DD */
    dob: string | null;
  };
  /** Null until the Diploma Details step is saved. */
  profile: CandidateProfile | null;
  completeness: number;
  /** Which steps have their required part filled in. */
  steps: Record<ProfileStep, boolean>;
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
  /** auto = built from the profile; profile = the CV on the profile; upload = one just for this job. */
  cv: { kind: 'auto' | 'profile' | 'upload'; url: string | null; name: string };
  /** Optional extra file (attachment certificate…). */
  document: { url: string; name: string } | null;
  /** Profile ↔ job match % when applying. */
  matchScore: number;
  stage: ApplicationStage;
  interviewAt?: ISODate;
  history: { stage: ApplicationStage; at: ISODate }[];
  createdAt: ISODate;
}

/** Bookmark on a job or govt circular (Find Jobs, My Applications "Saved" tab). */
export interface SavedItem {
  userId: ID;
  targetType: 'job' | 'circular' | 'internship';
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

export type ConversationKind = 'recruiter' | 'direct' | 'group';

/** recruiter = company HR ↔ candidate about one application; direct = two students; group = community. */
export interface Conversation {
  id: ID;
  kind: ConversationKind;
  participantIds: ID[];
  title: string;
  jobId: ID | null;
  applicationId: ID | null;
  companyId: ID | null;
  updatedAt: ISODate;
}

export type InviteStatus = 'pending' | 'accepted' | 'reschedule';

export interface Message {
  id: ID;
  conversationId: ID;
  senderId: ID;
  /** system = an automatic line (invite accepted …). */
  kind: 'text' | 'file' | 'interviewInvite' | 'system';
  text: string;
  file: { name: string; url: string; size: number; mime: string } | null;
  invite: { at: ISODate; place: string; note: string; status: InviteStatus } | null;
  jobId: ID | null;
  readBy: ID[];
  createdAt: ISODate;
}

/* --------------------------------------------------------- Notifications */

export type NotificationCategory = 'jobs' | 'govt' | 'applications' | 'social' | 'ai';

export interface Notification {
  id: ID;
  category: NotificationCategory;
  title: string;
  body: string;
  /** Icon hint: check, eye, calendar, x, briefcase, bank, clock, heart, sparkles, users, file. */
  icon: string;
  read: boolean;
  action: { label: string; href: string } | null;
  createdAt: ISODate;
}

export type AlertChannel = 'inapp' | 'sms' | 'whatsapp' | 'email';

export interface NotificationSettings {
  jobs: boolean;
  govt: boolean;
  deadline: boolean;
  applications: boolean;
  social: boolean;
  channels: AlertChannel[];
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
