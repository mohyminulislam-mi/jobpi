'use client';

import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Flag } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';

type Target = 'job' | 'company' | 'internship' | 'circular';

const REASONS = [
  { key: 'askingMoney', label: 'টাকা চাইছে', hint: 'জামানত, training fee, বিকাশ / নগদ' },
  { key: 'fakeJob', label: 'ভুয়া চাকরি বা company', hint: 'Company বা পদ আসলে নেই' },
  { key: 'wrongInfo', label: 'তথ্য ভুল', hint: 'বেতন, জায়গা, deadline বা link ভুল' },
  { key: 'other', label: 'অন্য কিছু', hint: 'নিচে লিখে জানাও' },
];

/** "Report" on a job, company, internship or circular. Logged-out visitors go to login first. */
export function ReportButton({ targetType, targetId, loggedIn, className }: { targetType: Target; targetId: string; loggedIn: boolean; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('askingMoney');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');

  const send = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/me/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetType, targetId, reason, note }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Report পাঠানো যায়নি। আবার চেষ্টা করো।');
      setDone('Report পেয়েছি। Admin team দেখবে — ধন্যবাদ!');
      setOpen(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <p role="status" className={cn('text-sm font-semibold text-brand-700', className)}>
        {done}
      </p>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => (loggedIn ? setOpen(true) : router.push(`/login?next=${encodeURIComponent(pathname)}`))}
        className={cn('inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-ink-muted hover:text-danger', className)}
      >
        <Flag className="h-4 w-4" aria-hidden /> Report করো
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Report করো"
        description="তোমার নাম company দেখবে না।"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={send} disabled={busy}>
              {busy ? 'পাঠাচ্ছি…' : 'Report পাঠাও'}
            </Button>
          </>
        }
      >
        <fieldset className="space-y-2">
          <legend className="sr-only">কারণ</legend>
          {REASONS.map((r) => (
            <label
              key={r.key}
              className={cn('flex cursor-pointer items-start gap-3 rounded-xl border p-3', reason === r.key ? 'border-brand-500 bg-brand-50' : 'border-line')}
            >
              <input type="radio" name="report-reason" checked={reason === r.key} onChange={() => setReason(r.key)} className="mt-1 accent-brand-600" />
              <span>
                <span className="block text-sm font-bold text-ink">{r.label}</span>
                <span className="block text-xs text-ink-muted">{r.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <label className="mt-4 block text-sm font-semibold text-ink">
          বিস্তারিত (optional)
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={500}
            rows={3}
            className="mt-1.5 w-full rounded-xl border border-line px-3 py-2 text-sm font-normal focus:border-brand-500 focus:outline-none"
          />
        </label>
        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
      </Modal>
    </>
  );
}
