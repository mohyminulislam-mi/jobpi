import 'server-only';
import { cache } from 'react';
import { matchProfile, type MatchResult } from './match';
import { getSessionToken } from './auth';
import { api, apiOrNull } from './server';
import type {
  AccountState,
  PersonPage,
  Ad,
  AiChat,
  AiChatSummary,
  AiUsage,
  Application,
  ApplicationStage,
  BlogArticle,
  BlogCategory,
  BlogListPage,
  BlogRedirect,
  CandidateProfile,
  CircularStage,
  Company,
  CompanyPage,
  CompanyStatus,
  Conversation,
  Division,
  Experience,
  ExperienceEntry,
  FeedPage,
  FeedPost,
  FeedSidebarData,
  FeedView,
  GovtCircular,
  ID,
  ISODate,
  Internship,
  InternshipApplication,
  InternshipPerk,
  Job,
  JobFacility,
  JobKind,
  JobPoster,
  JobShift,
  JobStatus,
  JobWorkplace,
  SearchAlert,
  Message,
  MyProfileState,
  Notification,
  NotificationCategory,
  NotificationSettings,
  PricingData,
  PlanId,
  PublicUser,
  Role,
  SiteSettings,
  Technology,
  TrendingTag,
  User,
} from './types';

/**
 * Data access for pages and API routes. Every helper is async and keeps its
 * signature while its inside moves to jobfy-server (README 2.2).
 *
 * From jobfy-server (MongoDB): companies, jobs, govt circulars, internships,
 * site settings and stats (Step 8), candidate profiles (Step 11), applications
 * (Step 12), saved jobs / circulars (Step 13), messages / notifications
 * (Step 17), social feed (Step 18), ads (Step 22). Nothing is mocked any more;
 * src/data only feeds the server seed and a few static lists.
 */

/* ------------------------------------------------------------- helpers */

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

/** Company Profile: company, open jobs + internships, reviews, posts, viewer's follow / message / review state. */
export const getCompanyPage = cache(async (slug: string, token: string | null): Promise<CompanyPage | null> =>
  apiOrNull<CompanyPage>(`/companies/slug/${encodeURIComponent(slug)}/page`, { token: token ?? undefined }),
);

/* ---------------------------------------------------------------- Jobs */

export type JobWithCompany = Job & { company: Company };
export type JobSort = 'match' | 'newest' | 'deadline' | 'salary';

