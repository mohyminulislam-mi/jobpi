import Link from 'next/link';
import { Check, ShieldCheck, X } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { MatchCheck, MatchResult } from '@/lib/match';
import type { Role } from '@/lib/types';

/** One readable line per check: "Diploma in Civil", "CGPA 3.42 ≥ 2.75", "Passing year 2025". */
function rowText(c: MatchCheck): string {
  switch (c.key) {
    case 'technology':
      return c.required === 'Any diploma' ? `Diploma in ${c.yours}` : c.required;
    case 'cgpa':
      return c.required === 'Any' ? `CGPA ${c.yours}` : `CGPA ${c.yours} ${c.ok ? '≥' : '<'} ${c.required.replace('≥ ', '')}`;
    case 'passingYear':
      return `Passing year ${c.yours}`;
    case 'age':
      return `Age ${c.yours} (max ${c.required.replace('≤ ', '')})`;
    case 'experience':
      return `Experience: ${c.required}`;
    default:
      return c.label;
  }
}

function verdict(score: number, eligible: boolean): string {
  if (!eligible) return 'কিছু শর্ত মিলছে না — তবুও apply করতে পারো, কিন্তু chance কম।';
  if (score >= 80) return 'তুমি এই job-এর জন্য strong candidate!';
  if (score >= 60) return 'ভালো chance — missing skill গুলো profile-এ add করো।';
  return 'Eligible, কিন্তু skill মিলছে কম।';
}

interface EligibilityCardProps {
  /** null when logged out / no profile yet. */
  match: MatchResult | null;
  role: Role | null;
  loginHref: string;
}

/** Dark "Eligibility Check" card on Job Details (design 03). */
export function EligibilityCard({ match, role, loginHref }: EligibilityCardProps) {
  if (role === 'employer' || role === 'admin') return null;

  const header = (
    <div className="mb-4">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <ShieldCheck className="h-5 w-5" aria-hidden /> Eligibility Check
      </h2>
      <p className="mt-1 text-sm text-white/60">Based on your Jobpi profile</p>
    </div>
  );

  if (!match) {
    return (
      <Card tone="dark">
        {header}
        <p className="text-sm text-white/80">
          {role === 'student'
            ? 'Profile setup করলে এই job-এ তুমি eligible কিনা আর match % দেখাবে।'
            : 'Login করলে এই job-এ তুমি eligible কিনা আর match % দেখাবে।'}
        </p>
        <Button href={role === 'student' ? '/onboarding' : loginHref} variant="lime" fullWidth className="mt-5">
          {role === 'student' ? 'Setup Profile' : 'Login to check'}
        </Button>
      </Card>
    );
  }

  // Skills are shown one by one (missing ones get "Add to profile"); experience is informational.
  const rows = match.checks.filter((c) => c.key !== 'skills');
  const missing = match.missingSkills.slice(0, 3);

  return (
    <Card tone="dark">
      {header}
      <ul className="divide-y divide-white/10 text-sm">
        {rows.map((c) => (
          <li key={c.key} className="flex items-center justify-between gap-3 py-[10px] leading-5">
            <span className="text-white/90">{rowText(c)}</span>
            {c.ok ? (
              <span className="flex shrink-0 items-center gap-1 font-semibold text-lime">
                <Check className="h-4 w-4" aria-hidden /> Match
              </span>
            ) : (
              <span className={cn('flex shrink-0 items-center gap-1 font-semibold', c.key === 'experience' ? 'text-amber-300' : 'text-red-300')}>
                <X className="h-4 w-4" aria-hidden /> {c.key === 'experience' ? 'Kom' : 'No match'}
              </span>
            )}
          </li>
        ))}
        {missing.map((s) => (
          <li key={s} className="flex items-center justify-between gap-3 py-[10px] leading-5">
            <span className="text-white/90">{s} skill</span>
            <Link href="/profile/edit#skills" className="shrink-0 font-semibold text-amber-300 hover:underline">
              Add to profile
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center gap-4 rounded-[14px] bg-lime/[0.12] px-3.5 py-3">
        <span className="text-[32px] font-extrabold leading-9 tracking-[-0.03em] text-lime">{match.score}%</span>
        <span className="text-sm text-white/85">{verdict(match.score, match.eligible)}</span>
      </div>
    </Card>
  );
}
