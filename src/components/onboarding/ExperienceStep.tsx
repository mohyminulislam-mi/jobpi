'use client';

import { useState, type FormEvent } from 'react';
import { Briefcase, Building2, Plus, Trash2 } from 'lucide-react';
import { Button, Checkbox, Input, SegmentedControl, Textarea } from '@/components/ui';
import type { ExperienceEntry } from '@/lib/types';
import { NeedsDiploma, runSave, saveStep, StepError, StepFooter, StepHeading, type StepProps } from './shared';

type Kind = ExperienceEntry['kind'];
const KINDS: { value: Kind; label: string }[] = [
  { value: 'attachment', label: 'Industrial Attachment' },
  { value: 'internship', label: 'Internship' },
  { value: 'job', label: 'Job' },
];

interface Row {
  key: number;
  kind: Kind;
  title: string;
  company: string;
  /** YYYY-MM */
  from: string;
  to: string;
  current: boolean;
  description: string;
}

const thisMonth = () => new Date().toISOString().slice(0, 7);
let nextKey = 0;

const toRow = (e: ExperienceEntry): Row => ({
  key: nextKey++,
  kind: e.kind,
  title: e.title,
  company: e.company,
  // Older records may carry a full date (2025-01-05): the form works in months.
  from: e.from.slice(0, 7),
  to: e.to ? e.to.slice(0, 7) : '',
  current: !e.to,
  description: e.description,
});

const blank = (kind: Kind): Row => ({ key: nextKey++, kind, title: '', company: '', from: '', to: '', current: false, description: '' });

/** Step 3: industrial attachment, internship, jobs. Freshers usually add their attachment. */
export function ExperienceStep({ state, onSaved, onBack, onSkip, goTo, last }: StepProps) {
  const [rows, setRows] = useState<Row[]>(() =>
    state.profile?.experience.length ? state.profile.experience.map(toRow) : [blank('attachment')],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<number, Partial<Record<keyof Row, string>>>>({});

  if (!state.profile) {
    return (
      <div>
        <StepHeading index={2} title="Experience" />
        <NeedsDiploma onGo={() => goTo('diploma')} />
        <StepFooter onBack={onBack} onSkip={onSkip} busy={false} last={last} />
      </div>
    );
  }

  const set = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // A row left completely empty is just dropped.
    const filled = rows.filter((r) => r.title.trim() || r.company.trim() || r.from);
    const found: typeof errors = {};
    for (const r of filled) {
      const err: Partial<Record<keyof Row, string>> = {};
      if (!r.title.trim()) err.title = 'Title / position dao.';
      if (!r.company.trim()) err.company = 'Company / organization dao.';
      if (!r.from) err.from = 'Shuru-r mash dao.';
      if (!r.current && !r.to) err.to = 'Sesh-er mash dao, ba "Ekhono ekhane" tick dao.';
      else if (!r.current && r.to < r.from) err.to = 'Shuru-r aage sesh hote pare na.';
      if (Object.keys(err).length) found[r.key] = err;
    }
    setErrors(found);
    if (Object.keys(found).length) return;

    runSave(setBusy, setError, () =>
      saveStep('experience', {
        experience: filled.map((r) => ({
          kind: r.kind,
          title: r.title.trim(),
          company: r.company.trim(),
          from: r.from,
          to: r.current ? null : r.to,
          description: r.description.trim(),
        })),
      }),
      onSaved,
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <StepHeading index={2} title="Experience">
        Fresher? Tomar industrial attachment-tai experience. Kothay, koto din, ki kaj korecho likho.
      </StepHeading>

      <div className="flex flex-col gap-5">
        {rows.map((r, i) => {
          const err = errors[r.key] ?? {};
          return (
            <fieldset key={r.key} aria-label={`Experience ${i + 1}`} className="rounded-2xl border border-line p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-bold text-ink">Experience {i + 1}</p>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Trash2}
                  onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                  aria-label={`Remove experience ${i + 1}`}
                >
                  Remove
                </Button>
              </div>
              <SegmentedControl
                aria-label="Experience type"
                options={KINDS}
                value={r.kind}
                onChange={(kind) => set(r.key, { kind })}
                className="w-full sm:w-auto"
              />
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Input
                  label="Title / position"
                  icon={Briefcase}
                  value={r.title}
                  onChange={(e) => set(r.key, { title: e.target.value })}
                  placeholder={r.kind === 'job' ? 'Site Engineer' : 'Industrial Attachment — Civil'}
                  maxLength={120}
                  required
                  error={err.title}
                />
                <Input
                  label="Company / organization"
                  icon={Building2}
                  value={r.company}
                  onChange={(e) => set(r.key, { company: e.target.value })}
                  placeholder="ABC Builders Ltd."
                  maxLength={150}
                  required
                  error={err.company}
                />
                <Input
                  type="month"
                  label="From"
                  value={r.from}
                  max={thisMonth()}
                  onChange={(e) => set(r.key, { from: e.target.value })}
                  required
                  error={err.from}
                />
                <div>
                  <Input
                    type="month"
                    label="To"
                    value={r.current ? '' : r.to}
                    max={thisMonth()}
                    disabled={r.current}
                    onChange={(e) => set(r.key, { to: e.target.value })}
                    error={err.to}
                  />
                  <Checkbox
                    label="Ekhono ekhane"
                    checked={r.current}
                    onChange={(e) => set(r.key, { current: e.target.checked })}
                    className="mt-1"
                  />
                </div>
                <Textarea
                  label="Ki kaj korecho (optional)"
                  value={r.description}
                  onChange={(e) => set(r.key, { description: e.target.value })}
                  rows={3}
                  maxLength={1000}
                  placeholder="Site supervision, BOQ check, AutoCAD drawing…"
                  wrapperClassName="sm:col-span-2"
                />
              </div>
            </fieldset>
          );
        })}
      </div>

      {rows.length < 10 && (
        <Button
          variant="outline"
          icon={Plus}
          className="mt-4"
          onClick={() => setRows((rs) => [...rs, blank(rs.length ? 'job' : 'attachment')])}
        >
          Add {rows.length ? 'another' : 'experience'}
        </Button>
      )}

      <StepError message={error} />
      <StepFooter onBack={onBack} onSkip={onSkip} busy={busy} last={last} />
    </form>
  );
}
