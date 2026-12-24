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
  | 'power' | 'rac' | 'automobile' | 'chemical' | 'textile' | 'architecture';

/** What a blog article can be about. */
export type ArticleTechnology = Technology;

export type Division =
  | 'dhaka' | 'chattogram' | 'rajshahi' | 'khulna' | 'sylhet'
  | 'barishal' | 'rangpur' | 'mymensingh';

export type Experience = 'fresher' | '1-2' | '3-5' | '5+';

/* ---------------------------------------------------------------- Jobs */

export type JobKind = 'private' | 'govt' | 'internship' | 'ngo';
export type EmploymentType = 'full-time' | 'part-time' | 'contract' | 'shift' | 'internship';
export type JobShift = 'day' | 'night' | 'rotating';
export type JobWorkplace = 'site' | 'office' | 'factory';
export type JobFacility = 'housing' | 'food' | 'transport' | 'overtime';
export type JobPoster = 'company' | 'agency';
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
  /** Work details; '' / missing = the employer did not say. */
  shift?: JobShift | '';
  workplace?: JobWorkplace | '';
  facilities?: JobFacility[];
  postedBy?: JobPoster;
  /** Seed record: no structured data, not indexed. */
  isDemo?: boolean;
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

/** Saved search ("Save this search as alert"). */
export interface SearchAlert {
  id: ID;
  label: string;
  href: string;
  createdAt: ISODate;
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
  isDemo?: boolean;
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

/** "What employees say" (Company Profile, design 21). Author name is "Mahfuz I.". */
export interface CompanyReview {
  id: ID;
  rating: number;
  text: string;
  createdAt: ISODate;
  author: FeedPerson;
  mine: boolean;
}

/** jobfy-server `GET /api/companies/slug/:slug/page` (design 21). */
export interface CompanyPage {
  company: Omit<Company, 'documents' | 'planExpiresAt'>;
  jobs: Job[];
  internships: Internship[];
  reviews: CompanyReview[];
  posts: { id: ID; type: string; content: string; createdAt: ISODate; reactions: number; comments: number }[];
  stats: { followers: number; offers: number; hiringFor: Technology[] };
  viewer: {
    loggedIn: boolean;
    role: Role | null;
    following: boolean;
    canFollow: boolean;
    /** The company's own HR account. */
    isStaff: boolean;
    /** Only after applying: HR replies in the application thread. */
    canMessage: boolean;
    canReview: boolean;
    myReview: { rating: number; text: string } | null;
  };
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
  /** Official notice this page was written from, and when an admin last compared them. */
  sourceUrl?: string;
  lastCheckedAt?: ISODate | null;
  isDemo?: boolean;
  stage: CircularStage;
  examDate?: ISODate;
  /** Bangla step-by-step apply guide. */
  applyGuide: string[];
  /** Admin (Step 22): Urgent badge, Home big card first, SEO description. */
  urgent?: boolean;
  featured?: boolean;
  metaDescription?: string;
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
  /** Settings → Privacy (site users). */
  privacy?: AccountPrivacy;
  status: 'active' | 'banned';
  /** Employers only: the company they post for. */
  companyId?: ID;
  createdAt: ISODate;
}

export interface AccountPrivacy {
  /** members = only logged-in jobpi users can open /u/:username. */
  profile: 'public' | 'members';
  /** Recruiters can find the student in candidate search. */
  searchable: boolean;
}

/** User without secrets — safe to send to the browser. */
export type PublicUser = Omit<User, 'passwordHash'> & {
  /** false = signed up with Google and has not chosen a password. Own account only. */
  hasPassword?: boolean;
};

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
  /** Admin rejected the roll / reg (Step 22); btebNote says why. Reset when the roll changes. */
  btebRejected?: boolean;
  btebNote?: string;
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
  languages?: string[];
  links: { facebook?: string; linkedin?: string };
  cvUrl: string | null;
  /** Original file name of the uploaded CV. */
  cvName?: string;
  /** A CV is uploaded (cvUrl itself only goes to the owner and employers). */
  hasCv?: boolean;
  preferences: { salaryMin: number; salaryMax: number; divisions: Division[] };
  /** 0–100, recomputed on save. */
  completeness: number;
}

/** Setup Profile steps, in order. Also the `?step=` values of /onboarding. */
export type ProfileStep = 'basic' | 'diploma' | 'experience' | 'skills' | 'preferences';
/** PUT /api/me/profile steps: the wizard's, plus Edit Profile's education and certificates. */
export type ProfileSaveStep = ProfileStep | 'education' | 'certificates';

