import 'server-only';
import { randomUUID } from 'crypto';
import { cache } from 'react';
import * as seed from '@/data';
import { matchProfile, type MatchResult } from './match';
import { getSessionToken } from './auth';
import { api, apiOrNull } from './server';
import type {
  Ad,
  Application,
  ApplicationStage,
  BlogPost,
  CandidateProfile,
  CircularStage,
  Company,
  CompanyReview,
  CompanyStatus,
  Conversation,
  Division,
  Experience,
  ExperienceEntry,
  GovtCircular,
  ID,
  ISODate,
  Internship,
  InternshipApplication,
  InternshipPerk,
  Job,
  JobKind,
  JobStatus,
  Message,
  MyProfileState,
  Notification,
  NotificationCategory,
  NotificationSettings,
  Plan,
  PlanId,
  Post,
  PublicUser,
  Report,
  Role,
  SiteSettings,
  Technology,
  User,
} from './types';

/**
 * Data access for pages and API routes. Every helper is async and keeps its
 * signature while its inside moves to jobfy-server (README 2.2).
 *
 * From jobfy-server (MongoDB): companies, jobs, govt circulars, internships,
 * site settings and stats (Step 8), candidate profiles (Step 11), applications
 * (Step 12), saved jobs / circulars (Step 13).
 * Still in-memory mock from src/data (resets on restart): everything else,
 * until its step moves it. Mock records point at server records by the same
 * seed ids (j-1, c-abc...).
 */

interface Store {
  companyReviews: CompanyReview[];
  posts: Post[];
  reports: Report[];
  ads: Ad[];
  plans: Plan[];
  blogPosts: BlogPost[];
}

function createStore(): Store {
  // Deep copy so seed modules stay pristine.
  return structuredClone({
    companyReviews: seed.companyReviews,
    posts: seed.posts,
    reports: seed.reports,
    ads: seed.ads,
    plans: seed.plans,
    blogPosts: seed.blogPosts,
  });
}

// Survive Next.js dev hot reloads of route modules.
const g = globalThis as unknown as { __jobpiDb?: Store };
const store: Store = (g.__jobpiDb ??= createStore());

/** Reset to seed data (tests, admin "reset demo"). */
export async function resetDb(): Promise<void> {
  Object.assign(store, createStore());
}

/* ------------------------------------------------------------- helpers */

const now = () => new Date().toISOString();
const newId = (prefix: string) => `${prefix}-${randomUUID().slice(0, 8)}`;
const norm = (s: string) => s.trim().toLowerCase();

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

function paginate<T>(list: T[], page = 1, pageSize = 20): Page<T> {
  const pageCount = Math.max(1, Math.ceil(list.length / pageSize));
  const p = Math.min(Math.max(1, page), pageCount);
  return { items: list.slice((p - 1) * pageSize, p * pageSize), total: list.length, page: p, pageSize, pageCount };
}

function update<T extends { id: ID }>(list: T[], id: ID, patch: Partial<T>): T | null {
  const i = list.findIndex((x) => x.id === id);
  if (i === -1) return null;
  list[i] = { ...list[i], ...patch, id };
  return list[i];
}

const byNewest = <T extends { createdAt?: string; postedAt?: string }>(a: T, b: T) =>
  (b.createdAt ?? b.postedAt ?? '').localeCompare(a.createdAt ?? a.postedAt ?? '');

/* --------------------------------------------------------------- Users */

/** jobfy-server `/api/people/:key` card. No contact details for other people. */
interface Person {
  id: ID;
  username: string | null;
  role: PublicUser['role'];
  name: string;
  nameBn: string;
  avatar: string | null;
  division: PublicUser['division'];
  companyId: ID | null;
  createdAt: ISODate;
}

/** Person → PublicUser. Email, phone and dob stay blank: only the user themselves sees them (session.ts). */
const personToUser = (p: Person): PublicUser => ({
  ...p,
  username: p.username ?? '',
  companyId: p.companyId ?? undefined,
  email: '',
  phone: '',
  phoneVerified: false,
  dob: null,
  gender: null,
  twoFactor: false,
  status: 'active',
});

/**
 * A site user's public card (feed author, chat participant, public profile),
 * by id or username. Null for unknown, suspended or staff accounts.
 * Accounts and login live in jobfy-server since Step 9; the logged-in user
 * comes from session.ts.
 */
