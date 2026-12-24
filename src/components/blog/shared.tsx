import Image from 'next/image';
import Link from 'next/link';
import { Banknote, Briefcase, FileText, GraduationCap, Landmark, Mic, type LucideIcon } from 'lucide-react';
import { PiMark } from '@/components/site/PiMark';
import { cn } from '@/lib/cn';
import { formatDhakaDate } from '@/lib/format';
import type { BlogCategory, BlogPost } from '@/lib/types';

/** Blog categories: chip label, cover gradient + icon (design 09), chip text colour, chip tint (article page). */
export const BLOG_CATEGORIES: { key: BlogCategory; label: string; icon: LucideIcon; cover: string; chip: string; tint: string }[] = [
  { key: 'exam-prep', label: 'Exam Prep', icon: FileText, cover: 'from-[#0369A1] to-[#62A1C5]', chip: 'text-sky-700', tint: 'bg-sky-100' },
  { key: 'career', label: 'Career', icon: Briefcase, cover: 'from-[#00A86B] to-[#5EC8A1]', chip: 'text-brand-700', tint: 'bg-brand-100' },
  { key: 'internship', label: 'Internship', icon: GraduationCap, cover: 'from-[#8B5CF6] to-[#B698F9]', chip: 'text-[#7C3AED]', tint: 'bg-violet-100' },
  { key: 'salary', label: 'Salary', icon: Banknote, cover: 'from-[#F59E0B] to-[#F8BE5C]', chip: 'text-[#B45309]', tint: 'bg-amber-100' },
  { key: 'interview', label: 'Interview', icon: Mic, cover: 'from-[#0D9488] to-[#5AB8AF]', chip: 'text-[#0F766E]', tint: 'bg-teal-100' },
  { key: 'govt-job', label: 'Govt Job', icon: Landmark, cover: 'from-[#0B4A37] to-[#2F7A5E]', chip: 'text-forest', tint: 'bg-brand-100' },
];

export const categoryOf = (key: BlogCategory) => BLOG_CATEGORIES.find((c) => c.key === key) ?? BLOG_CATEGORIES[1];
export const isBlogCategory = (v: unknown): v is BlogCategory => BLOG_CATEGORIES.some((c) => c.key === v);

/** Cover: the uploaded image, or the category gradient with its icon and a faded π. */
export function BlogCover({ post, size = 'md', className }: { post: BlogPost; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const cat = categoryOf(post.category);
  const Icon = cat.icon;
  return (
    <div className={cn('relative overflow-hidden rounded-2xl bg-gradient-to-br', cat.cover, className)}>
      {post.cover ? (
        <Image src={post.cover} alt={post.coverAlt} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      ) : (
        <>
          <PiMark
            className={cn(
              'pointer-events-none absolute text-white/[0.13]',
              size === 'lg' ? '-bottom-[2%] -right-[2%] h-[58%]' : '-bottom-[14%] -right-[5%] h-[60%]',
            )}
          />
          <Icon
            aria-hidden
            strokeWidth={1.6}
            className={cn('absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white', size === 'lg' ? 'h-[84px] w-[84px] md:h-24 md:w-24' : 'h-14 w-14')}
          />
        </>
      )}
      <span className={cn('absolute left-3.5 top-3.5 rounded-lg bg-white px-[9px] py-1 text-xs font-bold', cat.chip)}>{cat.label}</span>
    </div>
  );
}

/** Grid card (design 09) and Related Articles card (design 10, `compact` — no meta line). */
export function BlogCard({ post, compact }: { post: BlogPost; compact?: boolean }) {
  return (
    <article className="group relative flex flex-col rounded-2xl border border-line bg-white p-3 shadow-card transition-colors hover:border-brand-300">
      <BlogCover post={post} className={compact ? 'aspect-[2.3/1]' : 'aspect-[2/1]'} />
      <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
        <h3 className={cn('font-bold leading-snug text-forest group-hover:text-brand-700', compact ? 'text-base' : 'text-[17px]')}>
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        {!compact && (
          <p className="mt-auto pt-2.5 text-[13px] text-ink-muted">
            <time dateTime={post.publishedAt}>{formatDhakaDate(post.publishedAt)}</time> · {post.readMinutes} min read
          </p>
        )}
      </div>
    </article>
  );
}

/** Author initials avatar ("PI" for Polytechnic Info Desk). */
export function AuthorBadge({ name, sub }: { name: string; sub: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
        {initials}
      </span>
      <div>
        <p className="text-[15px] font-bold leading-5 text-forest">{name}</p>
        <p className="text-[13px] leading-[18px] text-ink-muted">{sub}</p>
      </div>
    </div>
  );
}
