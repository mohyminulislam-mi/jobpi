# jobpi.com.bd — Build Guide

Bangladesh-er diploma o polytechnic engineer-der jonno job platform. Design-er sob screen [design/](design/) folder-e ase (36ta PNG). Ei README ta oi design theke **step by step** code korar plan.

> Rule: protita step shesh hole `npm run build` pass korte hobe, tarpor commit. Ek step-e ekta kaj. Step 8 theke protita step-e **frontend + backend eksathe** (server-e API, ei repo-te UI) — dekho [2.2](#22-backend--jobfy-server-mongodb).

---

## 0. Current state (shuru korar age jana dorkar)

| Ki ase | Kothay | Note |
|---|---|---|
| Next.js 14 (App Router) + Tailwind 3 + TS | [package.json](package.json) | Thakbe |
| Mock in-memory DB | [src/lib/db.ts](src/lib/db.ts) | Diploma shape-e notun kora hoyeche (Step 2.1). Step 8-e bhitore `jobfy-server` API call boshbe |
| Backend server (MongoDB) | `../jobfy-server` (alada repo) | Express 5 + Mongoose + Cloudinary. Auth, RBAC (Menu/Role), Users, Blogs, Images, Activity already ase. Real DB eitai — notun DB/ORM lagbe na. Details [2.2](#22-backend--jobfy-server-mongodb) |
| JWT cookie auth | [src/lib/auth.ts](src/lib/auth.ts), [src/app/api/auth/](src/app/api/auth/) | Reuse korbo |
| AI chat | [src/app/api/ai/chat/route.ts](src/app/api/ai/chat/route.ts) | Ekhon shudhu keyword diye mock reply dey. `@google/genai` install kora ase kintu use hoy na — Ask AI-r jonno real call boshate hobe |
| Admin dashboard UI | [src/app/(DashboardLayout)/](src/app/(DashboardLayout)/) | `jobfy-server` use kore (`NEXT_PUBLIC_API_URL`). **Eitai admin panel thakbe** — notun banabo na, ei UI edit kore design (30–39) moto korbo. Dekho [Section 6](#6-admin-panel--dashboard) |
| Purono public pages | `src/app/jobs`, `feed`, `chat`, `profile`... | Design onujayi rewrite hobe |

**Age fix korte hobe:** ✅ Done.
- ~~`vercel.json`-e SPA rewrite~~ — file delete kora hoyeche.
- ~~Brand name `Jobfy` → `jobpi`~~
- ~~`JWT_SECRET` frontend `.env`-e~~ — Step 9-e auth server-e, frontend-e ar lage na.
- ~~[.env](.env)-e API port 3000~~ — ekhon `http://localhost:5000/api`.

---

## 1. Design system (sob page-er age)

Design theke ber kora token. Exact hex Figma/eyedropper diye ekbar mile nio.

| Token | Value (approx) | Kothay use |
|---|---|---|
| `brand` | `#00A86B` | Primary button, link, active tab, check icon |
| `brand-50` / `brand-100` | `#E8F8F0` / `#D1FAE5` | Soft background / active nav pill, mint card, soft chip |
| `forest` | `#052E22` | Dark card (Eligibility, Exam Calendar, Daily limit), footer, hero banner, admin sidebar |
| `lime` | `#D4FF3A` | Highlight CTA (Verify Diploma, Choose Premium), "NEW" badge, stat highlight card |
| `page` | `#F5FAF7` | Page background, input fill (admin content area: `#F3F7F5`) |
| `ink` / `ink-soft` / `ink-muted` / `ink-subtle` | `#052E22` / `#2C4A3F` / `#5B7268` / `#8A9893` | Heading / body / secondary text / placeholder |
| `line` / `chip` | `#E3EEE8` / `#EEF7F2` | Card border, divider / skill chip |
| `ad` | `#FFF4E0` + dashed `#F5B94A` border | Sponsored / ad slot |
| `danger` | `#DC2626` | "5 days left", Urgent, Rejected |
| Tag colors | blue (Govt), purple (Internship/Poll), amber (Featured) | Badge |

- **Font:** Inter (English) + **Hind Siliguri** ba Noto Sans Bengali (Bangla) — `next/font/google` diye dui tai load koro.
- **Radius:** card `rounded-2xl` (20px), button/input `rounded-xl`, chip `rounded-full`.
- **Card:** white, `border border-line`, khub halka shadow.
- **Company logo:** image na thakle initials-er rongin square (AB, PWD, NE...) — `<CompanyAvatar name color />`.

### Step 1.1 — Tailwind theme
[tailwind.config.ts](tailwind.config.ts) e upore-r token gulo `colors`-e add koro. [src/app/globals.css](src/app/globals.css) theke dark-mode media query ar Arial font sorao.

### Step 1.2 — Base UI components (`src/components/ui/`)
✅ Done. Import: `import { Button, Card, ... } from '@/components/ui'`. Sob component live dekhte: `npm run dev` → `/dev/ui` (production-e 404).
Purono component gula (`Button.jsx`, `PageHeader.jsx`…) shudhu admin dashboard use kore, oigula ekhon [src/components/legacy/ui/](src/components/legacy/ui/)-e. Section 6-e dashboard page restyle korar por `legacy/` delete korbe.

- [x] `Button` — variants: `primary` (green), `dark` (forest), `lime`, `outline`, `ghost`; sizes `sm/md/lg`; icon slot
- [x] `Badge` — `urgent`, `fresher`, `featured`, `govt`, `internship`, `remote`, `shortlisted`, `rejected`
- [x] `Card`, `DarkCard`, `LimeCard`
- [x] `Input`, `Select`, `Textarea`, `SearchBar` (keyword + technology + location + Search button — Home, Find Jobs, Internship e same)
- [x] `Checkbox` (count shoho), `Toggle`, `RadioCard`, `SegmentedControl` (Fresher / 1–2 yr / 3–5 yr / 5+)
- [x] `RangeSlider` (salary)
- [x] `Tabs` / `FilterChips` (All / Private / Govt / Internship / Fresher)
- [x] `CompanyAvatar`, `UserAvatar` (online dot)
- [x] `ProgressBar`, `MatchRing` (94% circle)
- [x] `Stepper` — horizontal (Job Apply, My Applications) + vertical (Setup Profile)
- [x] `StatCard` (label + boro number, highlight variant)
- [x] `Pagination`, `Breadcrumb`, `EmptyState`, `Modal`, `Skeleton`
- [x] `AdSlot` — props: `slotId` (`H-01`, `J-02`...), `size`; "SPONSORED" label + "AD · J-02 · 300×250" chip. Slot list: [design/40 Ad Slot Map.png](design/40%20Ad%20Slot%20Map.png)

> Tip: `src/app/dev/ui/page.tsx` e ekta showcase page banao, sob component ek jaygay dekhe design-er sathe milao. Production-e eta remove/guard korbe.

### Step 1.3 — Layout
✅ Done. Component: [src/components/site/](src/components/site/) (`Navbar`, `Footer`, `PageHero`, `Logo`, `Container`). Current user: `getCurrentUser()` in [src/lib/session.ts](src/lib/session.ts). Role/subtitle Step 2 theke real. `(app)`-er login guard Step 2/4-e.
Route change: purono admin login `/login` → `/dashboard-login`, admin API `/api/auth/*` → `/api/admin-auth/*` (candidate `/login` ar `/api/auth/*`-er sathe clash chilo). `/chat` → `/messages`, `/chat/ai` → `/ai`.

- [x] `Navbar` — logo, Find Jobs / Govt Circular (NEW) / Internship / Social Feed / Ask AI (green dot), message + notification icon (badge count), logged-out: Login + Sign Up, logged-in: avatar + name + "Diploma · Civil" + dropdown, employer hole "Employer" pill. Active link = green pill. Mobile-e hamburger.
- [x] `Footer` — dark forest, 4 column (For Job Seekers / For Employers / Resources / Company), tagline "ডিপ্লোমা ইঞ্জিনিয়ার, দেশ গড়ার হাতিয়ার"
- [x] `PageHero` — dark green banner, breadcrumb, boro title, Bangla subtitle, pechone faded π (Internship, Govt Circular, Pricing, Ad Slot Map)
- [x] Route groups (`(site)`, `(app)`, `(auth)` bana hoyeche; `(employer)` ar `(admin)` Step 5/6-e):
  - `src/app/(site)/` — Navbar + Footer
  - `src/app/(app)/` — Navbar only, login lagbe (Messages, Notifications, Applications, Profile, Settings)
  - `src/app/(auth)/` — Navbar/Footer chara, split-screen (Login, Register, Forgot password)
  - `src/app/(employer)/employer/` — employer sidebar
  - `src/app/(admin)/admin/` — admin dark sidebar

---

## 2. Data model (mock data diye shuru)

Shuru-te UI mock data diye (Step 2.1). Step 8 theke data MongoDB-te, `jobfy-server`-er maddhome (dekho 2.2). Niche-r type-i server-er Mongoose model-er shape hobe.

```ts
type Technology = 'civil' | 'electrical' | 'mechanical' | 'computer' | 'electronics'
  | 'power' | 'rac' | 'automobile' | 'chemical' | 'textile';
type Division = 'dhaka' | 'chattogram' | 'rajshahi' | 'khulna' | 'sylhet' | 'barishal' | 'rangpur' | 'mymensingh';

Job          { id, slug, title, companyId, kind: 'private'|'govt'|'internship'|'ngo',
               technology[], division, area, employmentType, salaryMin, salaryMax, negotiable,
               experience: 'fresher'|'1-2'|'3-5'|'5+', minCgpa, passingYearFrom, passingYearTo,
               ageMax, vacancies, benefits[], responsibilities[], requirements[], skills[],
               tags: ('urgent'|'fresher'|'featured'|'remote')[], deadline, views, postedAt,
               screeningQuestions[], status: 'pending'|'active'|'paused'|'closed' }
Company      { id, slug, name, initials, color, industry, division, area, size, founded,
               website, about, photos[], rating, reviewCount, avgResponseDays,
               status: 'pending'|'verified'|'suspended', documents[], plan, planExpiresAt }
GovtCircular { id, title, org, orgShort, posts, grade, ageMax, technology, salary, fee,
               deadline, pdfUrl, stage: 'open'|'admit'|'exam'|'result'|'expired', examDate? }
Internship   { id, companyId, technology[], division, durationMonths, stipend|null,
               seatsLeft, perks: ('hostel'|'transport'|'lunch'|'certificate'|'remote')[] }
User         { id, username, role: 'student'|'employer'|'admin', name, nameBn, phone,
               phoneVerified, email, avatar, dob, gender, division, twoFactor, status: 'active'|'banned' }
CandidateProfile { userId, btebRoll, regNo, bteBVerified, technology, institute, session,
               status: 'studying'|'passed', passingYear, cgpa, bscOngoing, experience[],
               skills[], certificates[], education[], headline, about, openToWork,
               links: { facebook, linkedin }, cvUrl,
               preferences: { salaryMin, salaryMax, divisions[] }, completeness }
CompanyReview { companyId, userId, rating, text }
Report       { postId, reporterId, reason: 'spam'|'fakeJob'|'harassment', aiScore }
SiteSettings { homeSections: { key, visible, order, config }[], branding, blockedKeywords[] }
Application  { id, jobId, userId, answers, expectedSalary, coverNote, cvUrl,
               stage: 'applied'|'viewed'|'shortlisted'|'interview'|'offer'|'rejected',
               interviewAt?, history[] }
Post         { id, authorId, type: 'text'|'photo'|'jobTip'|'question'|'poll'|'jobShare',
               content, hashtags[], attachments[], poll?, jobId?, reactions, comments, shares }
Conversation / Message { ..., kind: 'text'|'file'|'interviewInvite', jobId? }
Notification { id, userId, category: 'jobs'|'govt'|'applications'|'social'|'ai', title, read, action? }
Ad           { slotId, advertiser, title, subtitle, cta, url, startsAt, endsAt, targeting }
Plan         { id: 'free'|'starter'|'premium'|'enterprise', price, limits }
BlogPost     { slug, title, cover, body, category, author, publishedAt }
```

### Step 2.1
✅ Done.

- [x] [src/lib/types.ts](src/lib/types.ts) — upore-r type (+ `PublicUser`, `Swatch`, `slug`/`createdAt` jekhane lage)
- [x] [src/lib/constants.ts](src/lib/constants.ts) — `TECHNOLOGIES` (icon + tile rong + label + বাংলা), `DIVISIONS`, `POLYTECHNICS`, job kind / experience / perk / circular stage label
- [x] [src/data/](src/data/) — seed (design-er naam/sonkha): 12 job, 10 company, 8 circular (sob stage), 6 internship, 8 user + 4 profile, applications (sob tracker stage), posts + report, messages, notifications, ads, plans, blog, site settings. Date gulo server start-er relative ("5 days left" shob somoy 5 din)
- [x] [src/lib/db.ts](src/lib/db.ts) — in-memory store + async helper (`searchJobs`, `jobFacets`, `getJobBySlug`, `createApplication`, `listPosts`, `unreadCounts`, `getActiveAd`…). Signature async, Step 8-e bhitore `jobfy-server` call boshale page code change lagbe na. Page/route shudhu `db.ts` import korbe, `@/data` na
- [x] [src/lib/match.ts](src/lib/match.ts) — `matchProfile(profile, job)` → `{ score, eligible, checks[], matchedSkills, missingSkills }`. Weight: technology 40, CGPA 20, passing year 15, skills 25; age/experience row dekhay, score-e na
- [x] [src/lib/format.ts](src/lib/format.ts) — `formatBDT`, `formatSalaryRange`, `daysLeft`, `deadlineLabel`, `deadlineTone`, `timeAgo`, `dayMonth`, `countdown`, `toBanglaDigits`
- [x] [src/lib/jobQuery.ts](src/lib/jobQuery.ts) — Find Jobs URL ⇄ filter (`?tech=civil&div=dhaka&exp=fresher&page=2`)
- [x] Auth: JWT-e `role`, `getCurrentUser()` ekhon async ar real subtitle dey ("Diploma · Civil" / company name / Admin). Login email ba mobile duita-i ney. Register `role: student|employer` ney
- [x] API: `/api/jobs` (filter + facets + match), `/api/jobs/[slug]`, `/api/applications`, `/api/me/counts`, `/api/posts`, `/api/users/[username]`. `/api/proposals` delete

**Demo login** (sob password `jobpi1234`, server-e `npm run seed`-er por): `rakib@jobpi.test` ba `01711000001` (student), `hr@abcbuilders.test` ba `01911000001` (employer). Admin seed hoy na — `npm run admin:create`.

> Purono jobs list ar feed page notun API-r sathe [src/lib/legacy.ts](src/lib/legacy.ts) adapter diye cholche — Step 3.2 / 4.6-e page rewrite korar somoy adapter delete korbe.

### 2.2 Backend — `jobfy-server` (MongoDB)

Backend alada repo: `../jobfy-server` (Express 5 + Mongoose 9 + MongoDB, Cloudinary, JWT). Ei repo (Next.js) frontend; sob real data oi server theke ashbe. Prisma/Postgres lagbe na.

**Server-e ja already ase (reuse korbo):**

| Ki | Kothay (`jobfy-server/`) |
|---|---|
| Auth: login, me, update me, change password, logout (`tokenVersion` diye session revoke) | `routes/authRoutes.js`, `controllers/authController.js` |
| RBAC: Menu + Role + permission (`view/create/edit/delete`), `requirePermission(menuSlug, action)`, sidebar `/api/rbac/sidebar` | `models/Menu.js`, `models/Role.js`, `middleware/permissionMiddleware.js` |
| Users (admin CRUD), Blogs (CRUD + `/public`), Images (Cloudinary upload), Activity log | `routes/` |
| Helmet, CORS (`CLIENT_URL`), login rate limit, `sanitize-html` | `server.js`, `utils/` |

**Kaj korar niyom:**
- Protita step-e frontend + backend eksathe: server-e model → controller → route, tarpor ei repo-te page. Step shesh = duita repo run kore flow check, duitatei build pass.
- Page / server component shudhu [src/lib/db.ts](src/lib/db.ts) call korbe. `db.ts`-er bhitore mock store-er bodole server-e `fetch` hobe (notun helper `src/lib/server.ts`: base URL + cookie theke `Authorization: Bearer`). Function signature same, tai Home / Jobs / Job Details page change lagbe na. Ek ek resource kore migrate; je resource server-e chole gese, seta mock theke muche felo. Shob migrate hole `src/data/` shudhu seed-er jonno thakbe.
- Token httpOnly cookie-te thakbe (browser JS token dekhbe na). Tai client component (bookmark, apply, like) Next-er `src/app/api/*` route-e jay, oi route cookie → Bearer kore server-e forward kore. Mock logic-wala route gulo ek ek kore ei thin proxy hoye jabe.
- Response shape server-er moto: `{ success, message, data }`.

**Auth plan (Step 9):**
- Sobar jonno ek `User` collection. `role` enum: `student | employer | admin | manager`. `admin`/`manager` = staff (dashboard, RBAC `accessRole` shudhu staff-er); `student`/`employer` = site user.
- Notun field ([types.ts](src/lib/types.ts) er `User` moto): `username` (unique), `nameBn`, `phoneVerified`, `dob`, `gender`, `division`, `twoFactor`, `status`. `phone` unique (sparse).
- Notun public `POST /api/auth/register` — shudhu `student`/`employer` role nibe, `admin` kokhono na.
- Login email **ba** mobile duita-i nibe (ekhon shudhu email).
- ~~Dashboard token `sessionStorage`-e~~ — Step 10-e dashboard-o same httpOnly cookie-te.

**Step 9 ✅ Done (Login / Sign up + role).**
- Server: `User.role` = `student | employer | admin | manager`; notun field `username`, `nameBn`, `phoneVerified`, `dob`, `gender`, `division`, `twoFactor`, `companyId` (avatar = purono `image`, banned = `isActive: false`). `phone` unique (shudhu khali na hole). `POST /api/auth/register` (shudhu student/employer; `role: admin` pathaleo student, 20/hour/IP limit). Login `login` (email ba mobile, `+880` / dash shoho) ba purono `email` field ney; site user-er token 7 din, Remember me 30 din; staff-er `JWT_EXPIRES_IN`. `GET /api/auth/me` puro nijer account dey. `GET /api/people/:idOrUsername` public card (contact info chara; staff / suspended 404). Dashboard Users list shudhu staff.
- Bug fix: `tokenVersion` `select: false` chilo bole login/authenticate-e undefined ashto, tai logout / password change purono token baatil korto na. Ekhon kore (purono token gulo 0 dhore valid thake, kauke abar login korte hobe na).
- Frontend: token httpOnly cookie `jobpi_token`-e ([auth.ts](src/lib/auth.ts)), browser token dekhe na. [session.ts](src/lib/session.ts) `getSessionUser()` protita request-e server `/auth/me` diye check kore (ban / logout shathe shathe lage); `getMatchProfile()` match-er jonno profile + dob. `/api/auth/login|register` server-e proxy ([_proxy.ts](src/app/api/auth/_proxy.ts)), `/logout` server-e token revoke kore cookie muche. Frontend-e ar `JWT_SECRET`, bcrypt, jsonwebtoken lage na.
- Guard: [middleware.ts](src/middleware.ts) cookie na thakle `/login?next=…`; `(app)` layout token invalid hole `/login`. `/dashboard-login` student/employer-ke 403 dey.
- Page: `/login` ar `/register` design 19 moto ([components/auth/](src/components/auth/)) — left panel stats server theke, Job Seeker / Employer toggle, `?role=employer`, `?next=` (shudhu same-site). Login thakle `/login` → `next` ba home. OTP, Google, Facebook, Forgot password button ase kintu "শীঘ্রই আসছে" (SMS gateway Step 24).
- Mock data-r user id gulo fixed ObjectId (`65f…01` Rakib … `65f…08` admin), `npm run seed` demo student/employer Mongo-te banay (production-e na, admin kokhono na). Feed author / chat participant ekhon server `/people` theke.

**Step 10 ✅ Done (Dashboard slice).**
- Login: `/dashboard-login` ekhon site-er moto `jobpi_token` httpOnly cookie set kore (shudhu admin/manager). Browser-e ar token nai (`sessionStorage`-e shudhu `authUser`, UI-r permission check-er jonno). Logout = site logout (server-e revoke + cookie muche).
- Dashboard API call: same-origin proxy [/api/dash/[...path]](src/app/api/dash/[...path]/route.ts) → `<API_URL>/<path>`, cookie theke `Authorization: Bearer`. Write (POST/PUT/PATCH/DELETE) shudhu same-origin `Origin` header thakle (CSRF), `..` path block. Password change-er notun token proxy-i cookie-te rakhe. [api.js](src/lib/api.js) `apiRequest`, [users.js](src/lib/api/users.js), image upload sob proxy diye. Dashboard-er client code-e ar `NEXT_PUBLIC_API_URL` lage na.
- Guard: [middleware.ts](src/middleware.ts) cookie na thakle `/dashboard*` → `/dashboard-login`; [dashboard/layout.jsx](src/app/(DashboardLayout)/dashboard/layout.jsx) server-e `getSessionUser()` diye role admin/manager check kore. Page-gulo data API theke ane, tai server-er RBAC-i asol pahara.
- Layout (design 30): [Sidebar](src/components/layout/Sidebar.jsx) dark forest, RBAC group → MAIN/CONTENT/MONETIZE/SYSTEM heading, red badge (`GET /api/admin/badges`, ekhon Jobs = pending + flagged). [Topbar](src/components/layout/Topbar.jsx): search (Jobs-e jay `?q=`), View Site, avatar menu (Profile, Logout). Purono page-gulor `orange-*` → `brand-*`; "Daily Amar Desh" branding muche dewa. Overview ekhon shudhu "Needs your action" (baki design 30 Step 22-e).
- Jobs (6.2, design 31) [/dashboard/jobs](src/components/dashboard/JobsAdmin.tsx): tabs All / Live / Pending / Flagged / Expired / Rejected + count, search (title ba company), Technology (+ "None") ar Type filter, bulk bar (Approve / Feature / Delete), row action Approve+Reject / Renew (+30 din) / ⋯ (Feature, Reject/Take down, Delete, View on site), 20/page. Server: `GET /api/admin/jobs`, `POST /api/admin/jobs/bulk {ids, action}` ([adminJobController.js](../jobfy-server/controllers/adminJobController.js)) — `requirePermission("jobs", "view" | "edit")`, delete-e `"delete"`. Protita action shudhu thik status theke (jemon approve: pending/flagged/rejected).
- Diploma-only rule: [utils/diplomaRule.js](../jobfy-server/utils/diplomaRule.js) — technology khali ba B.Sc/BBA/MBA/Bachelor… thakle issue. Job status-e notun `flagged` ar `rejected` (public-e dekhay na), `flagReason` (`select: false`). Admin list-e rule issue live dekhay. Job create route nai ekhono — Step 16-e employer job post korle rule chole `flagged` hobe. Add Job / Import CSV / Edit button-o Step 16-e (job form tokhon).
- Site Settings (6.10, design 39) [/dashboard/settings](src/components/dashboard/SiteSettingsAdmin.tsx): Homepage builder — drag (ba ↑↓) diye order, Visible toggle, Edit → Hero (headline, highlight, Bangla sub, popular tags), Latest Jobs / Govt Circulars card count; "Stats numbers" (Home / login-er sonkha). Save-er por Home shathe shathe bodlay. Server: `GET|PUT /api/admin/site/settings` ([adminSiteController.js](../jobfy-server/controllers/adminSiteController.js)) — `requirePermission("settings", ...)`, protita section-er shudhu jana option rakhe, highlight headline-e na thakle 400. Branding (logo, favicon, color) site-e ekhono use hoy na, tai editor-e rakhini — Step 22.
- `seedMenus.js`-e `jobs` ar `settings` ekhon `active: true` — **`npm run seed:menus` abar chalao**.
- Muche dewa: `src/proxy.js` (Next 14-e kaj korto na), unused `SidebarNavigation.jsx`.
- Note: server-er login rate limit IP dhore; login ekhon Next server diye jay, tai production-e Next-er IP-i dekhbe. Server-e `trust proxy` + `X-Forwarded-For` pathano Step 24-e.

**Step 11 ✅ Done (Setup Profile).**
- Server: `CandidateProfile` model (`userId` unique, technology index). [profileController.js](../jobfy-server/controllers/profileController.js) — `GET|PUT /api/me/profile` (shudhu student; PUT `{ step: basic|diploma|experience|skills|preferences, ... }`, protita step-er field whitelist + validation; `basic` User-e lekhe, baki profile-e; diploma save-e profile toiri hoy, tar age experience/skills/preferences 409). `POST|DELETE /api/me/avatar` (400×400 WebP, Cloudinary `jobpi/avatars/<userId>` overwrite) ar `/api/me/cv` (PDF ≤ 2 MB, `%PDF-` check, raw `jobpi/cv/<userId>.pdf`). Roll / reg. bodlale `btebVerified = false`; `btebVerified` ar `completeness` client kokhono set korte pare na.
- Completeness [utils/profileCompleteness.js](../jobfy-server/utils/profileCompleteness.js): name+mobile 10, photo 10, dob/gender/division 10, diploma 25 + CGPA 5 (studying hole CGPA lage na), experience 10, 3+ skill 10, CV 10, preferences 10. Response-e `steps` (kon step done) o ashe.
- Public: `GET /api/people/:key/profile` (roll / reg. no. chara). Search (`/jobs/search`, `/listings/search`) `optionalAuthenticate` diye login student-er stored profile-e match sort kore.
- Seed: `npm run seed` ekhon 4ta demo profile-o dhukay (Rakib, Tanvir, Nusrat, Mahfuz).
- Frontend: [/onboarding](src/app/(app)/onboarding/page.tsx) design 16 — [components/onboarding/](src/components/onboarding/) 5 step, protita step alada save, `?step=` URL-e (na dile prothom baki step), left stepper click kore jump, mobile-e step chip. Sign-up-er por student ekhane ashe (`?next=` rakhe); sesh-e `next` ba `/jobs?sort=match`. Employer → `/`, staff → `/dashboard`.
- Browser → server: shared proxy [lib/apiProxy.ts](src/lib/apiProxy.ts); `/api/dash/*` ar notun `/api/me/*` (same-origin check, multipart-o jay). [db.ts](src/lib/db.ts)-e mock profile muche `getProfile` (public) / `getMyProfile` (token) server theke. `PUT /api/users/[id]` muche (kew use korto na).
- `next.config.mjs`-e `res.cloudinary.com` image allow.
- Baki: BTEB auto-verify (Step 24), mobile OTP (Step 24), Edit Profile-e headline/about/education/certificate (Step 20).

**Step 12 ✅ Done (Job Apply).**
- Server: `Application` model (`{ userId, jobId }` unique) — answers, expected salary, cover note, `cv: { kind: auto|profile|upload, url, name }`, optional `document`, apply-r somoy-er profile snapshot (Auto CV + employer view), `matchScore`, stage + history. [applicationController.js](../jobfy-server/controllers/applicationController.js): `POST /api/me/applications` (multipart: `data` JSON + optional `cv` PDF ar `document` PDF/JPG/PNG, 2 MB; job active + deadline age + profile thakte hobe; answer job-er screening question onujayi check, unknown baad; file Cloudinary raw `jobpi/applications/<appId>-cv.pdf`, insert fail hole muche dey; duplicate 409), `GET /api/me/applications` (job + company shoho, Step 13-er jonno), `GET /api/me/applications/job/:jobId`.
- Job-e notun `applicants` count (apply-e +1, seed recount kore) — Job Details-er "N applied" ekhon eta. Screening question type-e notun `choice` (`options`) ar `date`; j-1 (Site Supervisor) design 13-er 3ta question. Seed 8ta demo application dhukay.
- Frontend: [/jobs/[slug]/apply](src/app/(app)/jobs/[slug]/apply/page.tsx) design 13 — [components/apply/](src/components/apply/) 4 step (Your Profile + eligibility rows → Documents: Auto CV / profile CV / notun upload + supporting document → Screening Questions + expected salary + cover note → Review & Submit, confirm checkbox). Right: job summary (salary, deadline, match %) + "Applying with" live. Submit-er por success screen, tracker, D-02 banner (ad seed nai, tai faka). Already applied / closed hole notice; profile na thakle `/onboarding?step=diploma&next=…`; employer/staff → job page.
- Mock application store ar `/api/applications` route muche dewa; [db.ts](src/lib/db.ts) `listMyApplications` / `getMyApplication` (token).
- "Write with Jobpi AI" ekhon **"Draft from my profile"** — profile theke template draft. Real Gemini Step 19-e.
- Baki: `/applications` page Step 13-e ("Applied" button oikhane jay, ekhono 404). Employer-ke notification Step 17. `(app)/loading.tsx`-er jonno vul slug-e not-found page dekhay kintu status 200 (noindex page, tai rakhlam).

**Step 13 ✅ Done (My Applications).**
- Server: `SavedItem` model (`{ userId, targetType: job|circular, targetId }` unique). [savedController.js](../jobfy-server/controllers/savedController.js): `GET /api/me/saved` (id list), `GET /api/me/saved/items` (job + company ba circular shoho, newest first; take-down job baad), `POST /api/me/saved { targetType, targetId }` toggle → `{ saved }` (target na thakle 404). Saved route jekono login user use korte pare; `/me`-er baki route shudhu student. `DELETE /api/me/applications/:id` withdraw: shudhu applied/viewed/shortlisted/interview stage-e. Job-er `applicants` -1 hoy, ar ei application-er upload kora CV/document Cloudinary theke muche (profile CV na). Seed: Rakib-er 3 saved job + 3 circular (open / admit / exam).
- Frontend: mock saved store ar `/api/saved` route muche dewa. [BookmarkButton](src/components/jobs/BookmarkButton.tsx) ekhon `/api/me/saved` (proxy) use kore. [db.ts](src/lib/db.ts)-e `listSavedIds()` (cookie theke token ney, fail hole `[]`) ar `listSavedItems(token)`.
- Page: [/applications](src/app/(app)/applications/page.tsx) design 14 moto, component [components/applications/](src/components/applications/)-e. 5 StatCard (Total, Viewed, Shortlisted, Interviews lime, Saved Jobs). Tabs All / Active / Interview / Govt / Saved / Closed + count, search (title / company); tab ar `q` URL-e thake (`?tab=saved&q=abc`). ApplicationCard: status pill (Interview · 10 Dec, 11 AM / Shortlisted / Not selected / Offer received / Job closed), 5-step tracker (rejected hole porer step red ✕). **View** dekhay ki pathano hoyechilo (timeline, CV, document, answer, salary, cover note); **⋯** menu-te View job post ar Withdraw (confirm shoho). Closed = rejected ba job closed. Student na hole employer `/`-e ar staff `/dashboard`-e jay.
- **Govt tab:** govt job official site-e apply hoy, tai ei tab-e **saved circular** track hoy. Tracker: Circular → Admit card → Exam → Result; pill "Apply by 5 Jan" / "Admit card out · Exam …"; open circular-e official Apply link. (`kind: govt` job-e application thakle seta-o ei tab-e ashe.)
- Job Apply-er "Already applied" notice ekhon `/applications`-e jay.
- Baki: circular link `/govt-circular/[slug]` Step 14-e. Interview invitation / Message HR Step 17-e.

**Step 14 ✅ Done (Govt Circular).**
- Server ([catalogController.js](../jobfy-server/controllers/catalogController.js)): `GET /api/circulars?stage=&technology=&limit=` — protita tab-er nijer order (open: deadline, admit/exam: exam date, result/expired: notun age). **Open circular-er deadline par hole expired dhora hoy** (admin stage na bodlaleo) — list, count, Find Jobs search sob jaygay. Notun `GET /api/circulars/counts?technology=` (tab count) ar `GET /api/circulars/tracker?limit=` (Exam Tracker: samner admit/exam date, tarpor latest result).
- Page: [/govt-circular](src/app/(site)/govt-circular/page.tsx) design 12 — PageHero, G-01 banner, tabs Open / Admit Card / Exam Date / Result / Expired + count, Technology select (URL: `?stage=admit&tech=civil`, list dim hoy load-er somoy). [CircularCard](src/components/circulars/CircularCard.tsx): Govt + technology chip, Circular PDF (seed-er `#` link lukano), Remind, Prep with AI (`/ai?circular=`), right-e "5 days left" + deadline + apply window-er progress bar (lal ≤5 din, amber <14), Apply Guide; onno stage-e exam date / result / expired. Sidebar: Exam Tracker, Circular Alert (lime, `/notifications#settings` — Step 17), G-02.
- **Remind = circular save** ([RemindButton](src/components/jobs/BookmarkButton.tsx), BookmarkButton-er sathe ek hook). Save kora circular My Applications-er Govt tab-e track hoy; reminder notification/SMS Step 17/24-e oi saved list theke jabe.
- Detail [/govt-circular/[slug]](src/app/(site)/govt-circular/[slug]/page.tsx) (design nei, design 03-er moto): hero-te stage badge + Apply Online (official link, shudhu open) + PDF + Share; overview 6 tile, timeline tracker (Circular → Admit → Exam → Result) + date, Bangla Apply Guide (`#guide`), Prepare with AI band, same technology-r aro circular; right: countdown (deadline ba exam) + Remind (`#remind`, Home-er "Remind me" ekhane ashe), Eligibility (technology, deadline-er din boyos ≤ ageMax, studying hole ✕), G-02. Open thakle JobPosting JSON-LD; na-thaka slug → 404.
- Ad seed (mock): G-01, G-02.

**Step 15 ✅ Done (Internship).**
- Server: `GET /api/internships` ekhon shudhu open (deadline par na), paging `?page=&limit=` → `{ items, total, page, pageCount }`; `q` company / title / area-te mele. Notun `InternshipApplication` model (`{ userId, internshipId }` unique; stage `applied → viewed → confirmed → completed`, ba `rejected`; profile snapshot; optional institute `letter`). [internshipApplicationController.js](../jobfy-server/controllers/internshipApplicationController.js): `POST /api/me/internship-applications` (multipart: `data` JSON `{ internshipId, note }` + optional `letter` PDF/JPG/PNG 2 MB → Cloudinary raw `jobpi/internship-applications/`; deadline, seat > 0, profile lage; duplicate 409), `GET` (internship + company shoho), `DELETE /:id` (shudhu applied/viewed, letter-o muche). Seat kombe company confirm korle (Step 16). `SavedItem`-e `internship` target. Seed: Nusrat (Computer, 7th sem) → Dhaka Net, viewed.
- Page: [/internship](src/app/(site)/internship/page.tsx) design 11 — PageHero-te SearchBar (keyword + technology + **division select**; SearchBar-e notun `locationOptions` → `div` param), "N Internship Opportunities", chips All / Paid / With Hostel / Near me (viewer-er division; na thakle profile-e division dite bole), 2-col [InternshipCard](src/components/internships/InternshipCard.tsx) (bookmark, Industrial Attachment + technology chip, Duration / Stipend / Seats tile, perk, Apply), 12/page pagination. URL: `?q=&tech=&div=&f=paid&page=2`. Sidebar: How it works, I-01, "Company? Intern নিন" (employer → `/employer`, baki → `/register?role=employer`).
- Apply ([InternshipApply](src/components/internships/InternshipApply.tsx)): logged out → login, profile nai → onboarding, employer/staff-e button nai, apply kora thakle "Applied", seat 0 hole "Seat full". Modal: "Applying as" (naam · technology · semester · institute), technology na mille ba pass kora hole amber warning (block na), institute letter upload, note → success screen.
- My Applications: internship request All / Active / Closed tab-e (job-er sathe notun-age sort), tracker Applied → Viewed → Confirmed → Certificate, Withdraw; saved internship Saved tab-e. Closed = rejected ba completed.
- Baki: company confirm / joining letter / certificate Step 16 (employer Internships). Internship detail page nei — saved card list-e company search kore.

**Step 16 ✅ Done (Employer).**
- Server: notun [employerRoutes.js](../jobfy-server/routes/employerRoutes.js) `/api/employer/*` (employer role + company lage; suspended company write korte pare na). [employerJobController.js](../jobfy-server/controllers/employerJobController.js): `GET /overview?days=7|30|90|365` (KPI, ei bochhorer mash-wise application, technology top 3 + others, plan slot, 5ta job), `GET/POST /jobs`, `GET/PUT /jobs/:id`, `PATCH /jobs/:id/status` (`pause | resume | close`), `DELETE /jobs/:id` (shudhu draft). Job-e notun `draft` status ar `boostRequest` (Featured ৳499 / Urgent ৳199 / SMS ৳999; total server-e hishab, payment Step 24). Publish → diploma rule check → `pending` ba `flagged`; plan limit ([utils/plans.js](../jobfy-server/utils/plans.js): free 1, starter 5, premium 15, enterprise unlimited active job; meyad sesh hole free) par hole 403. Live job edit korle abar review-e jay. Deadline kal theke 90 din. Admin Job Approval-e draft dekhay na.
- [employerApplicantController.js](../jobfy-server/controllers/employerApplicantController.js): `GET /jobs/:id/applicants` (match % onujayi, profile snapshot + phone/email), `PATCH /applications/:id` (`viewed | shortlisted | interview | offer | rejected`; interview-e date lage, history-te jog hoy), `POST /applications/:id/view`, internship: `GET/POST /internships` (post shudhu verified company), `GET /internships/:id/requests`, `PATCH /internship-requests/:id` (confirm korle seat kome, confirmed → rejected korle seat ferot, completed shudhu confirmed theke).
- Frontend proxy: [/api/employer/[...path]](src/app/api/employer/[...path]/route.ts). Layout: [(employer)/employer/layout.tsx](src/app/(employer)/employer/layout.tsx) — Navbar + [EmployerSidebar](src/components/employer/EmployerSidebar.tsx); student → `/`, staff → `/dashboard`.
- [/employer](src/app/(employer)/employer/page.tsx) design 23: greeting, range select, 4 StatCard, [ApplicationsChart](src/components/employer/ApplicationsChart.tsx) (12 mash bar, hover tooltip, sr-only table), technology bar, plan box, My Jobs table.
- [/employer/jobs](src/app/(employer)/employer/jobs/page.tsx): tab (All / Active / In review / Paused / Drafts / Closed) + search, count, flag reason, Pause / Resume / Close / Delete draft (confirm modal).
- [/employer/jobs/new](src/app/(employer)/employer/jobs/new/page.tsx) ar `/[id]/edit` design 22 — [JobWizard](src/components/employer/JobWizard.tsx): Job Details → Requirements → Screening (max 5, yes/no / text / number / choice / date) → Boost & Publish; live preview JobCard; Save draft; "Generate with AI" ekhon template (asol AI Step 19).
- [/employer/jobs/[id]/applicants](src/app/(employer)/employer/jobs/[id]/applicants/page.tsx) design 24 — [ApplicantsBoard](src/components/employer/ApplicantsBoard.tsx): Board (New / Shortlisted / Interview / Hired, drag-drop + protiti card-e stage select) / List, Rejected alada, search, CGPA ≥, passing year, Verified only, AI rank (match %), Export CSV, detail modal (khulle viewed hoy). `/employer/applicants` → notun job-er board.
- [/employer/internships](src/app/(employer)/employer/internships/page.tsx): list + request count, notun internship modal; `/[id]` request-e Confirm / Reject / Mark completed / Cancel seat.
- Baki: stage bodlale student notification Step 17; Search Candidates, Company Profile, Billing pore (sidebar-e "soon"); boost payment Step 24.

**Step 17 ✅ Done (Messages + Notifications).**
- Server: notun model `Conversation` (recruiter = ekta application-er HR ↔ candidate thread, `applicationId` unique; direct = duijon student, `directKey` unique; group), `Message` (text / file / interviewInvite / system, `readBy`), `Notification` (180 din por TTL-e muche jay), `NotificationSetting` (_id = userId; jobs / govt / deadline / applications / social + channels). [messageController.js](../jobfy-server/controllers/messageController.js) ar [notificationController.js](../jobfy-server/controllers/notificationController.js), shob `/api/me/*` (student + employer): `GET /counts`, `GET/POST /conversations` (employer `{ applicationId }`, student `{ username }` diye notun chat), `GET /conversations/:id?after=|before=`, `POST /conversations/:id/read`, `POST /conversations/:id/messages` (JSON text ba multipart `file` PDF/JPG/PNG/DOCX 5 MB → Cloudinary raw `jobpi/messages`), `POST /messages/:id/invite` (`accepted | reschedule`, shudhu candidate), `GET /notifications?category=&before=`, `POST /notifications/read`, `DELETE /notifications/:id`, `GET/PUT /notification-settings`.
- Auto notification ([utils/notify.js](../jobfy-server/utils/notify.js), settings mene; kokhono action fail koray na): student apply korle company-r HR-ra; employer CV khulle / shortlist / interview / offer / reject korle student; interview-e nile recruiter chat-e **Interview Invitation card** (date, place, note) jay ([utils/messaging.js](../jobfy-server/utils/messaging.js)); internship request ashle company, confirm / reject / complete-e student; admin job approve / reject korle employer.
- Seed: Rakib-er 4ta chat (ABC Builders interview invite shoho, Nexa, Tanvir, "Civil Engineers BD" group) ar 8ta notification; ABC HR-er 1ta.
- Frontend: mock messages / notifications `src/data` ar `db.ts` theke baad; `/api/me/counts` mock route muche proxy-te gelo. Navbar badge ekhon live (1 min por por, focus-e, ar chat / notification porle sathe sathe — [unreadCounts.ts](src/components/site/unreadCounts.ts)).
- [/messages](src/app/(app)/messages/page.tsx) design 06 — [ChatApp](src/components/messages/ChatApp.tsx): list (search, All / Recruiters / Unread / Groups, unread count), chat (Regarding job banner + stage, Today/Yesterday divider, ✓✓ seen, interview card Accept / Reschedule, file attach, quick reply, "AI reply suggest" → `/ai` Step 19), right column (company / candidate / member card, Application Status, Shared Files). `?c=<id>` diye thread khole; 8 sec por por notun message, 30 sec por por list (polling, README 8.6). Mobile-e list ↔ chat. Student "+" diye username likhe onno student-ke message.
- [/notifications](src/app/(app)/notifications/page.tsx) design 07 — tabs All / Jobs / Govt / Applications / Social / AI (unread count), Today / Earlier, unread dot, action button (click korle read), ⋯ (Mark as read / Delete), Mark all as read, Load more. Settings card `#settings` (toggle sathe sathe save; employer-e shudhu Application updates), channel chip (In-app sob somoy on; SMS / WhatsApp / Email pochondo save hoy, pathano README 8.3), App lime card.
- Employer: Applicants detail modal-e **Message** button (recruiter chat khole), interview modal-e Place + Note.
- Baki: job alert / govt circular alert / deadline reminder notification cron-e (README 8.3, Step 24-er sathe); ~~social notification~~ Step 18-e hoyeche; WebSocket pore; message rate limit nei ekhono.

**Step 18 ✅ Done (Social Feed).**
- Server: notun model [Post.js](../jobfy-server/models/Post.js) (type `text | photo | jobTip | question | poll | jobShare`, topic `general | exam | site`, `hashtags` + lower-case `tagKeys`, poster-er technology / institute, attachments, poll, `jobId`, counter, `reportCount`, status `visible | hidden | removed`) ar [PostInteraction.js](../jobfy-server/models/PostInteraction.js): `PostReaction`, `PollVote` (ekjon ekbar, bodlano jay na), `PostComment`, `PostReport` (5ta report-e post auto-hide), `Follow` (user ba company). `SavedItem`-e notun `post` target.
- [feedController.js](../jobfy-server/controllers/feedController.js). Public ([feedRoutes.js](../jobfy-server/routes/feedRoutes.js), `optionalAuthenticate`): `GET /api/feed?view=all|network|tech|exam|tips|site|poly|qa|saved|mine&tag=&tech=&author=&before=` (10ta, `before` cursor), `GET /feed/trending` (30 diner top hashtag), `GET /feed/posts/:id`, `GET /feed/posts/:id/comments`. `/api/me/*` (student + employer): `GET /feed/sidebar` (profile card-er sonkha + "Add to your feed"), `POST /posts` (multipart `data` JSON + 6ta photo → WebP + 1ta PDF, 5 MB; din-e 15ta post; employer post company hisebe dekhay; active job attach kora jay), `DELETE /posts/:id`, `POST /posts/:id/react|vote|comments|share|report`, `DELETE /comments/:id`, `POST /follow`.
- Social notification (Step 17-er baki): comment, react (1 / 10 / 50 / 100… te), follow — Settings-e Social on korle (default off).
- Seed: design 04-er post (Tanvir PDF note, ABC job post, Nusrat poll, Mahfuz tip…), 2 comment, spam post-e 3 report, 3 follow. `TECH_LABEL` ar `parseHashtags` ekhon [utils/jobpi.js](../jobfy-server/utils/jobpi.js)-e.
- Frontend: mock posts / reports / trending, `/api/posts/*`, `lib/legacy.ts`, `components/pages/feed` muche dewa. [db.ts](src/lib/db.ts): `listFeed`, `getFeedPost`, `trendingHashtags`, `getFeedSidebar`. Public read proxy [/api/feed/[[...path]]](src/app/api/feed/[[...path]]/route.ts) (`proxyToApi`-e notun `optionalAuth`).
- Page [/feed](src/app/(site)/feed/page.tsx) design 04 (public, login chara pora jay; write-e login-e pathay): left profile card (Followers / Recruiter views / Applications, BTEB chip; employer-e company card) + nav (Home Feed, My Network, `<Polytechnic> Group`, `<Technology> Engineers BD`, Exam Q&A, Saved Posts, My Posts); tabs For You / technology / Exam Prep / Job Tips / Site Life / My Polytechnic (xl-er niche nav-er baki gulo-o tab-e). [components/feed/](src/components/feed/): Composer (Photo / Job Tip / Ask Question / Poll, topic chip, employer-er job attach), PostCard (badge, hashtag link `?tag=`, PDF + photo grid "+N", job card Apply, poll vote → %, Helpful/Like, comment, share link `/feed?post=<id>` + count, Save, ⋯ Copy link / Report / Delete), comments, Load more, F-01 prothom post-er por, right: Trending, Exam Calendar (dark, Practice MCQ with AI), Add to your feed (Follow), F-02.
- Baki: Feed Moderation admin page (hidden / reported post, AI spam score) Step 22; `/u/[username]` profile (author link, "Recent Posts") Step 20 — tai "My Profile" ekhon `/onboarding`-e jay; photo lightbox; hashtag autocomplete.

**Step 19 ✅ Done (Ask AI).**
- Server: `@google/genai` (Gemini). `.env`-e `GEMINI_API_KEY` (na thakle built-in uttor — "demo mode"), `GEMINI_MODEL` (default `gemini-2.5-flash`), `AI_DAILY_LIMIT` (default 25 / din, Dhaka time-e rat 12-ta reset). Key shudhu server-e thake; frontend-er purono `/api/ai/chat` route ar `@google/genai` package muche dewa.
- Model [AiChat.js](../jobfy-server/models/AiChat.js): `AiChat` (title, job / circular context, message-e `cards` [job / circular + match %], `tip`, `offline`; max 80 message) ar `AiUsage` (user + din, TTL). [utils/ai.js](../jobfy-server/utils/ai.js): Gemini call, quota (atomic; error hole ferot), profile + matching listing prompt-e, reply-r `[[job:id]]` tag theke card, `TIP:` line.
- [aiController.js](../jobfy-server/controllers/aiController.js), `/api/me/*`: `GET /ai/usage`, `GET /ai/chats`, `GET|DELETE /ai/chats/:id`, `POST /ai/messages` (`{chatId?, text, job?, circular?}`), `POST /ai/reply-suggest` (Messages), `POST /ai/cover-note` (student, Apply). Employer: `GET /api/employer/ai/usage`, `POST /api/employer/ai/job-description` (JSON: description / responsibilities / requirements / benefits / skills).
- Key chara built-in uttor: profile ar division onujayi job card, technology-wise viva prosno, SAE syllabus, DB theke gor salary, CV tips. Cover note / JD key chara 503 dey, frontend tokhon template draft-e fire jay.
- Error middleware: `httpError` diye bana 5xx message-o ekhon client-e jay (jemon "AI ekhon bondho").
- Page [/ai](src/app/(app)/ai/page.tsx) design 05 — [AskAiApp](src/components/ai/AskAiApp.tsx): left history (Today / This week / Earlier, New Chat), chat (welcome, card + match %, lime tip, typing, quick prompt, attach / mic "শীঘ্রই আসছে", disclaimer), right AI Career Tools (5ta) + Daily limit card. `?c=<chat>`, `?job=<slug>` / `?circular=<slug>` (`&mode=prep` = viva / exam prep), `?q=` prefill. Staff `/dashboard`-e jay. [AiText](src/components/ai/AiText.tsx) safe markdown (bold, list).
- Onno jaygay AI: Apply-r **Write with Jobpi AI** (cover note), JobWizard-er **Generate with AI** (aage overwrite confirm), Messages-er **AI reply suggest** (3ta chip, text box-e boshe).
- Baki: streaming reply; CV / file upload AI-te; voice; Pro plan-e unlimited (Step 24 payment); Mock Viva / SAE MCQ alada page na — chat-ei hoy.

**Step 20 ✅ Done (Profile, Edit Profile, Settings).**
- Server — device session: notun model [Session.js](../jobfy-server/models/Session.js) (device "Chrome · Windows", IP, lastSeenAt, TTL). Login / register-e [startSession](../jobfy-server/utils/authUser.js) row banay, token-e `sid` thake; `authenticate` protita request-e session check kore (lastSeen 5 min por por update). **Purono token (sid chara) ar chalbe na — deploy-er por sobaike ekbar login korte hobe.** Logout ekhon shudhu ei device; password change-e baki sob device logout, ei device notun token pay (proxy cookie-te boshay). Ban / admin password reset (tokenVersion bump) hole User post-save hook sob session muche dey. Next login route visitor-er user agent / IP `X-Client-UA` / `X-Client-IP` header-e pathay ([clientHeaders](src/lib/server.ts)).
- Server — [accountController.js](../jobfy-server/controllers/accountController.js), `/api/me/account` (student + employer): `GET` (account + privacy + sessions), `PUT /general` (username, email, mobile; email / mobile bodlate current password, notun mobile unverified; reserved username block), `PUT /password` (authController.changePassword — ekhon kompokkhe 1ta number lage, ager password abar na), `PUT /privacy` (`profile: public | members`, `searchable`, `openToWork`), `DELETE /sessions/:id`, `POST /sessions/revoke-others`, `DELETE /` (password + "DELETE"; profile, CV, photo, saved, notification, AI chat, follow muche, post removed; user row "Deleted user" naam-e inactive thake jate application / message-e naam thake).
- Server — User-e `privacy`, `deletedAt`; CandidateProfile-e `languages`. Profile `PUT` notun step `education` (SSC / HSC / BSc) ar `certificates`; `basic` step Edit Profile theke headline / about / Facebook / LinkedIn-o ney (link host check). CV link ekhon shudhu nije ar employer pay (`hasCv` baki sobai). Notun `GET /api/people/:key/page` (optional login): person, profile, company (employer), followers / following / posts, 3ta recent post, viewer-er Follow / Message permission; "Only members" profile logout obosthay `locked`.
- Page [/u/[username]](src/app/(site)/u/[username]/page.tsx) design 15 (public, SEO metadata; members-only / faka profile noindex): cover + boro avatar, BTEB Verified, Open to work, headline, division / institute / followers, Message (student ↔ student) / Follow / Download CV (employer-ke), nijer hole Settings + Edit profile; About, Education (diploma + SSC/HSC), Experience & Attachment (mash hisab), Skills, Certificates; right Quick Info (technology, passing year, experience, salary, area, languages), Recent Posts (`/feed?post=`), Profile link copy. `/profile` → nijer `/u/<username>`; feed card-er "My Profile"-o oikhane.
- Page [/profile/edit](src/app/(app)/profile/edit/page.tsx) design 17 — [EditProfileApp](src/components/profile/EditProfileApp.tsx): Basic Info · Education · Experience · Skills · CV & Documents · Job Preferences · Privacy (`?section=`). Setup Profile-er form-i reuse (`EditModeProvider` → heading "Basic Info", footer Cancel / Save Changes); notun [ListForms](src/components/profile/ListForms.tsx) (SSC/HSC/BSc, certificate), [CvUpload](src/components/onboarding/CvUpload.tsx), Preferences-e Languages chip. Dark card "80% · Photo ও CV যোগ করলে ১০০% হবে". Diploma details na thakle onboarding-e pathay.
- Page [/settings](src/app/(app)/settings/page.tsx) design 18 — [AccountSettingsApp](src/components/settings/AccountSettingsApp.tsx): General, Change Password (label-left, 4-bar strength), Two-Factor (toggle "শীঘ্রই আসছে" — SMS Step 24), Active Sessions (Active now / Log out / sob onno device logout), Notifications (NotificationSettingsCard reuse), Privacy ([PrivacyForm](src/components/settings/PrivacyForm.tsx), Edit Profile-eo), Delete account modal. Scroll korle nav active hoy.
- Baki: Forgot password / OTP verify / 2FA (SMS, Step 24); `searchable` employer candidate search-e lagbe (Step 22); employer-er company page edit (Step 22 — employer sidebar "Company Profile"); session-e IP theke location nei.

**Step 21 ✅ Done (Pricing, About, Contact, Blog, Company Profile).**
- Server — Pricing: [utils/plans.js](../jobfy-server/utils/plans.js)-e `PLAN_CATALOG` (Free / Starter / Premium "Most popular" / Enterprise — feature, dam, listing din, limit), `YEARLY_DISCOUNT` 20%, `AD_RATES`; `GET /api/site/pricing`. Frontend-er mock plan (`src/data/monetization.ts`) muche dewa — ekhon server-i ekmatro source.
- Server — Contact / Newsletter ([siteContentController.js](../jobfy-server/controllers/siteContentController.js)): `POST /api/site/contact` (type jobseeker / employer / advertise / report, subject, plan, job link; login thakle user link hoy; IP prati ghontay 5ta) → notun model [ContactMessage](../jobfy-server/models/ContactMessage.js) (admin inbox Step 22). `POST /api/site/newsletter` → [NewsletterSubscriber](../jobfy-server/models/NewsletterSubscriber.js) (email unique). Next proxy [/api/site/[action]](src/app/api/site/[action]/route.ts) (shudhu `contact`, `newsletter`); proxy ekhon visitor-er UA / IP header pathay.
- Server — Blog: `Blogs` model-e `authorName`, `featured`, `readMinutes` (save-e text theke auto), `views`, `likes`, `comments`, `circularId` (article-er niche "View Circular" card). Notun [BlogInteraction](../jobfy-server/models/BlogInteraction.js) (`BlogLike`, `BlogComment`); SavedItem-e `blog`. Public route [blogPublicRoutes.js](../jobfy-server/routes/blogPublicRoutes.js) `/api/blog`: `GET /` (`category`, `q`, `page`; page 1-e featured + Popular 4ta), `GET /:slug` (h2-te id bosiye "On this page" TOC, related 3ta — same category age, circular, viewer liked / saved), `POST /:slug/view`, comments `GET / POST / DELETE` (minute-e 10tar beshi na), `POST /:slug/like` (toggle). Dashboard CRUD (`/api/blogs`) aager motoi. Seed: 6ta article ([seed-data/blogs.js](../jobfy-server/scripts/seed-data/blogs.js), sanitizer diye) + demo comment / like.
- Server — Company Profile ([companyPageController.js](../jobfy-server/controllers/companyPageController.js)): `GET /api/companies/slug/:slug/page` (optional login; company — documents chara, open job, internship, review, company post, follower / offer sonkha, hiring technology, viewer follow / message / review state; suspended company 404). Notun model [CompanyReview](../jobfy-server/models/CompanyReview.js) (user prati company-te 1ta; save / delete-e Company `rating` / `reviewCount` abar hishab) — `PUT|DELETE /api/me/companies/:id/review` (student), `GET /api/companies/:id/reviews`. **Message HR**: `POST /api/me/companies/:id/message` — shudhu je student oi company-te apply koreche, tar application thread khule (spam thekate; na korle 403 "apply korle message korte parbe"). **Get job alerts** = company follow; admin job approve korle follower-ra notification pay ("ABC Builders notun job diyeche"). Frontend-er mock `companyReviews` muche dewa.
- Page [/pricing](src/app/(site)/pricing/page.tsx) design 25 — [PricingPlans](src/components/marketing/PricingPlans.tsx) Monthly / Yearly (−20%), "Current plan" (logged-in employer), paid plan → Contact form (`?type=employer&subject=plan&plan=premium`); `#advertise` ad rate table + Request ad slot. Payment (bKash / SSLCommerz) Step 24 — ekhon team call kore activate kore.
- Page [/about](src/app/(site)/about/page.tsx) design 08 — stat card server-er site stats theke, mission + slogan, values, journey, team (placeholder naam — asol naam / photo dite hobe).
- Page [/contact](src/app/(site)/contact/page.tsx) design 20 — info card (phone shudhu `NEXT_PUBLIC_SUPPORT_PHONE` set thakle dekhay), map → Google Maps, [ContactForm](src/components/marketing/ContactForm.tsx) (type chip, login thakle naam / phone / email age theke bhora, Report-e job link), FAQ accordion.
- Page [/blog](src/app/(site)/blog/page.tsx) design 09 — featured card, category chip (`?category=`), 2-column grid, search (`?q=`), Popular Posts, B-01 / B-02 ad, Newsletter, pagination. [/blog/[slug]](src/app/(site)/blog/[slug]/page.tsx) design 10 — Share / Save / Like / Comment rail, article HTML ([globals.css](src/app/globals.css) `.blog-content`: table, tip box, ✓ list), majhkhane B-03 ad, tag, circular card, [BlogComments](src/components/blog/BlogComments.tsx), sticky [TOC](src/components/blog/BlogToc.tsx) + B-04, Related Articles; SEO metadata + `BlogPosting` JSON-LD. Cover na thakle category gradient + icon.
- Page [/company/[slug]](src/app/(site)/company/[slug]/page.tsx) design 21 — cover, logo, Verified / plan badge, rating; Follow / Message HR ([CompanyActions](src/components/company/CompanyActions.tsx)); tab URL-e (`?tab=jobs | internships | reviews | posts`); About + photo, Open Positions (job → Job Details, internship → Internship list), What employees say + student-er [ReviewForm](src/components/company/ReviewForm.tsx); right Company Info, Hiring now / Get job alerts, C-01 ad; `Organization` JSON-LD. Company HR nije dekhle "Manage jobs".
- Ad: B-01…B-04, C-01 slot-er demo ad ekhono frontend mock-e (`src/data/monetization.ts`) — Ad system Step 23-e server-e jabe.
- Baki: admin-e Contact inbox / newsletter list (Step 22); blog author profile; company photo upload ar company page edit (Step 22); review moderation (admin hide) Step 22; plan payment (Step 24).

**Step 22 ✅ Done (Dashboard baki: Overview → Companies → Candidates → Circulars → Blog → Feed → Ads → Payments).**
- Overview (6.1, design 30) [OverviewAdmin](src/components/dashboard/OverviewAdmin.tsx): `GET /api/admin/overview?days=7|30|90` ([adminOverviewController.js](../jobfy-server/controllers/adminOverviewController.js)) — 4 KPI (live job, engineer, company, revenue; ager period-er sathe %), 12 mash application + notun job dual bar, Needs your action (job / company / BTEB / reported post), technology, top division, recent activity, quick add. Sidebar badge-e ekhon Companies (pending), Candidates (BTEB queue), Social Feed (open report).
- Companies (6.3, design 32) [CompaniesAdmin](src/components/dashboard/CompaniesAdmin.tsx): tab All / Verified / Pending / Premium / Suspended, industry filter, right panel-e document, HR, admin note (company dekhe na), Approve & Verify / Request more / Reject / Suspend / Restore (karon company notification pay; suspend-e live job pause), manual plan set, Add Company. Employer side-e [/employer/company](src/app/(employer)/employer/company/page.tsx) — company profile edit, document (Trade License / TIN / office photo) ar photo upload ([employerCompanyRoutes.js](../jobfy-server/routes/employerCompanyRoutes.js)).
- Candidates (6.4, design 33) [CandidatesAdmin](src/components/dashboard/CandidatesAdmin.tsx): 4 KPI, tab All / Verification queue / Job-ready (80%+) / Students / Banned, naam / phone / roll search + technology / institute, BTEB Verify / Reject, Ban / Unban (sob session logout), Export CSV, Send notice (in-app).
- Govt Circulars (6.5, design 34) — server [adminCircularController.js](../jobfy-server/controllers/adminCircularController.js): `GET/POST /api/admin/circulars`, `GET/PUT/DELETE /:id`, `PATCH /:id/stage`, `POST /:id/pdf` (PDF raw / JPG-PNG, 5 MB), `GET /audience?technology=` (in-app user + phone-wala user, SMS খরচ ≈ ৳1.2/SMS). `GovtCircular`-e notun `draft`, `urgent`, `featured`, `timeline` (admit / exam / viva / result + date + note), `metaDescription`, `reminders` (3 / 1 / 0 din), `notifiedAt`. **Draft kokhono public-e jay na** — model-er query hook sob `find` / `count`-e `draft` lukay; admin route `setOptions({ withDrafts: true })` dey. Publish-e "Notify" on thakle oi technology-r student-ra ekbar in-app notification pay (Govt alert setting mene). Exam timeline-er exam (na thakle admit) date-i `examDate`. Featured open circular Home / list-e age. Page: [/dashboard/circulars](src/components/dashboard/CircularsAdmin.tsx) (tab + count, search, technology, stage quick change, delete) ar [/new, /[id]](src/components/dashboard/CircularForm.tsx) design 34 moto. Public card-e Urgent badge, detail-e meta description.
- Blog & Pages (6.6, design 35) [BlogAdmin](src/components/dashboard/BlogAdmin.tsx): tab Blog posts (table: category, status, views · likes · comments, Featured) / Comments (search, delete — `GET/DELETE /api/admin/blog/comments`) / Categories (count + views). Editor ([BlogPostForm](src/components/blogs/BlogPostForm.jsx)) CKEditor-i thaklo; category ekhon jobpi-r 6ta (design 09), notun field Author, Featured, Govt circular card. "Pages" tab, Tiptap custom block, AI assist kora hoy ni.
- Feed Moderation (6.7, design 36) — server [adminFeedController.js](../jobfy-server/controllers/adminFeedController.js) + [utils/moderation.js](../jobfy-server/utils/moderation.js): `GET /api/admin/feed/overview` (4 KPI + tab count), `/posts?tab=reported|flagged|hidden|all`, `POST /posts/:id/action` (`remove | restore | dismiss | warn | ban`; remove / ban-e `delete` permission), `/comments`, `/hashtags`, `GET/PUT /settings` (rules, blocked keyword, pinned hashtag — SiteSettings-e). Post-e notun `spamScore`, `spamReasons`, `hiddenBy` (`reports | filter | approval | admin | author`). **"AI" spam score asole rule-based** (blocked word, phone, link, taka / leak / inbox bait, shouting) — model call na. Rule gulo feed-e enforce hoy: phone number block (400), notun account (7 din) link block, score ≥ 80% ba poll approval hole post `hidden` hoye review-e jay (Composer-e "review-e ache" dekhay), comment-e blocked word / spam hole 400, auto-hide N report por (default 5, admin bodlate pare), pinned hashtag Trending-e age. Warn / remove-er notification setting chara sob somoy jay.
- Ads & Sponsors (6.8, design 37) — notun model [Ad.js](../jobfy-server/models/Ad.js) (campaign: advertiser, creative text + optional image, `slots[]`, start / end, technology / division targeting, price, `awaiting | active | paused`, views / clicks) ar slot list [utils/adSlots.js](../jobfy-server/utils/adSlots.js) (16 slot, protitar capacity). [adminAdController.js](../jobfy-server/controllers/adminAdController.js): `GET/POST /api/admin/ads` (multipart `data` + `image`), `PUT/DELETE /:id`, `POST /:id/action` (`approve` → paid Payment invoice banay + chalu, `pause`, `resume`, `renew` +7…90 din). Slot capacity overlap check (full hole 409). Public `GET /api/ads/slot/:slotId?technology=&division=` — beshi targeted ad age, soman hole rotate. Frontend-er mock ad (`src/data/monetization.ts`, `db.ts` store) muche dewa; `getActiveAd` ekhon server theke (fail hole null). Seed: ager 12ta creative campaign hisebe + 1ta awaiting payment. Page [AdsAdmin](src/components/dashboard/AdsAdmin.tsx): slot card (fill bar, full = lal), campaign table (status: Running / Expires in N days / Starts / Awaiting payment / Paused / Ended), Approve / Renew / Pause / Edit, Auto-expiry banner → Expiring tab, right-e New campaign form.
- Plans & Payments (6.9, design 38) — [adminPaymentController.js](../jobfy-server/controllers/adminPaymentController.js): `GET /api/admin/payments?month=&q=&status=` (4 KPI: revenue, paying company, ad revenue, unpaid — ager mash-er sathe), `GET /export` (CSV), `GET /setup` (plan + company count + gateway), `POST /` (manual entry; paid subscription → company plan chalu / barano + HR notification), `PATCH /:id` (paid / failed / unpaid; paid invoice ar bodlay na), `PUT /plans/:id` (naam, tagline, dam, listing din, feature, Most popular — notun model [Plan.js](../jobfy-server/models/Plan.js), Pricing page `planCatalog()` diye eta pore), `PUT /gateways`. Job limit (active job sonkha) code-ei ([utils/plans.js](../jobfy-server/utils/plans.js)). Page [PaymentsAdmin](src/components/dashboard/PaymentsAdmin.tsx): month select, Export, Payment entry modal (`?new=1` diye Overview theke khole), transaction table + Mark paid / failed, Employer plans Edit, gateway toggle (asol checkout Step 24).
- `seedMenus.js`-e `circulars`, `feed`, `ads`, `payments` (ar `companies`, `candidates`) ekhon `active: true` — **`npm run seed:menus` abar chalao**, tarpor role-e notun menu-r permission dao. `npm run seed` abar chalale ad campaign dhukbe.
- Server: `/api/admin`-e JSON limit 64kb; raw upload helper `uploadRaw` / `deleteRaw` ekhon [utils/cloudinaryUpload.js](../jobfy-server/utils/cloudinaryUpload.js)-e.
- Baki: Analytics, Internships admin, Notifications, Ask AI Settings page (sidebar-e ekhono off); Contact inbox / newsletter list; company review hide; Activity page ekhono `legacy/ui` — tai `src/components/legacy/` delete kora hoy ni; reminder / SMS / Facebook auto-post (Step 24); ad view / click count + max 3 ad / page (Step 23 ✅).

**Step 23 ✅ Done (Ad system — Section 7).**
- Server: public ad route ekhon alada [adController.js](../jobfy-server/controllers/adController.js) + [routes/adRoutes.js](../jobfy-server/routes/adRoutes.js) (`/api/ads`): `GET /slot/:slotId?technology=&division=&exclude=id,id` (`exclude` = page-e already thaka campaign), `POST /:id/view` { slotId } → 204, `POST /:id/click` { slotId } → `{ url }` (DB-r URL, request-er na — open redirect hoy na). Count hoy shudhu chalu campaign-er nijer slot-e; bot user agent (bot / crawl / preview / headless / curl…) ar eki IP + campaign + slot 30 min-e ekbar-er beshi count hoy na (memory dedupe), IP prati minute-e 60 event (express-rate-limit, `X-Client-IP` diye). Notun model [AdStat](../jobfy-server/models/AdStat.js) — campaign × slot × Dhaka din-e views / clicks (unique index); `Ad.views / clicks` lifetime total.
- Advertiser report: `GET /api/admin/ads/:id/report?days=7|14|30|90` (period + lifetime views / clicks / CTR, din-wise, slot-wise) ar `/report/export` (CSV, advertiser-ke pathano jay). Campaign delete hole tar AdStat-o muche jay. Seed: protita campaign-er total din-e bhag kore AdStat row (`npm run seed`); seed ad-er link `/pricing#advertise`.
- Frontend: [AdSlot](src/components/ui/AdSlot.tsx) ekhon client component — ad-er 50% 1 second screen-e thakle ekbar view pathay (IntersectionObserver, tab session-e ekbar), CTA / image link `/api/ads/:id/click?slot=` diye jay ([route](src/app/api/ads/[id]/[event]/route.ts): server-e click count kore DB-r URL-e 302; `https://` ba site-er `/path` chara onno kichu hole Home). Link `rel="sponsored nofollow"`. Upload kora image thakle image creative, na thakle text card; protita ad-e "Sponsored" label + "AD · slot · size" chip.
- Shared helper [src/lib/ads.ts](src/lib/ads.ts): `toAdView` (protita page-er nijer copy muche dewa) ar `pageAds(...)` — ek page-e ek campaign ekbar, max **3ta** ad (`MAX_ADS_PER_PAGE`). Ekhon kono page-e 2tar beshi slot nei (Jobs: J-01 shudhu 5th listing-er pore ekbar + J-02).
- House ad: khali J-02, G-02 (circular list), B-01 sidebar-e jobpi-r nijer "Advertise on jobpi" card → `/pricing#advertise` (count hoy na, ad limit-e dhore na).
- Admin [AdsAdmin](src/components/dashboard/AdsAdmin.tsx): Views / Clicks column-e CTR; click ba "···" → Report — [AdReport](src/components/dashboard/AdReport.tsx) modal (7 / 14 / 30 / 90 din, KPI, din-wise view bar chart hover-e views · clicks · CTR, table view, slot-wise table, Export CSV).
- P-01…P-03, N-01 slot kora hoy ni — oi page-gulo (design 40-er profile / notification slot) ekhono nei; `utils/adSlots.js`-e add korle admin-e chole ashbe.
- Baki: view dedupe memory-te (serverless-e instance prati) — production-e Redis lagle; ad image upload size / ratio check nei.

**Step 24 ✅ Done (SMS, payment, BTEB, realtime, SEO, rate limit — Section 8).** Bairer service gulo env key chara bondho thake; key dile kono code bodlate hoy na.
- SMS gateway — [utils/sms.js](../jobfy-server/utils/sms.js): BD bulk-SMS provider-er HTTP API (`api_key`, `senderid`, `number`, `message`). `SMS_PROVIDER=http` + `SMS_API_URL`, `SMS_API_KEY`, `SMS_SENDER_ID` (optional `SMS_SUCCESS_MATCH`) na thakle SMS jay na — server log-e "simulated" (dev), [SmsLog](../jobfy-server/models/SmsLog.js)-e sob SMS (OTP-r text na), 180 din.
- OTP — [utils/otp.js](../jobfy-server/utils/otp.js) + [Otp](../jobfy-server/models/Otp.js) (code-er HMAC hash, 10 min, 5 bar bhul, 60 s-e ekbar, ghontay 5ta). **Forgot password**: [/forgot-password](src/app/(auth)/forgot-password/page.tsx) (login-er "Forgot password?" link) → `POST /api/auth/password/forgot` (account thakuk ba na, eki uttor) → `/reset` (code + notun password; sob device logout, mobile verified). **Mobile verify**: Settings → General-e "SMS code pathao" → `POST /api/me/phone/send-code`, `/verify` ([otpController.js](../jobfy-server/controllers/otpController.js)). Number bodlale abar unverified.
- SMS alert: `notify(..., { sms })` — Notification Settings-e "SMS" channel on + verified mobile hole SMS-o jay. Admin circular publish-e "Notify" (SMS-o) — audience-er SMS sonkha ekhon shudhu opt-in + verified.
- Daily cron — [cronController.js](../jobfy-server/controllers/cronController.js) `GET /api/cron/daily` (`Authorization: Bearer CRON_SECRET`; server [vercel.json](../jobfy-server/vercel.json)-e protidin 03:00 UTC = 9am Dhaka): save kora circular-er deadline reminder (admin-er 3 / 1 / 0 din), save kora job-er kal deadline (apply na korle), notun live job-er job alert (technology + pochonder division; Job-e notun `alertedAt`), paid plan 3 din por shesh hobe → employer. [ReminderLog](../jobfy-server/models/ReminderLog.js) diye ek reminder ekbar-i.
- Payment — Employer [/employer/billing](src/components/employer/BillingApp.tsx) (sidebar "Billing & Plan" ekhon chalu; Pricing-e logged-in employer-er paid plan button ekhane ane): current plan, Monthly / Yearly (−20%), invoice list. Duita upay ([billingController.js](../jobfy-server/controllers/billingController.js)): **SSLCommerz** hosted checkout (card, bKash, Nagad, Rocket) — `SSLCZ_STORE_ID`, `SSLCZ_STORE_PASSWORD`, `SSLCZ_LIVE=true` (na dile sandbox), `API_PUBLIC_URL` (callback) — IPN / return-e validation API diye `val_id` check, amount + BDT mile, risk flag hole admin review, tarpor invoice paid + plan chalu (idempotent). **bKash Send Money** — `BKASH_NUMBER`, employer TrxID dey → invoice "Checking" (unpaid), admin Plans & Payments-e Mark paid. Admin gateway toggle o env duitai lage. Boost payment (Featured / Urgent) ekhono manual.
- BTEB verify: BTEB-er public API nei — admin Candidates-er Verification queue-i (Step 22) asol upay; API pele `adminCandidateController`-e jog kora jabe.
- Realtime: polling (Messages 8 s / list 30 s, badge 60 s, tab lukano thakle bondho) — Vercel serverless-e WebSocket chole na; dorkar hole Pusher / Ably.
- SEO: [sitemap.ts](src/app/sitemap.ts) (static page + live job, circular, blog, verified company — `GET /api/site/sitemap`), [robots.ts](src/app/robots.ts) (app / dashboard / API / auth bad), root layout-e `metadataBase` ([src/lib/site.ts](src/lib/site.ts), `NEXT_PUBLIC_SITE_URL`; staging-e `NEXT_PUBLIC_NOINDEX=1`), JobPosting JSON-LD-e `url`, `identifier`, `directApply` + job page canonical.
- Rate limit: `TRUST_PROXY` (server `trust proxy`), visitor IP [utils/clientIp.js](../jobfy-server/utils/clientIp.js) — Next `X-Client-IP` shudhu `X-Proxy-Secret` = `PROXY_SECRET` (duita server-e eki) mile gele bishshash kore; login / register / forgot password / ad event ei IP-e. Apply ghontay 30ta, message minute-e 20ta (account prati). AI daily limit Step 19-e ache.
- Baki (production-e): 2FA login OTP; WhatsApp / email alert; bKash tokenized API (merchant account lagbe); boost online payment; ad view dedupe / rate limit memory-te (Redis); Facebook auto-post.

**Login + Telegram ✅ (Step 24-er por).**
- Login / Sign up: Job Seeker / Employer tab ar nei — login ekta-i, account nijei role jane. Sign up default job seeker; form-er niche "Employer account খোলো" (`/register?role=employer`). Facebook button soriye dewa.
- Mobile code login: `POST /api/auth/otp/send`, `/verify` ([otpController.js](../jobpi-server/controllers/otpController.js)) — shudhu student / employer; staff password diye. SMS gateway na thakle production-e button lukano, dev-e code server log-e.
- Google login: [googleAuth.ts](src/lib/googleAuth.ts) + [googleController.js](../jobpi-server/controllers/googleController.js) — authorization code + PKCE. Notun user → `/register/google` (role + mobile). Oi email-e age theke account thakle ekbar password diye connect. Google-only account-er password nei (`passwordSet: false`): Settings-e password set / mobile bodlano / delete-er jonno 15 minute-er moddhe kora login lage.
- Telegram auto-post: Dashboard → Site Settings → Telegram auto-post ([TelegramAdmin](src/components/dashboard/TelegramAdmin.tsx), [utils/telegram.js](../jobpi-server/utils/telegram.js)). Admin job approve korle channel-e jay, ek job ekbar-i. Rate limit hole queue-te thake (porer approve, daily cron ba "Send pending"). Bot token DB-te encrypted (key `JWT_SECRET` theke — oita bodlale token abar dite hobe).

**Server-e notun model (Step 8 theke, je step-e lage):** `CandidateProfile`, `Company`, `CompanyReview`, `Job`, `GovtCircular`, `Internship`, `Application`, `SavedItem`, `Post`, `PostReaction`, `PollVote`, `PostComment`, `PostReport`, `Follow`, `Conversation`, `Message`, `Notification`, `AiChat`, `AiUsage`, `Session`, `ContactMessage`, `NewsletterSubscriber`, `BlogLike`, `BlogComment`, `Ad`, `AdStat`, `Plan`, `Otp`, `SmsLog`, `ReminderLog`, `SiteSettings`. Blog-er jonno server-er `Blogs` model-i use hobe (alada `BlogPost` model na). Index: `Job { status, technology, division, deadline }`, `slug` unique, `Application { userId, jobId }` unique.

**Seed:** server-e `scripts/seed.js` — `src/data/*`-er data (design-er naam/sonkha) + demo login Mongo-te dhukabe. `npm run seed` diye abar chalano jabe.

**Step 8 ✅ Done (backend connect).**
- Server: model `Company`, `Job`, `GovtCircular`, `Internship`, `SiteSettings` (marketing `stats` shoho). Id string (`j-1`, `c-abc`, notun gulo 24-char hex), jate mock-e thaka application / saved / post same job-ke point kore. Public route ([routes/jobpiRoutes.js](../jobfy-server/routes/jobpiRoutes.js)): `POST /api/jobs/search`, `POST /api/listings/search` + `/facets`, `GET /api/jobs/:id`, `/jobs/slug/:slug`, `/jobs/:id/similar`, `POST /jobs/:id/view`, `GET /api/circulars` (+ `/deadlines`, `/slug/:slug`), `/api/internships`, `/api/companies` (+ `/:id`, `/slug/:slug`), `/api/site/settings`, `/api/site/stats`. Pending job public na; company `documents` ar `blockedKeywords` public response-e ashe na.
- Search: filter Mongo-te (index), match / featured sort ar paging server-e JS-e (job + circular duita collection mile). Match sort-er score [utils/matchScore.js](../jobfy-server/utils/matchScore.js) — frontend [match.ts](src/lib/match.ts)-er sathe weight same rakhte hobe. Step 11 theke server login student-er nijer profile pore (body-r profile ar ney na).
- Seed: `npm run seed` (demo record upsert; site settings shudhu na thakle, `-- --force` dile overwrite). `npm run seed:menus` jobpi sidebar banay; na-bana page `isActive: false`. `-- --prune` dile list-er baire menu lukay — **shared DB hole eta chalabe na**.
- Frontend: [src/lib/server.ts](src/lib/server.ts) (`api` / `apiOrNull`, `API_URL` ba `NEXT_PUBLIC_API_URL`). [db.ts](src/lib/db.ts)-er company/job/listing/circular/internship/site function server call kore; application/feed join-e `getJob` / `getCompany` (request-e cached). Unused `createJob`/`updateJob`/`deleteJob`/`updateCompany`/`updateSiteSettings` muche dewa — Step 10/16-e server route hisebe ashbe.
- `MONGODB_URI`-te database name dao (jemon `.../jobpi`), na hole sob `test` DB-te jabe.

**Server-e age thik korte hobe:**
- ~~`scripts/seedMenus.js`-e onno project-er menu~~ — Step 8-e jobpi menu diye replace kora hoyeche.
- `express.json` limit `20kb` — job description, blog body, post-er jonno kom; oi route gulote limit barate hobe.
- `dashboardRoutes.js` `/overview` placeholder data dey — Admin Overview (6.1)-er real KPI query lagbe.

---

## 3. Public pages (logout obosthay dekha jay)

Protita page: design dekhe → static UI with seed data → API connect → loading/empty state → mobile check.

| # | Page | Route | Design | Main sections |
|---|---|---|---|---|
| 3.1 | Home | `/` | [01](design/01%20Home.png) | Hero (title, Bangla sub, SearchBar, popular chips, orbit illustration + floating stat card) · dark stats strip (2,140+ Live Jobs…) · AdSlot H-01 · Browse by Department (10 technology card, first one green) · Govt Job Circulars (boro dark card with countdown + list of 4) · Latest Diploma Jobs (filter tabs + 6 JobCard grid + H-02 native) · Built for Diploma Engineers (4 feature card) · "Hiring Diploma Engineers?" CTA band |
| 3.2 | Find Jobs | `/jobs` | [02](design/02%20Find%20Jobs.png) | SearchBar · left Filters (Job Type, Technology, Experience, Passing Year/CGPA, Salary range, Division) · center "Showing 1,658 Diploma Jobs" + sort + active filter chips + JobListCard (match ring, Ask AI, Apply, bookmark) + J-01 every 5th + pagination · right: profile strength card, Upcoming Deadlines, J-02, Job Alert lime card |
| 3.3 | Job Details | `/jobs/[slug]` | [03](design/03%20Job%20Details.png) | Header card (gradient top border, tags, salary, bookmark/share/Apply, deadline, meta row) · Job Overview 6 tile · Responsibilities · Requirements + skill chips · "Prepare with AI" mint band · right: Eligibility Check (dark, per-row Match), How to Apply stepper, Similar Jobs, D-01 |
| 3.4 | Govt Circular | `/govt-circular` | [12](design/12%20Govt%20Circular.png) | PageHero · G-01 · tabs Open/Admit Card/Exam Date/Result/Expired + technology select · CircularCard (days left + deadline progress bar color by urgency, Circular PDF / Remind / Prep with AI, Apply Guide) · right: Exam Tracker, Circular Alert (lime), G-02 300×600 |
| 3.5 | Internship | `/internship` | [11](design/11%20Internship.png) | PageHero + SearchBar · "184 Internship Opportunities" + All/Paid/With Hostel/Near me · 2-col InternshipCard (Duration/Stipend/Seats tile, perk, Apply) · right: How it works, I-01, "Company? Intern নিন" |
| 3.6 | Pricing | `/pricing` | [25](design/25%20Pricing.png) | Hero + Monthly/Yearly (-20%) toggle · 4 plan card (Premium dark "Most popular") · Advertise & Sponsor + ad price table |
| 3.7 | About | `/about` | [08](design/08%20About.png) | Center hero ("About jobpi.com.bd" chip, title-e "Diploma Engineers" green) · 4 stat card (48.5K+, 860+, 150+, 12K+) · Our Mission (text + Find Jobs / Hire Diploma Engineers button) + dark slogan card · Our Values (3 card) · How we got here (horizontal timeline 2023→2027, lime dot) · Meet the Team (4 avatar card) |
| 3.8 | Blog list | `/blog` | [09](design/09%20Blog.png) | PageHero "Career Blog" · Featured post card (hero-r upor overlap kore, gradient cover + category chip, author, date, read time) · category chips (All/Exam Prep/Career/Internship/Salary/Interview/Govt Job) · 2-col BlogCard (rongin gradient cover + icon + faded π) · B-02 728×90 · pagination · right: search, Popular Posts (01–04 numbered), B-01 300×600, Newsletter (lime, email + Subscribe) |
| 3.9 | Blog details | `/blog/[slug]` | [10](design/10%20Blog%20Details.png) | Breadcrumb, category chip, title, author + views · full-width cover · left sticky action bar (share/save/like/comment) · article body (table, mint tip box, check list), B-03 in-article, hashtag chips, embedded dark circular card (View Circular) · Comments (input + list) · right: "On this page" TOC (active section highlight), B-04 · Related Articles (3 card) |
| 3.10 | Contact | `/contact` | [20](design/20%20Contact.png) | PageHero · left: 3 info card (phone, email, office) + map embed · right card overlap kore: "Send us a message" — type chips (Job Seeker/Employer/Advertise/Report a job), name, phone, email, subject select, message, Send · FAQ accordion (+ icon) |
| 3.11 | Company Profile | `/company/[slug]` | [21](design/21%20Company%20Profile.png) | Gradient cover + boro logo overlap · name + Verified + Premium badge · meta (industry, location, size, rating) · Follow / Message HR · tabs (Overview, Open Jobs, Internship, Reviews, Posts) · About + 3 photo · Open Positions list (Apply) · What employees say · right: Company Info, "Hiring now 6 open jobs" dark card + Get job alerts, C-01 |
| 3.12 | Login / Sign up | `/login`, `/register` | [19](design/19%20Login.png) | **Navbar/Footer chara** split screen. Left dark: logo, "Your diploma. Your career." (2nd line lime), Bangla sub, 3 stat, testimonial card. Right: "Welcome back", Job Seeker / Employer segmented toggle, mobile/email, password, Remember me, Forgot password, Login, Login with OTP (mint), Google / Facebook, "Create free account". Existing auth API reuse; role field add koro |

**3.1 Home ✅ Done.** Section gulo [src/components/home/](src/components/home/)-e alada component; [page.tsx](src/app/(site)/page.tsx) `siteSettings.homeSections` er order/visible onujayi render kore (admin Homepage builder 6.10 ready). `JobCard` + view-model `jobToCard` / `circularToCard` [src/components/jobs/](src/components/jobs/)-e. Stats strip-er sonkha `siteStats` (marketing), department count ar "View All N Jobs" real DB theke. Purono `components/pages/home/` delete. Link gulo `/govt-circular/[slug]`, `/employer/jobs/new` ekhono 404 — checklist 14 / 16-e ashbe.

**3.2 Find Jobs ✅ Done.** List-e private job + open govt circular eksathe (`searchListings()`, `Listing` union); facet count-o duitar upor. Filter state URL-e ([jobQuery.ts](src/lib/jobQuery.ts)), `FilterNavProvider` URL push kore ar update-er somoy list dim kore; back button kaj kore. Desktop-e left filter column, mobile-e "Filters" button + modal. [JobListCard](src/components/jobs/JobListCard.tsx) (match ring, bookmark, Ask AI, Apply), J-01 protita 5ta listing-er por, J-02 sidebar. Bookmark: `SavedItem` model + `/api/saved`. Login page ekhon `?next=` mane (shudhu same-site path). Typed location dile circular baad (nationwide); division checkbox-e circular thake. `/jobs/[slug]/apply`, `/ai?job=`, `/company/[slug]`, `/notifications#settings` link gulo porer step-e ashbe.

**3.3 Job Details ✅ Done.** Route `[id]` → `[slug]` ([page.tsx](src/app/(site)/jobs/[slug]/page.tsx)); `generateMetadata` + JobPosting JSON-LD; protita load-e `recordJobView` (views barbe). [EligibilityCard](src/components/jobs/EligibilityCard.tsx) `matchProfile()` theke row-wise Match / No match, missing skill-e "Add to profile"; logged-out hole login CTA, profile na thakle onboarding, employer/admin-e lukano. How to Apply stepper profile + application onujayi; Apply / Applied / Closed button; mobile-e niche sticky Apply bar. [ShareButton](src/components/jobs/ShareButton.tsx) native share / copy. Pending ba na-thaka slug → real 404 (status code) — ejonno list page `jobs/(list)/`-e ar root `loading.tsx` `(app)` / `(DashboardLayout)`-e sorano hoyeche (streaming 200 dicchilo). D-01 ad seed nei, tai faka.

**Reusable card gulo ekbar banao, sob page-e use koro:** `JobCard` (grid, Home), `JobListCard` (wide, Find Jobs), `CircularCard`, `InternshipCard`, `PostCard`.

**URL state:** Find Jobs, Govt Circular, Internship er filter gulo URL search params-e rakho (`/jobs?tech=civil&div=dhaka&exp=fresher&page=2`) jeno share/back button kaj kore.

---

## 4. Candidate (student) area — login lagbe

| # | Page | Route | Design | Notes |
|---|---|---|---|---|
| 4.1 | Setup Profile | `/onboarding` | [16](design/16%20Setup%20Profile.png) | 5 step vertical stepper (Basic Info → Diploma Details → Experience → Skills & CV → Job Preferences), "Profile complete 40%" card, BTEB Roll verify banner, technology RadioCard grid, Skip for now / Save & Continue. Signup-er por ekhane redirect |
| 4.2 | Profile (public) | `/u/[username]` | [15](design/15%20Profile.png) | Dark→green gradient cover + boro avatar · name + BTEB Verified + Open to work (lime) · headline, location, institute, connections · Message / Follow / Download CV · About · Education (diploma + SSC, CGPA ar BTEB chip) · Experience & Attachment · Skills chips · Certificates · right: Quick Info (technology, passing year, experience, expected salary, preferred area, languages), Recent Posts, Profile link (mint, copy). Nijer profile hole button "Edit profile" hobe |
| 4.3 | Edit Profile | `/profile/edit` | [17](design/17%20Edit%20Profile.png) | Left nav (Basic Info, Education, Experience, Skills, CV & Documents, Job Preferences, Privacy) + dark "72%" completeness card · Basic Info form: photo (Change/Remove, dashed box), name English + বাংলা, mobile (Verified via OTP), email, DOB, gender, division, headline, about, Facebook, LinkedIn · Cancel / Save Changes · "View public profile". Setup-er form component reuse koro |
| 4.4 | Job Apply | `/jobs/[slug]/apply` | [13](design/13%20Job%20Apply.png) | 4 step: Your Profile → Documents → Screening Questions → Review & Submit. Right: job summary + "Applying with" (Auto CV / upload / certificate). "Write with Jobpi AI" cover note. Submit-er por D-02 after-apply banner |
| 4.5 | My Applications | `/applications` | [14](design/14%20My%20Applications.png) | 5 StatCard (Interviews lime) · tabs All/Active/Interview/Govt/Saved/Closed + search · ApplicationCard with 5-step tracker (Rejected hole red ✕) + status badge |
| 4.6 | Social Feed | `/feed` | [04](design/04%20Social%20Feed.png) | Left: profile card (BTEB Verified, viewers) + nav (Home Feed, My Network, groups, Exam Q&A, Saved). Center: composer (Photo/Job Tip/Ask Question/Poll), tabs, PostCard variants (attachment grid +6, job share card, poll bar), F-01 sponsored post. Right: Trending hashtags, Exam Calendar (dark), Add to your feed, F-02 |
| 4.7 | Ask AI | `/ai` | [05](design/05%20Ask%20AI.png) | Left: New Chat + history (Today / This week). Center: chat bubbles, AI reply-te job match card + lime tip, typing dots, 4 quick prompt, input (attach, mic, send), disclaimer. Right: AI Career Tools (CV Builder, Mock Viva, SAE Exam Prep, Cover Letter, Salary Guide), Daily limit 18/25. `/api/ai/chat` e real Gemini call (`@google/genai`) boshao, system prompt-e user profile + matching job pathao |
| 4.8 | Messages | `/messages` | [06](design/06%20Messages.png) | 3 column: conversation list (All/Recruiters/Unread/Groups) · chat (Regarding job banner, Interview Invitation card with Accept/Reschedule, quick reply chips, AI reply suggest) · right: company card, Application Status, Shared Files |
| 4.9 | Notifications | `/notifications` | [07](design/07%20Notifications.png) | Tabs (All/Jobs/Govt/Applications/Social/AI), Today/Earlier group, unread dot, inline action button · right: Notification Settings toggles + channel (In-app/SMS/WhatsApp/Email), App download lime card |
| 4.10 | Account Settings | `/settings` | [18](design/18%20Account%20Settings.png) | Left nav (General, Password, Two-Factor Auth, Active Sessions, Notifications, Privacy) + red "Delete account" · Change Password (label-left form, 4-bar strength meter, Forgot password) · Two-Factor (SMS OTP toggle) · Active Sessions (device list, "Active now" / Log out) |

Navbar-er message/notification badge count `/api/me/counts` theke asbe.

---

## 5. Employer area — `/employer`

Layout: left sidebar (company card + plan, Dashboard / My Jobs / Applicants / Search Candidates / Internships / Messages / Company Profile / Billing & Plan, green "Post a Job" button).

| # | Page | Route | Design |
|---|---|---|---|
| 5.1 | Employer Dashboard | `/employer` | [23](design/23%20Employer%20Dashboard.png) — 4 StatCard, Applications over time bar chart, Applicants by technology, plan info, My Jobs table |
| 5.2 | Post a Job | `/employer/jobs/new` | [22](design/22%20Post%20a%20Job.png) — Save draft / Preview · 4 step (Job Details → Requirements → Screening → Boost & Publish) · Basic Details (title, type, vacancies, deadline, location, salary range) · Diploma Requirements (technology multi-chip incl. Architecture/Any, min CGPA, passing year, experience, age, fresher allowed, rich-text description + "Generate with AI", skills tags, benefits) · right: **Live preview** JobCard (form-er sathe live update), Boost your job (Featured ৳499 / Urgent ৳199 / SMS blast ৳999 + Total), Review policy note. Plan limit check; submit hole `status: 'pending'` (admin approve korbe) |
| 5.3 | Applicants | `/employer/jobs/[id]/applicants` | [24](design/24%20Employer%20Applicants.png) — title + "86 applicants", Export CSV, "AI rank candidates" · search + CGPA / Verified / Passing year filter · **Board / List toggle** · Kanban column (New, Shortlisted, Interview, Hired + count): candidate card (avatar, technology, CGPA·year, match %, BTEB / Attachment chip, interview date). Drag diye stage change; interview-e nile candidate-er Messages-e invitation card jabe. Drag-drop-er jonno `@dnd-kit/core` |

Chart: halka library lagle `recharts`, na hole plain div bar (design-er chart simple, div diyei hoye jay).

---

## 6. Admin panel — `/dashboard`

**Notun `/admin` banabo na — existing dashboard UI ([src/app/(DashboardLayout)/dashboard/](src/app/(DashboardLayout)/dashboard/)) edit kore design (30–39) moto korbo.** Backend `jobfy-server` (2.2).

- Layout: [Sidebar](src/components/layout/Sidebar.jsx) / [Topbar](src/components/layout/Topbar.jsx) restyle (niche-r design). Sidebar menu server-er RBAC (`/api/rbac/sidebar`) theke ashe, tai notun page = server-e `seedMenus.js`-e menu entry + ei repo-te page file + server route-e `requirePermission(slug, action)`.
- Already ase, rakhbo (shudhu restyle): Users, Roles, Menu management, Blogs (CKEditor `BlogEditor`), Activity, Profile, `/dashboard-login`.
- Page restyle korar somoy `legacy/ui` → `components/ui`. Shob page shesh hole `src/components/legacy/` delete. (Step 10-er notun page `components/ui` use kore; purono page-gulo ekhono `legacy/ui` — Step 22-e.)
- Niche-r table-e route `/dashboard/*`.

Design layout: dark forest sidebar (MAIN: Overview, Analytics · CONTENT: Jobs, Govt Circulars, Internships, Companies, Candidates, Blog & Pages, Social Feed · MONETIZE: Ads & Sponsors, Plans & Payments · SYSTEM: Notifications, Ask AI Settings, Site Settings, Admins & Roles), red count badge, top bar (search, View Site, notification, admin avatar).


| # | Page | Route | Design |
|---|---|---|---|
| 6.1 | Overview | `/dashboard` | [30](design/30%20Admin%20Overview.png) — 4 KPI (vs last month), Applications & new jobs dual bar, Needs your action, Jobs by technology, Recent activity, Top divisions |
| 6.2 | Jobs | `/dashboard/jobs` | [31](design/31%20Admin%20Jobs.png) — Import CSV / Add Job · status tabs (All, Live, Pending, Flagged, Expired + count) · **bulk action bar** ("2 selected" → Approve / Feature / Delete) · table (checkbox, job+company, technology chip, type, location, status, boost, applied, deadline, row action: Edit / Approve+Reject / Renew) · "Diploma-only rule" mint banner: technology khali ba B.Sc/BBA keyword thakle auto-Flagged |
| 6.3 | Companies | `/dashboard/companies` | [32](design/32%20Admin%20Companies.png) — tabs (All, Verified, Pending, Premium, Suspended) · table (company, plan chip, jobs, applicants, status, plan expires, View / Verify+Reject / Restore) · right **Verification request** panel: documents (Trade License, TIN, office photo — View), admin note, Approve & Verify / Request more |
| 6.4 | Candidates | `/dashboard/candidates` | [33](design/33%20Admin%20Candidates.png) — Export / Send notice · 4 KPI (total, BTEB verified, students, job-ready 80%+) · tabs (All, Verification queue, Job-ready, Students, Banned) · search name/phone/roll + technology + institute filter · table (name+phone, technology, institute, CGPA/year, BTEB status, profile %, applied, View / Verify / Unban) |
| 6.5 | Govt Circulars | `/dashboard/circulars/new` | [34](design/34%20Admin%20Govt%20Circular.png) — Save draft / Publish · Circular details (post name, organization, total posts, eligible technology chips, grade, salary scale, age, apply start, deadline, fee, official link, PDF upload, Bangla apply guide) · Exam timeline (Admit card / MCQ / Result stage, Add stage) · right: Publish settings (homepage big card, Urgent, Push + SMS to technology users with "SMS পাবে ≈ N জন · খরচ ≈ ৳X" estimate, Facebook auto-post), Reminders (3 days / 1 day / same day), SEO (slug, meta) |
| 6.6 | Blog & Pages | `/dashboard/blog` | [35](design/35%20Admin%20Blog%20and%20Pages.png) — tabs (Blog posts, Pages, Categories, Comments) · editor: title, slug URL, toolbar (H2, H3, B, I, U, list, quote, link, table, image) + "AI assist", **custom block**: Ad block (B-03 auto-insert after paragraph 3), Govt circular card embed, Add block (text/image/table/job card/circular card/FAQ/CTA) · right: Publish (status, schedule, author), Featured image, Category & tags, SEO score + meta title. Existing CKEditor `BlogEditor` reuse kora jay, kintu custom block lagbe — CKEditor widget na banate chaile Tiptap bhalo option |
| 6.7 | Feed Moderation | `/dashboard/feed` | [36](design/36%20Admin%20Feed%20Moderation.png) — 4 KPI (posts, active posters, reported, auto-removed by AI) · tabs (Reported, AI flagged, All posts, Comments, Hashtags) · reported post card (user, report count, content, reason chip + "AI: 94% spam", Remove post / Warn user / Ban / Dismiss) · right: Moderation rules toggles (AI spam filter, block phone, block links for new users, auto-hide after 5 reports, poll approval), Blocked keywords (chip + Add), Pinned / Trending hashtag |
| 6.8 | Ads & Sponsors | `/dashboard/ads` | [37](design/37%20Admin%20Ads%20and%20Sponsors.png) — Slot map / New Campaign · 8 slot card (ID, size, "2 of 2 filled" + fill bar, full hole red) · Campaigns table (advertiser, slots, target, duration, status Running/Expires/Awaiting payment, views/clicks, paid, Edit/Pause/Renew/Remind/Approve) · Auto-expiry banner (7/3/1 din age reminder) · right **New campaign** form (advertiser, slot multi-select, start/end, target technology + area chips, creative upload, click URL, price, Create & Schedule) |
| 6.9 | Plans & Payments | `/dashboard/payments` | [38](design/38%20Admin%20Plans%20and%20Payments.png) — month select + Export · 4 KPI (revenue, paying companies, ad revenue, unpaid) · Transactions table (invoice, customer, type Subscription/Advertising/Boost, amount, method chip bKash/Nagad/Bank, status Paid/Unpaid/Failed, date) · right: Employer plans (Free/Starter/Premium/Enterprise + company count + Edit, New plan), Payment gateways toggle (bKash, Nagad, SSLCommerz, Bank transfer) |
| 6.10 | Site Settings | `/dashboard/settings` | [39](design/39%20Admin%20Site%20Settings.png) — Preview home / Save changes · left nav (Homepage builder, General & branding, Technologies, Locations, Polytechnic list, Menus & footer, SEO & sitemap, SMS & email, Ask AI, Admins & roles) · **Homepage builder**: drag diye section order, Visible/Hidden toggle, Edit/Slot · right: Hero section edit (headline, highlight words, Bangla sub, popular tags), Branding (color swatch, logo, favicon). Mane Home page (3.1) er section gulo DB config theke render hobe — Home banano-r somoy-i section gulo alada component + config array hisebe banao |

**Protection:** `/dashboard/*` → role `admin`/`manager` (Step 10 ✅: middleware cookie check + dashboard layout role check) (page-level permission server RBAC dekhe), `/employer/*` → role `employer`, `(app)` routes → logged in. Na hole `/login?next=...`.

---

## 7. Ad system

[design/40 Ad Slot Map.png](design/40%20Ad%20Slot%20Map.png) holo internal reference (public page na) — admin-er jonno: `/dashboard/ads/slot-map` ([AdSlotMap](src/components/dashboard/AdSlotMap.tsx), Ads page-er "Slot map" button).

- [x] `getActiveAd` → server `/api/ads/slot/J-02?technology=civil&division=dhaka` (Step 22); na thakle kichu render kore na, sidebar slot-e house ad (Step 23)
- [x] Rules: protita ad-e "Sponsored" label, ek page-e max 3ta ad (`pageAds`, Step 23)
- [x] View/click count → advertiser report (CTR) — `AdStat`, admin Report + CSV (Step 23)
- [x] Slot list: H-01, H-02, J-01 (every 5th), J-02, D-01, D-02, G-01, G-02, B-01…B-04, F-01, F-02, I-01, C-01 — P-01…P-03, N-01 page nei bole baki

---

## 8. Backend o production

Real DB ar API protita step-e eksathe hobe (2.2, checklist 8 theke). Ei list-e shudhu external service ar production-er kaj:

1. [x] Real DB — MongoDB, `jobfy-server` diye (2.2). Alada step nei; protita step nijer model banabe
2. [x] File upload (CV, certificate, circular PDF, post photo) — server-e Cloudinary already ase (`utils/cloudinaryUpload.js`); PDF/CV-r jonno `raw` resource type lagbe
3. [x] SMS alert — BD SMS gateway adapter, OTP, job alert + deadline reminder cron (Step 24). WhatsApp baki
4. [x] Payment — SSLCommerz checkout + bKash Send Money TrxID (Plans, Step 24)
5. [x] BTEB roll verify — public API nei, tai admin manual verify queue (6.4, Step 22)
6. [x] Realtime messages/notification — polling (WebSocket/Pusher pore, dorkar hole)
7. [x] SEO: protita job/circular/blog page-e `generateMetadata`, `JobPosting` JSON-LD, `sitemap.ts`, `robots.ts` (Step 24)
8. [x] Rate limit: AI daily limit (free 25), login, apply, message, forgot password (Step 24)

---

## Recommended order (checklist)

```
[x] ✅ 0  Cleanup: vercel.json, brand name, JWT_SECRET
[x] ✅ 1  Tailwind tokens + fonts
[x] ✅ 2  UI components + /dev/ui showcase
[x] ✅ 3  Navbar, Footer, PageHero, route groups
[x] ✅ 4  Types + seed data + db helpers + match.ts
[x] ✅ 5  Home
[x] ✅ 6  Find Jobs (filters + URL state)
[x] ✅ 7  Job Details
[x] ✅ 8  Backend connect: server-e Company/Job/GovtCircular/Internship/SiteSettings model
          + seed.js + jobpi menu seed · ei repo-te src/lib/server.ts + db.ts → server
          (Home, Find Jobs, Job Details real Mongo data-e)
[x] ✅ 9  Login / Sign up + role (server register, email/mobile login, httpOnly cookie)
[x] ✅ 10 Dashboard slice: layout restyle + cookie login + Jobs (6.2 approve/reject)
          + Site Settings Homepage builder (6.10)
[x] ✅ 11 Setup Profile (onboarding)
[x] ✅ 12 Job Apply
[x] ✅ 13 My Applications
[x] ✅ 14 Govt Circular
[x] ✅ 15 Internship
[x] ✅ 16 Employer: Dashboard → Post a Job → Applicants
[x] ✅ 17 Messages + Notifications
[x] ✅ 18 Social Feed
[x] ✅ 19 Ask AI
[x] ✅ 20 Profile, Edit Profile, Settings
[x] ✅ 21 Pricing, About, Contact, Blog, Company Profile
[x] ✅ 22 Dashboard baki (Overview → Companies → Candidates → Circulars → Blog → Feed → Ads → Payments)
[x] ✅ 23 Ad system
[x] ✅ 24 SMS, payment, BTEB verify, realtime, production SEO (Section 8)
```

**Obostha:** Step 0–24 complete ✅ (25ta) · shob step shesh. Baki kaj: Step 24-er "Baki" list (production).

Step 8 theke protita step = server (model + route) + ei repo (page), eksathe.

Keno ei order: age read-only page gulo real data-e (8), tarpor login (9), karon baki sob kaj login-er upor. Dashboard-er Jobs approve ar Homepage builder age (10), jate employer job post korle approve kora jay ar home content dashboard theke control hoy. Tarpor core flow (profile → apply → track), employer side, engagement feature (feed, AI, messages), shesh-e baki admin o monetization.

---

## Per-page "done" checklist

Protita page shesh bolar age:

- [ ] Design PNG-er sathe pasha-pashi rekhe milano (spacing, color, font size)
- [ ] Mobile (375px) o tablet (768px) e thik dekhay — sidebar gulo niche chole jay / drawer hoy
- [ ] Loading skeleton, empty state, error state ase
- [ ] Bangla text thik font-e render hoy
- [ ] Logged-out o logged-in dui obosthay check kora
- [ ] `npm run lint` o `npm run build` pass

## Run

Duita terminal-e duita repo:

```bash
# 1. backend — ../jobfy-server
npm install
npm run dev          # http://localhost:5000
npm run seed         # (Step 8-er por) demo data Mongo-te
npm run seed:menus   # dashboard sidebar (notun page ele abar)
npm run admin:create # prothom admin user

# 2. frontend — ei repo
npm install
npm run dev          # http://localhost:3000
npm run build
```

Frontend `.env`:
```
NEXT_PUBLIC_API_URL=http://localhost:5000/api   # jobfy-server
GEMINI_API_KEY=...        # Ask AI (real AI call boshanor por)
NEXT_PUBLIC_SITE_URL=https://jobpi.com.bd   # canonical, sitemap (Step 24)
PROXY_SECRET=...          # server-er PROXY_SECRET-er sathe eki (Step 24)
# NEXT_PUBLIC_NOINDEX=1   # staging / preview
```
`JWT_SECRET` shudhu server-e (`jobfy-server/.env.local`); frontend-e lage na.

Server `.env.local`: `PORT`, `MONGODB_URI`, `JWT_SECRET` (64+ char), `JWT_EXPIRES_IN`, `CLIENT_URL=http://localhost:3000`, `CLOUDINARY_*`, `BOOTSTRAP_ADMIN_*`.

Step 24 (sob optional — na dile oi feature bondho / simulated): `SITE_URL` (SMS link, payment redirect; na dile `CLIENT_URL`), `API_PUBLIC_URL` (SSLCommerz callback), `TRUST_PROXY=1`, `PROXY_SECRET`, `CRON_SECRET`, `SMS_PROVIDER=http` + `SMS_API_URL` + `SMS_API_KEY` + `SMS_SENDER_ID` (+ `SMS_SUCCESS_MATCH`), `SSLCZ_STORE_ID` + `SSLCZ_STORE_PASSWORD` (+ `SSLCZ_LIVE=true`), `BKASH_NUMBER`.

Google login: server-e `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` (Google Cloud Console → OAuth client → Web). Authorized redirect URI: `http://localhost:3000/api/auth/google/callback` ar `https://jobpi.com.bd/api/auth/google/callback`.