export const getUserById = cache(async (key: string): Promise<PublicUser | null> => {
  const person = await apiOrNull<Person>(`/people/${encodeURIComponent(key)}`);
  return person && personToUser(person);
});


/* ------------------------------------------------------------ Profiles */

/**
 * A student's public diploma profile (no BTEB roll / registration no.), by
 * id or username. Null for non-students and before onboarding. Lives in
 * jobfy-server since Step 11; the viewer's own full profile comes from
 * getMyProfile().
 */
export const getProfile = cache(async (key: string): Promise<CandidateProfile | null> =>
  apiOrNull<CandidateProfile | null>(`/people/${encodeURIComponent(key)}/profile`),
);

/** The logged-in student's profile state. Cached per request. */
export const getMyProfile = cache(async (token: string): Promise<MyProfileState> =>
  api<MyProfileState>('/me/profile', { token }),
);

/* ----------------------------------------------------------- Companies */

export async function listCompanies(filter: { status?: CompanyStatus } = {}): Promise<Company[]> {
  return api<Company[]>('/companies', { query: filter });
}

/** Cached per request: feed posts and applications look up the same companies. */
export const getCompany = cache(async (id: ID): Promise<Company | null> =>
  apiOrNull<Company>(`/companies/${encodeURIComponent(id)}`),
);

export async function getCompanyBySlug(slug: string): Promise<Company | null> {
  return apiOrNull<Company>(`/companies/slug/${encodeURIComponent(slug)}`);
}

export async function listCompanyReviews(companyId: ID): Promise<CompanyReview[]> {
  return store.companyReviews.filter((r) => r.companyId === companyId).sort(byNewest);
}

/* ---------------------------------------------------------------- Jobs */

export type JobWithCompany = Job & { company: Company };
export type JobSort = 'match' | 'newest' | 'deadline' | 'salary';

export interface JobFilters {
  q?: string;
  kind?: JobKind[];
  technology?: Technology[];
  division?: Division[];
  /** Free text from the search bar, e.g. "Mirpur" or "Dhaka" (matches area or division). */
  location?: string;
  experience?: Experience;
  /** Monthly BDT window: keeps jobs whose range overlaps it. */
  salaryMin?: number;
  salaryMax?: number;
  /** Candidate's passing year: keeps jobs that accept it. */
  passingYear?: number;
  /** Candidate's CGPA: keeps jobs whose minimum is at or below it. */
  cgpa?: number;
  companyId?: ID;
  /** Public pages: 'active' (default). Admin: any. */
  status?: JobStatus | 'any';
  sort?: JobSort;
  page?: number;
  pageSize?: number;
}

export type JobResult = JobWithCompany & { match?: MatchResult };

type ViewerProfile = (CandidateProfile & { dob?: string | null }) | null | undefined;

/**
 * With a profile, the session token goes along: jobfy-server sorts by the
 * logged-in student's own stored profile (Step 11), not one sent by the client.
 */
const viewerToken = (p: ViewerProfile) => (p ? getSessionToken() : null);

/** Server filters out anything but active jobs; `status` is for the admin routes later. */
const publicFilters = ({ status: _status, ...rest }: JobFilters) => rest;

/**
 * Private jobs (Home "Latest Diploma Jobs"). Pass the viewer's profile to get
 * `match` on each job (and to make `sort: 'match'` meaningful).
 */
export async function searchJobs(
  filters: JobFilters = {},
  profile?: (CandidateProfile & { dob?: string | null }) | null,
): Promise<Page<JobResult>> {
  const page = await api<Page<JobWithCompany>>('/jobs/search', {
    method: 'POST',
    body: { filters: publicFilters(filters) },
    token: viewerToken(profile),
  });
  if (!profile) return page;
  return { ...page, items: page.items.map((j) => ({ ...j, match: matchProfile(profile, j) })) };
}

/* ---------------------------------------------- Listings (jobs + circulars) */

/**
 * Find Jobs shows private jobs and open govt circulars in one list (design 02),
 * so search, facets and sort work over both. `kind: ['govt']` selects circulars.
 */
export type Listing =
  | { type: 'job'; id: ID; job: JobResult; match?: MatchResult }
  | { type: 'circular'; id: ID; circular: GovtCircular; match?: MatchResult };

type ListingRow = { type: 'job'; id: ID; job: JobWithCompany } | { type: 'circular'; id: ID; circular: GovtCircular };

