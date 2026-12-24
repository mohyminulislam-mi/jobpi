'use client';

import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, FileSpreadsheet, Plus } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { deleteBlog, getBlogs } from '@/lib/api/blogs';
import { formatDhakaDateTime, isArticleLive } from '@/lib/articleStatus';
import { cn } from '@/lib/cn';
import { compactNumber, timeAgo } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { UserAvatar } from '@/components/ui/Avatar';
import { Modal } from '@/components/ui/Modal';
import { BLOG_CATEGORIES } from '@/components/blog/shared';
import BlogTabs, { type BlogTab } from '@/components/blogs/BlogTabs';
import { AdminHeader, cardHeadClass, cardTitleClass, Notice, Pager, Panel, RowMenu, SearchInput, StatusText, shortDate, tdClass, thClass, theadClass, useDebounced, type NoticeState } from './adminUi';

/* Blog & Pages (design 35): Blog posts, Comments, Categories. Articles: /api/blogs; comments / categories: /api/admin/blog. */

type Status = '' | 'published' | 'scheduled' | 'draft';

interface BlogRow {
  _id: string;
  title: string;
  slug: string;
  category: string;
  status: 'published' | 'scheduled' | 'draft';
  publishedAt?: string | null;
  featured?: boolean;
  authorName?: string;
  views?: number;
  likes?: number;
  comments?: number;
  updatedAt: string;
  createdAt: string;
}

interface CommentRow {
  id: string;
  text: string;
  createdAt: string;
  author: { name: string; username: string | null; avatar: string | null; banned: boolean };
  blog: { id: string; title: string; slug: string } | null;
}

const catLabel = (key: string) => BLOG_CATEGORIES.find((c) => c.key === key)?.label ?? (key || 'Uncategorized');

