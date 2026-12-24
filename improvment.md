# jobpi.com.bd: Improvement Plan

- **Site:** https://jobpi-mi.vercel.app/ (target domain: jobpi.com.bd)
- **Review date:** 24 December 2026
- **Ki dekha hoyeche:** login chhara public page
- **Ki dekha hoyni:** dashboard, apply flow, employer panel, admin panel, Ask AI, source code
- **Dhore neya:** stack Next.js + MongoDB. Code dekhe path ar field-er naam miliye nin.

**Priority:** P0 = launch-er age must, P1 = prothom 30 din, P2 = 30–60 din, P3 = 60–90 din

---

## 0. Ki bhalo ache, bodlaben na

- Shudhu diploma/polytechnic niche
- Technology, CGPA ar passing year filter
- Industrial attachment page: stipend, seat, hostel, duration
- Govt circular-er timeline, countdown ar Teletalk apply guide
- Job page-e JobPosting schema, ar expired circular-e schema na thaka

---

## 1. P0: Launch-er age fix

### 1.1 Bhul songkhya soran

| Kothay | Ekhon lekha | Ja paoa geche |
|---|---|---|
| Homepage hero o stats | 2,140+ Live Jobs | `/jobs`-e 13 ta |
| Homepage hero o stats | 38 Govt Circulars | 2 ta open |
| Login/Register page | 184 ta industrial attachment | `/internship`-e 6 ta |
| Homepage button | View All 11 Jobs | `/jobs`-e 13 ta |
| Homepage hero | 126 Hired Today | Proman paoa jayni |
| Homepage, Login, Pricing, About | 48,500+ engineers, 860+ companies, 12K hires | Proman paoa jayni |

- [ ] Shob count database theke anun, ekta shared function diye
- [ ] Count chhoto hole (jemon 50-er kom) stats block lukan
- [ ] "Hired Today" soran, jotokhon real hire track na hoy
- [ ] Pricing page-er "Reach 48,500+" real user count diye bodlan. Advertiser eta dekhe taka dey.

```ts
// lib/stats.ts
export async function getPublicStats() {
  const now = new Date();
  const live = { status: "published", isDemo: { $ne: true }, deadline: { $gte: now } };
  const [jobs, circulars, internships, companies] = await Promise.all([
    Job.countDocuments({ ...live, type: "private" }),
    Job.countDocuments({ ...live, type: "govt" }),
    Job.countDocuments({ ...live, type: "internship" }),
    Company.countDocuments({ verificationStatus: "verified", isDemo: { $ne: true } }),
  ]);
  return { jobs, circulars, internships, companies };
}
```

**Done hobe jokhon:** homepage, login, pricing ar `/jobs`-er songkhya eki source theke ashe ar mile jay.

### 1.2 Demo data soran

ABC Builders-er website `abcbuilders.example.com`, tai eta demo data mone hoy. Real na hole:

- [ ] Demo job, company, review, testimonial ar feed post muchun
- [ ] Demo page-e JobPosting schema deben na. Bhua job-er schema Google-er niyom bhange, penalty hote pare.
- [ ] Production-e seed script bondho korun
- [ ] About page-er "Team Member" placeholder-e real naam o chobi din, na hole section lukan

**Done hobe jokhon:** production database-e kono `isDemo` record ba `example.com` link nei.

### 1.3 Feed-er scam post

Public feed-e ache: "100% guaranteed govt job... 50,000 taka deposit".

- [ ] Post-ta ekhoni soran
- [ ] Risky post publish-er age moderation queue-te pathan
- [ ] Protita post, job ar company-te Report button
- [ ] 3 ta alada user report korle auto-hide, tarpor admin review

```ts
const RISK = [
  /guarantee?d?.{0,20}(job|chakri)/i,
  /(deposit|advance|bkash|nagad|বিকাশ|নগদ|জামানত|অগ্রিম)/i,
  /(?:\+?88)?01[3-9]\d{8}/, // BD mobile number
];
export const needsReview = (text: string) => RISK.some((r) => r.test(text));
```

Eta post block korbe na, shudhu review-te pathabe. Bangla digit-e lekha number-er jonno age digit normalize korun.

### 1.4 Bhanga link

