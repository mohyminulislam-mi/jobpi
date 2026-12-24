'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { UserAvatar } from '@/components/ui';
import { feedRequest, shortAgo, useLoginRedirect } from '@/components/feed/shared';
import type { PostComment } from '@/lib/types';

interface Props {
  slug: string;
  count: number;
  /** Logged-in site user (student / employer) — null shows the login prompt. */
  me: { name: string; avatar: string | null } | null;
}

/** "Comments (24)" under the article (design 10): write box, newest first, "Aro comment". */
export function BlogComments({ slug, count: initialCount, me }: Props) {
  const [items, setItems] = useState<PostComment[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [count, setCount] = useState(initialCount);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const toLogin = useLoginRedirect();
  const base = `/api/blog/${encodeURIComponent(slug)}/comments`;

  async function load(before?: string) {
    setLoading(true);
    try {
      const page = await feedRequest<{ items: PostComment[]; nextCursor: string | null }>(
        before ? `${base}?before=${encodeURIComponent(before)}` : base,
      );
      setItems((prev) => (before ? [...prev, ...page.items] : page.items));
      setCursor(page.nextCursor);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!me) return toLogin();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    setError('');
    try {
      const r = await feedRequest<{ comment: PostComment; comments: number }>(base, { body: { text: value } });
      setItems((prev) => [r.comment, ...prev]);
      setCount(r.comments);
      setText('');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  }

  async function remove(id: string) {
    if (!window.confirm('Comment-টি মুছে ফেলবে?')) return;
    try {
      const r = await feedRequest<{ comments: number }>(`${base}/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((c) => c.id !== id));
      setCount(r.comments);
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <section id="comments" aria-labelledby="comments-title" className="scroll-mt-24">
      <h2 id="comments-title" className="text-xl font-bold text-forest">
        Comments ({count})
      </h2>
      <form onSubmit={send} className="mt-5 flex items-center gap-3">
        <UserAvatar name={me?.name ?? 'Guest'} src={me?.avatar} color="teal" size="md" />
        <label htmlFor="blog-comment" className="sr-only">
          মন্তব্য লেখো
        </label>
        <div className="flex h-12 flex-1 items-center rounded-xl border border-line bg-white pr-2 focus-within:border-brand-400">
          <input
            id="blog-comment"
            value={text}
            maxLength={1000}
            onFocus={() => !me && toLogin()}
            onChange={(e) => setText(e.target.value)}
            placeholder={me ? 'মন্তব্য লেখো…' : 'Comment করতে login করো'}
            className="h-full flex-1 bg-transparent px-4 text-ink placeholder:text-ink-subtle focus:outline-none"
          />
          <button type="submit" disabled={sending || (Boolean(me) && !text.trim())} aria-label="Send comment" className="p-2 text-brand-600 disabled:opacity-40">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
          </button>
        </div>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}

      <ul className="mt-6 space-y-6">
        {items.map((c) => (
          <li key={c.id} className="flex gap-3">
            <UserAvatar name={c.author.name} src={c.author.avatar} size="md" />
            <div className="min-w-0 flex-1">
              <p className="text-sm">
                {c.author.username && c.author.role === 'student' ? (
                  <Link href={`/u/${c.author.username}`} className="font-bold text-forest hover:text-brand-700">
                    {c.author.name}
                  </Link>
                ) : (
                  <span className="font-bold text-forest">{c.author.name}</span>
                )}
                <span className="text-ink-muted"> · </span>
                <time dateTime={c.createdAt} className="text-xs text-ink-muted">
                  {shortAgo(c.createdAt)}
                </time>
                {c.canDelete && (
                  <button type="button" onClick={() => remove(c.id)} className="ml-3 inline-flex items-center gap-1 text-xs text-ink-muted hover:text-danger">
                    <Trash2 className="h-3 w-3" aria-hidden /> Delete
                  </button>
                )}
              </p>
              <p className="mt-1 whitespace-pre-line break-words text-ink">{c.text}</p>
            </div>
          </li>
        ))}
      </ul>
      {loading ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…
        </p>
      ) : (
        cursor && (
          <button type="button" onClick={() => load(cursor)} className="mt-5 text-sm font-semibold text-brand-700 hover:underline">
            আরো comment দেখো
          </button>
        )
      )}
      {!loading && !items.length && <p className="mt-4 text-sm text-ink-muted">এখনো কোনো comment নেই — প্রথম comment তুমি করো!</p>}
    </section>
  );
}
