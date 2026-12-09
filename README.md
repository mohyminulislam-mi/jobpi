# jobpi.com.bd — Build Guide

Bangladesh-er diploma o polytechnic engineer-der jonno job platform. Design-er sob screen [design/](design/) folder-e ase (36ta PNG). Ei README ta oi design theke **step by step** code korar plan.

> Rule: protita step shesh hole `npm run build` pass korte hobe, tarpor commit. Ek step-e ekta kaj.

---

## 0. Current state (shuru korar age jana dorkar)

| Ki ase | Kothay | Note |
|---|---|---|
| Next.js 14 (App Router) + Tailwind 3 + TS | [package.json](package.json) | Thakbe |
| Mock in-memory DB | [src/lib/db.ts](src/lib/db.ts) | Data shape purono (generic freelance job). Diploma job shape-e change korte hobe |
| JWT cookie auth | [src/lib/auth.ts](src/lib/auth.ts), [src/app/api/auth/](src/app/api/auth/) | Reuse korbo |
| AI chat | [src/app/api/ai/chat/route.ts](src/app/api/ai/chat/route.ts) | Ekhon shudhu keyword diye mock reply dey. `@google/genai` install kora ase kintu use hoy na — Ask AI-r jonno real call boshate hobe |
| Purono admin dashboard | [src/app/(DashboardLayout)/](src/app/(DashboardLayout)/) | External API (`NEXT_PUBLIC_API_URL`) use kore. Blog editor component gulo ([src/components/blogs/](src/components/blogs/)) admin-e reuse kora jabe |
| Purono public pages | `src/app/jobs`, `feed`, `chat`, `profile`... | Design onujayi rewrite hobe |

**Age fix korte hobe:**
- [vercel.json](vercel.json) e `"/(.*)" → "/"` rewrite ase — eta SPA-r jonno, Next.js-e deploy korle sob route home page dekhabe. File ta delete koro.
- Brand name `Jobfy` → `jobpi` ([src/app/layout.tsx](src/app/layout.tsx) metadata, Navbar, Footer).
- `JWT_SECRET` [.env](.env)-e set koro (code-e hardcoded fallback ase).

---

## 1. Design system (sob page-er age)

Design theke ber kora token. Exact hex Figma/eyedropper diye ekbar mile nio.

| Token | Value (approx) | Kothay use |
|---|---|---|
| `brand` | `#00A86B` | Primary button, link, active tab, check icon |
| `brand-50` | `#E6F7EF` | Active nav pill, soft chip, AI suggestion box |
| `forest` | `#062E22` | Dark card (Eligibility, Exam Calendar, Daily limit), footer, hero banner, admin sidebar |
| `lime` | `#D7FF3A` | Highlight CTA (Verify Diploma, Choose Premium), "NEW" badge, stat highlight card |
| `page` | `#F3F8F5` | Page background |
| `ad` | `#FFF4E0` + dashed `#F5B94A` border | Sponsored / ad slot |
| `danger` | `#E5484D` | "5 days left", Urgent, Rejected |
| Tag colors | blue (Govt), purple (Internship/Poll), amber (Featured) | Badge |

- **Font:** Inter (English) + **Hind Siliguri** ba Noto Sans Bengali (Bangla) — `next/font/google` diye dui tai load koro.
- **Radius:** card `rounded-2xl` (16px), button/input `rounded-xl`, chip `rounded-full`.
- **Card:** white, `border border-slate-100`, khub halka shadow.
- **Company logo:** image na thakle initials-er rongin square (AB, PWD, NE...) — `<CompanyAvatar name color />`.

### Step 1.1 — Tailwind theme
[tailwind.config.ts](tailwind.config.ts) e upore-r token gulo `colors`-e add koro. [src/app/globals.css](src/app/globals.css) theke dark-mode media query ar Arial font sorao.

### Step 1.2 — Base UI components (`src/components/ui/`)
✅ Done. Import: `import { Button, Card, ... } from '@/components/ui'`. Sob component live dekhte: `npm run dev` → `/dev/ui` (production-e 404).
Purono component gula (`Button.jsx`, `PageHeader.jsx`…) shudhu purono admin dashboard use kore, oigula ekhon [src/components/legacy/ui/](src/components/legacy/ui/)-e. Step 6-e admin migrate korar por `legacy/` delete korbe.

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
✅ Done. Component: [src/components/site/](src/components/site/) (`Navbar`, `Footer`, `PageHero`, `Logo`, `Container`). Current user: `getCurrentUser()` in [src/lib/session.ts](src/lib/session.ts). Ekhon role shob somoy `student`, Step 2-e real role/subtitle ashbe. `(app)`-er login guard Step 2/4-e.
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

