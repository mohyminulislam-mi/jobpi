'use client';

import { useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

interface Miss {
  q: string;
  count: number;
  lastAt: string;
}

/** Searches that found nothing (last 90 days): which jobs to collect, which spellings to add. */
export function SearchMissesCard() {
  const [rows, setRows] = useState<Miss[] | null>(null);
  useEffect(() => {
    apiRequest('/admin/search-misses')
      .then((r) => setRows(r.data))
      .catch(() => setRows([]));
  }, []);
  if (!rows?.length) return null;
  return (
    <section aria-labelledby="misses" className="rounded-2xl border border-line bg-white p-6 shadow-card">
      <h2 id="misses" className="text-[17px] font-bold leading-6 text-ink">
        যে search-এ কিছু পাওয়া যায়নি
      </h2>
      <p className="text-[13px] leading-5 text-ink-muted">শেষ ৯০ দিন। এই ধরনের job আনলে user বেশি পাবে।</p>
      <ul className="mt-4 flex flex-wrap gap-2">
        {rows.map((r) => (
          <li key={r.q} className="rounded-lg bg-page px-3 py-1.5 text-[13px] text-ink">
            {r.q} <b className="ml-1 text-brand-700">{r.count}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}
