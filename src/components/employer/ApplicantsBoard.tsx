'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition, type DragEvent, type ReactNode } from 'react';
import { ArrowRightLeft, CalendarClock, Check, ChevronDown, Download, FileText, Mail, MessageSquareText, Phone, Search, Sparkles, Users } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input, MatchRing, Modal, Select, UserAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import { TECHNOLOGY_BY_KEY } from '@/lib/constants';
import type { Applicant, JobApplicants } from '@/lib/db';
import type { ApplicationStage } from '@/lib/types';
import { employerFetch, shortDay } from './shared';

type Column = 'new' | 'shortlisted' | 'interview' | 'hired';
const COLUMNS: { key: Column; label: string; stage: ApplicationStage }[] = [
  { key: 'new', label: 'New', stage: 'viewed' },
  { key: 'shortlisted', label: 'Shortlisted', stage: 'shortlisted' },
  { key: 'interview', label: 'Interview', stage: 'interview' },
  { key: 'hired', label: 'Hired', stage: 'offer' },
];
const columnOf = (s: ApplicationStage): Column | 'rejected' =>
  s === 'applied' || s === 'viewed' ? 'new' : s === 'offer' ? 'hired' : s === 'rejected' ? 'rejected' : s;

const MOVE_OPTIONS: { value: ApplicationStage; label: string }[] = [
  { value: 'viewed', label: 'New' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'interview', label: 'Interview' },
  { value: 'offer', label: 'Hired' },
  { value: 'rejected', label: 'Rejected' },
];

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Dhaka' });
/** "Thu 10 Dec · 11:00 AM" */
const interviewDay = (iso: string) => {
  const d = new Date(iso);
  const part = (o: Intl.DateTimeFormatOptions) => d.toLocaleString('en-US', { ...o, timeZone: 'Asia/Dhaka' });
  return `${part({ weekday: 'short' })} ${part({ day: 'numeric' })} ${part({ month: 'short' })} · ${part({ hour: 'numeric', minute: '2-digit', hour12: true })}`;
};
/** <input type="datetime-local"> value in Dhaka time, n days from now at 11 AM. */
const localDefault = (days: number) => `${new Date(Date.now() + days * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' })}T11:00`;

const nameOf = (a: Applicant) => a.user?.name ?? a.profile?.name ?? 'Candidate';

function toCsv(job: JobApplicants['job'], list: Applicant[]) {
  const q = job.screeningQuestions;
  const head = ['Name', 'Phone', 'Email', 'Technology', 'Institute', 'CGPA', 'Passing year', 'BTEB verified', 'Match %', 'Stage', 'Applied', 'Interview', 'Expected salary', ...q.map((x) => x.question)];
  const rows = list.map((a) => [
    nameOf(a),
    a.user?.phone ?? '',
    a.user?.email ?? '',
    a.profile ? TECHNOLOGY_BY_KEY[a.profile.technology]?.label ?? a.profile.technology : '',
    a.profile?.institute ?? '',
    a.profile?.cgpa ?? '',
    a.profile?.passingYear ?? '',
    a.profile?.btebVerified ? 'Yes' : 'No',
    a.matchScore,
    a.stage === 'offer' ? 'hired' : a.stage,
    shortDay(a.createdAt),
    a.interviewAt ? dateTime(a.interviewAt) : '',
    a.expectedSalary ?? '',
    ...q.map((x) => a.answers[x.id] ?? ''),
  ]);
  // Quote every cell; a leading = + - @ is neutralised so Excel doesn't run it as a formula.
  const cell = (v: unknown) => {
    const s = String(v ?? '');
    return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  return '﻿' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
}

/** A native select over an icon button: compact, and it still works by keyboard and on phones. */
function IconSelect({
  label,
  icon,
  value,
  onChange,
  options,
  disabled,
  className,
}: {
  label: string;
  icon: ReactNode;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-white text-ink-muted transition-colors focus-within:ring-2 focus-within:ring-brand-400 hover:bg-page hover:text-ink',
        className,
      )}
      title={label}
    >
      {icon}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="absolute inset-0 h-full w-full cursor-pointer appearance-none opacity-0"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  );
}

