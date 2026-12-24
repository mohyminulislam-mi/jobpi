import { cn } from '@/lib/cn';

const clamp = (n: number) => Math.max(0, Math.min(100, n));

interface ProgressBarProps {
  value: number; // 0–100
  tone?: 'brand' | 'lime' | 'gradient' | 'danger' | 'warning' | 'teal' | 'amber' | 'slate';
  size?: 'sm' | 'md';
  /** Track colour; use "dark" on forest cards. */
  track?: 'light' | 'dark';
  className?: string;
  label?: string;
}

const fills = {
  brand: 'bg-brand-600',
  lime: 'bg-lime',
  gradient: 'bg-gradient-to-r from-brand-600 to-lime',
  danger: 'bg-danger',
  warning: 'bg-amber-600',
  teal: 'bg-teal-600',
  amber: 'bg-amber-500',
  slate: 'bg-slate-400',
};

export function ProgressBar({ value, tone = 'brand', size = 'sm', track = 'light', className, label }: ProgressBarProps) {
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamp(value))}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn('w-full overflow-hidden rounded-full', size === 'sm' ? 'h-1.5' : 'h-2.5', track === 'dark' ? 'bg-white/15' : 'bg-line', className)}
    >
      <div className={cn('h-full rounded-full transition-[width]', fills[tone])} style={{ width: `${clamp(value)}%` }} />
    </div>
  );
}

/** "94%" profile-match circle. */
export function MatchRing({ value, size = 38, className }: { value: number; size?: number; className?: string }) {
  const stroke = 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = clamp(value);
  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-brand-100" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          className="stroke-brand-600"
        />
      </svg>
      <span className="absolute text-[10px] font-extrabold text-brand-600">{Math.round(v)}%</span>
    </span>
  );
}
