import type { ReactNode } from 'react';
import { Breadcrumb, type Crumb } from '@/components/ui';
import { cn } from '@/lib/cn';
import { Container } from './Container';
import { PiMark } from './PiMark';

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
      <Container className={cn('relative pt-14 md:pt-[54px]', overlap ? 'pb-[102px]' : 'pb-14 md:pb-[58px]', center && 'text-center')}>
        <PiMark className="pointer-events-none absolute right-6 top-[81px] h-32 text-lime/[0.08] md:right-[76px] md:h-[178px]" />
        {breadcrumb && <Breadcrumb tone="dark" items={breadcrumb} className={cn('relative mb-2.5', center && 'flex justify-center')} />}
        <h1 className="relative text-4xl font-extrabold leading-[1.15] tracking-[-0.03em] md:text-[50px]">{title}</h1>
        {subtitle && <p className={cn('relative mt-2.5 max-w-[640px] text-base text-white/65 md:text-[17px] md:leading-[26px]', center && 'mx-auto')}>{subtitle}</p>}
        {children && <div className={cn('relative mt-6', center && 'flex justify-center')}>{children}</div>}
      </Container>
    </section>
  );
}
