'use client';

import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button, Input, Select } from '@/components/ui';
import type { Certificate, EducationEntry, MyProfileState } from '@/lib/types';
import { runSave, saveStep, StepError, useEditMode, EditFooter } from '@/components/onboarding/shared';

type Level = Exclude<EducationEntry['level'], 'diploma'>;

const LEVELS: { value: Level; label: string }[] = [
  { value: 'ssc', label: 'SSC / Dakhil' },
  { value: 'hsc', label: 'HSC / Alim' },
  { value: 'bsc', label: 'BSc (Engineering)' },
];

const thisYear = new Date().getFullYear();

/** Small heading inside an Edit Profile section. */
function SubHeading({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-4">
      <h3 className="text-lg font-bold text-forest">{title}</h3>
      {hint && <p className="mt-0.5 text-sm text-ink-muted">{hint}</p>}
    </div>
  );
}

/** One field of a repeated row; every input needs a unique name per row. */
const k = (i: number, f: string) => `${f}-${i}`;

/** Stable React keys for rows, so removing one doesn't reset the others' typing. */
let seq = 0;
const keyed = <T,>(x: T): T & { _k: number } => ({ ...x, _k: ++seq });

/**
 * Edit Profile → Education: SSC / HSC / BSc under the diploma (the diploma
 * itself is the Diploma Details form above it). Saves step "education".
 */
export function EducationListForm({ state, onSaved }: { state: MyProfileState; onSaved: (s: MyProfileState) => void }) {
  const edit = useEditMode();
  const [rows, setRows] = useState(() =>
    (state.profile?.education ?? []).filter((e) => e.level !== 'diploma').map(keyed),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const v = (i: number, f: string) => String(form.get(k(i, f)) ?? '').trim();
    const education = rows.map((_, i) => ({
      level: v(i, 'level'),
      institute: v(i, 'institute'),
      subject: v(i, 'subject'),
      result: v(i, 'result'),
      year: Number(v(i, 'year')),
    }));
    const bad = education.findIndex((x) => !x.institute || !x.year);
    if (bad >= 0) return setError(`Education ${bad + 1}: institute ar year dao.`);
    runSave(setBusy, setError, () => saveStep('education', { education }), (s) => {
      setRows((s.profile?.education ?? []).filter((x) => x.level !== 'diploma').map(keyed));
      onSaved(s);
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-10 border-t border-line pt-8">
      <SubHeading title="SSC / HSC / BSc" hint="Diploma-r age-pore-r porashona. Profile-e Education-er niche dekhabe." />
      <div className="flex flex-col gap-4">
        {rows.map((row, i) => (
          <div key={row._k} className="rounded-2xl border border-line p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Select name={k(i, 'level')} label="Level" options={LEVELS} defaultValue={row.level} />
              <Input name={k(i, 'institute')} label="School / college / university" defaultValue={row.institute} maxLength={150} required />
              <Input name={k(i, 'subject')} label="Group / subject" defaultValue={row.subject} placeholder="Science" maxLength={100} />
              <div className="grid grid-cols-2 gap-4">
                <Input name={k(i, 'result')} label="Result" defaultValue={row.result} placeholder="GPA 4.83" maxLength={40} />
                <Input name={k(i, 'year')} type="number" label="Year" defaultValue={row.year || ''} min={1980} max={thisYear + 6} required />
              </div>
            </div>
            <button
              type="button"
              onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-danger hover:underline"
            >
              <Trash2 className="h-4 w-4" aria-hidden /> Remove
            </button>
          </div>
        ))}
        {rows.length < 5 && (
          <Button
            variant="outline"
            icon={Plus}
            className="self-start"
            onClick={() => setRows((rs) => [...rs, keyed<EducationEntry>({ level: rs.some((r) => r.level === 'ssc') ? 'hsc' : 'ssc', institute: '', subject: '', result: '', year: 0 })])}
          >
            Add education
          </Button>
        )}
      </div>
      <StepError message={error} />
      {edit && <EditFooter busy={busy} cancelHref={edit.cancelHref} />}
    </form>
  );
}

/** Edit Profile → CV & Documents: trainings and certificates. Saves step "certificates". */
export function CertificatesForm({ state, onSaved }: { state: MyProfileState; onSaved: (s: MyProfileState) => void }) {
  const edit = useEditMode();
  const [rows, setRows] = useState(() => (state.profile?.certificates ?? []).map(keyed));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const v = (i: number, f: string) => String(form.get(k(i, f)) ?? '').trim();
    const certificates = rows.map((_, i) => ({
      name: v(i, 'name'),
      issuer: v(i, 'issuer'),
      year: Number(v(i, 'year')),
      url: v(i, 'url'),
    }));
    const bad = certificates.findIndex((x) => !x.name || !x.year);
    if (bad >= 0) return setError(`Certificate ${bad + 1}: naam ar year dao.`);
    runSave(setBusy, setError, () => saveStep('certificates', { certificates }), (s) => {
      setRows((s.profile?.certificates ?? []).map(keyed));
      onSaved(s);
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="mt-10 border-t border-line pt-8">
      <SubHeading title="Certificates & training" hint="BITAC, attachment certificate, AutoCAD course…" />
      <div className="flex flex-col gap-4">
        {rows.map((row, i) => (
          <div key={row._k} className="rounded-2xl border border-line p-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input name={k(i, 'name')} label="Certificate name" defaultValue={row.name} maxLength={150} required />
              <Input name={k(i, 'issuer')} label="Issued by" defaultValue={row.issuer} placeholder="BITAC" maxLength={150} />
              <Input name={k(i, 'year')} type="number" label="Year" defaultValue={row.year || ''} min={1980} max={thisYear} required />
              <Input name={k(i, 'url')} type="url" label="Link (optional)" defaultValue={row.url ?? ''} placeholder="https://…" maxLength={500} />
            </div>
            <button
              type="button"
              onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
              className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-danger hover:underline"
            >
              <Trash2 className="h-4 w-4" aria-hidden /> Remove
            </button>
          </div>
        ))}
        {rows.length < 15 && (
          <Button
            variant="outline"
            icon={Plus}
            className="self-start"
            onClick={() => setRows((rs) => [...rs, keyed<Certificate>({ name: '', issuer: '', year: thisYear })])}
          >
            Add certificate
          </Button>
        )}
      </div>
      <StepError message={error} />
      {edit && <EditFooter busy={busy} cancelHref={edit.cancelHref} />}
    </form>
  );
}