/** Applicant pipeline (design 24). `status` is the job's "● Active" text from the page. */
export function ApplicantsBoard({ data, jobs, status }: { data: JobApplicants; jobs: { id: string; title: string }[]; status?: ReactNode }) {
  const router = useRouter();
  const [list, setList] = useState(data.applicants);
  const [view, setView] = useState<'board' | 'list'>('board');
  const [q, setQ] = useState('');
  const [minCgpa, setMinCgpa] = useState('');
  const [year, setYear] = useState('');
  const [verified, setVerified] = useState(false);
  const [aiRank, setAiRank] = useState(true);
  const [open, setOpen] = useState<Applicant | null>(null);
  const [interviewFor, setInterviewFor] = useState<Applicant | null>(null);
  const [interviewAt, setInterviewAt] = useState(localDefault(3));
  const [place, setPlace] = useState('');
  const [note, setNote] = useState('Certificate, NID আর ২ কপি ছবি নিয়ে আসবেন।');
  const [chatBusy, setChatBusy] = useState(false);
  const [dragOver, setDragOver] = useState<Column | null>(null);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();

  useEffect(() => setList(data.applicants), [data.applicants]);

  const years = useMemo(
    () => Array.from(new Set(list.map((a) => a.profile?.passingYear).filter((y): y is number => !!y))).sort((a, b) => b - a),
    [list],
  );

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const out = list.filter((a) => {
      const p = a.profile;
      if (term) {
        const hay = [nameOf(a), p?.institute, ...(p?.skills ?? [])].join(' ').toLowerCase();
        if (!hay.includes(term)) return false;
      }
      if (minCgpa && (p?.cgpa ?? 0) < Number(minCgpa)) return false;
      if (year && p?.passingYear !== Number(year)) return false;
      if (verified && !p?.btebVerified) return false;
      return true;
    });
    return out.sort((a, b) => (aiRank ? b.matchScore - a.matchScore : 0) || +new Date(b.createdAt) - +new Date(a.createdAt));
  }, [list, q, minCgpa, year, verified, aiRank]);

  const byColumn = useMemo(() => {
    const m: Record<Column | 'rejected', Applicant[]> = { new: [], shortlisted: [], interview: [], hired: [], rejected: [] };
    for (const a of filtered) m[columnOf(a.stage)].push(a);
    return m;
  }, [filtered]);

  const patch = (a: Applicant, stage: ApplicationStage, at?: string, extra?: { place: string; note: string }) => {
    const prev = list;
    setError('');
    setList((l) => l.map((x) => (x.id === a.id ? { ...x, stage, interviewAt: at } : x)));
    start(async () => {
      try {
        const saved = await employerFetch<Applicant>(`applications/${a.id}`, { method: 'PATCH', body: { stage, interviewAt: at, ...extra } });
        setList((l) => l.map((x) => (x.id === a.id ? saved : x)));
        setOpen((o) => (o?.id === a.id ? saved : o));
      } catch (e) {
        setList(prev);
        setError((e as Error).message);
      }
    });
  };

  const move = (a: Applicant, stage: ApplicationStage) => {
    if (stage === a.stage || (stage === 'viewed' && a.stage === 'applied')) return;
    if (stage === 'interview') {
      setInterviewAt(a.interviewAt ? new Date(a.interviewAt).toLocaleString('sv-SE', { timeZone: 'Asia/Dhaka' }).slice(0, 16).replace(' ', 'T') : localDefault(3));
      setInterviewFor(a);
      return;
    }
    patch(a, stage);
  };

  const openDetail = (a: Applicant) => {
    setOpen(a);
    if (a.stage === 'applied') {
      setList((l) => l.map((x) => (x.id === a.id ? { ...x, stage: 'viewed' } : x)));
      employerFetch(`applications/${a.id}/view`, { method: 'POST' }).catch(() => {});
    }
  };

  const exportCsv = () => {
    const blob = new Blob([toCsv(data.job, filtered)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${data.job.slug}-applicants.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const onDrop = (col: Column) => (e: DragEvent) => {
    e.preventDefault();
    setDragOver(null);
    const a = list.find((x) => x.id === e.dataTransfer.getData('text/plain'));
    if (a && columnOf(a.stage) !== col) move(a, COLUMNS.find((c) => c.key === col)!.stage);
  };

  const card = (a: Applicant) => {
    const p = a.profile;
    return (
      <li
        key={a.id}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', a.id);
          e.dataTransfer.effectAllowed = 'move';
        }}
        className="cursor-grab rounded-2xl border border-line bg-white p-3.5 shadow-card active:cursor-grabbing"
      >
        <div className="flex items-center gap-2.5">
          <UserAvatar name={nameOf(a)} src={a.user?.avatar ?? undefined} size="md" className="[&>span]:h-[41px] [&>span]:w-[41px]" />
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={() => openDetail(a)}
              className="block w-full cursor-pointer break-words text-left text-[15px] font-semibold leading-5 text-ink hover:text-brand-600"
            >
              {nameOf(a)}
              {a.stage === 'applied' && (
                <span className="ml-1.5 inline-block h-2 w-2 rounded-full bg-brand-500 align-middle" title="নতুন, এখনো খোলা হয়নি">
                  <span className="sr-only">নতুন</span>
                </span>
              )}
            </button>
            <p className="text-xs leading-4 text-ink-muted">
              {p ? TECHNOLOGY_BY_KEY[p.technology]?.label : '—'}
              {p?.cgpa ? ` · CGPA ${p.cgpa.toFixed(2)}` : ''}
              {p?.passingYear ? ` · ${p.passingYear}` : ''}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1 self-stretch">
            <span className="text-sm font-bold leading-5 text-brand-600" title="Profile match">
              {a.matchScore}%
            </span>
            <IconSelect
              label={`${nameOf(a)}-কে অন্য stage-এ নাও`}
              icon={<ArrowRightLeft className="h-3 w-3" aria-hidden />}
              value={a.stage === 'applied' ? 'viewed' : a.stage}
              onChange={(v) => move(a, v as ApplicationStage)}
              options={MOVE_OPTIONS}
              disabled={busy}
              className="!h-6 !w-7"
            />
          </div>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 empty:hidden">
          {p?.btebVerified && (
            <Badge variant="success">
              <Check className="h-3 w-3" strokeWidth={3} aria-hidden /> BTEB
            </Badge>
          )}
          {p?.experience?.some((x) => x.kind === 'attachment') && <Badge className="!bg-chip !text-ink">Attachment</Badge>}
        </div>
        {a.stage === 'interview' && a.interviewAt && (
          <p className="mt-2 flex items-center gap-1.5 text-[13px] font-semibold leading-4 text-amber-700">
            <CalendarClock className="h-3.5 w-3.5 shrink-0" aria-hidden /> {interviewDay(a.interviewAt)}
          </p>
        )}
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-[17px]">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm leading-5 text-ink-muted">
            <Link href="/employer/jobs" className="hover:text-ink hover:underline">
              My Jobs
            </Link>
            <span aria-hidden>›</span>
            <span>Applicants</span>
            <span aria-hidden>›</span>
            {status}
          </nav>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="text-[26px] font-extrabold leading-8 tracking-[-0.03em] text-ink sm:text-[30px]">{data.job.title}</h1>
            {jobs.length > 1 && (
              <IconSelect
                label="অন্য job-এর applicant দেখো"
                icon={<ChevronDown className="h-4 w-4" aria-hidden />}
                value={data.job.id}
                onChange={(id) => router.push(`/employer/jobs/${id}/applicants`)}
                options={jobs.map((j) => ({ value: j.id, label: j.title }))}
              />
            )}
            <p className="text-base text-ink-muted">
              · {list.length} applicant{list.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Button variant="outline" size="sm" icon={Download} onClick={exportCsv} disabled={!filtered.length}>
            Export CSV
          </Button>
          <Button
            variant={aiRank ? 'dark' : 'outline'}
            size="sm"
            icon={Sparkles}
            aria-pressed={aiRank}
            title={aiRank ? 'Match % অনুযায়ী সাজানো' : 'Apply-এর সময় অনুযায়ী সাজানো'}
            onClick={() => setAiRank((v) => !v)}
          >
            AI rank candidates
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap lg:flex-nowrap lg:items-center">
        <Input
          icon={Search}
          type="search"
          aria-label="Search applicants"
          placeholder="Search name, skill, institute…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="!h-[42px]"
          wrapperClassName="sm:w-full lg:w-auto lg:flex-1"
        />
        <Select
          aria-label="Minimum CGPA"
          value={minCgpa}
          onChange={(e) => setMinCgpa(e.target.value)}
          className="!h-[42px]"
          options={[
            { value: '', label: 'Any CGPA' },
            { value: '2.5', label: 'CGPA ≥ 2.50' },
            { value: '3', label: 'CGPA ≥ 3.00' },
            { value: '3.5', label: 'CGPA ≥ 3.50' },
          ]}
          wrapperClassName="sm:flex-1 lg:w-[150px] lg:flex-none"
        />
        <Select
          aria-label="Verification"
          value={verified ? '1' : ''}
          onChange={(e) => setVerified(e.target.value === '1')}
          className="!h-[42px]"
          options={[
            { value: '', label: 'All candidates' },
            { value: '1', label: 'Verified only' },
          ]}
          wrapperClassName="sm:flex-1 lg:w-[150px] lg:flex-none"
        />
        <Select
          aria-label="Passing year"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="!h-[42px]"
          options={[{ value: '', label: 'Passing year' }, ...years.map((y) => ({ value: String(y), label: String(y) }))]}
          wrapperClassName="sm:flex-1 lg:w-[150px] lg:flex-none"
        />
        <div role="group" aria-label="View" className="flex gap-1.5">
          {(['board', 'list'] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={cn(
                'h-[42px] flex-1 cursor-pointer rounded-xl px-3.5 text-sm font-semibold capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
                view === v ? 'bg-forest text-white' : 'border border-line bg-white text-ink-soft hover:bg-page',
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      {list.length === 0 ? (
        <EmptyState icon={Users} title="এখনো কোনো application আসেনি" description="Job live হলে আর candidate apply করলে এখানে দেখাবে।" />
      ) : view === 'board' ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((c) => (
              <section
                key={c.key}
                aria-label={c.label}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(c.key);
                }}
                onDragLeave={() => setDragOver((d) => (d === c.key ? null : d))}
                onDrop={onDrop(c.key)}
                className={cn('flex flex-col rounded-2xl p-3.5 transition-colors sm:min-h-[300px] xl:min-h-[473px]', dragOver === c.key ? 'bg-brand-100 ring-2 ring-brand-500' : 'bg-[#EDF3F0]')}
              >
                <h2 className="mb-2.5 flex items-center justify-between px-1 text-[15px] font-semibold leading-6 text-ink">
                  {c.label}
                  <span className="rounded-lg bg-white px-2.5 text-xs leading-[22px]">{byColumn[c.key].length}</span>
                </h2>
                <ul className="flex min-h-24 flex-col gap-3">{byColumn[c.key].map(card)}</ul>
              </section>
            ))}
          </div>
          {byColumn.rejected.length > 0 && (
            <details className="rounded-2xl bg-[#EDF3F0] p-3.5">
              <summary className="cursor-pointer px-1 text-[15px] font-semibold text-ink-muted">Rejected ({byColumn.rejected.length})</summary>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{byColumn.rejected.map(card)}</ul>
            </details>
          )}
        </>
      ) : (
        <Card padding="none" className="relative overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-page text-xs uppercase tracking-wide text-ink-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Candidate</th>
                <th className="px-4 py-3 font-semibold">CGPA</th>
                <th className="px-4 py-3 font-semibold">Year</th>
                <th className="px-4 py-3 font-semibold">Match</th>
                <th className="px-4 py-3 font-semibold">Applied</th>
                <th className="px-5 py-3 font-semibold">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((a) => (
                <tr key={a.id}>
                  <td className="px-5 py-3">
                    <button type="button" onClick={() => openDetail(a)} className="font-bold text-ink hover:text-brand-600">
                      {nameOf(a)}
                    </button>
                    <span className="block text-xs text-ink-muted">{a.profile?.institute ?? ''}</span>
                  </td>
                  <td className="px-4 py-3">{a.profile?.cgpa?.toFixed(2) ?? '—'}</td>
                  <td className="px-4 py-3">{a.profile?.passingYear ?? '—'}</td>
                  <td className="px-4 py-3 font-bold">{a.matchScore}%</td>
                  <td className="px-4 py-3 text-ink-muted">{shortDay(a.createdAt)}</td>
                  <td className="px-5 py-3">
                    <Select
                      aria-label={`Move ${nameOf(a)}`}
                      value={a.stage === 'applied' ? 'viewed' : a.stage}
                      onChange={(e) => move(a, e.target.value as ApplicationStage)}
                      options={MOVE_OPTIONS}
                      className="!h-9 !text-xs"
                      disabled={busy}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Interview date */}
      <Modal
        open={!!interviewFor}
        onClose={() => setInterviewFor(null)}
        title="Interview schedule"
        description={interviewFor ? nameOf(interviewFor) : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setInterviewFor(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!interviewFor || !interviewAt) return;
                patch(interviewFor, 'interview', `${interviewAt}:00+06:00`, { place, note });
                setInterviewFor(null);
              }}
              disabled={!interviewAt}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input label="Date & time" type="datetime-local" value={interviewAt} min={localDefault(0).slice(0, 10) + 'T00:00'} onChange={(e) => setInterviewAt(e.target.value)} hint="Bangladesh time." />
          <Input label="Place" value={place} onChange={(e) => setPlace(e.target.value)} placeholder="Head Office, Mirpur-10, Dhaka" maxLength={200} hint="ফাঁকা রাখলে company-র address।" />
          <Input label="Note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
          <p className="text-xs text-ink-muted">Candidate notification আর Messages-এ Interview Invitation card পাবে (Accept / Reschedule)।</p>
        </div>
      </Modal>

      {/* Applicant detail */}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? nameOf(open) : ''} description={open?.profile?.headline} size="lg">
        {open && (
          <ApplicantDetail
            a={open}
            questions={data.job.screeningQuestions}
            chatBusy={chatBusy}
            onMessage={async () => {
              setChatBusy(true);
              setError('');
              try {
                const res = await fetch('/api/me/conversations', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ applicationId: open.id }),
                });
                const json = await res.json().catch(() => null);
                if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Chat খোলা গেল না।');
                router.push(`/messages?c=${json.data.id}`);
              } catch (e) {
                setOpen(null);
                setError((e as Error).message);
                setChatBusy(false);
              }
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function ApplicantDetail({
  a,
  questions,
  onMessage,
  chatBusy,
}: {
  a: Applicant;
  questions: JobApplicants['job']['screeningQuestions'];
  onMessage: () => void;
  chatBusy: boolean;
}) {
  const p = a.profile;
  const rows: [string, string | number | undefined | null][] = [
    ['Technology', p ? TECHNOLOGY_BY_KEY[p.technology]?.label : null],
    ['Institute', p?.institute],
    ['Status', p?.status === 'studying' ? `Studying${p.semester ? ` · semester ${p.semester}` : ''}` : p?.status === 'passed' ? 'Passed' : null],
    ['Passing year', p?.passingYear],
    ['CGPA', p?.cgpa?.toFixed(2)],
    ['Expected salary', a.expectedSalary ? `৳${a.expectedSalary.toLocaleString('en-US')}` : null],
    ['Applied', shortDay(a.createdAt)],
  ];
  return (
    <div className="flex flex-col gap-5 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <MatchRing value={a.matchScore} size={48} />
        {p?.btebVerified && <Badge variant="success">BTEB verified</Badge>}
        {a.user?.phone && (
          <a href={`tel:${a.user.phone}`} className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:underline">
            <Phone className="h-4 w-4" aria-hidden /> {a.user.phone}
          </a>
        )}
        {a.user?.email && (
          <a href={`mailto:${a.user.email}`} className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:underline">
            <Mail className="h-4 w-4" aria-hidden /> {a.user.email}
          </a>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
        {rows
          .filter(([, v]) => v !== null && v !== undefined && v !== '')
          .map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-ink-muted">{k}</dt>
              <dd className="font-semibold text-ink">{v}</dd>
            </div>
          ))}
      </dl>

      {!!p?.skills?.length && (
        <div>
          <h3 className="mb-2 font-bold text-ink">Skills</h3>
          <div className="flex flex-wrap gap-1.5">
            {p.skills.map((s) => (
              <Badge key={s} variant="neutral">
                {s}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {!!p?.experience?.length && (
        <div>
          <h3 className="mb-2 font-bold text-ink">Experience</h3>
          <ul className="flex flex-col gap-2">
            {p.experience.map((x, i) => (
              <li key={i}>
                <span className="font-semibold text-ink">{x.title}</span> · {x.company}
                <span className="block text-xs text-ink-muted">
                  {shortDay(x.from)} – {x.to ? shortDay(x.to) : 'Present'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {questions.length > 0 && (
        <div>
          <h3 className="mb-2 font-bold text-ink">Screening answers</h3>
          <dl className="flex flex-col gap-2">
            {questions.map((q) => (
              <div key={q.id} className="rounded-lg bg-page px-3 py-2">
                <dt className="text-xs text-ink-muted">{q.question}</dt>
                <dd className="font-semibold text-ink">{a.answers[q.id] || '—'}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {a.coverNote && (
        <div>
          <h3 className="mb-2 font-bold text-ink">Cover note</h3>
          <p className="whitespace-pre-line text-ink">{a.coverNote}</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <Button size="sm" icon={MessageSquareText} onClick={onMessage} disabled={chatBusy}>
          {chatBusy ? 'Opening…' : 'Message'}
        </Button>
        {a.cv.url ? (
          <Button href={a.cv.url} target="_blank" rel="noopener noreferrer" variant="outline" size="sm" icon={FileText}>
            {a.cv.name || 'CV'}
          </Button>
        ) : (
          <span className="text-xs text-ink-muted">CV: profile থেকে auto-generated (উপরের info)।</span>
        )}
        {a.document && (
          <Button href={a.document.url} target="_blank" rel="noopener noreferrer" variant="outline" size="sm" icon={FileText}>
            {a.document.name}
          </Button>
        )}
      </div>
    </div>
  );
}
