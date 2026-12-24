'use client';

import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Loader2, Send } from 'lucide-react';
import { Button, Card, Stepper, type StepStatus } from '@/components/ui';
import type { Ad } from '@/components/ui';
import type { MatchResult } from '@/lib/match';
import type { Application, CandidateProfile } from '@/lib/types';
import { ApplySidebar } from './ApplySidebar';
import { ApplySuccess } from './ApplySuccess';
import { DocumentsStep, ProfileStep, ReviewStep, ScreeningStep } from './ApplySteps';
import { APPLY_STEPS, type ApplyJob } from './shared';

export type CvChoice = 'auto' | 'profile' | 'upload';

/** Everything the student fills in, kept across steps until Submit. */
export interface ApplyDraft {
  cv: CvChoice;
  cvFile: File | null;
  documentFile: File | null;
  answers: Record<string, string>;
  expectedSalary: string;
  coverNote: string;
}

export interface ApplyContext {
  job: ApplyJob;
  profile: CandidateProfile;
  account: { name: string; avatar: string | null };
  match: MatchResult | null;
  /** Where "Edit profile" returns to. */
  applyPath: string;
}

/**
 * Job Apply (design 13): Your Profile → Documents → Screening Questions →
 * Review & Submit. Nothing is sent until Submit; then one multipart request
 * (fields + optional CV / document) goes to jobfy-server via /api/me.
 */
export function ApplyWizard({ ctx, ad }: { ctx: ApplyContext; ad: Ad | null }) {
  const { job, profile } = ctx;
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ApplyDraft>({
    cv: profile.cvUrl ? 'profile' : 'auto',
    cvFile: null,
    documentFile: null,
    answers: {},
    expectedSalary: profile.preferences.salaryMin ? String(profile.preferences.salaryMin) : '',
    coverNote: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Application | null>(null);

  const update = (patch: Partial<ApplyDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const last = step === APPLY_STEPS.length - 1;

  function go(to: number) {
    setStep(to);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /** Checks the current step; returns false (and shows errors) if it can't move on. */
  function validate(): boolean {
    const found: Record<string, string> = {};
    if (step === 1 && draft.cv === 'upload' && !draft.cvFile) found.cv = 'CV file select koro, ba Auto CV nao.';
    if (step === 2) {
      job.screeningQuestions.forEach((q) => {
        const v = (draft.answers[q.id] ?? '').trim();
        if (q.required && !v) found[q.id] = 'Ei prosner uttor dao.';
        else if (v && q.type === 'number' && !Number.isFinite(Number(v))) found[q.id] = 'Number dao.';
      });
      const s = draft.expectedSalary.trim();
      if (s && !(Number.isInteger(Number(s)) && Number(s) >= 0 && Number(s) <= 1000000)) {
        found.expectedSalary = 'Shudhu sonkha dao (taka / mash).';
      }
    }
    if (step === 3 && !confirm) found.confirm = 'Confirm koro je tottho sothik.';
    setErrors(found);
    return Object.keys(found).length === 0;
  }

  async function submit() {
    setBusy(true);
    setError(null);
    const body = new FormData();
    body.set(
      'data',
      JSON.stringify({
        jobId: job.id,
        answers: draft.answers,
        expectedSalary: draft.expectedSalary.trim() ? Number(draft.expectedSalary) : null,
        coverNote: draft.coverNote,
        cv: draft.cv,
      }),
    );
    if (draft.cv === 'upload' && draft.cvFile) body.set('cv', draft.cvFile);
    if (draft.documentFile) body.set('document', draft.documentFile);
    try {
      const res = await fetch('/api/me/applications', { method: 'POST', body });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Submit hoyni. Abar try koro.');
      setSubmitted(json.data as Application);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setError(e instanceof Error && e.message !== 'Failed to fetch' ? e.message : 'Network problem. Abar try koro.');
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || !validate()) return;
    if (last) submit();
    else go(step + 1);
  }

  if (submitted) return <ApplySuccess job={job} application={submitted} ad={ad} />;

  const steps = APPLY_STEPS.map((label, i) => ({
    label,
    status: (i < step ? 'done' : i === step ? 'current' : 'upcoming') as StepStatus,
  }));

  return (
    <>
      <Card padding="md" className="mt-5 sm:px-8">
        <Stepper steps={steps} />
        <p className="mt-3 text-sm font-semibold text-ink sm:hidden">
          Step {step + 1} of {APPLY_STEPS.length}: {APPLY_STEPS[step]}
        </p>
      </Card>

      <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <Card padding="lg" className="p-6 sm:p-10">
          <form onSubmit={onSubmit} noValidate>
            {step === 0 && <ProfileStep ctx={ctx} />}
            {step === 1 && <DocumentsStep ctx={ctx} draft={draft} update={update} errors={errors} />}
            {step === 2 && <ScreeningStep ctx={ctx} draft={draft} update={update} errors={errors} />}
            {step === 3 && (
              <ReviewStep ctx={ctx} draft={draft} confirm={confirm} setConfirm={setConfirm} errors={errors} goTo={go} />
            )}

            {error && (
              <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">
                {error}
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
              {step > 0 ? (
                <Button variant="outline" size="lg" icon={ArrowLeft} onClick={() => go(step - 1)} disabled={busy}>
                  Back
                </Button>
              ) : (
                <Button variant="outline" size="lg" icon={ArrowLeft} href={`/jobs/${job.slug}`}>
                  Job details
                </Button>
              )}
              <Button type="submit" size="lg" iconRight={busy ? undefined : last ? Send : ArrowRight} disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {busy ? 'Submitting…' : last ? 'Submit Application' : 'Continue'}
              </Button>
            </div>
          </form>
        </Card>

        <ApplySidebar ctx={ctx} draft={draft} />
      </div>
    </>
  );
}
