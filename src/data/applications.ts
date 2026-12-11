import type { Application, ApplicationStage } from '@/lib/types';
import { atDaysFromNow, daysAgo } from './time';

/** Walk the tracker up to `stages`' last entry, one step every `gap` days, ending `endDaysAgo` ago. */
function history(stages: ApplicationStage[], endDaysAgo: number, gap = 2) {
  return stages.map((stage, i) => ({ stage, at: daysAgo(endDaysAgo + (stages.length - 1 - i) * gap) }));
}

type AppSeed = Omit<Application, 'answers' | 'expectedSalary' | 'coverNote' | 'cv' | 'document' | 'matchScore' | 'history' | 'stage' | 'createdAt'> & {
  path: ApplicationStage[];
  endDaysAgo: number;
} & Partial<Pick<Application, 'answers' | 'expectedSalary' | 'coverNote'>>;

const app = ({ path, endDaysAgo, ...a }: AppSeed): Application => {
  const h = history(path, endDaysAgo);
  return {
    answers: {},
    expectedSalary: null,
    coverNote: '',
    cv: { kind: 'auto', url: null, name: '' },
    document: null,
    matchScore: 0,
    ...a,
    stage: path[path.length - 1],
    history: h,
    createdAt: h[0].at,
  };
};

/** Seed source only: since Step 12 applications live in jobfy-server (scripts/seed-data/applications.js). */
/** Rakib's applications cover every tracker state for design 14 (My Applications). */
export const applications: Application[] = [
  app({
    id: 'a-1',
    jobId: 'j-1',
    userId: '65f000000000000000000001',
    path: ['applied', 'viewed', 'shortlisted', 'interview'],
    endDaysAgo: 0,
    interviewAt: atDaysFromNow(3, 11),
    answers: { q1: 'yes', q2: 'Intermediate', q3: atDaysFromNow(10, 0).slice(0, 10) },
    expectedSalary: 26000,
    coverNote: 'ABC Builders-e attachment korechi, Mirpur site-er kaj age theke jani.',
  }),
  app({ id: 'a-2', jobId: 'j-7', userId: '65f000000000000000000001', path: ['applied', 'viewed', 'shortlisted'], endDaysAgo: 1 }),
  app({ id: 'a-3', jobId: 'j-10', userId: '65f000000000000000000001', path: ['applied', 'viewed'], endDaysAgo: 2 }),
  app({ id: 'a-4', jobId: 'j-8', userId: '65f000000000000000000001', path: ['applied'], endDaysAgo: 1 }),
  app({ id: 'a-5', jobId: 'j-3', userId: '65f000000000000000000001', path: ['applied', 'viewed', 'rejected'], endDaysAgo: 3 }),
  app({ id: 'a-6', jobId: 'j-1', userId: '65f000000000000000000004', path: ['applied', 'viewed'], endDaysAgo: 1 }),
  app({ id: 'a-7', jobId: 'j-4', userId: '65f000000000000000000003', path: ['applied'], endDaysAgo: 0 }),
  app({ id: 'a-8', jobId: 'j-6', userId: '65f000000000000000000003', path: ['applied', 'viewed', 'shortlisted', 'interview', 'offer'], endDaysAgo: 1 }),
];
