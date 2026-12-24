import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type CardTone = 'white' | 'dark' | 'lime' | 'mint' | 'ad';

const tones: Record<CardTone, string> = {
  white: 'bg-white border border-line shadow-card text-ink',
  dark: 'bg-forest text-white',
  lime: 'bg-lime text-forest',
  mint: 'bg-brand-100 text-ink',
  ad: 'bg-ad-card border border-dashed border-ad-border text-ink',
};

const paddings = { none: '', sm: 'p-4', md: 'p-6', lg: 'p-5 sm:p-[30px]' };

interface CardProps extends ComponentPropsWithoutRef<'div'> {
  tone?: CardTone;
  padding?: keyof typeof paddings;
}

export function Card({ tone = 'white', padding = 'md', className, ...rest }: CardProps) {
  return <div className={cn('rounded-2xl', tones[tone], paddings[padding], className)} {...rest} />;
}

/** Card title row: heading on the left, optional action (link/button/icon) on the right. */
export function CardHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-4 flex items-start justify-between gap-4', className)}>
      <div>
        <h3 className="text-lg font-bold leading-tight">{title}</h3>
        {subtitle && <p className="mt-1 text-sm opacity-70">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** "JOBS BY TECHNOLOGY" eyebrow + big section title, used on public pages. */
export function SectionHeading({
  eyebrow,
  title,
  action,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-8 flex flex-wrap items-end justify-between gap-4', className)}>
      <div>
        {eyebrow && (
          <p className="mb-2 text-[13px] font-bold uppercase tracking-[0.1em] text-brand-600">{eyebrow}</p>
        )}
        <h2 className="text-3xl font-extrabold leading-[1.2] tracking-[-0.03em] text-ink md:text-[40px]">{title}</h2>
      </div>
      {action}
    </div>
  );
}
