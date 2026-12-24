import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

const iconTones = {
  brand: 'bg-brand-50 text-brand-600',
  violet: 'bg-violet-50 text-violet-600',
  sky: 'bg-sky-50 text-sky-600',
  amber: 'bg-amber-50 text-amber-600',
  red: 'bg-danger-soft text-danger',
};

interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  /** Lime background (e.g. "Interviews"). */
  highlight?: boolean;
  /** Colours the number green (e.g. "Shortlisted"). */
  accent?: boolean;
  /** Admin KPI style: icon top-left, "vs last month" top-right, change next to value. */
  icon?: LucideIcon;
  iconTone?: keyof typeof iconTones;
  change?: number; // percent or absolute; sign decides arrow
  changeSuffix?: string;
  /** For metrics where going up is bad (reports, unpaid). */
  invertChange?: boolean;
  /** Without an icon: larger text (Employer Dashboard). */
  size?: 'md' | 'lg';
  className?: string;
}

export function StatCard({ label, value, highlight, accent, icon: Icon, iconTone = 'brand', change, changeSuffix = '%', invertChange, size = 'md', className }: StatCardProps) {
  const up = (change ?? 0) >= 0;
  const good = invertChange ? !up : up;
  const lg = size === 'lg';
  return (
    <div className={cn('rounded-2xl', Icon ? 'p-6' : lg ? 'px-5 py-[21px]' : 'px-5 py-[17px]', highlight ? 'bg-lime text-forest' : 'border border-line bg-white shadow-card', className)}>
      {Icon && (
        <div className="mb-5 flex items-start justify-between">
          <span className={cn('flex h-12 w-12 items-center justify-center rounded-xl', iconTones[iconTone])}>
            <Icon className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-xs text-ink-muted">vs last month</span>
        </div>
      )}
      {!Icon && <p className={cn(lg ? 'text-base leading-6' : 'text-sm', highlight ? 'text-forest' : 'text-ink-muted')}>{label}</p>}
      <div className={cn('flex items-baseline gap-2', Icon && 'mt-1')}>
        <span className={cn('font-bold tracking-[-0.02em]', Icon ? 'text-4xl' : lg ? 'text-[31px] leading-9' : 'text-[28px] leading-8', accent ? 'text-brand-600' : highlight ? 'text-forest' : 'text-ink')}>{value}</span>
        {change !== undefined && (
          <span className={cn('inline-flex items-center gap-0.5 text-sm font-bold [&>span]:text-xs', good ? 'text-brand-600' : 'text-danger')}>
            <span aria-hidden>{up ? '▲' : '▼'}</span>
            {Math.abs(change)}
            {changeSuffix}
          </span>
        )}
      </div>
      {Icon && <p className="mt-1 text-sm text-ink-muted">{label}</p>}
    </div>
  );
}
