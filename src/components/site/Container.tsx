import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/cn';

/** Page width used across the site (design: ~1280px content, side padding on mobile). */
export function Container({ className, ...rest }: ComponentPropsWithoutRef<'div'>) {
  return <div className={cn('mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8', className)} {...rest} />;
}