Age UI, pore real DB. Tai `src/lib/db.ts` er shape design onujayi notun kore likho, ar seed data `src/data/*.ts` e rakho (design-e je naam/sonkha ase oigulo diyei).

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
- [ ] `src/lib/types.ts` — upore-r type
- [ ] `src/lib/constants.ts` — technology list (icon + rong + label), division, polytechnic institute list
- [ ] `src/data/` — seed: jobs, companies, circulars, internships, posts, users
- [ ] `src/lib/db.ts` — seed theke load, CRUD helper
- [ ] `src/lib/match.ts` — profile match % (technology, CGPA, passing year, skills) — Find Jobs, Job Details Eligibility Check, AI tool sob jaygay eitai use hobe
- [ ] `src/lib/format.ts` — `formatBDT(22000)` → "BDT 22k", `daysLeft(deadline)`, `timeAgo()`, Bangla number helper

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

## 6. Admin panel — `/admin`

Layout: dark forest sidebar (MAIN: Overview, Analytics · CONTENT: Jobs, Govt Circulars, Internships, Companies, Candidates, Blog & Pages, Social Feed · MONETIZE: Ads & Sponsors, Plans & Payments · SYSTEM: Notifications, Ask AI Settings, Site Settings, Admins & Roles), red count badge, top bar (search, View Site, notification, admin avatar).

Purono `(DashboardLayout)/dashboard` er blog editor, roles, users page gulo notun layout-e move kore reuse koro; baki purono dashboard delete.

| # | Page | Route | Design |
|---|---|---|---|
| 6.1 | Overview | `/admin` | [30](design/30%20Admin%20Overview.png) — 4 KPI (vs last month), Applications & new jobs dual bar, Needs your action, Jobs by technology, Recent activity, Top divisions |
| 6.2 | Jobs | `/admin/jobs` | [31](design/31%20Admin%20Jobs.png) — Import CSV / Add Job · status tabs (All, Live, Pending, Flagged, Expired + count) · **bulk action bar** ("2 selected" → Approve / Feature / Delete) · table (checkbox, job+company, technology chip, type, location, status, boost, applied, deadline, row action: Edit / Approve+Reject / Renew) · "Diploma-only rule" mint banner: technology khali ba B.Sc/BBA keyword thakle auto-Flagged |
| 6.3 | Companies | `/admin/companies` | [32](design/32%20Admin%20Companies.png) — tabs (All, Verified, Pending, Premium, Suspended) · table (company, plan chip, jobs, applicants, status, plan expires, View / Verify+Reject / Restore) · right **Verification request** panel: documents (Trade License, TIN, office photo — View), admin note, Approve & Verify / Request more |
| 6.4 | Candidates | `/admin/candidates` | [33](design/33%20Admin%20Candidates.png) — Export / Send notice · 4 KPI (total, BTEB verified, students, job-ready 80%+) · tabs (All, Verification queue, Job-ready, Students, Banned) · search name/phone/roll + technology + institute filter · table (name+phone, technology, institute, CGPA/year, BTEB status, profile %, applied, View / Verify / Unban) |
| 6.5 | Govt Circulars | `/admin/circulars/new` | [34](design/34%20Admin%20Govt%20Circular.png) — Save draft / Publish · Circular details (post name, organization, total posts, eligible technology chips, grade, salary scale, age, apply start, deadline, fee, official link, PDF upload, Bangla apply guide) · Exam timeline (Admit card / MCQ / Result stage, Add stage) · right: Publish settings (homepage big card, Urgent, Push + SMS to technology users with "SMS পাবে ≈ N জন · খরচ ≈ ৳X" estimate, Facebook auto-post), Reminders (3 days / 1 day / same day), SEO (slug, meta) |
| 6.6 | Blog & Pages | `/admin/blog` | [35](design/35%20Admin%20Blog%20and%20Pages.png) — tabs (Blog posts, Pages, Categories, Comments) · editor: title, slug URL, toolbar (H2, H3, B, I, U, list, quote, link, table, image) + "AI assist", **custom block**: Ad block (B-03 auto-insert after paragraph 3), Govt circular card embed, Add block (text/image/table/job card/circular card/FAQ/CTA) · right: Publish (status, schedule, author), Featured image, Category & tags, SEO score + meta title. Existing CKEditor `BlogEditor` reuse kora jay, kintu custom block lagbe — CKEditor widget na banate chaile Tiptap bhalo option |
| 6.7 | Feed Moderation | `/admin/feed` | [36](design/36%20Admin%20Feed%20Moderation.png) — 4 KPI (posts, active posters, reported, auto-removed by AI) · tabs (Reported, AI flagged, All posts, Comments, Hashtags) · reported post card (user, report count, content, reason chip + "AI: 94% spam", Remove post / Warn user / Ban / Dismiss) · right: Moderation rules toggles (AI spam filter, block phone, block links for new users, auto-hide after 5 reports, poll approval), Blocked keywords (chip + Add), Pinned / Trending hashtag |
| 6.8 | Ads & Sponsors | `/admin/ads` | [37](design/37%20Admin%20Ads%20and%20Sponsors.png) — Slot map / New Campaign · 8 slot card (ID, size, "2 of 2 filled" + fill bar, full hole red) · Campaigns table (advertiser, slots, target, duration, status Running/Expires/Awaiting payment, views/clicks, paid, Edit/Pause/Renew/Remind/Approve) · Auto-expiry banner (7/3/1 din age reminder) · right **New campaign** form (advertiser, slot multi-select, start/end, target technology + area chips, creative upload, click URL, price, Create & Schedule) |
| 6.9 | Plans & Payments | `/admin/payments` | [38](design/38%20Admin%20Plans%20and%20Payments.png) — month select + Export · 4 KPI (revenue, paying companies, ad revenue, unpaid) · Transactions table (invoice, customer, type Subscription/Advertising/Boost, amount, method chip bKash/Nagad/Bank, status Paid/Unpaid/Failed, date) · right: Employer plans (Free/Starter/Premium/Enterprise + company count + Edit, New plan), Payment gateways toggle (bKash, Nagad, SSLCommerz, Bank transfer) |
| 6.10 | Site Settings | `/admin/settings` | [39](design/39%20Admin%20Site%20Settings.png) — Preview home / Save changes · left nav (Homepage builder, General & branding, Technologies, Locations, Polytechnic list, Menus & footer, SEO & sitemap, SMS & email, Ask AI, Admins & roles) · **Homepage builder**: drag diye section order, Visible/Hidden toggle, Edit/Slot · right: Hero section edit (headline, highlight words, Bangla sub, popular tags), Branding (color swatch, logo, favicon). Mane Home page (3.1) er section gulo DB config theke render hobe — Home banano-r somoy-i section gulo alada component + config array hisebe banao |

