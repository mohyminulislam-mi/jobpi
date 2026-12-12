'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Copy, Loader2, MessageSquare, Plus, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui';
import { meRequest } from '@/components/settings/account';

/**
 * Message / Follow on /u/:username (design 15). Logged-out visitors go to
 * login and come back; the server decides who may message or follow whom.
 */
export function ProfileActions({
  userId,
  username,
  loggedIn,
  canMessage,
  canFollow,
  following: initialFollowing,
}: {
  userId: string;
  username: string;
  loggedIn: boolean;
  canMessage: boolean;
  canFollow: boolean;
  following: boolean;
}) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [busy, setBusy] = useState<'follow' | 'message' | null>(null);
  const [error, setError] = useState('');
  const login = () => router.push(`/login?next=${encodeURIComponent(`/u/${username}`)}`);

  async function follow() {
    if (!loggedIn) return login();
    setBusy('follow');
    setError('');
    try {
      const r = await meRequest<{ following: boolean }>('follow', { body: { targetType: 'user', targetId: userId } });
      setFollowing(r.following);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function message() {
    if (!loggedIn) return login();
    setBusy('message');
    setError('');
    try {
      const r = await meRequest<{ id: string }>('conversations', { body: { username } });
      router.push(`/messages?c=${encodeURIComponent(r.id)}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <>
      {canMessage && (
        <Button variant="outline" size="lg" icon={busy === 'message' ? undefined : MessageSquare} disabled={busy !== null} onClick={message}>
          {busy === 'message' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Message
        </Button>
      )}
      {canFollow && (
        <Button
          variant={following ? 'mint' : 'primary'}
          size="lg"
          icon={busy === 'follow' ? undefined : following ? UserCheck : Plus}
          disabled={busy !== null}
          onClick={follow}
          aria-pressed={following}
        >
          {busy === 'follow' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {following ? 'Following' : 'Follow'}
        </Button>
      )}
      {error && (
        <p role="alert" className="w-full text-right text-sm text-danger">
          {error}
        </p>
      )}
    </>
  );
}

/** Mint "Profile link" card's copy box. */
export function CopyProfileLink({ path, label }: { path: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="mt-4 flex w-full items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 text-left text-sm text-ink shadow-sm hover:ring-2 hover:ring-brand-200"
      aria-label={copied ? 'Link copied' : `Copy profile link ${label}`}
    >
      <span className="truncate">{label}</span>
      {copied ? <Check className="h-4 w-4 shrink-0 text-brand-600" aria-hidden /> : <Copy className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden />}
    </button>
  );
}
