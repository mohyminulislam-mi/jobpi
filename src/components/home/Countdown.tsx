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
    <div role="timer" aria-label={`${days} days ${hours} hours ${minutes} minutes left`} className="flex gap-2.5">
      {cells.map((c) => (
        <div
          key={c.label}
          className="flex h-[82px] w-[84px] flex-col items-center justify-center rounded-[14px] border border-white/10 bg-white/10"
        >
          <span className="text-[30px] font-extrabold leading-9 tabular-nums text-lime">{String(c.value).padStart(2, '0')}</span>
          <span className="text-[13px] text-white/60">{c.label}</span>
        </div>
      ))}
    </div>
  );
}
