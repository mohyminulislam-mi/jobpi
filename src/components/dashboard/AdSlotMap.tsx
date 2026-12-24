import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

import { cn } from '@/lib/cn';
import { PiMark } from '@/components/site/PiMark';

/* Ad Slot Map (design 40): where every slot sits, size and suggested price. The slots themselves: jobpi-server/utils/adSlots.js. */

type Kind = 'content' | 'ad' | 'dark' | 'plain';
interface Block {
  h: number;
  label?: string;
  kind?: Kind;
}
interface Cols {
  cols: { w: number; items: Node[] }[];
}
type Node = Block | Cols;

const ad = (label: string, h: number): Block => ({ label, h, kind: 'ad' });
const box = (label: string, h: number): Block => ({ label, h });
const dark = (h: number): Block => ({ h, kind: 'dark' });
const plain = (h: number): Block => ({ h, kind: 'plain' });

const PAGES: { name: string; soon?: boolean; items: Node[] }[] = [
  {
    name: 'Home',
    items: [plain(90), ad('H-01 · 970×90', 40), dark(22), box('Technology', 60), box('Govt circular', 70), ad('H-02 · Native job card', 40), box('Latest jobs', 70)],
  },
  {
    name: 'Find Jobs (list)',
    items: [
      plain(30),
      {
        cols: [
          { w: 62, items: [box('Filters', 424)] },
          { w: 118, items: [box('Job', 70), ad('J-01 · In-feed', 60), box('Job', 70), box('Job', 70), ad('J-01 (every 5th)', 60)] },
          { w: 58, items: [dark(131), ad('J-02 300×250', 150)] },
        ],
      },
    ],
  },
  {
    name: 'Job Details',
    items: [
      plain(70),
      {
        cols: [
          { w: 169, items: [box('Description', 303), ad('D-02 · after apply', 50)] },
          { w: 73, items: [dark(121), ad('D-01 300×250', 120), box('Similar', 100)] },
        ],
      },
    ],
  },
  {
    name: 'Govt Circular',
    items: [
      dark(60),
      ad('G-01 · 970×90', 40),
      {
        cols: [
          { w: 169, items: [box('Circular list', 343)] },
          { w: 73, items: [box('Tracker', 90), ad('G-02 300×600', 221)] },
        ],
      },
    ],
  },
  {
    name: 'Blog list',
    items: [
      dark(60),
      box('Featured', 110),
      {
        cols: [
          { w: 169, items: [box('Posts', 161), ad('B-02 · 728×90', 40)] },
          { w: 73, items: [{ h: 60 }, ad('B-01 300×600', 201)] },
        ],
      },
    ],
  },
  {
    name: 'Blog details',
    items: [
      {
        cols: [
          { w: 169, items: [box('Cover', 182), box('Text', 90), ad('B-03 · In-article', 40), box('Text', 110)] },
          { w: 73, items: [box('TOC', 90), ad('B-04 300×250', 150)] },
        ],
      },
    ],
  },
  {
    name: 'Social Feed',
    items: [
      {
        cols: [
          { w: 58, items: [box('Profile', 202)] },
          { w: 118, items: [box('Composer', 60), box('Post', 110), ad('F-01 · Sponsored post', 80), box('Post', 110)] },
          { w: 62, items: [box('Trending', 121), ad('F-02 300×250', 140)] },
        ],
      },
    ],
  },
  {
    name: 'Polytechnic / Dept. page',
    soon: true,
    items: [
      dark(70),
      {
        cols: [
          {
            w: 169,
            items: [box('Info', 141), box('Reviews', 70), { cols: ['P-01', 'P-02', 'P-03'].map((id) => ({ w: 1, items: [ad(id, 110)] })) }],
          },
          { w: 73, items: [box('Jobs here', 202)] },
        ],
      },
    ],
  },
];

const INVENTORY: { slot: string; page: string; format: string; position: string; price: string; best: string; soon?: boolean }[] = [
  { slot: 'H-01', page: 'Home', format: 'Leaderboard 970×90 (mobile 320×100)', position: 'Below hero', price: '৳8,000 / wk', best: 'Coaching, institute' },
  { slot: 'H-02', page: 'Home', format: 'Native job card', position: 'Inside Latest Jobs', price: '৳4,000 / wk', best: 'Employers' },
  { slot: 'J-01', page: 'Find Jobs', format: 'In-feed native card', position: 'Every 5th job result', price: '৳5,000 / wk', best: 'Training, courses' },
  { slot: 'J-02', page: 'Find Jobs', format: '300×250', position: 'Right sidebar', price: '৳3,500 / wk', best: 'Any' },
  { slot: 'D-01 / D-02', page: 'Job details', format: '300×250 + after-apply banner', position: 'Sidebar, success screen', price: '৳3,000 / wk', best: 'CV, course' },
  { slot: 'G-01 / G-02', page: 'Govt Circular', format: '970×90 + 300×600', position: 'Top + sidebar', price: '৳7,000 / wk', best: 'SAE coaching, books' },
  { slot: 'B-01…B-04', page: 'Blog', format: '300×600, 728×90, in-article, 300×250', position: 'List + article', price: '৳2,500 / wk', best: 'Books, apps' },
  { slot: 'F-01 / F-02', page: 'Social Feed', format: 'Sponsored post + 300×250', position: 'Feed + sidebar', price: '৳4,500 / wk', best: 'Anyone' },
  { slot: 'I-01 / C-01', page: 'Internship, Company', format: '300×250', position: 'Sidebar', price: '৳2,500 / wk', best: 'Courses' },
  { slot: 'P-01…P-03', page: 'Polytechnic / dept.', format: 'Sponsored card · max 3', position: 'Below reviews', price: '৳2,500 / wk', best: 'Coaching, tuition, private institute', soon: true },
  { slot: 'N-01', page: 'Newsletter / SMS / push', format: 'Text + link', position: 'Weekly digest', price: '৳1.2 / SMS', best: 'Targeted by technology', soon: true },
];

