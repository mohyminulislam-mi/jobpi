import { Button, Card } from '@/components/ui';

const STEPS = [
  'Profile-এ semester ও technology দাও',
  'Company বেছে apply করো — institute-এর letter upload',
  'Confirmation পেলে joining letter download',
  'শেষে certificate profile-এ auto যোগ হবে',
];

/** "How it works" numbered card (design 11). */
export function HowItWorks() {
  return (
    <Card>
      <h2 className="mb-4 text-lg font-bold text-ink">How it works</h2>
      <ol className="space-y-3">
        {STEPS.map((s, i) => (
          <li key={s} className="flex gap-3">
            <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-lime text-sm font-extrabold text-forest">{i + 1}</span>
            <span className="pt-1 text-sm leading-[22px] text-ink-soft">{s}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

/** Dark "Company? Intern নিন" card. Employers go to their area (Step 16), others to employer sign-up. */
export function CompanyInternCta({ employer }: { employer: boolean }) {
  return (
    <Card tone="dark">
      <p className="text-lg font-bold">Company? Intern নিন</p>
      <p className="mt-2 text-sm text-white/70">Premium company listing-এ আপনার company suggestion-এর উপরে দেখাবে।</p>
      <Button href={employer ? '/employer' : '/register?role=employer'} variant="lime" size="sm" fullWidth className="mt-4">
        List your company
      </Button>
    </Card>
  );
}
