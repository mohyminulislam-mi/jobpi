'use client';

import { useState, type FormEvent } from 'react';
import { Checkbox, RangeSlider, Toggle } from '@/components/ui';
import { DIVISIONS } from '@/lib/constants';
import { formatBDT, formatSalaryRange } from '@/lib/format';
import type { Division } from '@/lib/types';
import { NeedsDiploma, runSave, saveStep, StepError, StepFooter, StepHeading, type StepProps } from './shared';

const MIN = 5000;
const MAX = 150000;
const STEP = 1000;
const LANGUAGES = ['Bangla', 'English', 'Hindi', 'Arabic', 'Chinese', 'Japanese', 'Korean', 'Malay'];

/** Step 5: expected monthly salary, preferred divisions, open to work. */
export function PreferencesStep({ state, onSaved, onBack, onSkip, goTo, last }: StepProps) {
  const pref = state.profile?.preferences;
  const [salary, setSalary] = useState<[number, number]>(() =>
    pref?.salaryMax
      ? [Math.max(MIN, pref.salaryMin), Math.min(MAX, Math.max(pref.salaryMax, pref.salaryMin + STEP))]
      : [15000, 30000],
  );
  const [divisions, setDivisions] = useState<Division[]>(
    pref?.divisions.length ? pref.divisions : state.account.division ? [state.account.division] : [],
  );
  const [openToWork, setOpenToWork] = useState(state.profile?.openToWork ?? true);
  const [languages, setLanguages] = useState<string[]>(state.profile?.languages?.length ? state.profile.languages : ['Bangla']);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [divError, setDivError] = useState<string | null>(null);

  if (!state.profile) {
    return (
      <div>
        <StepHeading index={4} title="Job Preferences" />
        <NeedsDiploma onGo={() => goTo('diploma')} />
        <StepFooter onBack={onBack} onSkip={onSkip} busy={false} last={last} />
      </div>
    );
  }

  const toggle = (d: Division, on: boolean) =>
    setDivisions((ds) => (on ? [...ds, d] : ds.filter((x) => x !== d)));

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!divisions.length) {
      setDivError('Kompokkhe ekta division select koro.');
      return;
    }
    setDivError(null);
    runSave(setBusy, setError, () =>
      saveStep('preferences', { salaryMin: salary[0], salaryMax: salary[1], divisions, openToWork, languages }),
      onSaved,
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <StepHeading index={4} title="Job Preferences">
        Eigulo diye tomake notun job-er alert ar suggestion pathabo.
      </StepHeading>

      <div>
        <div className="flex items-baseline justify-between gap-4">
          <p className="text-sm font-semibold text-ink">Expected salary (per month)</p>
          <p className="text-sm font-bold text-brand-700">
            {formatSalaryRange(salary[0], salary[1])}
          </p>
        </div>
        <RangeSlider min={MIN} max={MAX} step={STEP} value={salary} onChange={setSalary} format={(n) => formatBDT(n)} className="mt-3" />
      </div>

      <fieldset className="mt-8">
        <legend className="mb-2 text-sm font-semibold text-ink">
          Kon division-e kaj korte chao<span className="ml-0.5 text-danger">*</span>
        </legend>
        <div className="grid grid-cols-2 gap-x-6 sm:grid-cols-4">
          {DIVISIONS.map((d) => (
            <Checkbox
              key={d.key}
              label={d.label}
              checked={divisions.includes(d.key)}
              onChange={(e) => toggle(d.key, e.target.checked)}
            />
          ))}
        </div>
        {divError && <p className="mt-1 text-xs text-danger">{divError}</p>}
      </fieldset>

      <fieldset className="mt-8">
        <legend className="mb-2 text-sm font-semibold text-ink">Languages</legend>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((l) => {
            const on = languages.includes(l);
            return (
              <button
                key={l}
                type="button"
                aria-pressed={on}
                onClick={() => setLanguages((ls) => (on ? ls.filter((x) => x !== l) : [...ls, l]))}
                className={
                  on
                    ? 'rounded-full bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white'
                    : 'rounded-full border border-line bg-white px-4 py-1.5 text-sm text-ink hover:border-brand-300'
                }
              >
                {l}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-8 rounded-2xl bg-page px-5 py-4">
        <Toggle
          checked={openToWork}
          onChange={setOpenToWork}
          label="Open to work"
          description="On thakle profile-e lime badge dekhabe, recruiter bujhbe tumi job khujcho."
        />
      </div>

      <StepError message={error} />
      <StepFooter onBack={onBack} onSkip={onSkip} busy={busy} last={last} />
    </form>
  );
}
