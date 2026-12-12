'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

/** "On this page" (design 10): the heading nearest the top of the screen is highlighted. */
export function BlogToc({ items }: { items: { id: string; text: string }[] }) {
  const [active, setActive] = useState(items[0]?.id ?? '');

  useEffect(() => {
    const onScroll = () => {
      let current = items[0]?.id ?? '';
      for (const { id } of items) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 140) current = id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [items]);

  if (!items.length) return null;
  return (
    <nav aria-labelledby="toc-title" className="rounded-3xl border border-line bg-white p-6 shadow-card">
      <h2 id="toc-title" className="font-bold text-forest">
        On this page
      </h2>
      <ol className="mt-4 border-l-2 border-line">
        {items.map((t) => (
          <li key={t.id}>
            <a
              href={`#${t.id}`}
              aria-current={active === t.id ? 'location' : undefined}
              className={cn(
                '-ml-0.5 block border-l-2 py-2 pl-3 text-sm transition-colors',
                active === t.id ? 'border-brand-600 font-semibold text-brand-700' : 'border-transparent text-ink-muted hover:text-ink',
              )}
            >
              {t.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
