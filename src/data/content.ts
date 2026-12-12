import type { SiteSettings } from '@/lib/types';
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
