import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Landmark } from 'lucide-react';
import { BlogActions } from '@/components/blog/BlogActions';
import { BlogComments } from '@/components/blog/BlogComments';
import { BlogToc } from '@/components/blog/BlogToc';
import { AuthorBadge, BlogCard, BlogCover, categoryOf } from '@/components/blog/shared';
import { Container } from '@/components/site/Container';
import { AdSlot, Breadcrumb } from '@/components/ui';
import { getSessionToken } from '@/lib/auth';
import { getActiveAd, getBlogArticle, recordBlogView } from '@/lib/db';
import { pageAds } from '@/lib/ads';
import { compactNumber, formatDate } from '@/lib/format';
import { getSessionUser } from '@/lib/session';

type Props = { params: Promise<{ slug: string }> };

export const dynamic = 'force-dynamic';

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const article = await getBlogArticle(params.slug, (await getSessionToken()));
  if (!article) return { title: 'Blog not found' };
  const { post } = article;
  const description = post.seoDescription || post.excerpt;
  return {
    title: post.seoTitle || post.title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: 'article',
      title: post.title,
      description,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      authors: [post.author],
      tags: post.tags,
      images: post.cover ? [post.cover] : undefined,
    },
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

const DAY = 86_400_000;

/** Blog Details (README 3.8, design 10). */
export default async function BlogArticlePage(props: Props) {
  const params = await props.params;
  const article = await getBlogArticle(params.slug, (await getSessionToken()));
  if (!article) notFound();
  const { post, toc, related, circular, viewer } = article;
  const cat = categoryOf(post.category);

  const [user, adB03, adB04] = await Promise.all([
    viewer.loggedIn ? getSessionUser() : null,
    getActiveAd('B-03'),
    getActiveAd('B-04'),
    recordBlogView(post.slug),
  ]);
  const [adB03View, adB04View] = pageAds(adB03, adB04);
  const me = user && (user.role === 'student' || user.role === 'employer') ? { name: user.name, avatar: user.avatar ?? null } : null;
  const [before, after] = splitForAd(post.content, toc.length);
  const daysLeft = circular?.deadline ? Math.ceil((new Date(circular.deadline).getTime() - Date.now()) / DAY) : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.seoDescription || post.excerpt,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { '@type': 'Organization', name: post.author },
    publisher: { '@type': 'Organization', name: 'jobpi.com.bd' },
    keywords: post.tags.join(', '),
    ...(post.cover ? { image: post.cover } : {}),
  };

  return (
    <div className="flex-1 bg-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Container className="pb-24 pt-8">
        <Breadcrumb items={[{ label: 'Home', href: '/' }, { label: 'Blog', href: '/blog' }, { label: cat.label, href: `/blog?category=${cat.key}` }]} />
        <span className={`mt-4 inline-block rounded-md bg-white px-2.5 py-1 text-xs font-bold shadow-card ${cat.chip}`}>{cat.label}</span>
        <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-forest md:text-5xl">{post.title}</h1>
        <div className="mt-5">
          <AuthorBadge
            name={post.author}
            sub={`${formatDate(post.publishedAt)} · ${post.readMinutes} min read · ${compactNumber(post.views)} views`}
          />
        </div>
        <BlogCover post={post} size="lg" className="mt-6 aspect-[2/1] md:aspect-[3/1]" />

        <div className="mt-8 grid items-start gap-8 lg:grid-cols-[48px_1fr_320px]">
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

            {post.tags.length > 0 && (
              <ul aria-label="Tags" className="mt-8 flex flex-wrap gap-2">
                {post.tags.map((t) => (
                  <li key={t}>
                    <Link
                      href={`/blog?q=${encodeURIComponent(t)}`}
                      className="rounded-lg bg-brand-50 px-3 py-1.5 text-sm font-semibold text-forest hover:bg-brand-100"
                    >
                      #{t}
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {circular && (
              <div className="mt-10 flex flex-col gap-4 rounded-3xl bg-forest p-6 text-white sm:flex-row sm:items-center">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-lime text-forest">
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
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-lime px-5 font-bold text-forest hover:bg-lime-dark"
                >
                  View Circular
                </Link>
              </div>
            )}

            <div className="mt-12">
              <BlogComments slug={post.slug} count={post.comments} me={me} />
            </div>
          </article>

          <aside className="flex flex-col gap-6 lg:sticky lg:top-24">
            <BlogToc items={toc} />
            <AdSlot slotId="B-04" sizeLabel="300×250" layout="sidebar" ad={adB04View} />
          </aside>
        </div>

        {related.length > 0 && (
          <section aria-labelledby="related" className="mt-20">
            <h2 id="related" className="text-2xl font-extrabold text-forest">
              Related Articles
            </h2>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
