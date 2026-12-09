import type { ReactNode } from 'react';
import { Breadcrumb, type Crumb } from '@/components/ui';
import { cn } from '@/lib/cn';
import { Container } from './Container';

interface PageHeroProps {
  title: ReactNode;
  subtitle?: ReactNode;
  breadcrumb?: Crumb[];
  /** Pricing hero is centred; the rest are left-aligned. */
  align?: 'left' | 'center';
  /**
   * Extra bottom space so the next block can pull up over the hero with a negative margin
   * (Blog featured post, Contact form, Pricing cards).
   */
  overlap?: boolean;
  /** Search bar, toggle, etc. under the subtitle. */
  children?: ReactNode;
  className?: string;
}

/** Dark green banner with a faded π: Internship, Govt Circular, Blog, Contact, Pricing. */
export function PageHero({ title, subtitle, breadcrumb, align = 'left', overlap, children, className }: PageHeroProps) {
  const center = align === 'center';
  return (
    <section className={cn('relative overflow-hidden bg-hero-forest text-white', className)}>
      <span
        aria-hidden
        className="pointer-events-none absolute -bottom-10 right-[6%] select-none font-serif text-[220px] font-bold leading-none text-white/[0.05] md:text-[300px]"
      >
        π
      </span>
      <Container className={cn('relative pt-14', overlap ? 'pb-28' : 'pb-16', center && 'text-center')}>
        {breadcrumb && <Breadcrumb tone="dark" items={breadcrumb} className={cn('mb-4', center && 'flex justify-center')} />}
        <h1 className="text-4xl font-extrabold tracking-tight md:text-6xl">{title}</h1>
        {subtitle && <p className={cn('mt-5 max-w-2xl text-lg text-white/70', center && 'mx-auto')}>{subtitle}</p>}
        {children && <div className={cn('mt-8', center && 'flex justify-center')}>{children}</div>}
      </Container>
    </section>
  );
}
