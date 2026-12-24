'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ExternalLink, FileText, MoreHorizontal, Undo2 } from 'lucide-react';
import { Badge, Button, CompanyAvatar, Modal, Stepper } from '@/components/ui';
import { formatBDT } from '@/lib/format';
import type { ApplicationWithJob } from '@/lib/db';
import { TRACK, canWithdraw, shortDate, shortDateTime, statusBadge, trackerSteps } from './shared';

/** One application: company, status pill, View / ⋯, 5-step tracker (design 14). */
export function ApplicationCard({ app }: { app: ApplicationWithJob }) {
  const [details, setDetails] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const badge = statusBadge(app);
  const { job } = app;

  return (
    <article className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-[22px]">
      <div className="flex flex-wrap items-start gap-4">
        <CompanyAvatar name={job.company.name} initials={job.company.initials} color={job.company.color} size="lg" className="!h-[54px] !w-[54px] !rounded-[14px]" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[17px] font-bold leading-6 text-ink sm:text-lg">
            <Link href={`/jobs/${job.slug}`} className="hover:underline">
              {job.title}
            </Link>
          </h3>
          <p className="text-sm text-ink-muted">
            {job.company.name} · Applied {shortDate(app.createdAt)}
          </p>
        </div>
        <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
          <Badge variant={badge.variant} className="mr-auto sm:mr-2">
            {badge.label}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => setDetails(true)}>
            View
          </Button>
          <CardMenu app={app} onWithdraw={() => setConfirm(true)} />
        </div>
      </div>

      <div className="relative mt-4 overflow-x-auto">
        <Stepper variant="tracker" steps={trackerSteps(app)} className="min-w-[30rem]" />
      </div>

      <DetailsModal app={app} open={details} onClose={() => setDetails(false)} />
      <WithdrawModal app={app} open={confirm} onClose={() => setConfirm(false)} />
    </article>
  );
}

function CardMenu({ app, onWithdraw }: { app: ApplicationWithJob; onWithdraw: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  const item = 'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm hover:bg-page';
  return (
    <div ref={ref} className="relative">
      <Button variant="outline" size="sm" className="w-10 !px-0" aria-label="More actions" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <MoreHorizontal className="h-4 w-4" aria-hidden />
      </Button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-20 w-56 rounded-xl border border-line bg-white p-1.5 shadow-soft-lg">
          <Link role="menuitem" href={`/jobs/${app.job.slug}`} className={item}>
            <ExternalLink className="h-4 w-4 text-ink-muted" aria-hidden /> View job post
          </Link>
          {canWithdraw(app) && (
            <button
              type="button"
              role="menuitem"
              className={`${item} text-danger`}
              onClick={() => {
                setOpen(false);
                onWithdraw();
              }}
            >
              <Undo2 className="h-4 w-4" aria-hidden /> Withdraw application
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** What was sent: CV, answers, salary, cover note, and when each stage happened. */
function DetailsModal({ app, open, onClose }: { app: ApplicationWithJob; open: boolean; onClose: () => void }) {
  const questions = app.job.screeningQuestions ?? [];
  const answered = questions.filter((q) => app.answers[q.id]);
  const label = (s: string) => (s === 'rejected' ? 'Not selected' : TRACK.find((t) => t.stage === s)?.label ?? s);
  const cvText =
    app.cv.kind === 'auto' ? 'Auto CV (profile থেকে)' : app.cv.name || (app.cv.kind === 'profile' ? 'Profile CV' : 'Uploaded CV');

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={app.job.title}
      description={`${app.job.company.name} · Reference ${app.id.slice(-8).toUpperCase()} · Match ${app.matchScore}%`}
      footer={
        <Button href={`/jobs/${app.job.slug}`} variant="outline">
          View job post
        </Button>
      }
    >
      <div className="space-y-6 text-sm">
        <section>
          <h3 className="font-bold text-ink">Timeline</h3>
          <ol className="mt-2 space-y-1.5">
            {app.history.map((h, i) => (
              <li key={i} className="flex justify-between gap-4">
                <span className={h.stage === 'rejected' ? 'font-semibold text-danger' : 'font-semibold text-ink'}>{label(h.stage)}</span>
                <span className="text-ink-muted">{shortDateTime(h.at)}</span>
              </li>
            ))}
            {app.stage === 'interview' && app.interviewAt && (
              <li className="flex justify-between gap-4 rounded-lg bg-lime/40 px-2 py-1">
                <span className="font-semibold text-forest">Interview scheduled</span>
                <span className="text-forest">{shortDateTime(app.interviewAt)}</span>
              </li>
            )}
          </ol>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="font-bold text-ink">CV</h3>
            <p className="mt-1 flex items-center gap-2 text-ink-muted">
              <FileText className="h-4 w-4 shrink-0" aria-hidden />
              {app.cv.url ? (
                <a href={app.cv.url} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">
                  {cvText}
                </a>
              ) : (
                cvText
              )}
            </p>
            {app.document && (
              <p className="mt-1 flex items-center gap-2 text-ink-muted">
                <FileText className="h-4 w-4 shrink-0" aria-hidden />
                <a href={app.document.url} target="_blank" rel="noopener noreferrer" className="text-brand-700 hover:underline">
                  {app.document.name || 'Document'}
                </a>
              </p>
            )}
          </div>
          <div>
            <h3 className="font-bold text-ink">Expected salary</h3>
            <p className="mt-1 text-ink-muted">{app.expectedSalary !== null ? `${formatBDT(app.expectedSalary)} / month` : 'দেওয়া হয়নি'}</p>
          </div>
        </section>

        {answered.length > 0 && (
          <section>
            <h3 className="font-bold text-ink">Screening answers</h3>
            <dl className="mt-2 space-y-2">
              {answered.map((q) => (
                <div key={q.id}>
                  <dt className="text-ink-muted">{q.question}</dt>
                  <dd className="font-semibold capitalize text-ink">{app.answers[q.id]}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {app.coverNote && (
          <section>
            <h3 className="font-bold text-ink">Cover note</h3>
            <p className="mt-1 whitespace-pre-line rounded-xl bg-page p-3 text-ink">{app.coverNote}</p>
          </section>
        )}
      </div>
    </Modal>
  );
}

function WithdrawModal({ app, open, onClose }: { app: ApplicationWithJob; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const withdraw = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/me/applications/${encodeURIComponent(app.id)}`, { method: 'DELETE' });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.message || 'Withdraw করা গেল না। আবার চেষ্টা করো।');
      onClose();
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Withdraw application?"
      description={`${app.job.company.name}-এর ${app.job.title} পদে তোমার application, CV আর answer মুছে যাবে। Deadline থাকলে আবার apply করতে পারবে।`}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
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
  );
}