/** Find Jobs search over jobs + open circulars. Pass the viewer's profile for `match`. */
export async function searchListings(filters: JobFilters = {}, profile?: ViewerProfile): Promise<Page<Listing>> {
  const page = await api<Page<ListingRow>>('/listings/search', {
    method: 'POST',
    body: { filters: publicFilters(filters) },
    token: viewerToken(profile),
  });
  // The server sorts by the same score; the full Eligibility rows are built here.
  const items = page.items.map((l): Listing => {
    if (l.type === 'job') {
      const match = profile ? matchProfile(profile, l.job) : undefined;
      return { ...l, job: match ? { ...l.job, match } : l.job, match };
    }
    const match = profile
      ? matchProfile(profile, { technology: l.circular.technology, skills: [], ageMax: l.circular.ageMax })
      : undefined;
    return { ...l, match };
  });
  return { ...page, items };
}

export interface JobFacets {
  kind: Partial<Record<JobKind, number>>;
  technology: Partial<Record<Technology, number>>;
  division: Partial<Record<Division, number>>;
}

/**
 * Counts next to each Find Jobs filter checkbox (jobs + open circulars).
 * Each facet ignores its own filter, so ticking "Civil" doesn't zero out "Electrical".
 */
export async function jobFacets(filters: JobFilters = {}): Promise<JobFacets> {
  return api<JobFacets>('/listings/facets', { method: 'POST', body: { filters: publicFilters(filters) } });
}

export interface DeadlineEvent {
  date: ISODate;
  title: string;
  note: string;
  href: string;
}

/** "Upcoming Deadlines" sidebar: apply closings, admit cards and exams, soonest first. */
export async function upcomingDeadlines(limit = 3): Promise<DeadlineEvent[]> {
  return api<DeadlineEvent[]>('/circulars/deadlines', { query: { limit } });
}

/* ------------------------------------------------------------ Saved items */

/**
 * Ids of the logged-in user's saved jobs and circulars (bookmark state on
 * lists). Empty when logged out; a failure never breaks the page. Toggling
 * goes browser → /api/me/saved (proxy) → jobfy-server.
 */
export const listSavedIds = cache(async (): Promise<ID[]> => {
  const token = getSessionToken();
  if (!token) return [];
  return api<ID[]>('/me/saved', { token }).catch((e) => {
    console.error('listSavedIds failed:', (e as Error).message);
    return [];
  });
});

export type SavedEntry = { targetId: ID; createdAt: ISODate } & (
  | { targetType: 'job'; job: JobWithCompany }
  | { targetType: 'internship'; internship: InternshipWithCompany }
  | { targetType: 'circular'; circular: GovtCircular }
);

/** Saved jobs and circulars with their records, newest first (My Applications). */
export async function listSavedItems(token: string): Promise<SavedEntry[]> {
  return api<SavedEntry[]>('/me/saved/items', { token });
}

/** Any public job (active, paused or closed; never pending). Cached per request. */
export const getJob = cache(async (id: ID): Promise<JobWithCompany | null> =>
  apiOrNull<JobWithCompany>(`/jobs/${encodeURIComponent(id)}`),
);

export async function getJobBySlug(slug: string): Promise<JobWithCompany | null> {
  return apiOrNull<JobWithCompany>(`/jobs/slug/${encodeURIComponent(slug)}`);
}

/** +1 view (Job Details page load). A failed count never breaks the page. */
export async function recordJobView(id: ID): Promise<void> {
  await api(`/jobs/${encodeURIComponent(id)}/view`, { method: 'POST' }).catch((e) =>
    console.error('recordJobView failed:', (e as Error).message),
  );
}

/** Same technology first, then same division. Active jobs only. */
export async function similarJobs(job: Job, limit = 3): Promise<JobWithCompany[]> {
  return api<JobWithCompany[]>(`/jobs/${encodeURIComponent(job.id)}/similar`, { query: { limit } });
}

/* -------------------------------------------------------- Govt circulars */

/**
 * One Govt Circular tab. An open circular past its deadline is listed under
 * 'expired'. Order: open by deadline, admit / exam by exam date, result /
 * expired newest first.
 */
export async function listCirculars(
  filter: { stage?: CircularStage; technology?: Technology; limit?: number } = {},
): Promise<GovtCircular[]> {
  return api<GovtCircular[]>('/circulars', { query: filter });
}