/** jobfy-server `GET /api/me/profile`: the logged-in student's own data. */
export interface MyProfileState {
  account: Pick<User, 'name' | 'nameBn' | 'email' | 'phone' | 'phoneVerified' | 'avatar' | 'gender' | 'division'> & {
    /** YYYY-MM-DD */
    dob: string | null;
    username: string | null;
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

// Shapes of jobfy-server /api/feed and /api/me/posts (Step 18, feedController.js).

export type PostType = 'text' | 'photo' | 'jobTip' | 'question' | 'poll' | 'jobShare';
/** Exam Prep / Site Life tabs. Job Tips = type jobTip, Exam Q&A = type question. */
export type PostTopic = 'general' | 'exam' | 'site';
export type ReportReason = 'spam' | 'fakeJob' | 'harassment';

/** Feed tabs and left-nav entries (`/feed?view=`). */
export type FeedView = 'all' | 'network' | 'tech' | 'exam' | 'tips' | 'site' | 'poly' | 'qa' | 'saved' | 'mine';

/** Post author / commenter card. */
export interface FeedPerson {
  id: ID;
  username: string | null;
  name: string;
  avatar: string | null;
  role: Role;
  /** "Diploma in Civil · LGED, Rajshahi", "7th Sem · Computer · Rajshahi Polytechnic", "HR · ABC Builders". */
  subtitle: string;
  /** Current job title, e.g. "Sub-Assistant Engineer" ('' if none). */
  badge: string;
  /** BTEB verified. */
  verified: boolean;
}

export interface FeedCompany {
  id: ID;
  slug: string;
  name: string;
  initials: string;
  color: Swatch;
  verified: boolean;
}

export interface PostAttachment {
  kind: 'image' | 'pdf';
  name: string;
  /** '' for seed placeholders: drawn as a pattern tile without a link. */
  url: string;
  size: number;
  width: number;
  height: number;
}

export interface PostPoll {
  options: { label: string; votes: number }[];
  endsAt: ISODate;
  closed: boolean;
  /** Option index the viewer voted for. */
  myVote: number | null;
}

/** The job card inside a job-share post. */
export interface PostJob {
  id: ID;
  slug: string;
  title: string;
  division: Division;
  area: string;
  salaryMin: number | null;
  salaryMax: number | null;
  negotiable: boolean;
  deadline: ISODate | null;
  /** False when paused, closed or past the deadline. */
  open: boolean;
  company: FeedCompany | null;
}

export interface FeedPost {
  id: ID;
  type: PostType;
  topic: PostTopic;
  content: string;
  hashtags: string[];
  attachments: PostAttachment[];
  poll: PostPoll | null;
  job: PostJob | null;
  author: FeedPerson;
  /** Employer posts show as the company. */
  company: FeedCompany | null;
  reactions: number;
  comments: number;
  shares: number;
  createdAt: ISODate;
  viewer: { reacted: boolean; saved: boolean; mine: boolean };
}

export interface FeedPage {
  items: FeedPost[];
  /** Pass as `before` for the next page; null at the end. */
  nextCursor: ISODate | null;
  view: FeedView;
  /** The viewer's technology / institute (technology and My Polytechnic tabs). */
  context: { technology: Technology | null; institute: string | null };
}

export interface PostComment {
  id: ID;
  text: string;
  createdAt: ISODate;
  author: FeedPerson;
  canDelete: boolean;
}

export interface TrendingTag {
  tag: string;
  posts: number;
}

/** "Add to your feed" row: a person or a company. */
export type FeedSuggestion =
  | ({ targetType: 'user' } & FeedPerson)
  | ({ targetType: 'company'; subtitle: string } & FeedCompany);

export interface FeedSidebarData {
  /** Student: followers, recruiterViews, applications. Employer: followers, activeJobs, applicants. */
  stats: Record<string, number>;
  following: number;
  suggestions: FeedSuggestion[];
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
  /** Uploaded creative (Cloudinary URL); null = text card. */
  image?: string | null;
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
  /** "Most popular" (dark card). */
  popular?: boolean;
}

/** jobfy-server `GET /api/site/pricing` (design 25). */
export interface PricingData {
  plans: Plan[];
  adRates: { label: string; size: string; price: number; unit: 'week' | 'SMS' }[];
  /** 0.2 = Yearly is 20% off. */
  yearlyDiscount: number;
}

/* -------------------------------------------------------------- Content */

export type BlogCategory = 'exam-prep' | 'career' | 'internship' | 'salary' | 'interview' | 'govt-job';

/** Button block after an article. */
export type BlogCta = 'none' | 'jobs' | 'circular' | 'internship' | 'job_alert';

/** Blog card (jobfy-server `GET /api/blog`, design 09). */
export interface BlogPost {
  id: ID;
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  tags: string[];
  /** Cloudinary cover, or null → gradient + category icon. */
  cover: string | null;
  /** Alt text of the cover; the title when the editor left it empty. */
  coverAlt: string;
  author: string;
  readMinutes: number;
  views: number;
  likes: number;
  comments: number;
  publishedAt: ISODate;
}

export interface BlogListPage {
  /** Big card on top: page 1 without filters only. */
  featured: BlogPost | null;
  posts: BlogPost[];
  pagination: { page: number; total: number; totalPages: number };
  popular: { slug: string; title: string; publishedAt: ISODate }[];
}

/** Blog Details (`GET /api/blog/:slug`, design 10). `content` is sanitised HTML; every h2 has an id. */
export interface BlogArticle {
  post: BlogPost & {
    content: string;
    seoTitle: string;
    seoDescription: string;
    faqs: { question: string; answer: string }[];
    /** Last "major content update", null when there was none. */
    updatedAt: ISODate | null;
    sources: { title: string; url: string }[];
    factCheckedAt: ISODate | null;
    reviewedBy: string;
    reviewerRole: string;
    technologies: ArticleTechnology[];
    ctaType: BlogCta;
    /** Empty = the article's own URL. */
    canonicalUrl: string;
    noindex: boolean;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
  };
  toc: { id: string; text: string }[];
  related: BlogPost[];
  /** Up to 3 live jobs for the article's technologies. */
  jobs: (Job & { company: Company })[];
  /** "PWD SAE (Civil) — 120 posts · View Circular" card. */
  circular: { id: ID; slug: string; title: string; org: string; posts: number | null; deadline: ISODate | null } | null;
  viewer: { loggedIn: boolean; liked: boolean; saved: boolean };
}

/** The article moved: its old slug answers with the new one. */
export interface BlogRedirect {
  redirectTo: string;
}

export type HomeSectionKey =
  | 'hero' | 'stats' | 'adH01' | 'departments' | 'govtCirculars'
  | 'latestJobs' | 'features' | 'employerCta';

export interface SiteSettings {
  homeSections: { key: HomeSectionKey; visible: boolean; order: number; config: Record<string, unknown> }[];
  branding: { siteName: string; primaryColor: string; logo: string | null; favicon: string | null };
  blockedKeywords: string[];
}

/* --------------------------------------------------------------- Ask AI */
// Shapes of jobfy-server /api/me/ai (Step 19, aiController.js).

/** Job / circular card inside an AI reply (design 05). */
export interface AiCard {
  type: 'job' | 'circular';
  id: ID;
  title: string;
  /** "Northern Power Co. · Rajshahi · 20k–26k" / "Power Dev. Board · Govt · 9 days left". */
  subtitle: string;
  initials: string;
  color: Swatch;
  /** Match % when the reply was written. */
  score: number | null;
  href: string;
}

export interface AiMessage {
  id: ID;
  role: 'user' | 'assistant';
  text: string;
  cards: AiCard[];
  /** Lime tip box. */
  tip: string;
  /** Built-in answer (no AI key on the server). */
  offline: boolean;
  createdAt: ISODate;
}

export interface AiChatSummary {
  id: ID;
  title: string;
  updatedAt: ISODate;
}

export interface AiChat extends AiChatSummary {
  messages: AiMessage[];
}

export interface AiUsage {
  used: number;
  limit: number;
  /** False when the server has no AI key (built-in answers). */
  live?: boolean;
}

/* ------------------------------------------------- Public profile, Settings */

/** jobfy-server `GET /api/people/:key/page`: everything /u/:username shows. */
export interface PersonPage {
  person: {
    id: ID;
    username: string | null;
    role: Role;
    name: string;
    nameBn: string;
    avatar: string | null;
    division: Division | null;
    companyId: ID | null;
    createdAt: ISODate | null;
    designation?: string;
  };
  /** Profile kept to logged-in members and the viewer is logged out. */
  locked: boolean;
  self?: boolean;
  profile?: CandidateProfile | null;
  company?: { id: ID; name: string; slug: string; initials: string; color: string; location: string; industry: string } | null;
  stats?: { followers: number; following: number; posts: number };
  recentPosts?: { id: ID; type: string; text: string; comments: number; reactions: number; createdAt: ISODate }[];
  viewer?: { loggedIn: boolean; following: boolean; canMessage: boolean; canFollow: boolean };
}

export interface AccountSession {
  id: string;
  /** "Chrome · Windows" */
  device: string;
  /** Masked: "103.4.x.x" */
  ip: string;
  lastSeenAt: ISODate;
  createdAt: ISODate;
  current: boolean;
}

/** jobfy-server `GET /api/me/account`. */
export interface AccountState {
  account: PublicUser & { privacy: AccountPrivacy };
  sessions: AccountSession[];
}
