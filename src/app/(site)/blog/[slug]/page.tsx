import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Landmark } from 'lucide-react';
import { ArticleCta, ArticleJobs, ArticleSources } from '@/components/blog/ArticleExtras';
import { BlogActions } from '@/components/blog/BlogActions';
import { BlogComments } from '@/components/blog/BlogComments';
import { BlogToc } from '@/components/blog/BlogToc';
import { AuthorBadge, BlogCard, BlogCover, categoryOf } from '@/components/blog/shared';
import { Container } from '@/components/site/Container';
import { AdSlot, Breadcrumb } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { getActiveAd, getBlogArticle, listBlogPosts, recordBlogView } from '@/lib/db';
import { pageAds } from '@/lib/ads';
import { compactNumber, formatDate, formatDhakaDate } from '@/lib/format';
import { getSessionUser } from '@/lib/session';
import { NOINDEX, SITE_URL } from '@/lib/site';
import type { BlogArticle, BlogPost } from '@/lib/types';

type Props = { params: Promise<{ slug: string }> };

// Rendered per request, never cached: a scheduled article is public the minute its time comes.
export const dynamic = 'force-dynamic';

/** Default author: the site's own desk, not a person. */
const DESK_AUTHOR = 'Polytechnic Info Desk';
const MIN_TOC = 3;

/** The slug param arrives percent-encoded; older articles can have a Bangla one. */
function decodeSlug(slug: string): string {
  try {
    return decodeURIComponent(slug);
  } catch {
    return slug;
  }
}

const canonicalOf = (post: BlogArticle['post']) => post.canonicalUrl || `${SITE_URL}/blog/${encodeURIComponent(post.slug)}`;

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const article = await getBlogArticle(decodeSlug(params.slug), await getSessionToken());
  if (!article || 'redirectTo' in article) return { title: 'Blog not found' };
  const { post } = article;
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt || undefined;
  const canonical = canonicalOf(post);
  const image = post.ogImage || post.cover;
  const social = {
    title: post.ogTitle || title,
    description: post.ogDescription || description,
    images: image ? [{ url: image, alt: post.coverAlt }] : undefined,
  };
  return {
    title,
    description,
    alternates: { canonical },
    // NOINDEX (preview deploys) is set in the root layout and must not be undone here
    ...(post.noindex && !NOINDEX ? { robots: { index: false, follow: true } } : {}),
    // A page's openGraph replaces the layout's, so siteName and locale are repeated
    openGraph: {
      type: 'article',
      siteName: 'jobpi.com.bd',
      locale: 'bn_BD',
      url: canonical,
      ...social,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt ?? post.publishedAt,
      authors: [post.author],
      tags: post.tags,
    },
    twitter: { card: image ? 'summary_large_image' : 'summary', ...social },
  };
}

/** Splits the article before its middle <h2> so the in-article ad (B-03) sits between sections. */
function splitForAd(html: string, headings: number): [string, string] {
  if (headings < 2) return [html, ''];
  const target = Math.ceil(headings / 2);
  let seen = 0;
  const re = /<h2[\s>]/gi;
  for (let m = re.exec(html); m; m = re.exec(html)) {
    if (seen++ === target) return [html.slice(0, m.index), html.slice(m.index)];
  }
  return [html, ''];
}

const RELATED = 3;

/** Always three Related Articles (design 10): the server's picks first, then the newest other posts. */
async function fillRelated(picked: BlogPost[], currentSlug: string): Promise<BlogPost[]> {
  if (picked.length >= RELATED) return picked;
  const list = await listBlogPosts().catch(() => null);
  const others = list ? [...(list.featured ? [list.featured] : []), ...list.posts] : [];
  const seen = new Set([currentSlug, ...picked.map((p) => p.slug)]);
  return [...picked, ...others.filter((p) => !seen.has(p.slug))].slice(0, RELATED);
}

const DAY = 86_400_000;