/** tab comes from ?tab= so the editor's tabs can link here. */
export default function BlogAdmin({ tab }: { tab: BlogTab }) {
  const [status, setStatus] = useState<Status>('');
  const [page, setPage] = useState(1);
  const [posts, setPosts] = useState<{ blogs: BlogRow[]; stats: { total: number; published: number; scheduled: number; draft: number }; pagination: { page: number; totalPages: number; total: number }; permissions: { create: boolean; edit: boolean; delete: boolean; import: boolean } } | null>(null);
  const [comments, setComments] = useState<CommentRow[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const search = useDebounced(query.trim());
  const [categories, setCategories] = useState<{ items: { category: string; published: number; scheduled: number; draft: number; views: number }[]; comments: number } | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [deleting, setDeleting] = useState<BlogRow | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => setPage(1), [status]);

  const loadPosts = useCallback(async () => {
    try {
      setPosts(await getBlogs({ page, limit: 20, status }));
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }, [page, status]);

  const loadComments = useCallback(
    async (before?: string) => {
      const p = new URLSearchParams();
      if (search) p.set('q', search);
      if (before) p.set('before', before);
      try {
        const r = await apiRequest(`/admin/blog/comments?${p}`);
        setComments((cur) => (before && cur ? [...cur, ...r.data.items] : r.data.items));
        setNext(r.data.next);
      } catch (e) {
        setNotice({ tone: 'error', text: (e as Error).message });
      }
    },
    [search],
  );

  useEffect(() => {
    if (tab === 'posts') void loadPosts();
    if (tab === 'comments') {
      setComments(null);
      void loadComments();
    }
    if (tab === 'categories')
      apiRequest('/admin/blog/categories')
        .then((r) => setCategories(r.data))
        .catch((e: Error) => setNotice({ tone: 'error', text: e.message }));
  }, [tab, loadPosts, loadComments, reload]);

  async function removeBlog(b: BlogRow) {
    try {
      await deleteBlog(b._id);
      setNotice({ tone: 'ok', text: `${b.title} মুছে দেওয়া হয়েছে।` });
      setReload((n) => n + 1);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }

  async function removeComment(id: string) {
    try {
      const r = await apiRequest(`/admin/blog/comments/${id}`, { method: 'DELETE' });
      setComments((cur) => cur?.filter((c) => c.id !== id) ?? null);
      setNotice({ tone: 'ok', text: r.message });
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }

  const perms = posts?.permissions;

  return (
    <div className="mx-auto max-w-[1400px] space-y-[18px]">
      <AdminHeader
        crumb="Content › Blog & Pages"
        title="Blog & Pages"
        actions={
          <>
            {perms?.import && (
              <Button size="sm" href="/dashboard/blogs/import" variant="outline" icon={FileSpreadsheet}>
                Import Articles
              </Button>
            )}
            {(perms?.create ?? true) && (
              <Button size="sm" href="/dashboard/blogs/post" icon={Plus}>
                New Article
              </Button>
            )}
          </>
        }
      />
      <BlogTabs value={tab} reload={reload} />
      <Notice notice={notice} />

      {tab === 'posts' && (
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className={cardHeadClass}>
            <h2 className={cardTitleClass}>Articles</h2>
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Status">
              {(
                [
                  ['', `All (${posts?.stats.total ?? '…'})`],
                  ['published', `Published (${posts?.stats.published ?? '…'})`],
                  ['scheduled', `Scheduled (${posts?.stats.scheduled ?? '…'})`],
                  ['draft', `Drafts (${posts?.stats.draft ?? '…'})`],
                ] as [Status, string][]
              ).map(([k, l]) => (
                <button
                  key={k || 'all'}
                  type="button"
                  role="tab"
                  aria-selected={status === k}
                  onClick={() => setStatus(k)}
                  className={cn('cursor-pointer rounded-lg px-3 py-1.5 text-[13px] font-semibold', status === k ? 'bg-brand-100 text-brand-700' : 'text-ink-muted hover:bg-page')}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[860px]">
              <thead className={theadClass}>
                <tr>
                  <th className={thClass}>Article</th>
                  <th className={thClass}>Category</th>
                  <th className={thClass}>Status</th>
                  <th className={thClass}>Views · Likes · Comments</th>
                  <th className={thClass}>Updated</th>
                  <th className={thClass}>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {!posts ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-ink-muted">
                      Loading…
                    </td>
                  </tr>
                ) : posts.blogs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-ink-muted">
                      কোনো article নেই।
                    </td>
                  </tr>
                ) : (
                  posts.blogs.map((b) => (
                    <tr key={b._id}>
                      <td className={tdClass}>
                        <p className="font-semibold leading-[18px] text-ink">
                          {b.title}
                          {b.featured && <span className="ml-2 rounded-md bg-lime px-1.5 py-0.5 text-xs font-bold text-forest">Featured</span>}
                        </p>
                        <p className="mt-0.5 text-xs leading-4 text-ink-muted">
                          /blog/{b.slug} · {b.authorName}
                        </p>
                      </td>
                      <td className={tdClass}>
                        <span className="whitespace-nowrap rounded-lg bg-chip px-[9px] py-1 text-xs font-semibold text-ink">{catLabel(b.category)}</span>
                      </td>
                      <td className={tdClass}>
                        {isArticleLive(b) ? (
                          <StatusText tone="green">Published</StatusText>
                        ) : b.status === 'scheduled' ? (
                          <StatusText tone="gray">
                            Scheduled
                            <span className="block text-xs font-normal">{formatDhakaDateTime(b.publishedAt)}</span>
                          </StatusText>
                        ) : (
                          <StatusText tone="amber">Draft</StatusText>
                        )}
                      </td>
                      <td className={cn(tdClass, '!text-ink-muted')}>
                        {compactNumber(b.views ?? 0)} · {b.likes ?? 0} · {b.comments ?? 0}
                      </td>
                      <td className={cn(tdClass, 'whitespace-nowrap')}>{shortDate(b.updatedAt || b.createdAt)}</td>
                      <td className={tdClass}>
                        <div className="flex items-center justify-end gap-2">
                          {perms?.edit && (
                            <Button size="sm" variant="outline" href={`/dashboard/blogs/edit/${b._id}`}>
                              Edit
                            </Button>
                          )}
                          <RowMenu
                            label={`More actions for ${b.title}`}
                            items={[
                              { label: 'View on site', onClick: () => window.open(`/blog/${b.slug}`, '_blank'), hidden: !isArticleLive(b) },
                              { label: 'Delete', onClick: () => setDeleting(b), danger: true, hidden: !perms?.delete },
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {posts && <Pager page={posts.pagination.page} pages={posts.pagination.totalPages} total={posts.pagination.total} onPage={setPage} />}
        </section>
      )}

      {tab === 'comments' && (
        <section className="space-y-3">
          <SearchInput value={query} onChange={setQuery} placeholder="Search comments" className="max-w-sm" />
          {!comments ? (
            <div className="h-40 animate-pulse rounded-2xl bg-white" />
          ) : comments.length === 0 ? (
            <p className="rounded-2xl bg-white p-8 text-center text-ink-muted">কোনো comment নেই।</p>
          ) : (
            comments.map((c) => (
              <div key={c.id} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5">
                <UserAvatar name={c.author.name} src={c.author.avatar ?? undefined} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">
                    <span className="font-bold text-ink">{c.author.name}</span>
                    {c.author.banned && <span className="ml-1 text-xs text-danger">(inactive)</span>}
                    <span className="text-ink-muted"> · {timeAgo(c.createdAt)}</span>
                  </p>
                  <p className="mt-1 whitespace-pre-line break-words text-ink">{c.text}</p>
                  {c.blog && (
                    <a href={`/blog/${c.blog.slug}#comments`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-ink-muted hover:underline">
                      on: {c.blog.title} <ExternalLink className="h-3 w-3" aria-hidden />
                    </a>
                  )}
                </div>
                <Button size="sm" variant="ghost" className="text-danger" onClick={() => removeComment(c.id)}>
                  Delete
                </Button>
              </div>
            ))
          )}
          {next && (
            <div className="text-center">
              <Button variant="outline" onClick={() => loadComments(next)}>
                Load more
              </Button>
            </div>
          )}
        </section>
      )}

      {tab === 'categories' && (
        <Panel title="Categories" aside={categories && <span className="text-sm text-ink-muted">মোট {categories.comments}টা comment</span>}>
          {!categories ? (
            <div className="h-40 animate-pulse rounded-xl bg-page" />
          ) : (
            <div className="relative overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className={thClass}>Category</th>
                    <th className={thClass}>Published</th>
                    <th className={thClass}>Scheduled</th>
                    <th className={thClass}>Drafts</th>
                    <th className={thClass}>Views</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {BLOG_CATEGORIES.map((c): { key: string; row?: (typeof categories.items)[number] } => ({ key: c.key, row: categories.items.find((r) => r.category === c.key) }))
                    .concat(categories.items.filter((r) => !BLOG_CATEGORIES.some((c) => c.key === r.category)).map((r) => ({ key: r.category, row: r })))
                    .map(({ key, row }) => (
                      <tr key={key || 'none'}>
                        <td className={cn(tdClass, 'font-semibold text-ink')}>
                          <a href={`/blog?category=${key}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                            {catLabel(key)}
                          </a>
                        </td>
                        <td className={tdClass}>{row?.published ?? 0}</td>
                        <td className={tdClass}>{row?.scheduled ?? 0}</td>
                        <td className={tdClass}>{row?.draft ?? 0}</td>
                        <td className={tdClass}>{compactNumber(row?.views ?? 0)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-xs text-ink-muted">Category list fixed। নতুন category লাগলে developer-কে বলতে হবে।</p>
        </Panel>
      )}

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Article মুছে ফেলবে?"
        description={deleting?.title}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                const b = deleting!;
                setDeleting(null);
                void removeBlog(b);
              }}
            >
              Delete
            </Button>
          </>
        }
      />
    </div>
  );
}
