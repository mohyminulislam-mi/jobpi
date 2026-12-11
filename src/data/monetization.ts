import type { Ad, Plan } from '@/lib/types';
import { daysAgo, daysFromNow } from './time';

/** Design 25 (Pricing). */
export const plans: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'Try it out',
    price: 0,
    limits: { activeJobs: 1, listingDays: 7, featuredJobs: 0, smsBlasts: 0 },
    features: ['1 active job', '7 days listing', 'Basic applicant list', 'Email support'],
  },
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'Small companies',
    price: 1499,
    limits: { activeJobs: 5, listingDays: 30, featuredJobs: 1, smsBlasts: 0 },
    features: ['5 active jobs', '30 days listing', '1 Featured boost', 'Applicant board (ATS)', 'Company profile'],
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'Growing teams',
    price: 3999,
    limits: { activeJobs: 15, listingDays: null, featuredJobs: 5, smsBlasts: 1 },
    features: [
      '15 active jobs',
      'Unlimited listing days',
      '5 Featured + SMS blast',
      'Search verified candidates',
      'Internship company listing',
      'Suggestion priority',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'Large hiring',
    price: null,
    limits: { activeJobs: null, listingDays: null, featuredJobs: null, smsBlasts: null },
    features: ['Unlimited jobs', 'Dedicated manager', 'Bulk SMS & campaign', 'API & branding', 'Campus hiring events'],
  },
];

/** Yearly toggle on Pricing = 20% off. */
export const YEARLY_DISCOUNT = 0.2;

/** Ad price table on Pricing (BDT per week, SMS per message). */
export const adRates = [
  { label: 'Homepage leaderboard', size: '970×90', price: 8000, unit: 'week' },
  { label: 'Job list in-feed card', size: 'Native', price: 5000, unit: 'week' },
  { label: 'Sidebar (jobs, blog)', size: '300×250', price: 3500, unit: 'week' },
  { label: 'Polytechnic / dept. page cards', size: 'Max 3', price: 2500, unit: 'week' },
  { label: 'Newsletter / SMS', size: '—', price: 1.2, unit: 'SMS' },
] as const;

/** Boost prices on Post a Job (design 22). */
export const boostPrices = { featured: 499, urgent: 199, smsBlast: 999 } as const;

const ad = (a: Omit<Ad, 'startsAt' | 'endsAt' | 'views' | 'clicks' | 'targeting'> & Partial<Ad>): Ad => ({
  startsAt: daysAgo(5),
  endsAt: daysFromNow(9),
  views: 0,
  clicks: 0,
  targeting: { technology: [], divisions: [] },
  ...a,
});

/** Creatives as shown in designs 01, 02, 04, 11. */
export const ads: Ad[] = [
  ad({
    id: 'ad-1',
    slotId: 'H-01',
    advertiser: 'Engineers Coaching',
    advertiserInitials: 'EC',
    title: 'SAE Exam Coaching — 2027 Batch-এ ভর্তি চলছে',
    subtitle: 'Civil, Electrical, Mechanical — live class + model test · Dhaka, Rajshahi, Chattogram',
    cta: 'Learn more',
    url: '#',
    views: 48210,
    clicks: 1105,
  }),
  ad({
    id: 'ad-2',
    slotId: 'J-01',
    advertiser: 'Engineers Coaching',
    advertiserInitials: 'EC',
    title: 'AutoCAD Civil Course — Job Ready in 6 Weeks',
    subtitle: 'Certificate সহ · ৪০% ছাড় এই মাসে',
    cta: 'Learn more',
    url: '#',
    targeting: { technology: ['civil'], divisions: [] },
    views: 21400,
    clicks: 620,
  }),
  ad({
    id: 'ad-3',
    slotId: 'J-02',
    advertiser: 'Engineers Coaching',
    advertiserInitials: 'EC',
    title: 'Civil Engineering Books',
    subtitle: 'SAE prep bundle — ঘরে বসে delivery।',
    cta: 'Learn more',
    url: '#',
    targeting: { technology: ['civil'], divisions: [] },
    views: 15800,
    clicks: 290,
    endsAt: daysFromNow(2),
  }),
  ad({
    id: 'ad-4',
    slotId: 'F-01',
    advertiser: 'Rajshahi Private Polytechnic',
    advertiserInitials: 'RP',
    title: 'Rajshahi Private Polytechnic — Admission 2027',
    subtitle: 'Diploma in Civil, Electrical, Computer · scholarship available',
    cta: 'Learn more',
    url: '#',
    targeting: { technology: [], divisions: ['rajshahi'] },
    views: 9300,
    clicks: 210,
  }),
  ad({
    id: 'ad-6',
    slotId: 'G-01',
    advertiser: 'Engineers Coaching',
    advertiserInitials: 'EC',
    title: 'SAE Exam Coaching — 2027 Batch',
    subtitle: 'Dhaka, Rajshahi, Chattogram — online ও offline class',
    cta: 'Learn more',
    url: '#',
    views: 12800,
    clicks: 410,
  }),
  ad({
    id: 'ad-7',
    slotId: 'G-02',
    advertiser: 'Engineers Coaching',
    advertiserInitials: 'EC',
    title: 'Govt Job Prep Book Series',
    subtitle: 'সব technology-র SAE prep — previous year solution সহ।',
    cta: 'Learn more',
    url: '#',
    views: 7400,
    clicks: 160,
  }),
  ad({
    id: 'ad-5',
    slotId: 'I-01',
    advertiser: 'Engineers Coaching',
    advertiserInitials: 'EC',
    title: 'AutoCAD Course — Internship Ready',
    subtitle: '৬ সপ্তাহে practical AutoCAD, certificate সহ।',
    cta: 'Learn more',
    url: '#',
    views: 6100,
    clicks: 140,
  }),
];
