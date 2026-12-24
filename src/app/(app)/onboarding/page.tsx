import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Zap } from 'lucide-react';
import { Container } from '@/components/site/Container';
import { OnboardingWizard } from '@/components/onboarding/OnboardingWizard';
import { isProfileStep, STEPS } from '@/components/onboarding/steps';
import { getSessionToken } from '@/lib/auth';
import { getMyProfile } from '@/lib/db';
import { safeNext } from '@/lib/safeNext';
import { getSessionUser } from '@/lib/session';

export const metadata: Metadata = { title: 'Set up your Diploma Profile', robots: { index: false } };
export const dynamic = 'force-dynamic';

type Props = { searchParams: Promise<{ step?: string; next?: string }> };

/**
 * Setup Profile (README 4.1, design 16). Students land here after sign-up.
 * `?step=` opens a step (Find Jobs "Verify Diploma" → ?step=diploma);
 * without it, the first step that isn't done yet.
 */
export default async function OnboardingPage(props: Props) {
  const searchParams = await props.searchParams;
  const user = await getSessionUser();
  const token = await getSessionToken();
  if (!user || !token) redirect('/login?next=/onboarding');
  if (user.role === 'admin' || user.role === 'manager') redirect('/dashboard');
  // Employer setup is their own flow (Step 16).
  if (user.role !== 'student') redirect('/');

  const state = await getMyProfile(token);
  const step = isProfileStep(searchParams.step)
    ? searchParams.step
    : (STEPS.find((s) => !state.steps[s.key])?.key ?? 'basic');

  return (
    <div className="flex-1 bg-page pb-14 pt-10">
      <Container>
        <header className="mx-auto mb-8 max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-chip px-3.5 py-1.5 text-[13px] font-semibold leading-5 text-ink-soft">
            <Zap className="h-3.5 w-3.5" aria-hidden /> Job-apply ready in 5 minutes
          </span>
          <h1 className="mt-4 text-3xl font-bold tracking-[-0.03em] text-ink sm:text-[40px] sm:leading-[48px]">Set up your Diploma Profile</h1>
          <p className="mt-2 text-base text-ink-muted">
            Profile সম্পূর্ণ হলে এক click-এ যেকোনো job-এ apply করতে পারবে — CV auto তৈরি হবে।
          </p>
        </header>
        <OnboardingWizard initial={state} initialStep={step} next={safeNext(searchParams.next)} />
      </Container>
    </div>
  );
}
