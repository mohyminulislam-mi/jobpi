'use client';

import { useState, type JSX } from 'react';
import { useRouter } from 'next/navigation';
import { Card, ProgressBar, VerticalStepper, type StepStatus } from '@/components/ui';
import { toBanglaDigits } from '@/lib/format';
import type { MyProfileState, ProfileStep } from '@/lib/types';
import { BasicStep } from './BasicStep';
import { DiplomaStep } from './DiplomaStep';
import { ExperienceStep } from './ExperienceStep';
import { PreferencesStep } from './PreferencesStep';
import { SkillsStep } from './SkillsStep';
import { STEPS, type StepProps } from './shared';

const FORMS: Record<ProfileStep, (props: StepProps) => JSX.Element> = {
  basic: BasicStep,
  diploma: DiplomaStep,
  experience: ExperienceStep,
  skills: SkillsStep,
  preferences: PreferencesStep,
};

/**
 * Setup Profile (design 16): vertical stepper + completeness card on the left,
 * the current step's form on the right. Each step saves on its own, so leaving
 * half-way keeps what was saved. The step is in the URL (?step=diploma).
 */
export function OnboardingWizard({
  initial,
  initialStep,
  next,
}: {
  initial: MyProfileState;
  initialStep: ProfileStep;
  /** Where to go after the last step (sign-up ?next=), default Find Jobs by match. */
  next: string | null;
}) {
  const router = useRouter();
  const [state, setState] = useState(initial);
  const [step, setStep] = useState(initialStep);
  const index = STEPS.findIndex((s) => s.key === step);
  const last = index === STEPS.length - 1;

  function goTo(key: ProfileStep) {
    setStep(key);
    const url = new URL(window.location.href);
    url.searchParams.set('step', key);
    window.history.replaceState(null, '', url);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function finish() {
    router.push(next ?? (state.profile ? '/jobs?sort=match' : '/'));
    // Navbar subtitle ("Diploma · Civil") and match % come from the new profile.
    router.refresh();
  }

  const forward = () => (last ? finish() : goTo(STEPS[index + 1].key));

  const steps = STEPS.map((s, i) => ({
    label: s.label,
    description: s.description,
    status: (i === index ? 'current' : state.steps[s.key] ? 'done' : 'upcoming') as StepStatus,
  }));

  const Form = FORMS[step];

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-7">
      <aside className="flex flex-col gap-5 lg:sticky lg:top-24">
        <Card padding="none" className="hidden p-[26px] pb-8 lg:block">
          <VerticalStepper steps={steps} onStepClick={(i) => goTo(STEPS[i].key)} />
        </Card>
        {/* Mobile: compact step strip instead of the tall list. */}
        <nav aria-label="Profile steps" className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {STEPS.map((s, i) => (
            <button
              key={s.key}
              type="button"
              onClick={() => goTo(s.key)}
              aria-current={i === index ? 'step' : undefined}
              className={
                i === index
                  ? 'shrink-0 cursor-pointer rounded-full bg-forest px-4 py-2 text-sm font-semibold text-lime'
                  : state.steps[s.key]
                    ? 'shrink-0 rounded-full bg-brand-50 px-4 py-2 text-sm font-semibold text-brand-700'
                    : 'shrink-0 rounded-full border border-line bg-white px-4 py-2 text-sm text-ink-muted'
              }
            >
              {i + 1}. {s.label}
            </button>
          ))}
        </nav>
        <Card padding="md">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-ink">Profile complete</p>
            <p className="text-sm font-bold text-brand-600">{state.completeness}%</p>
          </div>
          <ProgressBar value={state.completeness} tone="gradient" size="md" className="mt-2.5" label="Profile completeness" />
          <p className="mt-2.5 text-[13px] leading-5 text-ink-muted">{toBanglaDigits(80)}%-এর বেশি হলে recruiter search-এ দেখাবে।</p>
        </Card>
      </aside>

      <Card padding="lg">
        <Form
          key={step}
          state={state}
          onSaved={(s) => {
            setState(s);
            forward();
          }}
          onChange={setState}
          onBack={index > 0 ? () => goTo(STEPS[index - 1].key) : undefined}
          onSkip={forward}
          goTo={goTo}
          last={last}
        />
      </Card>
    </div>
  );
}
