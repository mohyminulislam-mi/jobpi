import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeVariant =
  | 'urgent'
  | 'fresher'
  | 'featured'
  | 'govt'
  | 'internship'
  | 'remote'
  | 'new'
  | 'success'
  | 'warning'
  | 'danger'
  | 'neutral'
  | 'dark';

const variants: Record<BadgeVariant, string> = {
  urgent: 'bg-danger-soft text-danger',
  fresher: 'bg-brand-100 text-brand-700',
  featured: 'bg-lime text-forest',
  govt: 'bg-sky-100 text-sky-700',
  internship: 'bg-violet-100 text-violet-700',
  remote: 'bg-teal-100 text-teal-700',
  new: 'bg-lime text-forest uppercase tracking-wide',
  success: 'bg-brand-100 text-brand-700',
  warning: 'bg-amber-100 text-amber-700',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-slate-100 text-ink-muted',
  dark: 'bg-forest text-lime',
};

interface BadgeProps {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  className?: string;
  children: ReactNode;
}

export function Badge({ variant = 'neutral', size = 'md', className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 font-semibold whitespace-nowrap',
        size === 'sm' ? 'rounded-md px-2 py-0.5 text-[10px]' : 'rounded-lg px-[9px] py-1 text-xs',
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Small "● Live" style status text used in tables. */
export function StatusDot({
  tone = 'success',
  children,
}: {
  tone?: 'success' | 'warning' | 'danger' | 'neutral';
  children: ReactNode;
}) {
  const tones = {
    success: 'text-brand-600 before:bg-brand-600',
    warning: 'text-amber-700 before:bg-amber-600',
    danger: 'text-danger before:bg-danger',
    neutral: 'text-ink-muted before:bg-ink-subtle',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-sm font-medium',
        'before:h-1.5 before:w-1.5 before:rounded-full before:content-[""]',
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}
