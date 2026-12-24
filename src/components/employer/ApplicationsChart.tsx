'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * "Applications over time" (design 23): one series, one hue. Past months light,
 * the last two (to the current month) full green. Hover / focus shows the
 * number; a visually hidden table carries the same data.
 */
export function ApplicationsChart({ counts, current, year }: { counts: number[]; current: number; year: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...counts);

  return (
    <div>
      <div className="relative flex h-[190px] items-end gap-1.5 sm:gap-[13px]" onMouseLeave={() => setHover(null)}>
        {counts.map((n, i) => {
          const future = i > current;
          const recent = i >= current - 1 && i <= current;
          const h = n ? Math.max(4, (n / max) * 100) : 0;
          return (
            <button
              key={i}
              type="button"
              aria-label={`${MONTHS[i]} ${year}: ${n} applications`}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              onBlur={() => setHover(null)}
              className="relative flex h-full flex-1 items-end focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
            >
              <span
                className={cn(
                  'w-full rounded-t-lg',
                  future ? 'bg-transparent' : recent ? 'bg-brand-600' : 'bg-brand-100',
                  hover === i && !future && 'opacity-80',
                )}
                style={{ height: `${h}%` }}
              />
              {hover === i && (
                <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-lg bg-forest px-2.5 py-1 text-xs font-semibold text-white shadow-soft">
                  {MONTHS[i]}: {n}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-[13px]" aria-hidden>
        {MONTHS.map((m) => (
          <span key={m} className="min-w-0 flex-1 text-center text-[11px] text-ink-muted sm:text-xs">
            {m[0]}
            <span className="hidden min-[360px]:inline">{m.slice(1)}</span>
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Applications per month, {year}</caption>
        <tbody>
          {counts.map((n, i) => (
            <tr key={i}>
              <th scope="row">{MONTHS[i]}</th>
              <td>{n}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
