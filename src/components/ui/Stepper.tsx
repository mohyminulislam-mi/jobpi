import type { ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/cn';

export type StepStatus = 'done' | 'current' | 'upcoming' | 'failed';

export interface Step {
  label: ReactNode;
  description?: ReactNode;
  status: StepStatus;
}

function Dot({ index, status, small, lime }: { index: number; status: StepStatus; small?: boolean; /** Lime number on the current step (Setup Profile). */ lime?: boolean }) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-bold',
        small ? 'h-7 w-7 text-xs' : 'h-9 w-9 text-sm',
        status === 'done' && 'bg-brand-600 text-white',
        status === 'current' && (lime ? 'bg-forest text-lime' : 'bg-forest text-white'),
        status === 'upcoming' && (small ? 'bg-[#D3E0DA] text-white' : 'border border-line bg-white text-ink-muted'),
        status === 'failed' && 'bg-danger text-white',
      )}
      aria-hidden
    >
      {status === 'done' ? (
        <Check className={small ? 'h-3.5 w-3.5' : 'h-4 w-4'} strokeWidth={3} />
      ) : status === 'failed' ? (
        <X className="h-3.5 w-3.5" strokeWidth={3} />
      ) : (
        index + 1
      )}
    </span>
  );
}

const statusText: Record<StepStatus, string> = {
  done: 'completed',
  current: 'current step',
  upcoming: 'not started',
  failed: 'failed',
};

/**
 * - `inline`: dot + label side by side, line between (Job Apply, Post a Job).
 * - `tracker`: small dots, labels underneath (My Applications 5-stage tracker).
 */
export function Stepper({ steps, variant = 'inline', className }: { steps: Step[]; variant?: 'inline' | 'tracker'; className?: string }) {
  const tracker = variant === 'tracker';
  return (
    <ol className={cn('flex w-full items-start', className)}>
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        // The line is green only up to the furthest step reached.
        const lineDone = s.status === 'done' && !last && steps[i + 1].status !== 'upcoming';
        return (
          <li key={i} className={cn('flex items-center', !last && 'flex-1')} aria-current={s.status === 'current' ? 'step' : undefined}>
            <div className={cn('flex items-center gap-3', tracker && 'w-20 flex-col gap-1.5 text-center')}>
              <Dot index={i} status={s.status} small={tracker} />
              <span
                className={cn(
                  'text-sm font-semibold',
                  tracker && 'text-xs',
                  s.status === 'upcoming' ? 'text-ink-muted' : s.status === 'failed' ? 'text-danger' : tracker ? 'text-brand-600' : 'text-ink',
                  !tracker && 'hidden sm:inline',
                )}
              >
                {s.label}
                <span className="sr-only"> ({statusText[s.status]})</span>
              </span>
            </div>
            {!last && (
              <span
                className={cn('mx-3 flex-1 rounded-full', tracker ? 'mt-3 h-[3px] self-start' : 'h-0.5', lineDone ? 'bg-brand-600' : tracker ? 'bg-[#D3E0DA]' : 'bg-line')}
                aria-hidden
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Setup Profile: vertical list with title + description and connecting line.
 * With `onStepClick` each step's text is a button (jump to that step).
 */
export function VerticalStepper({
  steps,
  className,
  onStepClick,
}: {
  steps: Step[];
  className?: string;
  onStepClick?: (index: number) => void;
}) {
  return (
    <ol className={cn('flex flex-col', className)}>
      {steps.map((s, i) => {
        const last = i === steps.length - 1;
        const text = (
          <>
            <p className="text-[15px] font-semibold leading-5 text-ink">
              {s.label}
              <span className="sr-only"> ({statusText[s.status]})</span>
            </p>
            {s.description && <p className="text-[13px] leading-[18px] text-ink-muted">{s.description}</p>}
          </>
        );
        return (
          <li key={i} className="flex gap-3.5" aria-current={s.status === 'current' ? 'step' : undefined}>
            <div className="flex flex-col items-center">
              <Dot index={i} status={s.status} lime />
              {!last && <span className={cn('my-0.5 w-0.5 flex-1', s.status === 'done' ? 'bg-brand-600' : 'bg-line')} aria-hidden />}
            </div>
            {onStepClick ? (
              <button
                type="button"
                onClick={() => onStepClick(i)}
                className={cn(
                  '-mx-2 h-fit cursor-pointer rounded-lg px-2 text-left hover:bg-page focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400',
                  !last && 'mb-[22px]',
                )}
              >
                {text}
              </button>
            ) : (
              <div className={cn(!last && 'pb-[22px]')}>{text}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
