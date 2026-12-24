'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BellRing, Trash2 } from 'lucide-react';
import type { SearchAlert } from '@/lib/types';

/** Saved searches on the Notifications page (#alerts). */
export function SearchAlertsCard({ initial }: { initial: SearchAlert[] }) {
  const [alerts, setAlerts] = useState(initial);
  const [error, setError] = useState('');

  const remove = async (id: string) => {
    setError('');
    const res = await fetch(`/api/me/search-alerts/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => null);
    if (res?.ok || res?.status === 404) setAlerts((list) => list.filter((a) => a.id !== id));
    else setError('মুছতে পারিনি। আবার চেষ্টা করো।');
  };

  return (
    <section id="alerts" aria-labelledby="alerts-title" className="scroll-mt-24 rounded-2xl border border-line bg-white p-6 shadow-card">
      <h2 id="alerts-title" className="flex items-center gap-2 text-[17px] font-bold text-ink">
        <BellRing className="h-5 w-5" aria-hidden /> আমার job alert
      </h2>
      {alerts.length ? (
        <ul className="mt-4 divide-y divide-line">
          {alerts.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 py-3">
              <Link href={a.href} className="min-w-0 truncate font-semibold text-brand-700 hover:underline">
                {a.label}
              </Link>
              <button
                type="button"
                onClick={() => remove(a.id)}
                aria-label={`Alert মুছো: ${a.label}`}
                className="cursor-pointer rounded-lg p-2 text-ink-subtle hover:bg-page hover:text-danger"
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-ink-muted">
          কোনো alert নেই।{' '}
          <Link href="/jobs" className="font-semibold text-brand-700 hover:underline">
            Job খুঁজে filter দাও
          </Link>
          , তারপর alert save করো।
        </p>
      )}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
