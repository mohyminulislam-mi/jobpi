'use client';

import Link from 'next/link';
import { Fragment, useEffect, useRef, useState } from 'react';
import {
  BadgeCheck,
  Bookmark,
  Check,
  Flag,
  Globe2,
  Heart,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Share2,
  ShieldCheck,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { useSavedToggle } from '@/components/jobs/BookmarkButton';
import { Button, CompanyAvatar, Modal, UserAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { FeedPost, PostPoll, ReportReason } from '@/lib/types';
import { PostAttachments, PostJobCard } from './PostMedia';
import { PostComments } from './PostComments';
import { feedRequest, pollTimeLeft, shortAgo, useLoginRedirect } from './shared';

export interface FeedViewer {
  loggedIn: boolean;
  /** Student or employer: may post, react, comment. */
  canWrite: boolean;
  name: string;
  avatar: string | null;
}

const TYPE_CHIP: Partial<Record<FeedPost['type'], { label: string; className: string }>> = {
  poll: { label: 'Poll', className: 'bg-violet-100 text-violet-700' },
  question: { label: 'Question', className: 'bg-amber-100 text-amber-700' },
  jobTip: { label: 'Job Tip', className: 'bg-brand-100 text-brand-700' },
};

const REPORT_REASONS: { key: ReportReason; label: string; hint: string }[] = [
  { key: 'fakeJob', label: 'Fake job / taka chaiche', hint: '"Deposit dile chakri" dhoroner post' },
  { key: 'spam', label: 'Spam / advertisement', hint: 'Baar baar same post, link, phone number' },
  { key: 'harassment', label: 'Harassment / kharap bhasha', hint: 'Karo proti oshomman ba humki' },
];

const CLAMP = 420;
// RegExp constructor: the 'u' flag in a literal needs an ES6 TS target.
const HASHTAG = new RegExp('(#[\\p{L}\\p{N}_]{2,40})', 'u');

/** Text with #hashtags linked to the hashtag feed. "See more" for long posts. */
function PostText({ content }: { content: string }) {
  const [open, setOpen] = useState(false);
  const long = content.length > CLAMP;
  const shown = long && !open ? `${content.slice(0, CLAMP).trimEnd()}…` : content;
  const parts = shown.split(HASHTAG);
  return (
    <div className="mt-4 whitespace-pre-line break-words text-[15px] leading-7 text-ink">
      {parts.map((p, i) =>
        p.startsWith('#') && i % 2 === 1 ? (
          <Link key={i} href={`/feed?tag=${encodeURIComponent(p.slice(1))}`} className="font-semibold text-brand-600 hover:underline">
            {p}
          </Link>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
      {long && (
        <button type="button" onClick={() => setOpen((o) => !o)} className="ml-1 font-semibold text-ink-muted hover:text-ink">
          {open ? 'See less' : 'See more'}
        </button>
      )}
    </div>
  );
}

function PollView({ postId, poll, viewer, onChange }: { postId: string; poll: PostPoll; viewer: FeedViewer; onChange: (p: PostPoll) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toLogin = useLoginRedirect();
  const total = poll.options.reduce((s, o) => s + o.votes, 0);
  const showResults = poll.closed || poll.myVote != null || (viewer.loggedIn && !viewer.canWrite);

  const vote = async (option: number) => {
    if (!viewer.loggedIn) return toLogin();
    setBusy(true);
    setError('');
    try {
      onChange(await feedRequest<PostPoll>(`/api/me/posts/${encodeURIComponent(postId)}/vote`, { body: { option } }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 space-y-3">
      {poll.options.map((o, i) => {
        const pct = total ? Math.round((o.votes / total) * 100) : 0;
        const mine = poll.myVote === i;
        return showResults ? (
          <div key={i} className={cn('relative overflow-hidden rounded-xl border bg-white', mine ? 'border-brand-500' : 'border-line')}>
            <span className="absolute inset-y-0 left-0 bg-brand-100" style={{ width: `${pct}%` }} aria-hidden />
            <span className="relative flex items-center justify-between gap-3 px-5 py-3.5 text-[15px] font-semibold text-ink">
              <span className="flex items-center gap-2">
                {o.label}
                {mine && <Check className="h-4 w-4 text-brand-600" aria-label="Your vote" />}
              </span>
              <span>{pct}%</span>
            </span>
          </div>
        ) : (
          <button
            key={i}
            type="button"
            disabled={busy}
            onClick={() => vote(i)}
            className="block w-full rounded-xl border border-line bg-white px-5 py-3.5 text-left text-[15px] font-semibold text-ink transition-colors hover:border-brand-500 hover:bg-brand-50 disabled:opacity-60"
          >
            {o.label}
          </button>
        );
      })}
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      <p className="text-sm text-ink-muted">
        {total.toLocaleString('en-US')} vote{total === 1 ? '' : 's'} · {pollTimeLeft(poll.endsAt)}
      </p>
    </div>
  );
}

interface PostCardProps {
  post: FeedPost;
  viewer: FeedViewer;
  /** Highlighted (opened from a share link). */
  focused?: boolean;
  onRemove: (id: string) => void;
}

export function PostCard({ post: initial, viewer, focused, onRemove }: PostCardProps) {
  const [post, setPost] = useState(initial);
  const [commentsOpen, setCommentsOpen] = useState(Boolean(focused));
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reason, setReason] = useState<ReportReason>('fakeJob');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const toLogin = useLoginRedirect();
  const saved = useSavedToggle({ targetType: 'post', targetId: post.id, initialSaved: post.viewer.saved, loggedIn: viewer.loggedIn });

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenuOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [menuOpen]);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice(''), 2500);
  };

  const react = async () => {
    if (!viewer.loggedIn) return toLogin();
    if (!viewer.canWrite) return;
    const was = post.viewer.reacted;
    setPost((p) => ({ ...p, reactions: p.reactions + (was ? -1 : 1), viewer: { ...p.viewer, reacted: !was } }));
    try {
      const r = await feedRequest<{ reacted: boolean; reactions: number }>(`/api/me/posts/${encodeURIComponent(post.id)}/react`, { body: {} });
      setPost((p) => ({ ...p, reactions: r.reactions, viewer: { ...p.viewer, reacted: r.reacted } }));
    } catch (e) {
      setPost((p) => ({ ...p, reactions: p.reactions + (was ? 1 : -1), viewer: { ...p.viewer, reacted: was } }));
      setError((e as Error).message);
    }
  };

  const link = () => new URL(`/feed?post=${encodeURIComponent(post.id)}`, window.location.origin).toString();

  const countShare = async () => {
    if (!viewer.canWrite) return;
    try {
      const r = await feedRequest<{ shares: number }>(`/api/me/posts/${encodeURIComponent(post.id)}/share`, { body: {} });
      setPost((p) => ({ ...p, shares: r.shares }));
    } catch {
      // Counting a share is best-effort.
    }
  };

  const copyLink = async () => {
    setMenuOpen(false);
    try {
      await navigator.clipboard.writeText(link());
      flash('Link copy hoyeche');
    } catch {
      window.prompt('Copy this link', link());
    }
  };

  const share = async () => {
    const url = link();
    const title = `${post.company?.name ?? post.author.name} on jobpi`;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        await countShare();
        return;
      } catch {
        // cancelled: fall back to copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      flash('Link copy hoyeche — share koro');
      await countShare();
    } catch {
      window.prompt('Copy this link', url);
    }
  };

  const sendReport = async () => {
    setBusy(true);
    setError('');
    try {
      await feedRequest(`/api/me/posts/${encodeURIComponent(post.id)}/report`, { body: { reason } });
      setReportOpen(false);
      onRemove(post.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    setError('');
    try {
      await feedRequest(`/api/me/posts/${encodeURIComponent(post.id)}`, { method: 'DELETE' });
      setDeleteOpen(false);
      onRemove(post.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const { author, company } = post;
  const name = company?.name ?? author.name;
  const profileHref = !company && author.role === 'student' && author.username ? `/u/${author.username}` : null;
  const subtitle = company ? `Employer${post.type === 'jobShare' ? ' · Job post' : ''}` : author.subtitle;
  const chip = TYPE_CHIP[post.type];
  const helpful = post.type === 'jobTip' || post.type === 'question' || post.attachments.length > 0;
  const ReactIcon = helpful ? Heart : ThumbsUp;
  const reactLabel = helpful ? 'Helpful' : 'Like';

  return (
    <article
      id={`post-${post.id}`}
      className={cn('rounded-2xl border bg-white p-5 shadow-card sm:p-7', focused ? 'border-brand-400 ring-2 ring-brand-100' : 'border-line')}
    >
      <header className="flex items-start gap-3">
        {company ? (
          <CompanyAvatar name={company.name} initials={company.initials} color={company.color} size="md" />
        ) : (
          <UserAvatar name={author.name} src={author.avatar} size="md" />
        )}
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {profileHref ? (
              <Link href={profileHref} className="text-[17px] font-bold text-ink hover:text-brand-700">
                {name}
              </Link>
            ) : (
              <span className="text-[17px] font-bold text-ink">{name}</span>
            )}
            {company?.verified && <BadgeCheck className="h-4 w-4 text-brand-600" aria-label="Verified company" />}
            {!company && author.verified && <ShieldCheck className="h-4 w-4 text-brand-600" aria-label="BTEB verified" />}
            {!company && author.badge && (
              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{author.badge}</span>
            )}
          </p>
          <p className="flex min-w-0 items-center gap-1 text-sm text-ink-muted">
            <span className="min-w-0 truncate" title={subtitle}>{subtitle}</span>
            <span aria-hidden>·</span>
            <time dateTime={post.createdAt} title={new Date(post.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' })}>
              {shortAgo(post.createdAt)}
            </time>
            <span aria-hidden>·</span>
            <Globe2 className="h-3.5 w-3.5 text-sky-500" aria-label="Public" />
          </p>
        </div>
        {chip && <span className={cn('rounded-lg px-2.5 py-1 text-xs font-semibold', chip.className)}>{chip.label}</span>}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Post options"
            aria-expanded={menuOpen}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-page hover:text-ink"
          >
            <MoreHorizontal className="h-5 w-5" aria-hidden />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-10 z-20 w-48 overflow-hidden rounded-xl border border-line bg-white py-1 text-sm shadow-soft-lg">
              <button type="button" onClick={copyLink} className="flex w-full items-center gap-2 px-4 py-2.5 hover:bg-page">
                <Link2 className="h-4 w-4" aria-hidden /> Copy link
              </button>
              {post.viewer.mine ? (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setDeleteOpen(true);
                  }}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-danger hover:bg-danger-soft"
                >
                  <Trash2 className="h-4 w-4" aria-hidden /> Delete post
                </button>
              ) : (
                viewer.canWrite && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setReportOpen(true);
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2.5 hover:bg-page"
                  >
                    <Flag className="h-4 w-4" aria-hidden /> Report post
                  </button>
                )
              )}
            </div>
          )}
        </div>
      </header>

      <PostText content={post.content} />
      <PostAttachments items={post.attachments} />
      {post.job && <PostJobCard job={post.job} />}
      {post.poll && (
        <PollView postId={post.id} poll={post.poll} viewer={viewer} onChange={(poll) => setPost((p) => ({ ...p, poll }))} />
      )}

      {(post.reactions > 0 || post.comments > 0 || post.shares > 0) && (
        <div className="mt-4 flex items-center justify-between gap-3 text-sm text-ink-muted">
          <span className="flex items-center gap-2">
            {post.reactions > 0 && (
              <>
                <span className="flex -space-x-1" aria-hidden>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-brand-600 text-white">
                    <ReactIcon className="h-2.5 w-2.5 fill-current" />
                  </span>
                  <span className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-amber-400 text-white">★</span>
                </span>
                {post.reactions.toLocaleString('en-US')} reaction{post.reactions === 1 ? '' : 's'}
              </>
            )}
          </span>
          <span>
            {post.comments > 0 && (
              <button type="button" onClick={() => setCommentsOpen(true)} className="hover:underline">
                {post.comments.toLocaleString('en-US')} comment{post.comments === 1 ? '' : 's'}
              </button>
            )}
            {post.comments > 0 && post.shares > 0 && ' · '}
            {post.shares > 0 && `${post.shares.toLocaleString('en-US')} share${post.shares === 1 ? '' : 's'}`}
          </span>
        </div>
      )}

      <div className="mt-3 grid grid-cols-4 border-t border-line pt-2">
        <ActionButton
          icon={ReactIcon}
          label={reactLabel}
          active={post.viewer.reacted}
          onClick={react}
          disabled={viewer.loggedIn && !viewer.canWrite}
        />
        <ActionButton icon={MessageCircle} label="Comment" onClick={() => setCommentsOpen((o) => !o)} active={false} />
        <ActionButton icon={Share2} label="Share" onClick={share} active={false} />
        <ActionButton
          icon={Bookmark}
          label={saved.saved ? 'Saved' : 'Save'}
          active={saved.saved}
          onClick={saved.toggle}
          disabled={saved.busy}
        />
      </div>

      <p role="status" className="sr-only">
        {notice}
      </p>
      {notice && <p className="mt-2 text-center text-sm font-medium text-brand-700">{notice}</p>}
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}

      {commentsOpen && (
        <PostComments
          postId={post.id}
          loggedIn={viewer.loggedIn}
          canWrite={viewer.canWrite}
          me={viewer.loggedIn ? { name: viewer.name, avatar: viewer.avatar } : null}
          onCount={(comments) => setPost((p) => ({ ...p, comments }))}
        />
      )}

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report post"
        description="Admin team dekhbe. 5 jon report korle post auto-hide hoy."
        footer={
          <>
            <Button variant="outline" onClick={() => setReportOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={sendReport} disabled={busy}>
              Report
            </Button>
          </>
        }
      >
        <fieldset className="space-y-2">
          <legend className="sr-only">Reason</legend>
          {REPORT_REASONS.map((r) => (
            <label
              key={r.key}
              className={cn(
                'flex cursor-pointer gap-3 rounded-xl border p-3',
                reason === r.key ? 'border-brand-500 bg-brand-50' : 'border-line hover:bg-page',
              )}
            >
              <input type="radio" name={`reason-${post.id}`} checked={reason === r.key} onChange={() => setReason(r.key)} className="mt-1 accent-brand-600" />
              <span>
                <span className="block text-sm font-semibold text-ink">{r.label}</span>
                <span className="block text-xs text-ink-muted">{r.hint}</span>
              </span>
            </label>
          ))}
        </fieldset>
        {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Post muche felbe?"
        description="Comment, reaction shoho post-ti chirodiner jonno chole jabe."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove} disabled={busy}>
              Delete
            </Button>
          </>
        }
      />
    </article>
  );
}

function ActionButton({
  icon: Icon,
  label,
  active,
  onClick,
  disabled,
}: {
  icon: typeof Heart;
  label: string;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={cn(
        'flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-colors hover:bg-page disabled:opacity-50 sm:text-[15px]',
        active ? 'text-brand-600' : 'text-ink-muted hover:text-ink',
      )}
    >
      <Icon className={cn('h-5 w-5', active && 'fill-current')} aria-hidden />
      <span className="hidden sm:inline">{label}</span>
      <span className="sr-only sm:hidden">{label}</span>
    </button>
  );
}