/** Tab counts (same stage rules as listCirculars). */
export async function circularCounts(technology?: Technology): Promise<Record<CircularStage, number>> {
  return api<Record<CircularStage, number>>('/circulars/counts', { query: { technology } });
}

export interface ExamTrackerItem {
  stage: 'admit' | 'exam' | 'result';
  title: string;
  date: ISODate | null;
  href: string;
}

/** "Exam Tracker" sidebar: next admit-card / exam dates, then the latest results. */
export async function examTracker(limit = 4): Promise<ExamTrackerItem[]> {
  return api<ExamTrackerItem[]>('/circulars/tracker', { query: { limit } });
}

export async function getCircularBySlug(slug: string): Promise<GovtCircular | null> {
  return apiOrNull<GovtCircular>(`/circulars/slug/${encodeURIComponent(slug)}`);
}

/* ---------------------------------------------------------- Internships */

export type InternshipWithCompany = Internship & { company: Company };

export interface InternshipFilters {
  q?: string;
  technology?: Technology;
  division?: Division;
  paid?: boolean;
  perk?: InternshipPerk;
  page?: number;
  limit?: number;
}

/** Open internships (deadline not passed), newest first, paged. */
export async function listInternships(filter: InternshipFilters = {}): Promise<Page<InternshipWithCompany>> {
  const r = await api<{ items: InternshipWithCompany[]; total: number; page: number; pageCount: number }>('/internships', {
    query: { ...filter },
  });
  return { items: r.items, total: r.total, page: r.page, pageSize: filter.limit ?? 12, pageCount: r.pageCount };
}

export type InternshipApplicationWithInternship = InternshipApplication & { internship: InternshipWithCompany };

/** The logged-in student's internship requests, newest first. */
export async function listMyInternshipApplications(token: string): Promise<InternshipApplicationWithInternship[]> {
  return api<InternshipApplicationWithInternship[]>('/me/internship-applications', { token });
}

/* --------------------------------------------------------- Applications */

export type ApplicationWithJob = Application & { job: JobWithCompany };

/** The logged-in student's applications, newest first (My Applications). */
export async function listMyApplications(token: string): Promise<ApplicationWithJob[]> {
  return api<ApplicationWithJob[]>('/me/applications', { token });
}

/** The logged-in student's application to this job, if any (Apply button → "Applied"). */
export const getMyApplication = cache(async (token: string, jobId: ID): Promise<Application | null> =>
  apiOrNull<Application>(`/me/applications/job/${encodeURIComponent(jobId)}`, { token }),
);

/* ----------------------------------------------------------------- Feed */

export type PostWithAuthor = Post & {
  author: PublicUser;
  /** Set when the author is an employer posting for their company. */
  company?: Company;
  job?: JobWithCompany;
};

/** Null when the author's account is gone or suspended (the post is hidden). */
async function withAuthor(p: Post): Promise<PostWithAuthor | null> {
  const author = await getUserById(p.authorId);
  if (!author) return null;
  const [company, job] = await Promise.all([
    author.companyId ? getCompany(author.companyId) : null,
    p.jobId ? getJob(p.jobId) : null,
  ]);
  return { ...p, author, company: company ?? undefined, job: job ?? undefined };
}

const present = <T,>(x: T | null): x is T => x != null;

export async function listPosts(
  filter: { authorId?: ID; hashtag?: string; includeHidden?: boolean; page?: number; pageSize?: number } = {},
): Promise<Page<PostWithAuthor>> {
  const list = store.posts
    .filter((p) => filter.includeHidden || p.status === 'visible')
    .filter((p) => !filter.authorId || p.authorId === filter.authorId)
    .filter((p) => !filter.hashtag || p.hashtags.some((h) => norm(h) === norm(filter.hashtag!)))
    .sort(byNewest);
  const page = paginate(list, filter.page, filter.pageSize ?? 20);
  return { ...page, items: (await Promise.all(page.items.map(withAuthor))).filter(present) };
}

export async function getPost(id: ID): Promise<PostWithAuthor | null> {
  const p = store.posts.find((x) => x.id === id);
  return p ? withAuthor(p) : null;
}

export type NewPost = Pick<Post, 'authorId' | 'content'> &
  Partial<Pick<Post, 'type' | 'attachments' | 'poll' | 'jobId'>>;

