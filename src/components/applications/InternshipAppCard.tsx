'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileText } from 'lucide-react';
import { Badge, Button, CompanyAvatar, Modal, Stepper } from '@/components/ui';
import { stipendText } from '@/components/internships/shared';
import type { InternshipApplicationWithInternship } from '@/lib/db';
import { internshipBadge, internshipSteps, internshipWithdrawable, shortDate } from './shared';

/** An internship / industrial attachment request on My Applications. */
export function InternshipAppCard({ app }: { app: InternshipApplicationWithInternship }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { internship: i } = app;
  const badge = internshipBadge(app);

  const withdraw = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/me/internship-applications/${encodeURIComponent(app.id)}`, { method: 'DELETE' });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.message || 'Withdraw করা গেল না। আবার চেষ্টা করো।');
      setConfirm(false);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-[22px]">
      <div className="flex flex-wrap items-start gap-4">
        <CompanyAvatar name={i.company.name} initials={i.company.initials} color={i.company.color} size="lg" className="!h-[54px] !w-[54px] !rounded-[14px]" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-bold leading-6 text-ink sm:text-lg">
            {i.title} <Badge variant="internship">Internship</Badge>
          </h3>
          <p className="text-sm text-ink-muted">
            {i.company.name} · {i.area} · {i.durationMonths} months · {stipendText(i.stipend)} · Applied {shortDate(app.createdAt)}
          </p>
          {app.letter && (
            <a href={app.letter.url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-brand-700 hover:underline">
              <FileText className="h-3.5 w-3.5" aria-hidden /> {app.letter.name || 'Institute letter'}
            </a>
          )}
        </div>
        <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
          <Badge variant={badge.variant} className="mr-auto sm:mr-2">
            {badge.label}
          </Badge>
          {internshipWithdrawable(app) && (
            <Button variant="outline" size="sm" onClick={() => setConfirm(true)}>
              Withdraw
            </Button>
          )}
        </div>
      </div>

      <div className="relative mt-4 overflow-x-auto">
        <Stepper variant="tracker" steps={internshipSteps(app)} className="min-w-[24rem]" />
      </div>

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        size="sm"
        title="Withdraw request?"
        description={`${i.company.name}-এর attachment request আর letter মুছে যাবে। Deadline থাকলে আবার apply করতে পারবে।`}
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirm(false)} disabled={busy}>
              Cancel
            </Button>
            <Button variant="danger" onClick={withdraw} disabled={busy}>
              {busy ? 'Withdrawing…' : 'Withdraw'}
            </Button>
          </>
        }
      >
        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </Modal>
    </article>
  );
}