**Protection:** `middleware.ts` e `/admin/*` → role `admin`, `/employer/*` → role `employer`, `(app)` routes → logged in. Na hole `/login?next=...`.

---

## 7. Ad system

[design/40 Ad Slot Map.png](design/40%20Ad%20Slot%20Map.png) holo internal reference (public page na).

- [ ] `AdSlot` component `/api/ads?slot=J-02&tech=civil&div=dhaka` theke active ad ane; na thakle kichu render korbe na (ba house ad)
- [ ] Rules: protita ad-e "Sponsored" label, ek page-e max 3ta ad
- [ ] View/click count → advertiser report (CTR)
- [ ] Slot list: H-01, H-02, J-01 (every 5th), J-02, D-01, D-02, G-01, G-02, B-01…B-04, F-01, F-02, I-01, C-01, P-01…P-03, N-01

---

## 8. Backend o production

Sob UI mock data-e kaj korar por:

1. [ ] Real DB — PostgreSQL + Prisma (relation beshi: job ↔ company ↔ application). `src/lib/db.ts` er function signature same rekhe vitore Prisma boshao, tahole page code change lagbe na
2. [ ] File upload (CV, certificate, circular PDF, post photo) — S3 / Cloudflare R2
3. [ ] SMS / WhatsApp alert — BD SMS gateway; job alert + deadline reminder cron job
4. [ ] Payment — SSLCommerz / bKash (Plans)
5. [ ] BTEB roll verify — official source/API thakle connect, na hole admin manual verify queue (6.4)
6. [ ] Realtime messages/notification — shuru-te polling, pore WebSocket/Pusher
7. [ ] SEO: protita job/circular/blog page-e `generateMetadata`, `JobPosting` JSON-LD, `sitemap.ts`, `robots.ts`
8. [ ] Rate limit: AI daily limit (free 25), login, apply

---

## Recommended order (checklist)

```
[ ] 0  Cleanup: vercel.json, brand name, JWT_SECRET
[x] 1  Tailwind tokens + fonts
[x] 2  UI components + /dev/ui showcase
[x] 3  Navbar, Footer, PageHero, route groups
[ ] 4  Types + seed data + db helpers + match.ts
[ ] 5  Home
[ ] 6  Find Jobs (filters + URL state)
[ ] 7  Job Details
[ ] 8  Login / Sign up + role
[ ] 9  Setup Profile (onboarding)
[ ] 10 Job Apply
[ ] 11 My Applications
[ ] 12 Govt Circular
[ ] 13 Internship
[ ] 14 Employer: Dashboard → Post a Job → Applicants
[ ] 15 Messages + Notifications
[ ] 16 Social Feed
[ ] 17 Ask AI
[ ] 18 Profile, Edit Profile, Settings
[ ] 19 Pricing, About, Contact, Blog, Company Profile
[ ] 20 Admin panel (Overview → Jobs → Companies → Candidates → baki)
[ ] 21 Ad system
[ ] 22 Real DB, upload, SMS, payment, SEO
```

Keno ei order: age core flow (job khoja → dekha → profile → apply → track) shesh hoy, tarpor employer side (jeta oi application gulo receive kore), tarpor engagement feature (feed, AI, messages), shesh-e admin o monetization.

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

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

`.env`:
```
JWT_SECRET=...
GEMINI_API_KEY=...        # Ask AI (real AI call boshanor por)
NEXT_PUBLIC_API_URL=...   # purono admin dashboard (migrate korar por remove)
```
