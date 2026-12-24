'use client';

import { useRef, useState, type ReactNode } from 'react';
import { BadgeCheck, Banknote, Check, FileText, Loader2, Paperclip, Pencil, Sparkles, Trash2, X } from 'lucide-react';
import { Button, Checkbox, Input, Textarea, UserAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import { TECHNOLOGY_BY_KEY } from '@/lib/constants';
import { formatDate, toBanglaDigits } from '@/lib/format';
import type { ApplyContext, ApplyDraft, CvChoice } from './ApplyWizard';
import { diplomaLine, draftCoverNote, fileSize, MAX_FILE } from './shared';

type Errors = Record<string, string>;

function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h2 className="text-2xl font-bold tracking-[-0.02em] text-ink">{title}</h2>
      {children && <p className="mt-0.5 text-[15px] text-ink-muted">{children}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- 1 */

/** Step 1: what the employer will see from the profile + eligibility rows. */
export function ProfileStep({ ctx }: { ctx: ApplyContext }) {
  const { profile: p, account, match, applyPath } = ctx;
  const editHref = (step: string) => `/onboarding?step=${step}&next=${encodeURIComponent(applyPath)}`;
  return (
    <>
      <Heading title="Your Profile">Employer এই তথ্য দেখবে — Jobpi Auto CV এটা থেকে তৈরি হয়।</Heading>

      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-page p-5">
        <UserAvatar name={account.name} src={account.avatar} color="teal" size="lg" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-lg font-bold text-ink">
            {account.name}
            {p.btebVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> BTEB Verified
              </span>
            )}
          </p>
          <p className="text-sm text-ink-muted">{p.headline || diplomaLine(p)}</p>
          <p className="text-sm text-ink-muted">
            {p.institute} · {p.status === 'passed' ? `Passed ${p.passingYear}` : `Studying, pass ${p.passingYear}`}
          </p>
        </div>
        <Button href={editHref('basic')} variant="outline" size="sm" icon={Pencil}>
          Edit profile
        </Button>
      </div>

      {p.completeness < 80 && (
        <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Profile {p.completeness}% complete. {toBanglaDigits(80)}%-এর বেশি হলে employer বেশি গুরুত্ব দেয় —{' '}
          <a href={editHref('skills')} className="font-semibold underline">
            এখন complete করো
          </a>
          .
        </p>
      )}

      {match && (
        <section className="mt-6">
          <div className="flex items-baseline justify-between">
            <h3 className="font-bold text-ink">Eligibility check</h3>
            <span className="text-lg font-extrabold text-brand-600">{match.score}% match</span>
          </div>
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line">
            {match.checks.map((c) => (
              <li key={c.key} className="flex items-center gap-3 px-4 py-3 text-sm">
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full',
                    c.ok ? 'bg-brand-50 text-brand-600' : 'bg-red-50 text-danger',
                  )}
                >
                  {c.ok ? <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden /> : <X className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}
                </span>
                <span className="w-28 shrink-0 font-semibold text-ink">{c.label}</span>
                <span className="flex-1 text-ink-muted">{c.required}</span>
                <span className={cn('font-semibold', c.ok ? 'text-ink' : 'text-danger')}>{c.yours}</span>
              </li>
            ))}
          </ul>
          {!match.eligible && (
            <p className="mt-3 text-sm text-ink-muted">
              কিছু শর্ত মেলেনি — তবুও apply করতে পারো, employer decide করবে।
            </p>
          )}
        </section>
      )}

      <section className="mt-6">
        <h3 className="font-bold text-ink">Skills</h3>
        {p.skills.length ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {p.skills.map((s) => (
              <span
                key={s}
                className={cn(
                  'rounded-full px-3 py-1 text-sm',
                  match?.matchedSkills.includes(s) ? 'bg-brand-50 font-semibold text-brand-700' : 'bg-page text-ink',
                )}
              >
                {s}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-1 text-sm text-ink-muted">
            কোনো skill নেই।{' '}
            <a href={editHref('skills')} className="font-semibold text-brand-700 underline">
              Add করো
            </a>
          </p>
        )}
      </section>

      <section className="mt-6">
        <h3 className="font-bold text-ink">Experience</h3>
        {p.experience.length ? (
          <ul className="mt-2 flex flex-col gap-2">
            {p.experience.map((e, i) => (
              <li key={i} className="text-sm">
                <span className="font-semibold text-ink">{e.title}</span>
                <span className="text-ink-muted"> · {e.company} · {e.from.slice(0, 7)} – {e.to ? e.to.slice(0, 7) : 'Present'}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-sm text-ink-muted">
            Industrial attachment-ও experience।{' '}
            <a href={editHref('experience')} className="font-semibold text-brand-700 underline">
              Add করো
            </a>
          </p>
        )}
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- 2 */

function CvOption({
  value,
  current,
  onSelect,
  title,
  sub,
  icon,
}: {
  value: CvChoice;
  current: CvChoice;
  onSelect: (v: CvChoice) => void;
  title: string;
  sub: string;
  icon: ReactNode;
}) {
  const on = value === current;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={() => onSelect(value)}
      className={cn(
        'flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors',
        on ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500' : 'border-line bg-white hover:border-brand-300',
      )}
    >
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold text-ink">{title}</span>
        <span className="block truncate text-sm text-ink-muted">{sub}</span>
      </span>
      <span
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2',
          on ? 'border-brand-600 bg-brand-600 text-white' : 'border-line',
        )}
        aria-hidden
      >
        {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </span>
    </button>
  );
}

function FilePicker({
  file,
  accept,
  label,
  hint,
  onPick,
  onClear,
  error,
}: {
  file: File | null;
  accept: string;
  label: string;
  hint: string;
  onPick: (f: File) => void;
  onClear: () => void;
  error?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      {file ? (
        <div className="flex items-center gap-3 rounded-xl border border-brand-300 bg-brand-50 p-3">
          <FileText className="h-5 w-5 shrink-0 text-brand-600" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold text-ink">{file.name}</span>
            <span className="block text-xs text-ink-muted">{fileSize(file.size)}</span>
          </span>
          <Button variant="ghost" size="sm" icon={Trash2} onClick={onClear} aria-label={`Remove ${file.name}`} />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="flex w-full items-center gap-3 rounded-xl border-2 border-dashed border-line bg-page px-4 py-4 text-left hover:border-brand-300"
        >
          <Paperclip className="h-5 w-5 text-ink-subtle" aria-hidden />
          <span>
            <span className="block text-sm font-semibold text-ink">{label}</span>
            <span className="block text-xs text-ink-muted">{hint}</span>
          </span>
        </button>
      )}
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="sr-only"
        tabIndex={-1}
        aria-label={label}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onPick(f);
          e.target.value = '';
        }}
      />
    </div>
  );
}

interface FormStepProps {
  ctx: ApplyContext;
  draft: ApplyDraft;
  update: (patch: Partial<ApplyDraft>) => void;
  errors: Errors;
}

/** Step 2: which CV, plus an optional certificate / transcript. */
export function DocumentsStep({ ctx, draft, update, errors }: FormStepProps) {
  const { profile: p } = ctx;
  const pdfIcon = (tone: string) => (
    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', tone)}>
      <FileText className="h-5 w-5" aria-hidden />
    </span>
  );

  const [cvError, setCvError] = useState<string | null>(null);
  const [docError, setDocError] = useState<string | null>(null);

  function pickCv(f: File) {
    if (f.type !== 'application/pdf') return setCvError('CV PDF file হতে হবে।');
    if (f.size > MAX_FILE) return setCvError('CV 2 MB-এর ছোট হতে হবে।');
    setCvError(null);
    update({ cv: 'upload', cvFile: f });
  }
  function pickDoc(f: File) {
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(f.type)) return setDocError('PDF, JPG বা PNG দাও।');
    if (f.size > MAX_FILE) return setDocError('File 2 MB-এর ছোট হতে হবে।');
    setDocError(null);
    update({ documentFile: f });
  }

  return (
    <>
      <Heading title="Documents">কোন CV পাঠাবে select করো। Certificate থাকলে সাথে দাও।</Heading>

      <div role="radiogroup" aria-label="CV" className="flex flex-col gap-3">
        <CvOption
          value="auto"
          current={draft.cv}
          onSelect={(cv) => update({ cv })}
          title="Jobpi Auto CV"
          sub="তোমার profile থেকে তৈরি — সব সময় updated"
          icon={pdfIcon('bg-red-50 text-red-500')}
        />
        {p.cvUrl && (
          <CvOption
            value="profile"
            current={draft.cv}
            onSelect={(cv) => update({ cv })}
            title={p.cvName || 'CV.pdf'}
            sub="Profile-এ upload করা CV"
            icon={pdfIcon('bg-brand-50 text-brand-600')}
          />
        )}
        <CvOption
          value="upload"
          current={draft.cv}
          onSelect={(cv) => update({ cv })}
          title="Upload a different CV"
          sub="শুধু এই job-এর জন্য, PDF 2 MB পর্যন্ত"
          icon={
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-page text-ink-muted">
              <Paperclip className="h-5 w-5" aria-hidden />
            </span>
          }
        />
      </div>

      {draft.cv === 'upload' && (
        <div className="mt-4">
          <FilePicker
            file={draft.cvFile}
            accept="application/pdf"
            label="CV select করো (PDF)"
            hint="2 MB পর্যন্ত"
            onPick={pickCv}
            onClear={() => update({ cvFile: null })}
            error={cvError ?? errors.cv}
          />
        </div>
      )}

      <div className="mt-8">
        <p className="text-sm font-semibold text-ink">Supporting document (optional)</p>
        <p className="mb-2 text-sm text-ink-muted">Industrial attachment certificate, transcript বা অন্য কিছু।</p>
        <FilePicker
          file={draft.documentFile}
          accept="application/pdf,image/jpeg,image/png"
          label="Document add করো"
          hint="PDF, JPG বা PNG · 2 MB পর্যন্ত"
          onPick={pickDoc}
          onClear={() => update({ documentFile: null })}
          error={docError ?? undefined}
        />
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- 3 */

const NUMBERS = ['১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯', '১০'];

/** Step 3: the job's questions, expected salary, cover note. */
export function ScreeningStep({ ctx, draft, update, errors }: FormStepProps) {
  const { job, profile, match } = ctx;
  const answer = (id: string, v: string) => update({ answers: { ...draft.answers, [id]: v } });
  const today = new Date().toISOString().slice(0, 10);

  return (
    <>
      <Heading title="Screening Questions">Employer কিছু প্রশ্ন জানতে চায় — সত্যি উত্তর দাও।</Heading>

      {job.screeningQuestions.length === 0 && (
        <p className="mb-6 rounded-2xl bg-page px-5 py-4 text-sm text-ink-muted">এই job-এ কোনো screening question নেই।</p>
      )}

      <div className="flex flex-col gap-3">
        {job.screeningQuestions.map((q, i) => {
          const v = draft.answers[q.id] ?? '';
          const id = `q-${q.id}`;
          return (
            <fieldset key={q.id} className="rounded-[14px] bg-page p-4">
              <legend className="sr-only">{q.question}</legend>
              <p id={id} className="mb-2.5 text-[15px] font-semibold text-ink">
                {NUMBERS[i] ?? i + 1}. {q.question}
                {q.required && <span className="ml-0.5 text-danger">*</span>}
              </p>
              {q.type === 'yesno' && (
                <div role="radiogroup" aria-labelledby={id} className="grid gap-3 sm:grid-cols-2">
                  {[
                    { value: 'yes', label: 'Yes' },
                    { value: 'no', label: 'No' },
                  ].map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      role="radio"
                      aria-checked={v === o.value}
                      onClick={() => answer(q.id, o.value)}
                      className={cn(
                        'flex h-[52px] cursor-pointer items-center gap-3 rounded-xl border bg-white px-4 font-semibold',
                        v === o.value ? 'border-brand-500 ring-1 ring-brand-500' : 'border-line hover:border-brand-300',
                      )}
                    >
                      <span
                        className={cn('flex h-5 w-5 items-center justify-center rounded-full border-2', v === o.value ? 'border-brand-600' : 'border-line')}
                        aria-hidden
                      >
                        {v === o.value && <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />}
                      </span>
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
              {q.type === 'choice' && (
                <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-2">
                  {(q.options ?? []).map((o) => (
                    <button
                      key={o}
                      type="button"
                      role="radio"
                      aria-checked={v === o}
                      onClick={() => answer(q.id, o)}
                      className={cn(
                        'cursor-pointer rounded-full border px-3.5 py-2 text-[13px] font-semibold leading-5 transition-colors',
                        v === o ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white text-ink hover:border-brand-300',
                      )}
                    >
                      {o}
                    </button>
                  ))}
                </div>
              )}
              {q.type === 'date' && (
                <Input type="date" aria-labelledby={id} value={v} min={today} onChange={(e) => answer(q.id, e.target.value)} />
              )}
              {q.type === 'number' && (
                <Input type="number" inputMode="numeric" aria-labelledby={id} value={v} onChange={(e) => answer(q.id, e.target.value)} />
              )}
              {q.type === 'text' && (
                <Textarea aria-labelledby={id} rows={2} maxLength={500} value={v} onChange={(e) => answer(q.id, e.target.value)} />
              )}
              {errors[q.id] && <p className="mt-2 text-xs text-danger">{errors[q.id]}</p>}
            </fieldset>
          );
        })}
      </div>

      <Input
        label="Expected salary (BDT / month)"
        icon={Banknote}
        type="number"
        inputMode="numeric"
        min={0}
        step={500}
        value={draft.expectedSalary}
        onChange={(e) => update({ expectedSalary: e.target.value })}
        placeholder={job.salaryMin ? String(job.salaryMin) : '25000'}
        error={errors.expectedSalary}
        wrapperClassName="mt-5"
      />

      <Textarea
        label="Cover note (optional)"
        rows={5}
        maxLength={2000}
        value={draft.coverNote}
        onChange={(e) => update({ coverNote: e.target.value })}
        placeholder={`আমি ${profile.institute} থেকে ${TECHNOLOGY_BY_KEY[profile.technology].label}-এ diploma করেছি…`}
        hint={`${draft.coverNote.length}/2000 · Profile থেকে draft বানাতে নিচের button চাপো, তারপর নিজের মতো edit করো।`}
        wrapperClassName="mt-6"
      />
      <CoverNoteAi jobId={job.id} onText={(coverNote) => update({ coverNote })} fallback={() => draftCoverNote(profile, job, match)} />
    </>
  );
}

/** "Write with Jobpi AI": AI draft (Step 19); if the AI is off, over the limit or fails, the profile template. */
function CoverNoteAi({ jobId, onText, fallback }: { jobId: string; onText: (t: string) => void; fallback: () => string }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const write = async () => {
    setBusy(true);
    setNote('');
    try {
      const res = await fetch('/api/me/ai/cover-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.message ?? 'AI draft হয়নি।');
      onText(json.data.text);
      setNote(`AI draft — নিজের মতো edit করো। আজকে ${json.data.usage.used}/${json.data.usage.limit} AI use হয়েছে।`);
    } catch (e) {
      onText(fallback());
      setNote(`${(e as Error).message} তাই profile থেকে draft দেওয়া হলো।`);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <Button variant="mint" size="sm" icon={busy ? undefined : Sparkles} onClick={write} disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        Write with Jobpi AI
      </Button>
      <p role="status" className="text-sm text-ink-muted">
        {note}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- 4 */

function Row({ label, children, onEdit }: { label: string; children: ReactNode; onEdit?: () => void }) {
  return (
    <div className="flex gap-4 py-3">
      <dt className="w-36 shrink-0 text-sm text-ink-muted">{label}</dt>
      <dd className="min-w-0 flex-1 text-sm font-medium text-ink">{children}</dd>
      {onEdit && (
        <button type="button" onClick={onEdit} className="text-sm font-semibold text-brand-700 hover:underline">
          Edit
        </button>
      )}
    </div>
  );
}

/** Step 4: everything once more, then confirm and submit. */
export function ReviewStep({
  ctx,
  draft,
  confirm,
  setConfirm,
  errors,
  goTo,
}: {
  ctx: ApplyContext;
  draft: ApplyDraft;
  confirm: boolean;
  setConfirm: (v: boolean) => void;
  errors: Errors;
  goTo: (step: number) => void;
}) {
  const { job, profile, account } = ctx;
  const cvText =
    draft.cv === 'auto' ? 'Jobpi Auto CV' : draft.cv === 'profile' ? profile.cvName || 'Profile CV' : draft.cvFile?.name ?? '—';
  const display = (type: string, v: string) =>
    !v ? '—' : type === 'yesno' ? (v === 'yes' ? 'Yes' : 'No') : type === 'date' ? formatDate(v) : v;

  return (
    <>
      <Heading title="Review & Submit">Submit করার পর edit করা যাবে না — একবার দেখে নাও।</Heading>
      <dl className="divide-y divide-line rounded-2xl border border-line px-5">
        <Row label="Applicant" onEdit={() => goTo(0)}>
          {account.name} · {diplomaLine(profile)}
        </Row>
        <Row label="CV" onEdit={() => goTo(1)}>
          {cvText}
        </Row>
        <Row label="Document" onEdit={() => goTo(1)}>
          {draft.documentFile?.name ?? 'None'}
        </Row>
        {job.screeningQuestions.map((q) => (
          <Row key={q.id} label={q.question} onEdit={() => goTo(2)}>
            {display(q.type, draft.answers[q.id] ?? '')}
          </Row>
        ))}
        <Row label="Expected salary" onEdit={() => goTo(2)}>
          {draft.expectedSalary ? `BDT ${Number(draft.expectedSalary).toLocaleString('en-US')} / month` : '—'}
        </Row>
        <Row label="Cover note" onEdit={() => goTo(2)}>
          <span className="whitespace-pre-line">{draft.coverNote.trim() || '—'}</span>
        </Row>
      </dl>
      <div className="mt-6">
        <Checkbox
          label="আমি confirm করছি যে উপরের সব তথ্য সঠিক।"
          checked={confirm}
          onChange={(e) => setConfirm(e.target.checked)}
        />
        {errors.confirm && <p className="text-xs text-danger">{errors.confirm}</p>}
      </div>
    </>
  );
}
