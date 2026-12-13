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

export const metadata: Metadata = { title: 'Set up your Diploma Profile | jobpi', robots: { index: false } };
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
  const token = (await getSessionToken());
  if (!user || !token) redirect('/login?next=/onboarding');
  if (user.role === 'admin' || user.role === 'manager') redirect('/dashboard');
  // Employer setup is their own flow (Step 16).
  if (user.role !== 'student') redirect('/');

  const state = await getMyProfile(token);
  const step = isProfileStep(searchParams.step)
    ? searchParams.step
    : (STEPS.find((s) => !state.steps[s.key])?.key ?? 'basic');

  return (
    <div className="flex-1 bg-page py-10 sm:py-14">
      <Container>
        <header className="mx-auto mb-10 max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-4 py-1.5 text-sm font-semibold text-forest">
            <Zap className="h-4 w-4" aria-hidden /> Job-apply ready in 5 minutes
          </span>
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-forest sm:text-5xl">Set up your Diploma Profile</h1>
          <p className="mt-3 text-base text-ink-muted sm:text-lg">
            Profile সম্পূর্ণ হলে এক click-এ যেকোনো job-এ apply করতে পারবে — CV auto তৈরি হবে।
          </p>
        </header>
        <OnboardingWizard initial={state} initialStep={step} next={safeNext(searchParams.next)} />
      </Container>
    </div>
  );
}