export async function createPost(data: NewPost): Promise<PostWithAuthor> {
  const post: Post = {
    type: 'text',
    attachments: [],
    ...data,
    id: newId('p'),
    hashtags: Array.from(data.content.matchAll(/#([A-Za-z0-9_\u0980-\u09FF]+)/g), (m) => m[1]),
    reactions: 0,
    comments: 0,
    shares: 0,
    createdAt: now(),
    status: 'visible',
  };
  const withAuthorPost = await withAuthor(post);
  if (!withAuthorPost) throw new Error('Post author not found.');
  store.posts.push(post);
  return withAuthorPost;
}

/** Bump a counter: reactions (+1 / -1 for unlike), comments, shares. */
export async function bumpPost(id: ID, field: 'reactions' | 'comments' | 'shares', by = 1): Promise<Post | null> {
  const p = store.posts.find((x) => x.id === id);
  if (!p) return null;
  p[field] = Math.max(0, p[field] + by);
  return p;
}

export async function updatePost(id: ID, patch: Partial<Omit<Post, 'id'>>): Promise<Post | null> {
  return update<Post>(store.posts, id, patch);
}

export async function listReports(): Promise<(Report & { post: PostWithAuthor })[]> {
  const reports = [...store.reports].sort(byNewest);
  const rows = await Promise.all(
    reports.map(async (r) => {
      const post = await withAuthor(store.posts.find((p) => p.id === r.postId)!);
      return post && { ...r, post };
    }),
  );
  return rows.filter(present);
}

export async function trendingHashtags() {
  return seed.trendingHashtags;
}

/* ------------------------------------------------- Messages (Step 17) */

export interface ChatPerson {
  id: ID;
  name: string;
  avatar: string | null;
  role: Role;
  username: string | null;
  /** "HR · ABC Builders Ltd." / "Diploma · Civil". */
  subtitle: string;
}

export interface ConversationSummary {
  id: ID;
  kind: Conversation['kind'];
  title: string;
  participants: ChatPerson[];
  job: { id: ID; slug: string; title: string; status: JobStatus } | null;
  company: Pick<Company, 'id' | 'slug' | 'name' | 'initials' | 'color' | 'industry' | 'division' | 'rating'> | null;
  application: { id: ID; stage: ApplicationStage; interviewAt: ISODate | null; history: Application['history'] } | null;
  lastMessage: { text: string; senderId: ID | null; kind: Message['kind']; at: ISODate } | null;
  unread: number;
  updatedAt: ISODate;
}

export interface ConversationThread {
  conversation: ConversationSummary;
  messages: Message[];
  hasMore: boolean;
}

export async function listConversations(token: string): Promise<ConversationSummary[]> {
  return api<ConversationSummary[]>('/me/conversations', { token });
}

export async function getConversationThread(token: string, id: ID): Promise<ConversationThread | null> {
  return apiOrNull<ConversationThread>(`/me/conversations/${encodeURIComponent(id)}`, { token });
}

/* -------------------------------------------- Notifications (Step 17) */

export interface NotificationPage {
  items: Notification[];
  hasMore: boolean;
  unread: Record<NotificationCategory | 'all', number>;
}

export async function listNotifications(token: string, category?: NotificationCategory): Promise<NotificationPage> {
  return api<NotificationPage>('/me/notifications', { token, query: { category } });
}

export async function getNotificationSettings(token: string): Promise<NotificationSettings> {
  return api<NotificationSettings>('/me/notification-settings', { token });
}

/* ------------------------------------------------------------------ Ads */

/**
 * The ad to show in a slot, or null (render nothing). Targeted ads win over
 * untargeted ones; an ad's empty targeting list means "everyone".
 */
export async function getActiveAd(
  slotId: string,
  ctx: { technology?: Technology; division?: Division } = {},
): Promise<Ad | null> {
  const t = now();
  const fits = (a: Ad) =>
    (!a.targeting.technology.length || (ctx.technology != null && a.targeting.technology.includes(ctx.technology))) &&
    (!a.targeting.divisions.length || (ctx.division != null && a.targeting.divisions.includes(ctx.division)));
  const live = store.ads.filter((a) => a.slotId === slotId && a.startsAt <= t && a.endsAt >= t && fits(a));
  const specificity = (a: Ad) => a.targeting.technology.length + a.targeting.divisions.length;
  return live.sort((a, b) => specificity(b) - specificity(a))[0] ?? null;
}

export async function listAds(): Promise<Ad[]> {
  return store.ads;
}

export async function recordAdEvent(id: ID, event: 'view' | 'click'): Promise<void> {
  const ad = store.ads.find((a) => a.id === id);
  if (ad) ad[event === 'view' ? 'views' : 'clicks']++;
}

/* --------------------------------------------------- Plans / content / settings */

export async function listPlans(): Promise<Plan[]> {
  return store.plans;
}

export async function listBlogPosts(filter: { category?: BlogPost['category'] } = {}): Promise<BlogPost[]> {
  return store.blogPosts
    .filter((b) => !filter.category || b.category === filter.category)
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function getBlogPost(slug: string): Promise<BlogPost | null> {
  return store.blogPosts.find((b) => b.slug === slug) ?? null;
}

/** Home sections, branding. `blockedKeywords` is admin-only, so it's empty here. */
export async function getSiteSettings(): Promise<SiteSettings> {
  const settings = await api<Omit<SiteSettings, 'blockedKeywords'>>('/site/settings');
  return { ...settings, blockedKeywords: [] };
}

/** Headline numbers (Home stats strip, About, Pricing). Marketing figures set from the dashboard. */
export interface SiteStats {
  liveJobs: number;
  govtCircularsOpen: number;
  companies: number;
  diplomaEngineers: number;
  polytechnics: number;
  hiredToday: number;
  hired: number;
  internships: number;
}

export async function getSiteStats(): Promise<SiteStats> {
  return api<SiteStats>('/site/stats');
}

/* ------------------------------------------------------- Employer area */

/** Per-job counts on the employer tables (README 5). */
export interface JobCounts {
  applied: number;
  new: number;
  shortlisted: number;
  interview: number;
  hired: number;
}

/** An employer's own job: any status, with counts and the diploma-rule reason when flagged. */
export type EmployerJob = Job & { counts: JobCounts; flagReason: string };

export interface EmployerOverview {
  days: number;
  kpis: { activeJobs: number; applicants: number; shortlisted: number; interviewsThisWeek: number };
  monthly: { year: number; counts: number[]; current: number };
  byTechnology: { key: Technology | 'others'; count: number }[];
  plan: { id: PlanId; expiresAt: ISODate | null; activeJobs: number | null; used: number; left: number | null };
  jobs: EmployerJob[];
}

export async function employerOverview(token: string, days = 30): Promise<EmployerOverview> {
  return api<EmployerOverview>('/employer/overview', { token, query: { days } });
}

export async function listEmployerJobs(token: string): Promise<EmployerJob[]> {
  return api<EmployerJob[]>('/employer/jobs', { token });
}

export async function getEmployerJob(token: string, id: ID): Promise<EmployerJob | null> {
  return apiOrNull<EmployerJob>(`/employer/jobs/${encodeURIComponent(id)}`, { token });
}

/** Snapshot of the candidate when they applied (what the employer sees). */
export interface ApplicantProfile {
  name: string;
  technology: Technology;
  institute?: string;
  status?: 'studying' | 'passed';
  passingYear?: number;
  semester?: number;
  cgpa?: number;
  btebVerified?: boolean;
  skills?: string[];
  experience?: ExperienceEntry[];
  headline?: string;
}

export interface ApplicantUser {
  name: string;
  username: string | null;
  avatar: string | null;
  phone: string;
  email: string;
}

export type Applicant = Application & { profile: ApplicantProfile | null; user: ApplicantUser | null };

export interface JobApplicants {
  job: { id: ID; slug: string; title: string; status: JobStatus; screeningQuestions: Job['screeningQuestions'] };
  applicants: Applicant[];
}

export async function listJobApplicants(token: string, jobId: ID): Promise<JobApplicants | null> {
  return apiOrNull<JobApplicants>(`/employer/jobs/${encodeURIComponent(jobId)}/applicants`, { token });
}

export type EmployerInternship = Internship & { requests: Partial<Record<InternshipApplication['stage'], number>> };

export async function listEmployerInternships(token: string): Promise<EmployerInternship[]> {
  return api<EmployerInternship[]>('/employer/internships', { token });
}

export type InternshipRequest = InternshipApplication & { profile: ApplicantProfile | null; user: ApplicantUser | null };

export async function listInternshipRequests(
  token: string,
  internshipId: ID,
): Promise<{ internship: Internship; requests: InternshipRequest[] } | null> {
  return apiOrNull(`/employer/internships/${encodeURIComponent(internshipId)}/requests`, { token });
}
