'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { UserAvatar } from '@/components/ui';
import type { PostComment } from '@/lib/types';
import { feedRequest, shortAgo, useLoginRedirect } from './shared';

interface Props {
  postId: string;
  loggedIn: boolean;
  canWrite: boolean;
  me: { name: string; avatar: string | null } | null;
  /** New total after an add / delete. */
  onCount: (n: number) => void;
}

/** Comments under a post: newest first, "View older", write box. Loaded when opened. */
export function PostComments({ postId, loggedIn, canWrite, me, onCount }: Props) {
  const [items, setItems] = useState<PostComment[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const toLogin = useLoginRedirect();

  const load = async (before?: string) => {
    setLoading(true);
    setError('');
    try {
      const qs = before ? `?before=${encodeURIComponent(before)}` : '';
      const page = await feedRequest<{ items: PostComment[]; nextCursor: string | null }>(
        `/api/feed/posts/${encodeURIComponent(postId)}/comments${qs}`,
      );
      setItems((prev) => (before ? [...prev, ...page.items] : page.items));
      setCursor(page.nextCursor);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postId]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loggedIn) return toLogin();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    setError('');
    try {
      const r = await feedRequest<{ comment: PostComment; comments: number }>(
        `/api/me/posts/${encodeURIComponent(postId)}/comments`,
        { body: { text: value } },
      );
      setItems((prev) => [r.comment, ...prev]);
      onCount(r.comments);
      setText('');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Comment-টি মুছে ফেলবে?')) return;
    try {
      const r = await feedRequest<{ comments: number }>(`/api/me/comments/${encodeURIComponent(id)}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((c) => c.id !== id));
      onCount(r.comments);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="mt-3 border-t border-line pt-4">
      {canWrite || !loggedIn ? (
        <form onSubmit={send} className="flex items-start gap-3">
          <UserAvatar name={me?.name ?? 'You'} src={me?.avatar} color="teal" size="sm" />
          <div className="flex flex-1 items-center gap-2 rounded-2xl border border-line bg-page px-3 focus-within:border-brand-400">
            <label htmlFor={`c-${postId}`} className="sr-only">
              Write a comment
            </label>
            <textarea
              id={`c-${postId}`}
              rows={1}
              value={text}
              maxLength={1000}
              onFocus={() => !loggedIn && toLogin()}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder={loggedIn ? 'Comment লেখো…' : 'Comment করতে login করো'}
              className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent py-2.5 text-sm text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || (loggedIn && !text.trim())}
              aria-label="Send comment"
              className="text-brand-600 disabled:opacity-40"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
            </button>
          </div>
        </form>
      ) : null}

      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}

      <ul className="mt-4 space-y-4">
        {items.map((c) => (
          <li key={c.id} className="flex gap-3">
            <UserAvatar name={c.author.name} src={c.author.avatar} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="rounded-2xl bg-page px-4 py-2.5">
                <p className="text-sm font-semibold text-ink">
                  {c.author.username && c.author.role === 'student' ? (
                    <Link href={`/u/${c.author.username}`} className="hover:text-brand-700">
                      {c.author.name}
                    </Link>
                  ) : (
                    c.author.name
                  )}
                  <span className="ml-2 text-xs font-normal text-ink-muted">{c.author.subtitle}</span>
                </p>
                <p className="mt-0.5 whitespace-pre-line break-words text-sm text-ink">{c.text}</p>
              </div>
              <p className="mt-1 flex items-center gap-3 pl-4 text-xs text-ink-muted">
                <time dateTime={c.createdAt}>{shortAgo(c.createdAt)}</time>
                {c.canDelete && (
                  <button type="button" onClick={() => remove(c.id)} className="inline-flex items-center gap-1 hover:text-danger">
                    <Trash2 className="h-3 w-3" aria-hidden /> Delete
                  </button>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>

      {loading ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading comments…
        </p>
      ) : cursor ? (
        <button type="button" onClick={() => load(cursor)} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">
          View older comments
        </button>
      ) : !items.length && !error ? (
        <p className="mt-3 text-sm text-ink-muted">এখনো কোনো comment নেই। প্রথম comment তুমি করো!</p>
      ) : null}
    </div>
  );
}
