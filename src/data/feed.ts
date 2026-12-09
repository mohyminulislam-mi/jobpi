import type { Post, Report } from '@/lib/types';
import { daysAgo, daysFromNow, hoursAgo } from './time';

/** Design 04 (Social Feed), top to bottom. */
export const posts: Post[] = [
  {
    id: 'p-1',
    authorId: '65f000000000000000000002',
    type: 'photo',
    content:
      '২০২৪ সালে SAE (Civil) exam দিয়ে পাস করেছিলাম। যারা এবার PWD circular-এ apply করছো — Building Construction, Estimating আর RCC chapter থেকে প্রায় ৪০% MCQ আসে। আমার handwritten note PDF comment-এ দিলাম, কাজে লাগলে জানিও 🙌',
    hashtags: ['SAE_Exam2026', 'CivilDiploma', 'PWD'],
    attachments: [
      { kind: 'pdf', name: 'SAE_Civil_Notes.pdf', url: '#', meta: '42 pages · 3.1 MB' },
      ...Array.from({ length: 8 }, (_, i) => ({ kind: 'image' as const, name: `note-${i + 1}.jpg`, url: '#' })),
    ],
    reactions: 486,
    comments: 128,
    shares: 94,
    createdAt: hoursAgo(2),
    status: 'visible',
  },
  {
    id: 'p-2',
    authorId: '65f000000000000000000006',
    type: 'jobShare',
    content: 'আমরা ৫ জন fresher Diploma Civil engineer নিচ্ছি Mirpur project-এর জন্য। Industrial attachment করা থাকলে priority। 👷',
    hashtags: [],
    attachments: [],
    jobId: 'j-1',
    reactions: 212,
    comments: 47,
    shares: 31,
    createdAt: hoursAgo(5),
    status: 'visible',
  },
  {
    id: 'p-3',
    authorId: '65f000000000000000000003',
    type: 'poll',
    content: 'Diploma শেষ করে কোনটা করবে? 🤔',
    hashtags: [],
    attachments: [],
    poll: {
      options: [
        { label: 'Job শুরু করবো', votes: 1066 },
        { label: 'B.Sc (DUET / evening)', votes: 719 },
        { label: 'Govt job prep', votes: 533 },
      ],
      endsAt: daysFromNow(2),
    },
    reactions: 390,
    comments: 342,
    shares: 12,
    createdAt: daysAgo(1),
    status: 'visible',
  },
  {
    id: 'p-4',
    authorId: '65f000000000000000000004',
    type: 'jobTip',
    content:
      'Site interview-e prai jiggesh kore: 1 bag cement-e koto cft? Slab casting-er por kotodin curing? Ei basic gulo mukhosto rakho — viva-te 50% number ekhanei.',
    hashtags: ['InterviewTips', 'CivilDiploma'],
    attachments: [],
    reactions: 158,
    comments: 36,
    shares: 22,
    createdAt: daysAgo(2),
    status: 'visible',
  },
  {
    id: 'p-5',
    authorId: '65f000000000000000000001',
    type: 'question',
    content: 'BTEB-r industrial attachment certificate hariye geche, duplicate kivabe tulbo? Keu korecho?',
    hashtags: ['IndustrialAttachment', 'BTEBResult'],
    attachments: [],
    reactions: 24,
    comments: 15,
    shares: 1,
    createdAt: daysAgo(3),
    status: 'visible',
  },
  {
    id: 'p-6',
    authorId: '65f000000000000000000005',
    type: 'text',
    content: '100% guaranteed govt job! Matro 50,000 taka deposit korun. Call 01811999999 🔥🔥',
    hashtags: [],
    attachments: [],
    reactions: 2,
    comments: 9,
    shares: 0,
    createdAt: hoursAgo(6),
    status: 'visible',
  },
];

export const reports: Report[] = [
  { id: 'rp-1', postId: 'p-6', reporterId: '65f000000000000000000001', reason: 'fakeJob', aiScore: 0.94, createdAt: hoursAgo(5) },
  { id: 'rp-2', postId: 'p-6', reporterId: '65f000000000000000000002', reason: 'spam', aiScore: 0.94, createdAt: hoursAgo(4) },
  { id: 'rp-3', postId: 'p-6', reporterId: '65f000000000000000000004', reason: 'spam', aiScore: 0.94, createdAt: hoursAgo(3) },
];

/** Right rail "Trending on Jobpi" (design 04). Will be computed from posts once there are enough. */
export const trendingHashtags = [
  { tag: 'SAE_Exam2026', posts: 3412 },
  { tag: 'IndustrialAttachment', posts: 1240 },
  { tag: 'BTEBResult', posts: 986 },
  { tag: 'CivilDiploma', posts: 2105 },
  { tag: 'DUET_Admission', posts: 712 },
];
