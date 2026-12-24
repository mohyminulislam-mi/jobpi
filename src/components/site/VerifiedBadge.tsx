import { BadgeCheck } from 'lucide-react';

/** "Verified" that explains itself when opened. No JavaScript: a native <details>. */
export function VerifiedBadge({ label = 'Verified employer' }: { label?: string }) {
  return (
    <details className="group relative inline-block">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-md bg-brand-50 px-2.5 py-1 text-sm font-semibold text-brand-700 [&::-webkit-details-marker]:hidden">
        <BadgeCheck className="h-4 w-4" aria-hidden /> {label}
      </summary>
      <p className="absolute left-0 z-20 mt-2 w-72 max-w-[80vw] rounded-xl border border-line bg-white p-4 text-sm font-normal text-ink shadow-soft-lg">
        আমাদের admin এই company-র তথ্য দেখে অনুমোদন করেছে। এটা চাকরির guarantee নয় — কেউ টাকা চাইলে report করো।
      </p>
    </details>
  );
}
