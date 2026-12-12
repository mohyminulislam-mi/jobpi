// Shared by the Contact page (server) and ContactForm (client). A 'use client'
// module can't hand plain values to server components, so they live here.

export type ContactType = 'jobseeker' | 'employer' | 'advertise' | 'report';

export const CONTACT_TYPES: { key: ContactType; label: string }[] = [
  { key: 'jobseeker', label: 'Job Seeker' },
  { key: 'employer', label: 'Employer' },
  { key: 'advertise', label: 'Advertise / Sponsor' },
  { key: 'report', label: 'Report a job' },
];

export const SUBJECTS = [
  { value: 'account', label: 'Account / login somossa' },
  { value: 'job', label: 'Job / application' },
  { value: 'plan', label: 'Employer plan / pricing' },
  { value: 'advertise', label: 'Ad / sponsorship' },
  { value: 'report', label: 'Fake ba vul job report' },
  { value: 'bug', label: 'Site-e bug' },
  { value: 'other', label: 'Onno kichu' },
];
