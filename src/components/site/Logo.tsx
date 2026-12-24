import Link from 'next/link';
import { cn } from '@/lib/cn';
import { PiMark } from './PiMark';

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
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 shadow-[inset_0_-3px_0_rgba(0,0,0,0.12)]">
        <PiMark bold className="h-[13px] text-lime" />
      </span>
      <span className={cn('text-[26px] font-extrabold leading-none tracking-[-0.04em]', tone === 'dark' ? 'text-white' : 'text-forest')}>
        jobpi
        <span className={cn('ml-0.5 text-[13px] font-semibold tracking-normal', tone === 'dark' ? 'text-lime' : 'text-brand-600')}>{suffix}</span>
      </span>
    </Link>
  );
}
