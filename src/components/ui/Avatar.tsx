import Image from 'next/image';
import { cn } from '@/lib/cn';

export const avatarColors = {
  green: 'bg-brand-600',
  teal: 'bg-teal-600',
  orange: 'bg-amber-500',
  purple: 'bg-violet-500',
  indigo: 'bg-indigo-500',
  blue: 'bg-sky-500',
  navy: 'bg-sky-800',
  pink: 'bg-pink-500',
  red: 'bg-red-500',
  brown: 'bg-orange-700',
  slate: 'bg-slate-400',
} as const;

export type AvatarColor = keyof typeof avatarColors;

const palette = Object.keys(avatarColors) as AvatarColor[];

/** Same name always gets the same colour. */
function colorFor(name: string): AvatarColor {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return palette[h % (palette.length - 1)]; // never pick slate automatically
}

/** "ABC Builders Ltd." → "AB", "Rakib Hasan" → "RH". */
export function initialsOf(name: string, max = 2): string {
  const words = name.replace(/[^A-Za-z0-9\s\u0980-\u09FF]/g, '').split(/\s+/).filter(Boolean);
  return words
    .slice(0, max)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

const sizes = {
  xs: 'h-7 w-7 text-[10px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-16 w-16 text-xl',
  xl: 'h-24 w-24 text-3xl',
  '2xl': 'h-32 w-32 text-5xl',
};
const px = { xs: 28, sm: 36, md: 48, lg: 64, xl: 96, '2xl': 128 };

interface AvatarProps {
  name: string;
  /** Override auto initials, e.g. "PWD". */
  initials?: string;
  src?: string | null;
  color?: AvatarColor;
  size?: keyof typeof sizes;
  className?: string;
}

/** Company logo: rounded square. Falls back to coloured initials. */
export function CompanyAvatar({ name, initials, src, color, size = 'md', className }: AvatarProps) {
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl font-bold text-white',
        sizes[size],
        !src && avatarColors[color ?? colorFor(name)],
        className,
      )}
    >
      {src ? (
        <Image src={src} alt={name} width={px[size]} height={px[size]} className="h-full w-full object-cover" />
      ) : (
        <span aria-label={name}>{initials ?? initialsOf(name)}</span>
      )}
    </span>
  );
}

/** Person: circle, optional green online dot. */
export function UserAvatar({ name, initials, src, color, size = 'md', online, className }: AvatarProps & { online?: boolean }) {
  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <span
        className={cn(
          'inline-flex items-center justify-center overflow-hidden rounded-full font-bold text-white',
          sizes[size],
          !src && avatarColors[color ?? colorFor(name)],
        )}
      >
        {src ? (
          <Image src={src} alt={name} width={px[size]} height={px[size]} className="h-full w-full object-cover" />
        ) : (
          <span aria-label={name}>{initials ?? initialsOf(name)}</span>
        )}
      </span>
      {online && (
        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-brand-500" aria-label="Online" />
      )}
    </span>
  );
}
