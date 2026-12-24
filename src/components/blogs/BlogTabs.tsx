'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

import { apiRequest } from '@/lib/api';
import { getBlogs } from '@/lib/api/blogs';
import { cn } from '@/lib/cn';

export type BlogTab = 'posts' | 'categories' | 'comments';

const TABS: { key: BlogTab; label: string }[] = [
  { key: 'posts', label: 'Blog posts' },
  { key: 'categories', label: 'Categories' },
  { key: 'comments', label: 'Comments' },
];

/** "Blog posts (142) | Categories | Comments (38)" above the list and the editor (design 35). */
export default function BlogTabs({ value, onNavigate, reload }: { value: BlogTab; onNavigate?: (e: React.MouseEvent) => void; reload?: number }) {
  const [counts, setCounts] = useState<Partial<Record<BlogTab, number>>>({});

  useEffect(() => {
    let live = true;
    const add = (key: BlogTab, n: number) => live && setCounts((c) => ({ ...c, [key]: n }));
    getBlogs({ page: 1, limit: 1 })
      .then((r: { stats: { total: number } }) => add('posts', r.stats.total))
      .catch(() => {});
    apiRequest('/admin/blog/categories')
      .then((r) => add('comments', r.data.comments))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [reload]);

  return (
    <nav className="flex flex-wrap gap-[7px]" aria-label="Blog section">
      {TABS.map((t) => (
        <Link
          key={t.key}
          href={t.key === 'posts' ? '/dashboard/blogs' : `/dashboard/blogs?tab=${t.key}`}
          onClick={onNavigate}
          aria-current={value === t.key ? 'page' : undefined}
          className={cn(
            'flex h-9 items-center rounded-[10px] border px-3.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
            value === t.key ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink-soft hover:border-brand-300',
          )}
        >
          {t.label}
          {counts[t.key] !== undefined && ` (${counts[t.key]!.toLocaleString('en-US')})`}
        </Link>
      ))}
    </nav>
  );
}
