import Link from 'next/link';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'dark' | 'lime' | 'mint' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const base =
  'inline-flex cursor-pointer items-center justify-center gap-2 font-semibold whitespace-nowrap transition-colors select-none ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 ' +
  'disabled:opacity-50 disabled:pointer-events-none';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700',
  dark: 'bg-forest text-white hover:bg-forest-700',
  lime: 'bg-lime text-forest hover:bg-lime-dark',
  mint: 'bg-brand-100 text-brand-700 hover:bg-brand-200',
  outline: 'bg-white text-ink border border-line hover:bg-page',
  ghost: 'text-ink hover:bg-brand-50',
  danger: 'bg-danger text-white hover:opacity-90',
};

const sizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-sm rounded-[10px]',
  md: 'h-11 px-5 text-[15px] rounded-xl',
  lg: 'h-[52px] px-7 text-[15px] rounded-[14px]',
  icon: 'h-11 w-11 rounded-xl',
};

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: LucideIcon;
  iconRight?: LucideIcon;
  fullWidth?: boolean;
  className?: string;
  children?: ReactNode;
}

type ButtonAsButton = CommonProps & Omit<ComponentPropsWithoutRef<'button'>, keyof CommonProps> & { href?: undefined };
type ButtonAsLink = CommonProps & Omit<ComponentPropsWithoutRef<typeof Link>, keyof CommonProps> & { href: string };

export type ButtonProps = ButtonAsButton | ButtonAsLink;

/** Pass `href` to render a Next.js Link styled as a button. */
export function Button(props: ButtonProps) {
  const {
    variant = 'primary',
    size = 'md',
    icon: Icon,
    iconRight: IconRight,
    fullWidth,
    className,
    children,
    ...rest
  } = props;

  const classes = cn(base, variants[variant], sizes[size], fullWidth && 'w-full', className);
  const iconSize = size === 'lg' ? 'h-[18px] w-[18px]' : 'h-4 w-4';
  const content = (
    <>
      {Icon && <Icon className={cn(iconSize, 'shrink-0')} aria-hidden />}
      {children}
      {IconRight && <IconRight className={cn(iconSize, 'shrink-0')} aria-hidden />}
    </>
  );

  if (rest.href !== undefined) {
    return (
      <Link {...(rest as Omit<ButtonAsLink, keyof CommonProps>)} className={classes}>
        {content}
      </Link>
    );
  }

  const { type = 'button', ...buttonRest } = rest as Omit<ButtonAsButton, keyof CommonProps>;
  return (
    <button type={type} {...buttonRest} className={classes}>
      {content}
    </button>
  );
}