/** Blog Details (README 3.8, design 10). */
export default async function BlogArticlePage(props: Props) {
  const params = await props.params;
  const article = await getBlogArticle(decodeSlug(params.slug), await getSessionToken());
  if (!article) notFound();
  if ('redirectTo' in article) permanentRedirect(`/blog/${article.redirectTo}`);
  const { post, toc, jobs, circular, viewer } = article;
  const cat = categoryOf(post.category);

  const [user, related, adB03, adB04] = await Promise.all([
    viewer.loggedIn ? getSessionUser() : null,
    fillRelated(article.related, post.slug),
    getActiveAd('B-03'),
    getActiveAd('B-04'),
    recordBlogView(post.slug),
  ]);
  const [adB03View, adB04View] = pageAds(adB03, adB04);
  const me = user && (user.role === 'student' || user.role === 'employer') ? { name: user.name, avatar: user.avatar ?? null } : null;
  const [before, after] = splitForAd(post.content, toc.length);
  const daysLeft = circular?.deadline ? Math.ceil((new Date(circular.deadline).getTime() - Date.now()) / DAY) : null;

  const canonical = canonicalOf(post);
  const breadcrumb = [
    { label: 'Home', href: '/' },
    { label: 'Blog', href: '/blog' },
    { label: cat.label, href: `/blog?category=${cat.key}` },
  ];
  const image = post.cover || post.ogImage;
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.seoDescription || post.excerpt || undefined,
      image: image || undefined,
      datePublished: post.publishedAt,
      dateModified: post.updatedAt ?? post.publishedAt,
      author: { '@type': post.author === DESK_AUTHOR ? 'Organization' : 'Person', name: post.author },
      publisher: { '@type': 'Organization', name: 'jobpi.com.bd', url: SITE_URL },
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
      inLanguage: 'bn-BD',
      keywords: post.tags.join(', ') || undefined,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumb.map((c, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: c.label,
        item: `${SITE_URL}${c.href}`,
      })),
    },
  ];

  return (
    <div className="flex-1 bg-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Container className="pb-20 pt-6">
        <Breadcrumb items={breadcrumb} />
        <span className={`mt-3 inline-block rounded-lg px-[9px] py-1 text-xs font-bold ${cat.tint} ${cat.chip}`}>{cat.label}</span>
        <h1 className="mt-2.5 text-[28px] font-extrabold leading-[1.25] tracking-[-0.025em] text-forest md:text-[44px]">{post.title}</h1>
        <div className="mt-3.5">
          <AuthorBadge
            name={post.author}
            sub={[
              `Published ${formatDhakaDate(post.publishedAt)}`,
              post.updatedAt && `Updated ${formatDhakaDate(post.updatedAt)}`,
              `${post.readMinutes} min read`,
              `${compactNumber(post.views)} views`,
            ]
              .filter(Boolean)
              .join(' · ')}
          />
          {post.reviewedBy && (
            <p className="mt-3 text-sm text-ink-muted">
              Reviewed by <span className="font-semibold text-ink">{post.reviewedBy}</span>
              {post.reviewerRole && `, ${post.reviewerRole}`}
            </p>
          )}
        </div>
        <BlogCover post={post} size="lg" className="mt-6 aspect-[2/1] md:aspect-auto md:h-[420px]" />

        <div className="mt-[30px] grid items-start gap-8 lg:grid-cols-[70px_minmax(0,1fr)_320px] lg:gap-9">
          <BlogActions
            postId={post.id}
            slug={post.slug}
            title={post.title}
            loggedIn={viewer.loggedIn}
            liked={viewer.liked}
            saved={viewer.saved}
            likes={post.likes}
          />

          <article className="min-w-0">
            <div className="blog-content" dangerouslySetInnerHTML={{ __html: before }} />
            {after && (
              <>
                <AdSlot slotId="B-03" sizeLabel="In-article" layout="banner" ad={adB03View} className="my-10" />
                <div className="blog-content" dangerouslySetInnerHTML={{ __html: after }} />
              </>
            )}

            <ArticleSources sources={post.sources} factCheckedAt={post.factCheckedAt} />

            {post.tags.length > 0 && (
              <ul aria-label="Tags" className="mt-8 flex flex-wrap gap-2">
                {post.tags.map((t) => (
                  <li key={t}>
                    <Link
                      href={`/blog?q=${encodeURIComponent(t)}`}
                      className="rounded-lg bg-chip px-3 py-1 text-[13px] font-semibold leading-5 text-ink-soft hover:bg-brand-100"
                    >
                      #{t}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {circular && (
              <div className="mt-7 flex flex-col gap-4 rounded-2xl bg-forest p-[22px] text-white sm:flex-row sm:items-center">
                <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-[14px] bg-lime text-forest">
                  <Landmark className="h-6 w-6" aria-hidden />
                </span>
                <div className="flex-1">
                  <p className="text-lg font-bold">
                    {[circular.org, circular.title].filter(Boolean).join(' ')}
                    {circular.posts ? ` — ${circular.posts} posts` : ''}
                  </p>
                  {circular.deadline && (
                    <p className="text-sm text-white/70">
                      Deadline {formatDate(circular.deadline)}
                      {daysLeft != null && daysLeft >= 0 ? ' · এখনই apply করো' : ' · আবেদন শেষ'}
                    </p>
                  )}
                </div>
                <Link
                  href={`/govt-circular/${circular.slug}`}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-lime px-5 text-[15px] font-bold text-forest hover:bg-lime-dark"
                >
                  View Circular
                </Link>
              </div>
            )}

            <ArticleCta type={post.ctaType} technologies={post.technologies} loggedIn={viewer.loggedIn} />
            <ArticleJobs jobs={jobs} />

            <div className="mt-12">
              <BlogComments slug={post.slug} count={post.comments} me={me} />
            </div>
          </article>

          <aside className="flex flex-col gap-6 lg:sticky lg:top-24">
            {toc.length >= MIN_TOC && <BlogToc items={toc} />}
            <AdSlot slotId="B-04" sizeLabel="300×250" layout="sidebar" ad={adB04View} />
          </aside>
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related" className="mt-16">
            <h2 id="related" className="text-2xl font-bold tracking-[-0.02em] text-forest">
              Related Articles
            </h2>
            <div className="mt-5 grid gap-[22px] sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p) => (
                <BlogCard key={p.id} post={p} compact />
              ))}
            </div>
          </section>
        )}
      </Container>
    </div>
  );
}
