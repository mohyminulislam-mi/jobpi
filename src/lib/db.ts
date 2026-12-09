import 'server-only';
import { randomUUID } from 'crypto';
import { cache } from 'react';
import * as seed from '@/data';
import { matchProfile, type MatchResult } from './match';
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
  GovtCircular,
  ID,
  ISODate,
  Internship,
  InternshipPerk,
  Job,
  JobKind,
  JobStatus,
  Message,
  Notification,
  Plan,
  Post,
  PublicUser,
  Report,
  SavedItem,
  SiteSettings,
  Technology,
  User,
} from './types';

/**
 * Data access for pages and API routes. Every helper is async and keeps its
 * signature while its inside moves to jobfy-server (README 2.2).
 *
 * From jobfy-server (MongoDB): companies, jobs, govt circulars, internships,
 * site settings and stats (Step 8).
 * Still in-memory mock from src/data (resets on restart): everything else,
 * until its step moves it. Mock records point at server records by the same
 * seed ids (j-1, c-abc...).
 */

interface Store {
  profiles: CandidateProfile[];
  companyReviews: CompanyReview[];
  applications: Application[];
  savedItems: SavedItem[];
  posts: Post[];
  reports: Report[];
  conversations: Conversation[];
  messages: Message[];
  notifications: Notification[];
  ads: Ad[];
  plans: Plan[];
  blogPosts: BlogPost[];
}

