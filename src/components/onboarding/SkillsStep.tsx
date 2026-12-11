'use client';

import { useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { FileText, Loader2, Plus, Trash2, Upload, X } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { NeedsDiploma, removeFile, runSave, saveStep, SaveError, SKILL_SUGGESTIONS, StepError, StepFooter, StepHeading, uploadFile, type StepProps } from './shared';

const MAX_SKILLS = 30;

/** Step 4: skill chips (type + Enter, or tap a suggestion), headline, CV PDF. */
export function SkillsStep({ state, onSaved, onChange, onBack, onSkip, goTo, last }: StepProps) {
  const profile = state.profile;
  const [skills, setSkills] = useState<string[]>(profile?.skills ?? []);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [skillError, setSkillError] = useState<string | null>(null);
  const [cvBusy, setCvBusy] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!profile) {
    return (
      <div>
        <StepHeading index={3} title="Skills & CV" />
        <NeedsDiploma onGo={() => goTo('diploma')} />
        <StepFooter onBack={onBack} onSkip={onSkip} busy={false} last={last} />
      </div>
    );
  }

  const has = (s: string) => skills.some((x) => x.toLowerCase() === s.toLowerCase());

  function add(raw: string) {
    const s = raw.trim().replace(/\s+/g, ' ');
    if (!s) return;
    if (s.length > 40) return setSkillError('Ekta skill 40 akkhor porjonto.');
    if (skills.length >= MAX_SKILLS) return setSkillError(`Sorbochcho ${MAX_SKILLS}ta skill.`);
    setSkillError(null);
    if (!has(s)) setSkills((xs) => [...xs, s]);
    setDraft('');
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      add(draft);
    } else if (e.key === 'Backspace' && !draft && skills.length) {
      setSkills((xs) => xs.slice(0, -1));
    }
  }

  async function onCv(file: File | undefined) {
    if (!file) return;
    setCvError(null);
    if (file.type !== 'application/pdf') {
      setCvError('CV PDF file hote hobe.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setCvError('CV 2 MB-er choto hote hobe.');
      return;
    }
    setCvBusy(true);
    try {
      onChange(await uploadFile('cv', file));
    } catch (e) {
      setCvError(e instanceof SaveError ? e.message : 'Upload hoyni.');
    } finally {
      setCvBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function onRemoveCv() {
    setCvBusy(true);
    setCvError(null);
    try {
      onChange(await removeFile('cv'));
    } catch (e) {
      setCvError(e instanceof SaveError ? e.message : 'Remove hoyni.');
    } finally {
      setCvBusy(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // Whatever is still typed in the box counts too.
    const all = draft.trim() && !has(draft.trim()) ? [...skills, draft.trim()] : skills;
    if (all.length < 3) {
      setSkillError('Kompokkhe 3ta skill dao — match % er 25% skill theke ashe.');
      return;
    }
    const form = new FormData(e.currentTarget);
    runSave(setBusy, setError, () => saveStep('skills', { skills: all, headline: String(form.get('headline') ?? '').trim() }), onSaved);
  }

  const suggestions = SKILL_SUGGESTIONS[profile.technology].filter((s) => !has(s));

  return (
    <form onSubmit={onSubmit} noValidate>
      <StepHeading index={3} title="Skills & CV">
        Job-er required skill-er sathe milie match % hoy.
      </StepHeading>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="skill-input" className="text-sm font-semibold text-ink">
          Skills<span className="ml-0.5 text-danger">*</span>
          <span className="ml-2 font-normal text-ink-muted">({skills.length}/{MAX_SKILLS})</span>
        </label>
        <div className="flex min-h-[3rem] flex-wrap items-center gap-2 rounded-xl border border-line bg-white p-2 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
          {skills.map((s) => (
            <span key={s} className="inline-flex items-center gap-1 rounded-full bg-brand-50 py-1 pl-3 pr-1 text-sm font-medium text-brand-700">
              {s}
              <button
                type="button"
                onClick={() => setSkills((xs) => xs.filter((x) => x !== s))}
                className="rounded-full p-0.5 hover:bg-brand-100"
                aria-label={`Remove ${s}`}
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            </span>
          ))}
          <input
            id="skill-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKey}
            onBlur={() => draft.trim() && add(draft)}
            placeholder={skills.length ? 'Aro skill…' : 'AutoCAD likhe Enter chapo'}
            maxLength={40}
            className="h-8 min-w-[10rem] flex-1 border-0 bg-transparent px-1 text-sm outline-none placeholder:text-ink-subtle"
          />
        </div>
        {skillError ? (
          <p className="text-xs text-danger">{skillError}</p>
        ) : (
          <p className="text-xs text-ink-muted">Enter ba comma diye alada koro. Kompokkhe 3ta.</p>
        )}
      </div>

      {suggestions.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Popular in your technology</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => add(s)}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-3 py-1 text-sm text-ink hover:border-brand-300 hover:bg-brand-50"
              >
                <Plus className="h-3.5 w-3.5 text-brand-600" aria-hidden />
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <Input
        name="headline"
        label="Headline (optional)"
        defaultValue={profile.headline}
        placeholder="Diploma in Civil · Site Supervision · AutoCAD"
        maxLength={120}
        hint="Tomar naam-er niche dekhabe."
        wrapperClassName="mt-6"
      />

      <div className="mt-6">
        <p className="text-sm font-semibold text-ink">CV (PDF)</p>
        {profile.cvUrl ? (
          <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-xl border border-line p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-500">
              <FileText className="h-5 w-5" aria-hidden />
            </span>
            <a href={profile.cvUrl} target="_blank" rel="noreferrer" className="flex-1 truncate font-medium text-ink hover:text-brand-700">
              {profile.cvName || 'CV.pdf'}
            </a>
            <Button variant="outline" size="sm" disabled={cvBusy} onClick={() => fileRef.current?.click()}>
              Replace
            </Button>
            <Button variant="ghost" size="sm" icon={Trash2} disabled={cvBusy} onClick={onRemoveCv} aria-label="Remove CV" />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={cvBusy}
            className="mt-1.5 flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed border-line bg-page px-4 py-6 text-center hover:border-brand-300 disabled:opacity-60"
          >
            {cvBusy ? <Loader2 className="h-6 w-6 animate-spin text-brand-600" aria-hidden /> : <Upload className="h-6 w-6 text-brand-600" aria-hidden />}
            <span className="font-semibold text-ink">{cvBusy ? 'Uploading…' : 'Upload CV'}</span>
            <span className="text-xs text-ink-muted">PDF, 2 MB porjonto. Na thakle somossa nai — profile theke auto CV toiri hobe.</span>
          </button>
        )}
        {cvError && <p className="mt-1.5 text-xs text-danger">{cvError}</p>}
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          className="sr-only"
          tabIndex={-1}
          aria-label="CV file"
          onChange={(e) => onCv(e.target.files?.[0])}
        />
      </div>

      <StepError message={error} />
      <StepFooter onBack={onBack} onSkip={onSkip} busy={busy} last={last} />
    </form>
  );
}
