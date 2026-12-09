import { technologyLabel } from './constants';
import type { CandidateProfile, Experience, Job, Technology } from './types';

/**
 * Profile ↔ job match. One function for Find Jobs (match ring), Job Details
 * (Eligibility Check rows) and the AI tools, so every screen shows the same %.
 *
 * Score weights: technology 40, CGPA 20, passing year 15, skills 25.
 * Age and experience are shown as rows but don't move the score.
 */

/** The fields a match needs. A full CandidateProfile fits; so does a half-filled one. */
export type MatchProfile = Pick<CandidateProfile, 'technology' | 'cgpa' | 'passingYear' | 'skills'> &
  Partial<Pick<CandidateProfile, 'experience'>> & { dob?: string | null };

/** Same minimum fields for both Job and GovtCircular-shaped requirements. */
export type MatchJob = Pick<Job, 'technology' | 'skills'> &
  Partial<Pick<Job, 'minCgpa' | 'passingYearFrom' | 'passingYearTo' | 'ageMax' | 'experience'>>;

export type MatchKey = 'technology' | 'cgpa' | 'passingYear' | 'skills' | 'age' | 'experience';

export interface MatchCheck {
  key: MatchKey;
  label: string;
  /** What the job asks, e.g. "Diploma in Civil", "CGPA ≥ 3.00". */
  required: string;
  /** What the candidate has, e.g. "Civil", "3.42". */
  yours: string;
  ok: boolean;
}

export interface MatchResult {
  /** 0–100. */
  score: number;
  /** Passes every hard rule (technology, CGPA, passing year, age). */
  eligible: boolean;
  checks: MatchCheck[];
  matchedSkills: string[];
  missingSkills: string[];
}

const WEIGHT = { technology: 40, cgpa: 20, passingYear: 15, skills: 25 } as const;

const MIN_YEARS: Record<Experience, number> = { fresher: 0, '1-2': 1, '3-5': 3, '5+': 5 };

const norm = (s: string) => s.trim().toLowerCase();

function yearsOfExperience(profile: MatchProfile, now: Date): number {
  const ms = (profile.experience ?? [])
    .filter((e) => e.kind === 'job')
    .reduce((sum, e) => sum + ((e.to ? new Date(e.to) : now).getTime() - new Date(e.from).getTime()), 0);
  return ms / (365.25 * 24 * 3600 * 1000);
}

function ageOn(dob: string, now: Date): number {
  const b = new Date(dob);
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

function technologyOk(jobTech: Technology[], mine: Technology): boolean {
  return jobTech.length === 0 || jobTech.includes(mine);
}

export function matchProfile(profile: MatchProfile, job: MatchJob, now: Date = new Date()): MatchResult {
  const checks: MatchCheck[] = [];

  // Technology
  const techOk = technologyOk(job.technology, profile.technology);
  checks.push({
    key: 'technology',
    label: 'Technology',
    required: job.technology.length ? `Diploma in ${technologyLabel(job.technology)}` : 'Any diploma',
    yours: technologyLabel(profile.technology),
    ok: techOk,
  });

  // CGPA
  const cgpaOk = job.minCgpa == null || profile.cgpa >= job.minCgpa;
  checks.push({
    key: 'cgpa',
    label: 'CGPA',
    required: job.minCgpa == null ? 'Any' : `≥ ${job.minCgpa.toFixed(2)}`,
    yours: profile.cgpa.toFixed(2),
    ok: cgpaOk,
  });

  // Passing year
  const from = job.passingYearFrom ?? null;
  const to = job.passingYearTo ?? null;
  const yearOk = (from == null || profile.passingYear >= from) && (to == null || profile.passingYear <= to);
  checks.push({
    key: 'passingYear',
    label: 'Passing year',
    required: from == null && to == null ? 'Any' : from != null && to != null ? `${from}–${to}` : from != null ? `${from} or later` : `${to} or earlier`,
    yours: String(profile.passingYear),
    ok: yearOk,
  });

  // Skills (partial credit)
  const mine = new Set(profile.skills.map(norm));
  const matchedSkills = job.skills.filter((s) => mine.has(norm(s)));
  const missingSkills = job.skills.filter((s) => !mine.has(norm(s)));
  const skillRatio = job.skills.length ? matchedSkills.length / job.skills.length : 1;
  checks.push({
    key: 'skills',
    label: 'Skills',
    required: job.skills.length ? `${job.skills.length} skills` : 'None listed',
    yours: job.skills.length ? `${matchedSkills.length} of ${job.skills.length}` : '—',
    ok: skillRatio >= 0.5,
  });

  // Age (hard rule, only when both sides known)
  let ageOk = true;
  if (job.ageMax != null && profile.dob) {
    const age = ageOn(profile.dob, now);
    ageOk = age <= job.ageMax;
    checks.push({ key: 'age', label: 'Age', required: `≤ ${job.ageMax}`, yours: String(age), ok: ageOk });
  }

  // Experience (soft)
  if (job.experience) {
    const need = MIN_YEARS[job.experience];
    const have = yearsOfExperience(profile, now);
    checks.push({
      key: 'experience',
      label: 'Experience',
      required: job.experience === 'fresher' ? 'Fresher OK' : `${job.experience} yr`,
      yours: have < 1 ? 'Fresher' : `${Math.floor(have)} yr`,
      ok: have >= need,
    });
  }

  const score = Math.round(
    (techOk ? WEIGHT.technology : 0) +
      (cgpaOk ? WEIGHT.cgpa : 0) +
      (yearOk ? WEIGHT.passingYear : 0) +
      WEIGHT.skills * skillRatio,
  );

  return {
    score,
    eligible: techOk && cgpaOk && yearOk && ageOk,
    checks,
    matchedSkills,
    missingSkills,
  };
}
