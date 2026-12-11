import type { ProfileStep } from '@/lib/types';

/** Setup Profile steps, in order (server page + client wizard both use them). */
export const STEPS: { key: ProfileStep; label: string; description: string }[] = [
  { key: 'basic', label: 'Basic Info', description: 'Name, phone, photo' },
  { key: 'diploma', label: 'Diploma Details', description: 'Technology, institute, CGPA' },
  { key: 'experience', label: 'Experience', description: 'Attachment, job' },
  { key: 'skills', label: 'Skills & CV', description: 'Skills, upload CV' },
  { key: 'preferences', label: 'Job Preferences', description: 'Salary, location' },
];

export const isProfileStep = (s: unknown): s is ProfileStep => STEPS.some((x) => x.key === s);
