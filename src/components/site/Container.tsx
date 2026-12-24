import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

/** Page width used across the site (design: 1280px content inside 1440px, side padding on mobile). */
export function Container({ className, ...rest }: ComponentPropsWithoutRef<'div'>) {
  return <div className={cn('mx-auto w-full max-w-[1344px] px-4 sm:px-6 lg:px-8', className)} {...rest} />;
}
