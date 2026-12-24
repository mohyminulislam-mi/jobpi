'use client';

import { useState, type FormEvent } from 'react';
import { BadgeCheck, GraduationCap, ShieldCheck } from 'lucide-react';
import { Input, RadioCards, Select, Toggle } from '@/components/ui';
import { cn } from '@/lib/cn';
import { POLYTECHNICS, TECHNOLOGIES } from '@/lib/constants';
import type { CandidateProfile, Technology } from '@/lib/types';
import { runSave, saveStep, StepError, StepFooter, StepHeading, type StepProps } from './shared';

const YEAR = new Date().getFullYear();

/** "2021-22" … back 15 years, plus the next intake. */
const SESSIONS = Array.from({ length: 17 }, (_, i) => {
  const y = YEAR + 1 - i;
  return `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
}).map((s) => ({ value: s, label: s.replace('-', ' – ') }));

const PASSING_YEARS = Array.from({ length: YEAR + 5 - 1990 + 1 }, (_, i) => String(YEAR + 5 - i)).map((y) => ({ value: y, label: y }));
const SEMESTERS = Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: `${i + 1}${['st', 'nd', 'rd'][i] ?? 'th'} semester` }));
const STATUSES = [
  { value: 'studying', label: 'Studying (semester চলছে)' },
  { value: 'passed', label: 'Passed' },
];

type Errors = Partial<Record<'btebRoll' | 'regNo' | 'technology' | 'institute' | 'status' | 'passingYear' | 'cgpa', string>>;

/** Step 2 (design 16): BTEB roll banner, technology grid, institute, session, status, passing year, CGPA. */
export function DiplomaStep({ state, onSaved, onBack, onSkip, last }: StepProps) {
  const p: Partial<CandidateProfile> = state.profile ?? {};
  const [technology, setTechnology] = useState<Technology | undefined>(p.technology);
  const [status, setStatus] = useState<string>(p.status ?? '');
  const [bsc, setBsc] = useState(Boolean(p.bscOngoing));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const v = (k: string) => String(form.get(k) ?? '').trim();
    const found: Errors = {};
    if (!/^\d{6,12}$/.test(v('btebRoll'))) found.btebRoll = 'BTEB roll 6–12 digit-এর number।';
    if (v('regNo') && !/^\d{6,14}$/.test(v('regNo'))) found.regNo = 'Registration no. 6–14 digit.';
    if (!technology) found.technology = 'তোমার technology select করো।';
    if (!v('institute')) found.institute = 'Polytechnic institute-এর নাম দাও।';
    if (!status) found.status = 'Current status select করো।';
    if (!v('passingYear')) found.passingYear = status === 'studying' ? 'কবে pass করবে (expected year)।' : 'Passing year দাও।';
    else if (status === 'passed' && Number(v('passingYear')) > YEAR) found.passingYear = 'Passed হলে year future-এ হতে পারে না।';
    const cgpa = v('cgpa');
    if (cgpa && !(Number(cgpa) >= 0 && Number(cgpa) <= 4)) found.cgpa = 'CGPA 0.00 – 4.00.';
    else if (status === 'passed' && !Number(cgpa)) found.cgpa = 'Passed হলে CGPA দাও।';
    setErrors(found);
    if (Object.keys(found).length) return;

    runSave(setBusy, setError, () =>
      saveStep('diploma', {
        btebRoll: v('btebRoll'),
        regNo: v('regNo'),
        technology,
        institute: v('institute'),
        session: v('session'),
        status,
        semester: status === 'studying' && v('semester') ? Number(v('semester')) : null,
        passingYear: Number(v('passingYear')),
        cgpa: cgpa ? Number(cgpa) : 0,
        bscOngoing: bsc,
      }),
      onSaved,
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <StepHeading index={1} title="Diploma Details" />

      <div className="flex items-center gap-4 rounded-2xl bg-forest px-[18px] py-[17px] text-white">
        <span className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-[14px] bg-lime text-forest">
          <ShieldCheck className="h-6 w-6" aria-hidden />
        </span>
        <div>
          <p className="flex items-center gap-2 text-[17px] font-bold leading-6">
            Verify with BTEB Roll
            {p.btebVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2 py-0.5 text-xs font-bold text-forest">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Verified
              </span>
            )}
          </p>
          <p className="text-[13px] leading-5 text-white/65">
            {p.btebVerified
              ? 'তোমার diploma verified। Roll বা registration বদলালে আবার verify করতে হবে।'
              : 'Roll ও registration দিলে আমরা BTEB result-এর সাথে মিলিয়ে Verified badge দেব। Auto-check শীঘ্রই আসছে।'}
          </p>
        </div>
      </div>

      <div className="mt-[22px] grid gap-5 sm:grid-cols-2">
        <Input
          name="btebRoll"
          label="BTEB Roll No."
          defaultValue={p.btebRoll ?? ''}
          placeholder="654321"
          inputMode="numeric"
          required
          error={errors.btebRoll}
        />
        <Input
          name="regNo"
          label="Registration No."
          defaultValue={p.regNo ?? ''}
          placeholder="1502XXXXXX"
          inputMode="numeric"
          error={errors.regNo}
        />
      </div>

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-semibold text-ink">
          Technology / Department<span className="ml-0.5 text-danger">*</span>
        </legend>
        <RadioCards
          aria-label="Technology"
          columns={5}
          options={TECHNOLOGIES.map((t) => ({ value: t.key, label: t.label }))}
          value={technology}
          onChange={setTechnology}
        />
        {errors.technology && <p className="mt-1.5 text-xs text-danger">{errors.technology}</p>}
      </fieldset>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <Input
          name="institute"
          label="Polytechnic Institute"
          icon={GraduationCap}
          list="polytechnic-list"
          defaultValue={p.institute ?? ''}
          placeholder="Type বা list থেকে select করো"
          autoComplete="off"
          required
          error={errors.institute}
        />
        <datalist id="polytechnic-list">
          {POLYTECHNICS.map((x) => (
            <option key={x.name} value={x.name} />
          ))}
        </datalist>
        <Select name="session" label="Session" options={SESSIONS} placeholder="Select session" defaultValue={p.session ?? ''} />
      </div>

      <div className={cn('mt-5 grid gap-5', status === 'studying' ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3')}>
        <Select
          name="status"
          label="Current status"
          options={STATUSES}
          placeholder="Select"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          required
          error={errors.status}
        />
        {status === 'studying' && (
          <Select name="semester" label="Semester" options={SEMESTERS} placeholder="Select" defaultValue={p.semester ? String(p.semester) : ''} />
        )}
        <Select
          name="passingYear"
          label={status === 'studying' ? 'Expected passing year' : 'Passing year'}
          options={PASSING_YEARS}
          placeholder="Select year"
          defaultValue={p.passingYear ? String(p.passingYear) : ''}
          required
          error={errors.passingYear}
        />
        <Input
          name="cgpa"
          type="number"
          inputMode="decimal"
          step="0.01"
          min={0}
          max={4}
          label="CGPA"
          placeholder="3.42"
          defaultValue={p.cgpa ? p.cgpa.toFixed(2) : ''}
          required={status === 'passed'}
          hint={status === 'studying' ? 'শেষ semester পর্যন্ত (optional)' : 'Out of 4.00'}
          error={errors.cgpa}
        />
      </div>

      <div className="mt-4 rounded-[14px] bg-page px-3.5 py-[13px]">
        <Toggle switchFirst checked={bsc} onChange={setBsc} label="Diploma-র পাশাপাশি B.Sc (DUET/evening) পড়ছি" />
      </div>

      <StepError message={error} />
      <StepFooter onBack={onBack} onSkip={onSkip} busy={busy} last={last} />
    </form>
  );
}