- [ ] Footer-er **Polytechnic Info** (`/polytechnic`) 404 dey. Page banan, ba polytechnicinfo.com-e link din.
- [ ] Homepage-er **Circular PDF** link `#`. Real PDF din, PDF na thakle button lukan.
- [ ] CI-te broken link checker jog korun

### 1.5 Card-er date

Card-e clock icon-er pashe **post-er date** dekhay, tai deadline mone hoy. Udahoron: Site Supervisor card-e "13 Dec", kintu deadline 24 Dec.

- [ ] Lekhun: `Deadline: 24 Dec · 3 din baki`
- [ ] Post-er date alada: `Posted 13 Dec`
- [ ] Deadline par hole job list theke auto-soran, `Asia/Dhaka` timezone-e

### 1.6 Domain

- [ ] Canonical ar sitemap `jobpi.com.bd`-te point kore, kintu review-er shomoy domain-ta load hoyni. DNS ar Vercel domain setting check korun.
- [ ] Domain live hole `jobpi-mi.vercel.app` theke 301 redirect din

---

## 2. P1: Prothom 30 din

### 2.1 Search

`electrician` ar `ইলেকট্রিক্যাল` duitatei 0 result, othocho Electrical job ache.

- [ ] Meilisearch ba MongoDB Atlas Search
- [ ] Typo tolerance ar Bangla/English/Banglish synonym
- [ ] 0 result hole kachhakachi job ar "Alert on korun" button
- [ ] 0-result search log korun, synonym list barate kaje lagbe

```json
{
  "electrical": ["electrician", "ইলেকট্রিক্যাল", "ইলেকট্রিশিয়ান", "wiring"],
  "civil": ["সিভিল", "site engineer", "সাইট ইঞ্জিনিয়ার"],
  "sub-assistant engineer": ["SAE", "উপ-সহকারী প্রকৌশলী"],
  "industrial attachment": ["internship", "ইন্টার্নশিপ", "attachment"]
}
```

**Done hobe jokhon:** electrician, electrical, ইলেকট্রিক্যাল ar "electrcal" (typo) charta-i Electrical job dekhay.

### 2.2 Speed

Duibar mapa hoyeche: page ready hote 7.6 ar 12.2 second, kintu server response 0.2 second-er moddhe. Eta ekta browser-er map, tai age PageSpeed Insights-e confirm korun.

- [ ] Bundle analyzer diye boro JS khujun
- [ ] Hero animation, feed ar chat widget lazy-load
- [ ] Bangla font subset, `next/font`, `display: swap`
- [ ] Beshirbhag component server component rakhun

**Target (mobile):** LCP 2.5s-er kom, INP 200ms-er kom, CLS 0.1-er kom

### 2.3 Job card o filter

- [ ] Tag: Shift, Site/Office, Thaka, Khabar, Transport, Company/Agency
- [ ] "Shudhu amar eligible job" toggle, profile-er CGPA o passing year diye
- [ ] Match %-er karon: `CGPA mile · Civil mile · AutoCAD nei`
- [ ] Internship filter: minimum stipend, duration, hostel
- [ ] Technology list-e Architecture jog korun, tarpor BTEB list-er shathe miliye baki gulo
- [ ] "Save this search as alert"
- [ ] Desktop-e split view: bame list, dane detail

### 2.4 Trust

- [ ] Employer verification: trade license, phone OTP, admin approval
- [ ] Verified badge-e click korle ki verify hoyeche ta dekhabe
- [ ] Shob job page-e: "Chakrir jonno kauke taka deben na" + Report button
- [ ] Complaint phone/email ar `/safety` page

### 2.5 Govt circular workflow

- [ ] Admin form: title, organization, post, grade, technology, age, fee, start, deadline, official URL, PDF
- [ ] Official URL ar PDF chhara publish hobe na
- [ ] Protita page-e "Source" ar "Last checked" date
- [ ] Admit card, exam date ar result update-e subscriber-ke notification
- [ ] Onno portal theke copy na kore official notice theke data nin

### 2.6 Basic SEO

- [ ] `/jobs`, `/internship` ar LGED circular page-e canonical nei, jog korun
- [ ] Jegulo page check kora hoyeche kothao `og:image` nei. Job-er jonno dynamic OG image banan (title, company, salary, deadline).
- [ ] Filter kora page-er title eki thake, 3.1 dekhun
- [ ] Homepage-e `Organization` ar `WebSite` schema
- [ ] Dirgho din expired page sitemap theke bad din

