'use client';

import { useEffect, useState } from 'react';
import { countdown } from '@/lib/format';

/**
 * Days / Hours / Min boxes on the Home govt circular card.
 * First render uses the server's clock (`serverNow`) so HTML matches on hydration,
 * then ticks every 30 s on the client's clock.
 */
export function Countdown({ to, serverNow }: { to: string; serverNow: string }) {
  const [now, setNow] = useState(() => new Date(serverNow));

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const { days, hours, minutes } = countdown(to, now);
  const cells = [
    { value: days, label: 'Days' },
    { value: hours, label: 'Hours' },
    { value: minutes, label: 'Min' },
  ];

  return (
    <div role="timer" aria-label={`${days} days ${hours} hours ${minutes} minutes left`} className="flex gap-3">
      {cells.map((c) => (
        <div
          key={c.label}
          className="flex h-[72px] w-16 flex-col items-center justify-center rounded-xl border border-white/15 bg-white/5"
        >
          <span className="text-2xl font-extrabold tabular-nums text-lime">{String(c.value).padStart(2, '0')}</span>
          <span className="text-[11px] text-white/60">{c.label}</span>
        </div>
      ))}
    </div>
  );
}
