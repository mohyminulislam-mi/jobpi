import { TECHNOLOGY_BY_KEY } from '@/lib/constants';
import type { MatchResult } from '@/lib/match';
import type { CandidateProfile, Company, Job } from '@/lib/types';

export type ApplyJob = Job & { company: Company };

export const APPLY_STEPS = ['Your Profile', 'Documents', 'Screening Questions', 'Review & Submit'] as const;

/** CV / document limits (same as jobfy-server). */
export const MAX_FILE = 2 * 1024 * 1024;

export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** "Diploma in Civil · CGPA 3.42" (Applying with card). */
export function diplomaLine(p: CandidateProfile) {
  const tech = `Diploma in ${TECHNOLOGY_BY_KEY[p.technology].label}`;
  return p.cgpa ? `${tech} · CGPA ${p.cgpa.toFixed(2)}` : `${tech} · ${p.status === 'studying' ? 'Studying' : p.passingYear}`;
}

/**
 * A first cover note from the profile, for the student to edit. Plain
 * template; the real "Write with Jobpi AI" (Gemini) comes with Ask AI (Step 19).
 */
export function draftCoverNote(p: CandidateProfile, job: ApplyJob, match: MatchResult | null): string {
  const tech = TECHNOLOGY_BY_KEY[p.technology].label;
  const lines = [
    `আমি ${p.institute} থেকে ${tech}-এ diploma ${p.status === 'passed' ? `করেছি (${p.passingYear}${p.cgpa ? `, CGPA ${p.cgpa.toFixed(2)}` : ''})` : 'করছি'}।`,
  ];
  const exp = p.experience[0];
  if (exp) {
    lines.push(
      exp.kind === 'job' ? `${exp.company}-এ ${exp.title} হিসেবে কাজ করছি/করেছি।` : `${exp.company}-এ ${exp.kind === 'attachment' ? 'industrial attachment' : 'internship'} করেছি।`,
    );
  }
  const skills = (match?.matchedSkills.length ? match.matchedSkills : p.skills).slice(0, 3);
  if (skills.length) lines.push(`${skills.join(', ')}-এ আমার হাতে-কলমে অভিজ্ঞতা আছে।`);
  lines.push(`${job.company.name}-এর ${job.title} পদে কাজ করতে আমি আগ্রহী এবং দ্রুত শিখে নিতে পারব।`);
  return lines.join(' ');
}