const NOTES = [
  { title: 'Rules', text: 'প্রতিটা ad-এ “Sponsored” label থাকবে। Fake job, প্রশ্ন ফাঁস, MLM ad নেওয়া হবে না। এক page-এ max 3টা ad।' },
  { title: 'Flow', text: 'Advertiser slot নেয় → details দেয় → admin campaign বানিয়ে slot-এ বসায় → payment পেলে Approve → মেয়াদ শেষে ad নিজে থেকেই সরে যায়।' },
  { title: 'Reporting', text: 'Ads & Sponsors-এ campaign-এর Report থেকে view, click আর CTR দেখা যায়। CSV export করে advertiser-কে পাঠাও।' },
];

const KIND: Record<Kind, string> = {
  content: 'bg-[#E7EEEA] text-ink',
  ad: 'border-[1.5px] border-dashed border-amber-500 bg-[#FFECCF] font-bold text-amber-700',
  dark: 'bg-forest',
  plain: 'border border-line bg-page',
};

const Soon = () => <span className="rounded-md bg-chip px-1.5 py-0.5 text-[11px] font-semibold text-ink-muted">শীঘ্রই</span>;

function Wire({ node }: { node: Node }) {
  if ('cols' in node) {
    return (
      <div className="flex gap-2">
        {node.cols.map((c, i) => (
          <div key={i} className="min-w-0 space-y-2.5" style={{ flex: `${c.w} 1 0` }}>
            {c.items.map((n, j) => (
              <Wire key={j} node={n} />
            ))}
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className={cn('flex items-center justify-center rounded-md text-center text-[11px] leading-[14px]', KIND[node.kind ?? 'content'])} style={{ height: node.h }}>
      {node.label}
    </div>
  );
}

const th = 'px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.06em] text-ink-muted';
const td = 'px-4 py-3.5 text-sm text-ink';

export default function AdSlotMap() {
  return (
    <div className="mx-auto max-w-[1400px] space-y-5">
      <Link href="/dashboard/ads" className="inline-flex items-center gap-2 text-sm text-ink-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Ads &amp; Sponsors
      </Link>

      <header className="relative overflow-hidden rounded-2xl bg-hero-forest px-6 py-10 text-white sm:px-10 md:py-12">
        <PiMark className="pointer-events-none absolute -bottom-3 right-10 h-[170px] text-lime/[0.08]" />
        <p className="relative text-sm text-white/60">Internal · Monetization</p>
        <h1 className="relative mt-2 text-3xl font-extrabold leading-tight tracking-[-0.03em] md:text-[44px]">Ad &amp; Sponsor Slot Map</h1>
        <p className="relative mt-2.5 max-w-[620px] text-base leading-[26px] text-white/65">
          jobpi.com.bd-এর কোথায় কোথায় ad বসবে — slot ID, size, price। প্রতিটা slot admin dashboard-এর “Ads &amp; Sponsors” থেকে control হবে।
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <ul className="flex flex-wrap gap-4 text-ink">
          {(
            [
              ['ad', 'Ad slot'],
              ['content', 'Content'],
              ['dark', 'Hero / banner'],
            ] as [Kind, string][]
          ).map(([kind, name]) => (
            <li key={kind} className="flex items-center gap-2">
              <span className={cn('h-4 w-4 rounded', KIND[kind])} aria-hidden /> {name}
            </li>
          ))}
        </ul>
        <p className="text-ink-muted">All slots: targeting by technology · division</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {PAGES.map((p) => (
          <section key={p.name} className="flex flex-col rounded-2xl border border-line bg-white p-4 shadow-card">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold leading-5 text-ink">{p.name}</h2>
              {p.soon ? <Soon /> : <span className="text-xs text-ink-muted">desktop</span>}
            </div>
            <div className="min-h-[525px] flex-1 overflow-hidden rounded-2xl border border-line">
              <div className="h-[22px] border-b border-line bg-page" />
              <div className="space-y-3 p-3">
                {p.items.map((n, i) => (
                  <Wire key={i} node={n} />
                ))}
              </div>
            </div>
          </section>
        ))}
      </div>

      <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <h2 className="px-6 py-[18px] text-lg font-bold text-ink">Slot inventory &amp; suggested pricing</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px]">
            <thead className="border-b border-line bg-page">
              <tr>
                {['Slot', 'Page', 'Format / size', 'Position', 'Price', 'Best for'].map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {INVENTORY.map((r) => (
                <tr key={r.slot}>
                  <td className={td}>
                    <span className="whitespace-nowrap rounded-lg bg-forest px-[9px] py-1 text-xs font-bold text-lime">{r.slot}</span>
                  </td>
                  <td className={cn(td, 'font-semibold')}>
                    {r.page} {r.soon && <Soon />}
                  </td>
                  <td className={td}>{r.format}</td>
                  <td className={td}>{r.position}</td>
                  <td className={cn(td, 'whitespace-nowrap font-semibold !text-brand-600')}>{r.price}</td>
                  <td className={cn(td, '!text-ink-muted')}>{r.best}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-3">
        {NOTES.map((n) => (
          <section key={n.title} className="rounded-2xl border border-line bg-white p-6 shadow-card">
            <h2 className="text-base font-bold text-ink">{n.title}</h2>
            <p className="mt-1.5 text-sm leading-6 text-ink-muted">{n.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