### 2.7 Bhasha

Ekhon Bangla, English ar Banglish mishano, jemon "Kono job pawa jay nai".

- [ ] UI text Bangla script-e, technical term English-e
- [ ] Bangla/English toggle, `next-intl` diye
- [ ] Shob text ek file-e, component-er bhitore noy

---

## 3. P2: 30–60 din

### 3.1 Landing page

| URL | Title-er udahoron |
|---|---|
| `/jobs/technology/civil` | Diploma Civil Engineer Jobs: 24 ti (December 2026) |
| `/jobs/location/gazipur` | Diploma Jobs in Gazipur |
| `/jobs/technology/electrical/gazipur` | Diploma Electrical Jobs in Gazipur |
| `/govt-circular/org/lged` | LGED Job Circular 2026 |
| `/jobs/fresher` | Fresher Diploma Engineer Jobs |

- [ ] Protita page-e nijer H1, intro, salary range ar FAQ
- [ ] 3 tar kom live job thakle `noindex, follow`
- [ ] `/jobs?tech=civil` theke notun URL-e redirect ba canonical

`/jobs/[slug]` ar `/jobs/technology/...` route jeno conflict na kore, sheta test korun.

### 3.2 Alert o PWA

- [ ] Web push, email, Telegram channel; WhatsApp tarpor
- [ ] SMS shudhu deadline ar admit card-er jonno, khoroch kom rakhte
- [ ] `manifest.webmanifest` (ekhon 404), icon ar offline page
- [ ] User channel ar frequency bachhte parbe

### 3.3 Polytechnic dashboard (shobcheye boro sujog)

**Keno:** jesob BD portal dekha hoyeche, tader public page-e emon kichu chokhe poreni. Handshake (USA) 1,500+ educational institution-er sathe eivabe kaj kore.

**Role:** `institute_admin`, `placement_officer`

**Screen:**
1. Overview: registered student, apply, attachment, hire
2. Student list: technology, semester, CGPA, status
3. Attachment: company, seat, letter, joining, certificate
4. Company request ar campus drive
5. Report: CSV/PDF export

```ts
// Institute
{ name, slug, btebCode, district, type: "govt" | "private", technologies: [String],
  status: "pending" | "verified" }

// InstituteMember
{ instituteId, userId, role: "institute_admin" | "placement_officer" }

// StudentAffiliation
{ userId, instituteId, technology, semester, session,
  status: "pending" | "approved" | "rejected", consentToShare: Boolean }

// AttachmentPlacement
{ studentId, instituteId, companyId, jobId, startDate, endDate,
  status: "applied" | "selected" | "joined" | "completed" | "dropped",
  letterUrl, certificateUrl }
```

| Method | Endpoint | Kaj |
|---|---|---|
| POST | `/api/institutes/apply` | Institute registration |
| GET | `/api/institutes/:id/overview` | Summary count |
| GET | `/api/institutes/:id/students` | Filter o pagination shoho list |
| PATCH | `/api/affiliations/:id` | Student approve/reject |
| PATCH | `/api/placements/:id` | Attachment status update |
| GET | `/api/institutes/:id/report` | Export |

- [ ] Protita API-te check: user ei institute-er member kina
- [ ] Student consent na dile tar byaktigoto data dekhabe na
- [ ] 3–5 ta polytechnic niye pilot, PolytechnicInfo-r maddhome

---

## 4. P3: 60–90 din

- [ ] **Skill test:** AutoCAD, Estimating, PLC, Motor Control. Score profile-e badge.
- [ ] **SAE model test:** timed MCQ, subject-wise result
- [ ] **CV score o Bangla viva mock**, Ask AI-er moddhe
- [ ] **Company review:** shudhu verified hire/attachment kora user likhbe
- [ ] **Salary Explorer:** technology, district, experience. Jothesto data na thakle dekhaben na.
- [ ] **Overseas/Gulf job:** nationality, visa, recruiting license o khoroch field must. License jachai chhara publish noy.
- [ ] **Payment:** bKash / SSLCommerz

---

## 5. Ekhon korben na

