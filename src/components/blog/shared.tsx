import Image from 'next/image';
import Link from 'next/link';
import { Banknote, Briefcase, FileText, GraduationCap, Landmark, Mic, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatDhakaDate } from '@/lib/format';
import type { BlogCategory, BlogPost } from '@/lib/types';

/** Blog categories: chip label, cover gradient + icon (design 09), chip text colour. */
export const BLOG_CATEGORIES: { key: BlogCategory; label: string; icon: LucideIcon; cover: string; chip: string }[] = [
  { key: 'exam-prep', label: 'Exam Prep', icon: FileText, cover: 'from-[#1667A8] to-[#4A94C4]', chip: 'text-[#1667A8]' },
  { key: 'career', label: 'Career', icon: Briefcase, cover: 'from-[#13A374] to-[#45C08F]', chip: 'text-brand-700' },
  { key: 'internship', label: 'Internship', icon: GraduationCap, cover: 'from-[#8B5CF6] to-[#A78BFA]', chip: 'text-[#7C3AED]' },
  { key: 'salary', label: 'Salary', icon: Banknote, cover: 'from-[#F39C12] to-[#F6B84B]', chip: 'text-[#D97706]' },
  { key: 'interview', label: 'Interview', icon: Mic, cover: 'from-[#169B8E] to-[#4DB3A8]', chip: 'text-[#0F766E]' },
  { key: 'govt-job', label: 'Govt Job', icon: Landmark, cover: 'from-[#0E4A37] to-[#2F7A5E]', chip: 'text-forest' },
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
          <span
            aria-hidden
            className={cn(
              'pointer-events-none absolute -bottom-6 right-2 select-none font-serif font-bold leading-none text-white/10',
              size === 'lg' ? 'text-[220px]' : 'text-[120px]',
            )}
          >
            π
          </span>
          <Icon
            aria-hidden
            strokeWidth={1.6}
            className={cn('absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-white', size === 'lg' ? 'h-24 w-24' : 'h-14 w-14')}
          />
        </>
      )}
      <span className={cn('absolute left-4 top-4 rounded-md bg-white px-2.5 py-1 text-xs font-bold', cat.chip)}>{cat.label}</span>
    </div>
  );
}

/** Grid card (design 09) and Related Articles card (design 10, `compact` — no meta line). */
export function BlogCard({ post, compact }: { post: BlogPost; compact?: boolean }) {
  return (
    <article className="group relative flex flex-col rounded-3xl border border-line bg-white p-3 shadow-card transition-colors hover:border-brand-300">
      <BlogCover post={post} className={compact ? 'aspect-[2.3/1]' : 'aspect-[2/1]'} />
      <div className="flex flex-1 flex-col px-2 pb-2 pt-4">
        <h3 className={cn('font-bold leading-snug text-forest group-hover:text-brand-700', compact ? 'text-base' : 'text-lg')}>
          <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
            {post.title}
          </Link>
        </h3>
        {!compact && (
          <p className="mt-auto pt-3 text-sm text-ink-muted">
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
      <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
        {initials}
      </span>
      <div>
        <p className="font-bold text-forest">{name}</p>
        <p className="text-sm text-ink-muted">{sub}</p>
      </div>
    </div>
  );
}