function createStore(): Store {
  // Deep copy so seed modules stay pristine.
  return structuredClone({
    profiles: seed.profiles,
    companyReviews: seed.companyReviews,
    applications: seed.applications,
    savedItems: seed.savedItems,
    posts: seed.posts,
    reports: seed.reports,
    conversations: seed.conversations,
    messages: seed.messages,
    notifications: seed.notifications,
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

export async function getProfile(userId: ID): Promise<CandidateProfile | null> {
  return store.profiles.find((p) => p.userId === userId) ?? null;
}

export async function upsertProfile(
  userId: ID,
  patch: Partial<Omit<CandidateProfile, 'userId'>>,
): Promise<CandidateProfile> {
  const i = store.profiles.findIndex((p) => p.userId === userId);
  if (i !== -1) {
    store.profiles[i] = { ...store.profiles[i], ...patch, userId };
    return store.profiles[i];
  }
  const fresh: CandidateProfile = {
    userId,
    btebRoll: '',
    regNo: '',
    btebVerified: false,
    technology: 'civil',
    institute: '',
    session: '',
    status: 'studying',
    passingYear: new Date().getFullYear(),
    cgpa: 0,
    bscOngoing: false,
    experience: [],
    skills: [],
    certificates: [],
    education: [],
    headline: '',
    about: '',
    openToWork: true,
    links: {},
    cvUrl: null,
    preferences: { salaryMin: 0, salaryMax: 0, divisions: [] },
    completeness: 0,
    ...patch,
  };
  store.profiles.push(fresh);
  return fresh;
}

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

/** Only what the server needs to sort by match. */
const matchFields = (p: ViewerProfile) =>
  p ? { technology: p.technology, cgpa: p.cgpa, passingYear: p.passingYear, skills: p.skills } : undefined;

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
    body: { filters: publicFilters(filters), profile: matchFields(profile) },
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
    body: { filters: publicFilters(filters), profile: matchFields(profile) },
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

export async function listSavedIds(userId: ID): Promise<ID[]> {
  return store.savedItems.filter((s) => s.userId === userId).map((s) => s.targetId);
}

/** Bookmark on/off. Returns the new state. */
export async function toggleSaved(userId: ID, targetType: SavedItem['targetType'], targetId: ID): Promise<boolean> {
  const i = store.savedItems.findIndex((s) => s.userId === userId && s.targetId === targetId);
  if (i !== -1) {
    store.savedItems.splice(i, 1);
    return false;
  }
  store.savedItems.push({ userId, targetType, targetId, createdAt: now() });
  return true;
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

export async function listCirculars(filter: { stage?: CircularStage; technology?: Technology } = {}): Promise<GovtCircular[]> {
  return api<GovtCircular[]>('/circulars', { query: filter });
}

export async function getCircularBySlug(slug: string): Promise<GovtCircular | null> {
  return apiOrNull<GovtCircular>(`/circulars/slug/${encodeURIComponent(slug)}`);
}

/* ---------------------------------------------------------- Internships */

export type InternshipWithCompany = Internship & { company: Company };

export async function listInternships(
  filter: { q?: string; technology?: Technology; division?: Division; paid?: boolean; perk?: InternshipPerk } = {},
): Promise<InternshipWithCompany[]> {
  return api<InternshipWithCompany[]>('/internships', { query: filter });
}

/* --------------------------------------------------------- Applications */

export type ApplicationWithJob = Application & { job: JobWithCompany };

export async function listApplicationsByUser(userId: ID): Promise<ApplicationWithJob[]> {
  const apps = store.applications.filter((a) => a.userId === userId).sort(byNewest);
  const withJobs = await Promise.all(apps.map(async (a) => ({ ...a, job: await getJob(a.jobId) })));
  // A job removed on the server drops out of the list.
  return withJobs.filter((a): a is ApplicationWithJob => a.job != null);
}

export async function listApplicationsByJob(jobId: ID): Promise<Application[]> {
  return store.applications.filter((a) => a.jobId === jobId).sort(byNewest);
}

/** The user's application to this job, if any (Apply button → "Applied"). */
export async function findApplication(userId: ID, jobId: ID): Promise<Application | null> {
  return store.applications.find((a) => a.userId === userId && a.jobId === jobId) ?? null;
}

export async function getApplication(id: ID): Promise<Application | null> {
  return store.applications.find((a) => a.id === id) ?? null;
}

export class DuplicateError extends Error {}

export type NewApplication = Pick<Application, 'jobId' | 'userId'> &
  Partial<Pick<Application, 'answers' | 'expectedSalary' | 'coverNote' | 'cvUrl'>>;

/** Throws DuplicateError if the user already applied to this job. */
export async function createApplication(data: NewApplication): Promise<Application> {
  if (store.applications.some((a) => a.jobId === data.jobId && a.userId === data.userId)) {
    throw new DuplicateError('Already applied to this job.');
  }
  const at = now();
  const app: Application = {
    answers: {},
    expectedSalary: null,
    coverNote: '',
    cvUrl: null,
    ...data,
    id: newId('a'),
    stage: 'applied',
    history: [{ stage: 'applied', at }],
    createdAt: at,
  };
  store.applications.push(app);
  return app;
}

export async function setApplicationStage(
  id: ID,
  stage: ApplicationStage,
  extra: { interviewAt?: string } = {},
): Promise<Application | null> {
  const app = store.applications.find((a) => a.id === id);
  if (!app) return null;
  app.stage = stage;
  app.history.push({ stage, at: now() });
  if (extra.interviewAt) app.interviewAt = extra.interviewAt;
  return app;
}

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

/* ------------------------------------------------------------- Messages */

export type ConversationSummary = Conversation & {
  participants: PublicUser[];
  lastMessage: Message | null;
  unread: number;
};

export async function listConversations(userId: ID): Promise<ConversationSummary[]> {
  const convs = store.conversations
    .filter((c) => c.participantIds.includes(userId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return Promise.all(
    convs.map(async (c) => {
      const msgs = store.messages.filter((m) => m.conversationId === c.id);
      const participants = await Promise.all(c.participantIds.map((id) => getUserById(id)));
      return {
        ...c,
        participants: participants.filter(present),
        lastMessage: msgs.sort(byNewest)[0] ?? null,
        unread: msgs.filter((m) => !m.readBy.includes(userId)).length,
      };
    }),
  );
}

export async function getConversation(id: ID): Promise<Conversation | null> {
  return store.conversations.find((c) => c.id === id) ?? null;
}

/** Oldest first, for the chat view. */
export async function listMessages(conversationId: ID): Promise<Message[]> {
  return store.messages
    .filter((m) => m.conversationId === conversationId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function sendMessage(
  data: Pick<Message, 'conversationId' | 'senderId' | 'text'> & Partial<Pick<Message, 'kind' | 'file' | 'invite' | 'jobId'>>,
): Promise<Message> {
  const msg: Message = { kind: 'text', ...data, id: newId('m'), readBy: [data.senderId], createdAt: now() };
  store.messages.push(msg);
  const conv = store.conversations.find((c) => c.id === data.conversationId);
  if (conv) conv.updatedAt = msg.createdAt;
  return msg;
}

export async function markConversationRead(conversationId: ID, userId: ID): Promise<void> {
  for (const m of store.messages) {
    if (m.conversationId === conversationId && !m.readBy.includes(userId)) m.readBy.push(userId);
  }
}

/* -------------------------------------------------------- Notifications */

export async function listNotifications(userId: ID): Promise<Notification[]> {
  return store.notifications.filter((n) => n.userId === userId).sort(byNewest);
}

export async function createNotification(data: Omit<Notification, 'id' | 'read' | 'createdAt'>): Promise<Notification> {
  const n: Notification = { ...data, id: newId('n'), read: false, createdAt: now() };
  store.notifications.push(n);
  return n;
}

/** Mark some (ids) or all of a user's notifications read. */
export async function markNotificationsRead(userId: ID, ids?: ID[]): Promise<void> {
  for (const n of store.notifications) {
    if (n.userId === userId && (!ids || ids.includes(n.id))) n.read = true;
  }
}

/** Navbar badges (`/api/me/counts`). */
export async function unreadCounts(userId: ID): Promise<{ messages: number; notifications: number }> {
  const myConvs = new Set(store.conversations.filter((c) => c.participantIds.includes(userId)).map((c) => c.id));
  return {
    messages: store.messages.filter((m) => myConvs.has(m.conversationId) && !m.readBy.includes(userId)).length,
    notifications: store.notifications.filter((n) => n.userId === userId && !n.read).length,
  };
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
