import { cn } from '@/lib/cn';

/**
 * The jobpi π. Drawn as a shape because a "π" character looks different on every
 * platform (Windows serif fonts have a curly one). Size it with h-*, colour it with text-*.
 */
export function PiMark({ bold, className }: { /** Heavier strokes, for the small logo sizes. */ bold?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 290 286" aria-hidden focusable="false" className={cn('inline-block w-auto shrink-0 overflow-visible', className)}>
      <path
        d="M6 0H290V26H235V221C235 243 246 254 263 254C271 254 279 252 285 249V268C274 279 257 286 240 286C205 286 185 264 185 226V26H100L77 280H21V266C41 248 50 226 54 186L72 26H42C35 26 31 28 29 34L17 63H0Z"
        fill="currentColor"
        stroke="currentColor"
        strokeWidth={bold ? 16 : 0}
        strokeLinejoin="round"
      />
    </svg>
  );
}