export interface JobFilters {
  workplace?: JobWorkplace[];
  shift?: JobShift[];
  /** Jobs that offer all of these. */
  facilities?: JobFacility[];
  postedBy?: JobPoster;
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
const viewerToken = async (p: ViewerProfile) => (p ? await getSessionToken() : null);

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
    token: await viewerToken(profile),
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
export async function searchListings(filters: JobFilters = {}, profile?: ViewerProfile): Promise<Page<Listing> & { nearby: Listing[] }> {
  const page = await api<Page<ListingRow> & { nearby?: ListingRow[] }>('/listings/search', {
    method: 'POST',
    body: { filters: publicFilters(filters) },
    token: await viewerToken(profile),
  });
  // The server sorts by the same score; the full Eligibility rows are built here.
  const withMatch = (l: ListingRow): Listing => {
    if (l.type === 'job') {
      const match = profile ? matchProfile(profile, l.job) : undefined;
      return { ...l, job: match ? { ...l.job, match } : l.job, match };
    }
    const match = profile
      ? matchProfile(profile, { technology: l.circular.technology, skills: [], ageMax: l.circular.ageMax })
      : undefined;
    return { ...l, match };
  };
  // `nearby`: the closest live jobs when nothing matched.
  return { ...page, items: page.items.map(withMatch), nearby: (page.nearby ?? []).map(withMatch) };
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
  const token = await getSessionToken();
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

/** The logged-in user's saved searches, newest first. */
export async function listSearchAlerts(token: string): Promise<SearchAlert[]> {
  return api<SearchAlert[]>('/me/search-alerts', { token });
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
  /** Monthly BDT at least this much (unpaid ones drop out). */
  minStipend?: number;
  maxMonths?: number;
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

/* ------------------------------------------------- Social Feed (Step 18) */

export interface FeedQuery {
  view?: FeedView;
  /** Technology tab for logged-out visitors / another technology. */
  tech?: Technology;
  tag?: string;
  /** Username or id: one person's posts. */
  author?: string;
  before?: string;
}

/** A page of the feed. Pass the session token so reacted / saved / voted state comes back. */
export async function listFeed(token: string | null, q: FeedQuery = {}): Promise<FeedPage> {
  return api<FeedPage>('/feed', { token, query: { ...q } });
}

/** One visible post (share link `/feed?post=<id>`), null if gone. */
export async function getFeedPost(token: string | null, id: ID): Promise<FeedPost | null> {
  return apiOrNull<FeedPost>(`/feed/posts/${encodeURIComponent(id)}`, { token });
}

/** "Trending on Jobpi": most used hashtags of the last 30 days. */
export async function trendingHashtags(): Promise<TrendingTag[]> {
  return api<TrendingTag[]>('/feed/trending');
}

/** Left profile card numbers and "Add to your feed" (students and employers). */
export async function getFeedSidebar(token: string): Promise<FeedSidebarData> {
  return api<FeedSidebarData>('/me/feed/sidebar', { token });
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
 * The ad to show in a slot, or null (render nothing): a running campaign from
 * jobfy-server (admin Ads & Sponsors). Targeted ads win over untargeted ones;
 * an empty targeting list means "everyone". Failures → null, never a broken page.
 */
export async function getActiveAd(
  slotId: string,
  ctx: { technology?: Technology; division?: Division } = {},
): Promise<Ad | null> {
  try {
    return await api<Ad | null>(`/ads/slot/${encodeURIComponent(slotId)}`, {
      query: { technology: ctx.technology, division: ctx.division },
    });
  } catch {
    return null;
  }
}

/* --------------------------------------------------- Plans / content / settings */

/** Plans + ad price table for Pricing (cached 5 min by the server). */
export async function getPricing(): Promise<PricingData> {
  return api<PricingData>('/site/pricing');
}

/** Career Blog list (design 09): ?category, ?q, ?page. */
export async function listBlogPosts(query: { category?: BlogCategory; q?: string; page?: number } = {}): Promise<BlogListPage> {
  return api<BlogListPage>('/blog', { query: { category: query.category, q: query.q, page: query.page } });
}

/** One article with TOC, related posts, jobs, linked circular and the viewer's like / save state; an old slug → the new one. */
export const getBlogArticle = cache(async (slug: string, token?: string | null): Promise<BlogArticle | BlogRedirect | null> =>
  apiOrNull<BlogArticle | BlogRedirect>(`/blog/${encodeURIComponent(slug)}`, { token: token ?? undefined }),
);

/** +1 view (fire-and-forget from the page render). */
export async function recordBlogView(slug: string): Promise<void> {
  await api(`/blog/${encodeURIComponent(slug)}/view`, { method: 'POST' }).catch((e) =>
    console.error('recordBlogView failed:', (e as Error).message),
  );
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

/* ------------------------------------------------------ Ask AI (Step 19) */

export async function listAiChats(token: string): Promise<AiChatSummary[]> {
  return api<AiChatSummary[]>('/me/ai/chats', { token });
}

export async function getAiChat(token: string, id: ID): Promise<AiChat | null> {
  return apiOrNull<AiChat>(`/me/ai/chats/${encodeURIComponent(id)}`, { token });
}

export async function getAiUsage(token: string): Promise<AiUsage> {
  return api<AiUsage>('/me/ai/usage', { token });
}

/* ------------------------------------------------- Public profile, Settings */

/** Everything /u/:username shows. `token` lets the server know the viewer (Follow, Message, CV). */
export const getPersonPage = cache(async (key: string, token: string | null): Promise<PersonPage | null> =>
  apiOrNull<PersonPage>(`/people/${encodeURIComponent(key)}/page`, { token }),
);

/** Settings: account fields, privacy and logged-in devices. */
export async function getAccount(token: string): Promise<AccountState> {
  return api<AccountState>('/me/account', { token });
}

/** Employer's own company with verification papers + admin's request note (`/employer/company`). */
export async function getMyCompany(token: string): Promise<(Company & { requestNote?: string; docsSubmittedAt?: string | null }) | null> {
  const r = await api<{ company: (Company & { requestNote?: string; docsSubmittedAt?: string | null }) | null }>('/employer/company', { token });
  return r.company;
}