- **Auto-apply:** employer spam pabe
- **List dekhar age signup popup:** login shudhu apply-er shomoy nin
- **Native app:** age PWA diye chahida dekhun
- **Paid job seeker plan:** age user ar real job baran
- **Onno portal theke scrape:** copyright ar bhul data-r jhuki

---

## 6. Job model-e notun field

```ts
{
  isDemo: { type: Boolean, default: false, index: true },
  type: { type: String, enum: ["private", "govt", "internship"] },
  status: { type: String, enum: ["draft", "pending", "published", "expired", "rejected"] },
  deadline: { type: Date, required: true },
  postedBy: { type: String, enum: ["company", "agency"] },
  workplace: { type: String, enum: ["site", "office", "factory", "remote"] },
  shift: { type: String, enum: ["day", "night", "rotating"] },
  facilities: [{ type: String, enum: ["housing", "food", "transport", "overtime"] }],
  stipend: { min: Number, max: Number },
  source: { url: String, pdfUrl: String, lastCheckedAt: Date },
  reportCount: { type: Number, default: 0 },
}
// Index
JobSchema.index({ status: 1, type: 1, deadline: 1 });
JobSchema.index({ technologies: 1, district: 1, deadline: 1 });
```

Purono document-e notun field default/migration script diye bhorun. Migration-er age database backup nin.

---

## 7. 90 diner target

| Metric | Target |
|---|---|
| Real live job | 100+ |
| Real govt circular | 50+ |
| Verified company | 20+ |
| Pilot polytechnic | 3–5 |
| 0-result search | 10%-er kom |
| Mobile LCP | 2.5s-er kom |

Egulo prostabito target, forecast noy. Prothome Rajshahi, Gazipur ar Narayanganj-er company-ke phone kore free post din.

---

## 8. Kaj-er order

1. 1.3 scam post
2. 1.1 songkhya ar 1.2 demo data
3. 1.4 link, 1.5 date, 1.6 domain
4. 2.1 search ar 2.2 speed
5. 2.4 trust ar 2.5 circular workflow
6. 2.3 card/filter, 2.6 SEO, 2.7 bhasha
7. 3.1 landing page, 3.2 alert, 3.3 polytechnic dashboard
8. Section 4

## 9. Launch checklist

- [ ] Kono demo data nei
- [ ] Shob count real
- [ ] Kono 404 ba `#` link nei
- [ ] `jobpi.com.bd` HTTPS-e load hoy
- [ ] Mobile-e search, signup ar apply test kora
- [ ] Google Rich Results Test-e job page pass
- [ ] Search Console-e sitemap submit
- [ ] Privacy, Terms ar complaint contact thik
- [ ] Database backup ar error monitoring chalu

## 10. Login ar Telegram setup (code ready, key dite hobe)

Asol key shudhu `.env` ba hosting-er env settings-e din, ei file-e na.

### 10.1 Google login

- [ ] Google Cloud Console-e OAuth client (Web) banan
- [ ] Server-er `.env`-e `GOOGLE_CLIENT_ID` ar `GOOGLE_CLIENT_SECRET` din
- [ ] Authorized redirect URI-te ei duita din:
  - `http://localhost:3000/api/auth/google/callback`
  - `https://jobpi.com.bd/api/auth/google/callback`

### 10.2 SMS (mobile code login)

- [ ] Live server-e `SMS_PROVIDER=http`, `SMS_API_URL`, `SMS_API_KEY` ar `SMS_SENDER_ID` din

Na dile live site-e mobile code button dekhabe na. Local-e code server log-e ashe.

### 10.3 Telegram auto-post

- [ ] @BotFather theke bot banan
- [ ] Bot-ke channel-er admin korun, "Post messages" permission shoho
- [ ] Dashboard → Site Settings → Telegram auto-post-e token ar channel naam din, tarpor "Send test message" diye dekhun
- [ ] Live server-e `SITE_URL=https://jobpi.com.bd` din, na hole job link bhul hote pare

### 10.4 PROXY_SECRET

- [ ] Live-e frontend ar backend duitatei eki `PROXY_SECRET` din

Na dile shob user-ke ek IP dhore login atke jete pare.

---

## Reference

Bangladesh: bdjobs.com, skill.jobs, shomvob.com, nextjobz.com.bd, alljobs.teletalk.com.bd

International: naukri.com, apna.co, internshala.com, joinhandshake.com, bayt.com, glassdoor.com, indeed.com
