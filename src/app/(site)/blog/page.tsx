import type { Metadata } from 'next';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { AuthorBadge, BLOG_CATEGORIES, BlogCard, BlogCover, categoryOf, isBlogCategory } from '@/components/blog/shared';
import { NewsletterCard } from '@/components/blog/NewsletterCard';
import { Container } from '@/components/site/Container';
import { PageHero } from '@/components/site/PageHero';
import { AdSlot, EmptyState, Pagination } from '@/components/ui';
import { cn } from '@/lib/cn';
import { getActiveAd, listBlogPosts } from '@/lib/db';
import { pageAds } from '@/lib/ads';
import { formatDhakaDate } from '@/lib/format';
import type { BlogCategory } from '@/lib/types';

type Props = { searchParams: Promise<{ category?: string; q?: string; page?: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const searchParams = await props.searchParams;
  const cat = isBlogCategory(searchParams.category) ? categoryOf(searchParams.category) : null;
  return {
    title: cat ? `${cat.label} — Career Blog` : 'Career Blog',
    description: 'Exam prep, CV tips, salary guide আর industrial attachment — diploma engineer-দের জন্য দরকারি সব লেখা।',
    alternates: { canonical: cat ? `/blog?category=${cat.key}` : '/blog' },
  };
}

function href(params: { category?: BlogCategory | ''; q?: string; page?: number }) {
  const qs = new URLSearchParams();
  if (params.category) qs.set('category', params.category);
  if (params.q) qs.set('q', params.q);
  if (params.page && params.page > 1) qs.set('page', String(params.page));
  const s = qs.toString();
  return s ? `/blog?${s}` : '/blog';
}

/** Career Blog (README 3.7, design 09): featured post, category chips, grid, sidebar. */
export default async function BlogPage(props: Props) {
  const searchParams = await props.searchParams;
  const category = isBlogCategory(searchParams.category) ? searchParams.category : '';
  const q = (searchParams.q ?? '').trim().slice(0, 80);
  const page = Math.max(Number.parseInt(searchParams.page ?? '1', 10) || 1, 1);

  const [data, adB01, adB02] = await Promise.all([
    listBlogPosts({ category: category || undefined, q: q || undefined, page }),
    getActiveAd('B-01'),
    getActiveAd('B-02'),
  ]);
  const [adB01View, adB02View] = pageAds(adB01, adB02);
  const { featured, posts, pagination, popular } = data;

  return (
    <div className="flex-1 bg-page">
      <PageHero
        title="Career Blog"
        subtitle="Exam prep, CV tips, salary guide আর industrial attachment — diploma engineer-দের জন্য দরকারি সব লেখা।"
        breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Blog' }]}
      />
      <Container className={cn('pb-24', featured ? 'relative -mt-[30px]' : 'pt-8')}>
        {featured && (
          <article className="group relative grid gap-6 rounded-2xl border border-line bg-white p-4 shadow-card md:grid-cols-[1.3fr_1fr] md:items-center md:gap-[30px] md:p-[30px]">
            <BlogCover post={featured} size="lg" className="aspect-[2/1] md:aspect-auto md:h-[330px]" />
            <div>
              <span className="rounded-lg bg-lime px-[9px] py-1 text-xs font-bold text-forest">Featured</span>
              <h2 className="mt-3.5 text-2xl font-extrabold leading-[1.25] tracking-[-0.02em] text-forest md:text-[32px]">
                <Link href={`/blog/${featured.slug}`} className="after:absolute after:inset-0 group-hover:text-brand-700">
                  {featured.title}
                </Link>
              </h2>
              <p className="mt-3.5 text-base leading-[26px] text-ink-muted">{featured.excerpt}</p>
              <div className="mt-5">
                <AuthorBadge name={featured.author} sub={`${formatDhakaDate(featured.publishedAt)} · ${featured.readMinutes} min read`} />
              </div>
            </div>
          </article>
        )}

        <nav aria-label="Blog categories" className={cn('flex flex-wrap gap-2', featured && 'mt-10')}>
          {[{ key: '' as const, label: 'All' }, ...BLOG_CATEGORIES].map((c) => {
            const active = c.key === category;
            return (
              <Link
                key={c.key || 'all'}
                href={href({ category: c.key, q })}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex h-[38px] items-center rounded-full border px-[17px] text-sm font-semibold transition-colors',
                  active ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink-soft hover:border-brand-300',
                )}
              >
                {c.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-[26px] grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div>
            {q && (
              <p className="mb-5 text-ink-muted">
                “{q}” — {pagination.total}টি লেখা পাওয়া গেছে ·{' '}
                <Link href={href({ category })} className="font-semibold text-brand-700 hover:underline">
                  Clear search
                </Link>
              </p>
            )}
            {posts.length ? (
              <div className="grid gap-[22px] sm:grid-cols-2">
                {posts.map((p) => (
                  <BlogCard key={p.id} post={p} />
                ))}
              </div>
            ) : (
              !featured && <EmptyState title="কোনো লেখা পাওয়া যায়নি" description="অন্য category বা search দিয়ে দেখো।" />
            )}
            <AdSlot slotId="B-02" sizeLabel="728×90" layout="banner" ad={adB02View} className="mt-6" />
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              hrefFor={(p) => href({ category, q, page: p })}
              className="mt-8"
            />
          </div>

          <aside className="flex flex-col gap-5">
            <form action="/blog" role="search" className="rounded-2xl border border-line bg-white p-5 shadow-card">
              {category && <input type="hidden" name="category" value={category} />}
              <label htmlFor="blog-q" className="sr-only">
                Search articles
              </label>
              <div className="flex h-12 items-center gap-2 rounded-xl border border-line px-4 focus-within:border-brand-400">
                <Search className="h-4 w-4 text-ink-subtle" aria-hidden />
                <input
                  id="blog-q"
                  name="q"
                  defaultValue={q}
                  maxLength={80}
                  placeholder="Search articles..."
                  className="h-full flex-1 bg-transparent text-ink placeholder:text-ink-subtle focus:outline-none"
                />
              </div>
            </form>

            {popular.length > 0 && (
              <section aria-labelledby="popular" className="rounded-2xl border border-line bg-white p-6 shadow-card">
                <h2 id="popular" className="text-[17px] font-bold text-forest">
                  Popular Posts
                </h2>
                <ol className="mt-3 divide-y divide-line">
                  {popular.map((p, i) => (
                    <li key={p.slug} className="flex gap-3 py-3.5 first:pt-0 last:pb-0">
                      <span aria-hidden className="text-2xl font-extrabold leading-7 text-transparent [-webkit-text-stroke:1px_theme(colors.brand.600)]">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <Link href={`/blog/${p.slug}`} className="text-[15px] font-semibold leading-[22px] text-forest hover:text-brand-700">
                          {p.title}
                        </Link>
                        <p className="mt-1 text-xs text-ink-muted">{formatDhakaDate(p.publishedAt)}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <AdSlot slotId="B-01" sizeLabel="300×600" layout="tall" ad={adB01View} house />
            <NewsletterCard />
          </aside>
        </div>
      </Container>
    </div>
  );
}
