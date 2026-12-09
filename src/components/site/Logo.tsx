import Link from 'next/link';
import { cn } from '@/lib/cn';

interface LogoProps {
  /** "light" on white backgrounds, "dark" on forest (footer, login, admin). */
  tone?: 'light' | 'dark';
  /** Small text after "jobpi": ".com.bd" on the site, "admin" in the admin panel. */
  suffix?: string;
  href?: string;
  className?: string;
}

export function Logo({ tone = 'light', suffix = '.com.bd', href = '/', className }: LogoProps) {
  return (
    <Link href={href} className={cn('inline-flex items-center gap-2.5', className)} aria-label="jobpi.com.bd home">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 shadow-card">
        <span className="font-serif text-2xl font-bold leading-none text-lime" aria-hidden>
          π
        </span>
      </span>
      <span className={cn('text-2xl font-extrabold tracking-tight', tone === 'dark' ? 'text-white' : 'text-forest')}>
        jobpi
        <span className={cn('ml-0.5 text-sm font-semibold', tone === 'dark' ? 'text-lime' : 'text-brand-600')}>{suffix}</span>
      </span>
    </Link>
  );
}
