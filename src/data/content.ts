import type { BlogPost, SiteSettings } from '@/lib/types';
import { daysAgo } from './time';

/**
 * Headline numbers from the design (Home stats strip, About, Pricing).
 * Marketing figures, not counts of the seed data — replace with real
 * aggregates when the real DB lands (Step 8).
 */
export const siteStats = {
  liveJobs: 2140,
  govtCircularsOpen: 38,
  companies: 860,
  diplomaEngineers: 48500,
  polytechnics: 150,
  hiredToday: 126,
  // Login page "12K Hired".
  hired: 12000,
  internships: 184,
} as const;

export const blogPosts: BlogPost[] = [
  {
    id: 'b-1',
    slug: 'sae-civil-exam-preparation-guide',
    title: 'SAE (Civil) Exam Preparation — ৯০ দিনের পূর্ণ গাইড',
    excerpt: 'Syllabus, chapter-wise MCQ weight, best book list ar daily routine — PWD, LGED, DPHE sob exam-er jonno.',
    cover: null,
    body: '## Syllabus\n\nBuilding Construction, Estimating, RCC, Surveying...\n\n## Routine\n\n...',
    category: 'exam-prep',
    tags: ['SAE_Exam2026', 'CivilDiploma'],
    author: 'Tanvir Sarkar',
    readMinutes: 8,
    views: 12400,
    publishedAt: daysAgo(4),
  },
  {
    id: 'b-2',
    slug: 'diploma-engineer-salary-bangladesh-2026',
    title: 'Diploma Engineer Salary in Bangladesh 2026',
    excerpt: 'Technology o experience onujayi private o govt salary range — Civil, Electrical, Mechanical, Computer.',
    cover: null,
    body: '| Technology | Fresher | 3–5 yr |\n|---|---|---|\n| Civil | 18k–25k | 30k–45k |',
    category: 'salary',
    tags: ['Salary'],
    author: 'Jobpi Team',
    readMinutes: 6,
    views: 9800,
    publishedAt: daysAgo(9),
  },
  {
    id: 'b-3',
    slug: 'industrial-attachment-kivabe-paben',
    title: 'Industrial Attachment কিভাবে পাবেন — Step by step',
    excerpt: 'Institute letter, company khoja, logbook — BTEB attachment-er sob proshner uttor.',
    cover: null,
    body: '## Kobe shuru korben\n\n7th semester-er shuru thekei...',
    category: 'internship',
    tags: ['IndustrialAttachment'],
    author: 'Jobpi Team',
    readMinutes: 5,
    views: 7300,
    publishedAt: daysAgo(14),
  },
  {
    id: 'b-4',
    slug: 'site-supervisor-viva-common-questions',
    title: 'Site Supervisor Viva — ২০টি কমন প্রশ্ন',
    excerpt: 'Cement, curing, shuttering, BOQ — interview-e ja jiggesh kore, uttor shoho.',
    cover: null,
    body: '1. 1 bag cement = 1.25 cft...',
    category: 'interview',
    tags: ['InterviewTips'],
    author: 'Mahfuz Islam',
    readMinutes: 7,
    views: 5100,
    publishedAt: daysAgo(20),
  },
];

/** Admin Homepage builder (design 39) drives Home (3.1) section order and visibility. */
export const siteSettings: SiteSettings = {
  homeSections: [
    {
      key: 'hero',
      visible: true,
      order: 1,
      config: {
        headline: 'Find Your Next Diploma Job in Bangladesh',
        highlight: 'Diploma Job',
        subtitleBn: 'ডিপ্লোমা ইঞ্জিনিয়ার, দেশ গড়ার হাতিয়ার — Govt circular, private job আর industrial attachment, সব এক জায়গায়।',
        popularTags: ['Sub-Assistant Engineer', 'Site Supervisor', 'Industrial Attachment', 'Fresher'],
      },
    },
    { key: 'stats', visible: true, order: 2, config: {} },
    { key: 'adH01', visible: true, order: 3, config: { slotId: 'H-01' } },
    { key: 'departments', visible: true, order: 4, config: {} },
    { key: 'govtCirculars', visible: true, order: 5, config: { limit: 4 } },
    { key: 'latestJobs', visible: true, order: 6, config: { limit: 6 } },
    { key: 'features', visible: true, order: 7, config: {} },
    { key: 'employerCta', visible: true, order: 8, config: {} },
  ],
  branding: { siteName: 'jobpi', primaryColor: '#00A86B', logo: null, favicon: null },
  blockedKeywords: ['guaranteed job', 'deposit', 'taka dile chakri', 'B.Sc only', 'BBA'],
};
