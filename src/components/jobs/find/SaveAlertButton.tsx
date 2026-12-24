'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import type { JobFilters } from '@/lib/db';

/** "Save this search as alert": the daily run tells the user about new matches. */
export function SaveAlertButton({ filters, label }: { filters: JobFilters; label: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'saved'>('idle');
  const [message, setMessage] = useState('');

  const save = async () => {
    setState('busy');
    setMessage('');
    try {
      const res = await fetch('/api/me/search-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filters, label }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Alert save হয়নি। আবার চেষ্টা করো।');
      setState('saved');
      setMessage(json.message);
    } catch (e) {
      setState('idle');
      setMessage((e as Error).message);
    }
  };

  return (
    <div className="mt-5">
      <Button onClick={save} disabled={state !== 'idle'} variant="dark" fullWidth>
        {state === 'saved' ? 'Alert চালু আছে' : state === 'busy' ? 'Saving…' : 'এই search-এর alert চাই'}
      </Button>
      <p role="status" className="mt-2 text-sm">
        {message}{' '}
        {state === 'saved' && (
          <Link href="/notifications#alerts" className="font-semibold underline">
            সব alert দেখো
          </Link>
        )}
      </p>
    </div>
  );
}
