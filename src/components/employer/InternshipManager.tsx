'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { BadgeCheck, FileText, GraduationCap, Mail, Phone, Plus } from 'lucide-react';
import { stipendText } from '@/components/internships/shared';
import { Badge, Button, Card, EmptyState, Field, Input, Modal, Select, UserAvatar, type BadgeVariant } from '@/components/ui';
import { cn } from '@/lib/cn';
import { DIVISIONS, INTERNSHIP_PERK_LABEL, TECHNOLOGIES, TECHNOLOGY_BY_KEY, technologyLabel } from '@/lib/constants';
import type { EmployerInternship, InternshipRequest } from '@/lib/db';
import type { Division, InternshipApplicationStage, InternshipPerk, Technology } from '@/lib/types';
import { employerFetch, shortDay } from './shared';

/* ------------------------------------------------------------ list page */

export function InternshipList({ items, verified, division }: { items: EmployerInternship[]; verified: boolean; division: Division }) {
  const [creating, setCreating] = useState(false);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-forest">Internships</h1>
          <p className="mt-1 text-ink-muted">Industrial attachment seat dao, polytechnic student-der request manage koro.</p>
        </div>
        <Button icon={Plus} onClick={() => setCreating(true)} disabled={!verified} title={verified ? undefined : 'Company verify hole post kora jabe'}>
          New internship
        </Button>
      </div>
      {!verified && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Company verify hobar por internship post kora jabe (internship sathe sathe public hoy).
        </p>
      )}

      {items.length === 0 ? (
        <EmptyState icon={GraduationCap} title="Ekhono kono internship nai" description="Seat dile polytechnic student-ra attachment-er jonno request pathabe." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {items.map((i) => {
            const r = i.requests;
            const pending = (r.applied ?? 0) + (r.viewed ?? 0);
            const open = new Date(i.deadline) >= new Date();
            return (
              <li key={i.id}>
                <Card padding="md" className="flex h-full flex-col gap-3">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-bold text-ink">{i.title}</h2>
                    <Badge variant={open ? 'success' : 'neutral'}>{open ? 'Open' : 'Closed'}</Badge>
                  </div>
                  <p className="text-sm text-ink-muted">
                    {technologyLabel(i.technology)} · {i.durationMonths} month{i.durationMonths === 1 ? '' : 's'} · {stipendText(i.stipend)}
                  </p>
                  <p className="text-sm text-ink-muted">
                    Deadline {shortDay(i.deadline)} · <span className="font-semibold text-ink">{i.seatsLeft}</span> seat left
                  </p>
                  <dl className="grid grid-cols-3 gap-3 rounded-xl bg-page p-3 text-center text-sm">
                    {(
                      [
                        ['New', pending],
                        ['Confirmed', r.confirmed ?? 0],
                        ['Completed', r.completed ?? 0],
                      ] as const
                    ).map(([k, v]) => (
                      <div key={k}>
                        <dt className="text-xs text-ink-muted">{k}</dt>
                        <dd className="text-lg font-bold text-ink">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <Button href={`/employer/internships/${i.id}`} variant="outline" size="sm" className="mt-auto self-start">
                    View requests
                  </Button>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <NewInternshipModal open={creating} onClose={() => setCreating(false)} division={division} />
    </div>
  );
}

function NewInternshipModal({ open, onClose, division }: { open: boolean; onClose: () => void; division: Division }) {
  const router = useRouter();
  const [title, setTitle] = useState('Industrial Attachment');
  const [technology, setTechnology] = useState<Technology[]>([]);
  const [div, setDiv] = useState<Division>(division);
  const [area, setArea] = useState('');
  const [duration, setDuration] = useState('3');
  const [stipend, setStipend] = useState('');
  const [seats, setSeats] = useState('5');
  const [deadline, setDeadline] = useState(() => new Date(Date.now() + 21 * 86_400_000).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }));
  const [perks, setPerks] = useState<InternshipPerk[]>(['certificate']);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const chip = (on: boolean) =>
    cn('rounded-full border px-3 py-1 text-sm font-medium transition-colors', on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink-muted hover:text-ink');

  const save = () => {
    setError('');
    if (!technology.length) return setError('Kom-pokkhe ekta technology select koro.');
    start(async () => {
      try {
        await employerFetch('internships', {
          method: 'POST',
          body: { title, technology, division: div, area, durationMonths: duration, stipend, seats, perks, deadline: `${deadline}T12:00:00+06:00` },
        });
        onClose();
        router.refresh();
      } catch (e) {
        setError((e as Error).message);
      }
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New internship"
      description="Post korle sathe sathe /internship page-e dekhabe."
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? 'Saving…' : 'Post internship'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} />
        <Field label="Technology" required>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Technology">
            {TECHNOLOGIES.map((t) => (
              <button key={t.key} type="button" aria-pressed={technology.includes(t.key)} onClick={() => setTechnology(toggle(technology, t.key))} className={chip(technology.includes(t.key))}>
                {t.label}
              </button>
            ))}
          </div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-[180px_minmax(0,1fr)]">
          <Select label="Division" value={div} onChange={(e) => setDiv(e.target.value as Division)} options={DIVISIONS.map((d) => ({ value: d.key, label: d.label }))} />
          <Input label="Area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Ashulia, Savar" maxLength={150} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Input label="Months" type="number" min={1} max={12} value={duration} onChange={(e) => setDuration(e.target.value)} />
          <Input label="Stipend (BDT)" type="number" min={0} value={stipend} onChange={(e) => setStipend(e.target.value)} placeholder="Unpaid" />
          <Input label="Seats" type="number" min={1} max={500} value={seats} onChange={(e) => setSeats(e.target.value)} />
          <Input label="Deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        </div>
        <Field label="Perks">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Perks">
            {(Object.keys(INTERNSHIP_PERK_LABEL) as InternshipPerk[]).map((p) => (
              <button key={p} type="button" aria-pressed={perks.includes(p)} onClick={() => setPerks(toggle(perks, p))} className={chip(perks.includes(p))}>
                {INTERNSHIP_PERK_LABEL[p]}
              </button>
            ))}
          </div>
        </Field>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}

/* ---------------------------------------------------------- requests page */

const STAGE_BADGE: Record<InternshipApplicationStage, { label: string; variant: BadgeVariant }> = {
  applied: { label: 'New', variant: 'new' },
  viewed: { label: 'Viewed', variant: 'neutral' },
  confirmed: { label: 'Confirmed', variant: 'success' },
  completed: { label: 'Completed', variant: 'featured' },
  rejected: { label: 'Rejected', variant: 'danger' },
};

export function InternshipRequests({ requests, seatsLeft }: { requests: InternshipRequest[]; seatsLeft: number }) {
  const router = useRouter();
  const [list, setList] = useState(requests);
  const [error, setError] = useState('');
  const [busy, start] = useTransition();

  const move = (r: InternshipRequest, stage: InternshipApplicationStage) => {
    setError('');
    start(async () => {
      try {
        const saved = await employerFetch<InternshipRequest>(`internship-requests/${r.id}`, { method: 'PATCH', body: { stage } });
        setList((l) => l.map((x) => (x.id === r.id ? { ...x, stage: saved.stage } : x)));
        router.refresh(); // seat count
      } catch (e) {
        setError((e as Error).message);
      }
    });
  };

  if (!list.length) {
    return <EmptyState icon={GraduationCap} title="Ekhono kono request ashe nai" description="Student-ra /internship page theke request pathale ekhane dekhabe." />;
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      <ul className="flex flex-col gap-3">
        {list.map((r) => {
          const p = r.profile;
          const name = r.user?.name ?? p?.name ?? 'Student';
          const s = STAGE_BADGE[r.stage];
          return (
            <li key={r.id}>
              <Card padding="md" className="flex flex-col gap-4 lg:flex-row lg:items-start">
                <UserAvatar name={name} src={r.user?.avatar ?? undefined} />
                <div className="min-w-0 flex-1 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-ink">{name}</h2>
                    <Badge variant={s.variant}>{s.label}</Badge>
                    {p?.btebVerified && (
                      <Badge variant="success">
                        <BadgeCheck className="h-3 w-3" aria-hidden /> BTEB
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-ink-muted">
                    {p ? TECHNOLOGY_BY_KEY[p.technology]?.label : '—'}
                    {p?.institute ? ` · ${p.institute}` : ''}
                    {p?.semester ? ` · Semester ${p.semester}` : ''}
                    {p?.cgpa ? ` · CGPA ${p.cgpa.toFixed(2)}` : ''}
                  </p>
                  <p className="mt-1 text-xs text-ink-subtle">Requested {shortDay(r.createdAt)}</p>
                  {r.note && <p className="mt-2 whitespace-pre-line rounded-lg bg-page px-3 py-2 text-ink">{r.note}</p>}
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                    {r.user?.phone && (
                      <a href={`tel:${r.user.phone}`} className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline">
                        <Phone className="h-3.5 w-3.5" aria-hidden /> {r.user.phone}
                      </a>
                    )}
                    {r.user?.email && (
                      <a href={`mailto:${r.user.email}`} className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline">
                        <Mail className="h-3.5 w-3.5" aria-hidden /> {r.user.email}
                      </a>
                    )}
                    {r.letter && (
                      <a href={r.letter.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline">
                        <FileText className="h-3.5 w-3.5" aria-hidden /> Institute letter
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 lg:justify-end">
                  {(r.stage === 'applied' || r.stage === 'viewed') && (
                    <>
                      <Button size="sm" onClick={() => move(r, 'confirmed')} disabled={busy || seatsLeft <= 0} title={seatsLeft <= 0 ? 'Seat khali nei' : undefined}>
                        Confirm
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => move(r, 'rejected')} disabled={busy}>
                        Reject
                      </Button>
                    </>
                  )}
                  {r.stage === 'confirmed' && (
                    <>
                      <Button size="sm" variant="lime" onClick={() => move(r, 'completed')} disabled={busy}>
                        Mark completed
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => move(r, 'rejected')} disabled={busy}>
                        Cancel seat
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
