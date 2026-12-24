import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { ReportButton } from './ReportButton';

/** "Never pay for a job" + Report, on every job page. */
export function SafetyNote({ targetType, targetId, loggedIn }: { targetType: 'job' | 'company' | 'internship' | 'circular'; targetId: string; loggedIn: boolean }) {
  return (
    <section aria-label="Safety" className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <p className="flex items-start gap-2 font-bold text-amber-900">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> চাকরির জন্য কাউকে টাকা দেবেন না
      </p>
      <p className="mt-2 text-sm text-amber-900/80">
        জামানত, training fee বা interview-এর নামে টাকা চাইলে আমাদের জানান।{' '}
        <Link href="/safety" className="font-semibold underline">
          নিরাপদ থাকার নিয়ম
        </Link>
      </p>
      <ReportButton targetType={targetType} targetId={targetId} loggedIn={loggedIn} className="mt-3 text-amber-900" />
    </section>
  );
}
