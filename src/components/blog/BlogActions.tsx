'use client';

import { useState } from 'react';
import { Bookmark, Check, Heart, MessageCircle, Share2 } from 'lucide-react';
import { feedRequest, useLoginRedirect } from '@/components/feed/shared';
import { cn } from '@/lib/cn';
import { compactNumber } from '@/lib/format';

interface Props {
  postId: string;
  slug: string;
  title: string;
  loggedIn: boolean;
  liked: boolean;
  saved: boolean;
  likes: number;
}

/** Share / Save / Like / Comment rail beside the article (design 10); a row on mobile. */
export function BlogActions({ postId, slug, title, loggedIn, ...initial }: Props) {
  const [liked, setLiked] = useState(initial.liked);
  const [likes, setLikes] = useState(initial.likes);
  const [saved, setSaved] = useState(initial.saved);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const toLogin = useLoginRedirect();

  async function share() {
    const url = window.location.href.split('#')[0];
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => undefined);
      return;
    }
    await navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function like() {
    if (!loggedIn) return toLogin();
    if (busy) return;
    setBusy(true);
    // Optimistic; the server's count wins
    setLiked(!liked);
    setLikes((n) => n + (liked ? -1 : 1));
    try {
      const r = await feedRequest<{ liked: boolean; likes: number }>(`/api/blog/${encodeURIComponent(slug)}/like`, { method: 'POST' });
      setLiked(r.liked);
      setLikes(r.likes);
    } catch {
      setLiked(liked);
      setLikes(initial.likes);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!loggedIn) return toLogin();
    if (busy) return;
    setBusy(true);
    setSaved(!saved);
    try {
      const r = await feedRequest<{ saved: boolean }>('/api/me/saved', { body: { targetType: 'blog', targetId: postId } });
      setSaved(r.saved);
    } catch {
      setSaved(saved);
    } finally {
      setBusy(false);
    }
  }

  const btn =
    'flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white text-ink-muted shadow-card transition-colors hover:border-brand-300 hover:text-brand-700';
  return (
    <div role="toolbar" aria-label="Article actions" className="flex gap-3 lg:sticky lg:top-24 lg:flex-col lg:items-start lg:gap-2.5">
      <button type="button" onClick={share} className={btn} aria-label={copied ? 'Link copied' : 'Share'}>
        {copied ? <Check className="h-5 w-5 text-brand-600" aria-hidden /> : <Share2 className="h-5 w-5" aria-hidden />}
      </button>
      <button type="button" onClick={save} className={cn(btn, saved && 'text-brand-700')} aria-pressed={saved} aria-label={saved ? 'Saved' : 'Save'}>
        <Bookmark className={cn('h-5 w-5', saved && 'fill-current')} aria-hidden />
      </button>
      <div className="flex flex-col items-center gap-1">
        <button type="button" onClick={like} className={cn(btn, liked && 'text-danger')} aria-pressed={liked} aria-label={liked ? 'Unlike' : 'Like'}>
          <Heart className={cn('h-5 w-5', liked && 'fill-current')} aria-hidden />
        </button>
        {likes > 0 && <span className="text-xs font-semibold text-ink-muted">{compactNumber(likes)}</span>}
      </div>
      <a href="#comments" className={btn} aria-label="Comments">
        <MessageCircle className="h-5 w-5" aria-hidden />
      </a>
    </div>
  );
}
