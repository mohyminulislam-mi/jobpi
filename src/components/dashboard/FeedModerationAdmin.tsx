'use client';

import { useCallback, useEffect, useState } from 'react';
import { FileText, Loader2, MessageCircle, Pin, Plus, ShieldCheck, Sparkles, Users, X } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import { timeAgo } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { UserAvatar } from '@/components/ui/Avatar';
import { Toggle } from '@/components/ui/Choice';
import { Modal } from '@/components/ui/Modal';
import { SIDEBAR_BADGES_EVENT } from '@/components/layout/Sidebar';
import { AdminHeader, KpiCard, Notice, Panel, rowButtonClass, SearchInput, selectClass, StatusTabs, textareaClass, toggleRowClass, useDebounced, type Kpi, type NoticeState } from './adminUi';

/* Social Feed Moderation (design 36). Server: /api/admin/feed/*. */

type Tab = 'reported' | 'flagged' | 'hidden' | 'all' | 'comments' | 'hashtags';
type Action = 'remove' | 'restore' | 'dismiss' | 'warn' | 'ban';

interface Author {
  id: string;
  name: string;
  username: string | null;
  avatar: string | null;
  role: string;
  banned: boolean;
  joinedAt?: string | null;
}

interface ModPost {
  id: string;
  type: string;
  content: string;
  images: string[];
  pdf: string | null;
  poll: string[] | null;
  status: 'visible' | 'hidden' | 'removed';
  hiddenBy: string;
  spamScore: number;
  spamReasons: string[];
  reports: number;
  reasons: { reason: 'spam' | 'fakeJob' | 'harassment'; count: number }[];
  createdAt: string;
  author: Author;
}

interface ModComment {
  id: string;
  text: string;
  createdAt: string;
  author: Author | null;
  post: { id: string; snippet: string; status: string } | null;
}

interface Rules {
  spamFilter: boolean;
  blockPhone: boolean;
  blockLinksNewUsers: boolean;
  autoHide: boolean;
  autoHideReports: number;
  pollApproval: boolean;
}

interface Settings {
  rules: Rules;
  blockedKeywords: string[];
  pinnedHashtags: string[];
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'reported', label: 'Reported' },
  { key: 'flagged', label: 'AI flagged' },
  { key: 'hidden', label: 'Hidden' },
  { key: 'all', label: 'All posts' },
  { key: 'comments', label: 'Comments' },
  { key: 'hashtags', label: 'Hashtags' },
];

const REASON: Record<string, { label: string; tone: string }> = {
  spam: { label: 'Spam / Scam', tone: 'bg-danger-soft text-danger' },
  fakeJob: { label: 'Fake job', tone: 'bg-danger-soft text-danger' },
  harassment: { label: 'Harassment / Defamation', tone: 'bg-orange-100 text-orange-700' },
};

const HIDDEN_BY: Record<string, string> = {
  reports: 'Auto-hidden (reports)',
  filter: 'Held by spam filter',
  approval: 'Poll — approval লাগবে',
  admin: 'Removed by admin',
  author: 'Deleted by author',
};

const RULES: { key: keyof Rules; label: string; description?: string }[] = [
  { key: 'spamFilter', label: 'AI spam filter', description: 'Spam score ≥ 80% হলে post review-এ যায়' },
  { key: 'blockPhone', label: 'Block phone numbers in posts' },
  { key: 'blockLinksNewUsers', label: 'Block external links (new users)', description: '৭ দিনের কম পুরনো account' },
  { key: 'autoHide', label: 'Auto-hide after N reports' },
  { key: 'pollApproval', label: 'Require approval for polls' },
];

/* ------------------------------------------------------------ post card */

function PostCard({ p, onAct, busy }: { p: ModPost; onAct: (p: ModPost, a: Action) => void; busy: boolean }) {
  const score = Math.round(p.spamScore * 100);
  return (
    <article className="rounded-2xl border border-line bg-white p-5 shadow-card sm:px-[22px]">
      <header className="flex items-center gap-3">
        <UserAvatar name={p.author.name} src={p.author.avatar ?? undefined} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold leading-5 text-ink">
            {p.author.username ? (
              <a href={`/u/${p.author.username}`} target="_blank" rel="noopener noreferrer" className="hover:underline">
                {p.author.name}
              </a>
            ) : (
              p.author.name
            )}
            {p.author.banned && <span className="ml-2 rounded-md bg-ink px-1.5 py-0.5 text-xs font-bold text-white">Banned</span>}
          </p>
          <p className="text-xs leading-4 text-ink-muted">
            Post · {p.author.role === 'employer' ? 'Employer' : 'Student'} · {timeAgo(p.createdAt)}
          </p>
        </div>
        {p.reports > 0 && (
          <span className="rounded-lg bg-danger-soft px-[9px] py-1 text-xs font-semibold text-danger">
            {p.reports} report{p.reports > 1 ? 's' : ''}
          </span>
        )}
      </header>

      <div className="mt-3 rounded-xl bg-page px-3.5 py-3">
        <p className="whitespace-pre-line break-words text-[15px] leading-6 text-ink">{p.content}</p>
        {p.poll && (
          <ul className="mt-2 space-y-1 text-sm text-ink-muted">
            {p.poll.map((o) => (
              <li key={o}>◯ {o}</li>
            ))}
          </ul>
        )}
        {p.images.length > 0 && (
          <div className="mt-3 flex gap-2">
            {p.images.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="" className="h-20 w-20 rounded-lg object-cover" />
            ))}
          </div>
        )}
        {p.pdf && (
          <p className="mt-2 inline-flex items-center gap-1 text-sm text-ink-muted">
            <FileText className="h-4 w-4" aria-hidden /> {p.pdf}
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {p.reasons.map((r) => (
            <span key={r.reason} className={cn('rounded-lg px-[9px] py-1 text-xs font-semibold', REASON[r.reason]?.tone)}>
              {REASON[r.reason]?.label ?? r.reason}
              {r.count > 1 && ` ×${r.count}`}
            </span>
          ))}
          {score > 0 && (
            <span title={p.spamReasons.join(', ')} className="rounded-lg bg-violet-100 px-[9px] py-1 text-xs font-semibold text-violet-700">
              AI: {score}% spam
            </span>
          )}
          {p.status !== 'visible' && <span className="rounded-lg bg-amber-100 px-[9px] py-1 text-xs font-semibold text-amber-700">{HIDDEN_BY[p.hiddenBy] ?? 'Hidden'}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {busy && <Loader2 className="h-5 w-5 animate-spin text-brand-600" aria-hidden />}
          {p.status !== 'removed' && (
            <Button size="sm" className={rowButtonClass} variant="dark" onClick={() => onAct(p, 'remove')} disabled={busy}>
              Remove post
            </Button>
          )}
          {p.status !== 'removed' && (
            <Button size="sm" className={rowButtonClass} variant="outline" onClick={() => onAct(p, 'warn')} disabled={busy}>
              Warn user
            </Button>
          )}
          {!p.author.banned && (
            <Button size="sm" className={rowButtonClass} variant="outline" onClick={() => onAct(p, 'ban')} disabled={busy}>
              Ban
            </Button>
          )}
          {p.status === 'visible' ? (
            p.reports > 0 && (
              <Button size="sm" className={rowButtonClass} variant="ghost" onClick={() => onAct(p, 'dismiss')} disabled={busy}>
                Dismiss
              </Button>
            )
          ) : (
            p.hiddenBy !== 'author' && (
              <Button size="sm" className={rowButtonClass} variant="ghost" onClick={() => onAct(p, 'restore')} disabled={busy}>
                {p.hiddenBy === 'approval' || p.hiddenBy === 'filter' ? 'Approve' : 'Restore'}
              </Button>
            )
          )}
        </div>
      </div>
    </article>
  );
}

/* ----------------------------------------------------------------- page */

export default function FeedModerationAdmin({ initialTab = 'reported' }: { initialTab?: string }) {
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.key === initialTab) ? (initialTab as Tab) : 'reported');
  const [days, setDays] = useState(7);
  const [overview, setOverview] = useState<{ kpis: Record<'posts' | 'posters' | 'reported' | 'autoRemoved', Kpi>; counts: Record<string, number> } | null>(null);
  const [query, setQuery] = useState('');
  const search = useDebounced(query.trim());
  const [posts, setPosts] = useState<ModPost[] | null>(null);
  const [comments, setComments] = useState<ModComment[] | null>(null);
  const [hashtags, setHashtags] = useState<{ tag: string; posts: number }[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ p: ModPost; action: Action } | null>(null);
  const [note, setNote] = useState('');
  const [keyword, setKeyword] = useState('');
  const [reload, setReload] = useState(0);

  const loadOverview = useCallback(() => {
    apiRequest(`/admin/feed/overview?days=${days}`)
      .then((r) => setOverview(r.data))
      .catch((e: Error) => setNotice({ tone: 'error', text: e.message }));
  }, [days]);

  useEffect(loadOverview, [loadOverview, reload]);

  useEffect(() => {
    apiRequest('/admin/feed/settings')
      .then((r) => setSettings(r.data))
      .catch(() => {});
  }, []);

  const loadList = useCallback(
    async (before?: string) => {
      const params = new URLSearchParams();
      if (search) params.set('q', search);
      if (before) params.set('before', before);
      try {
        if (tab === 'hashtags') {
          const r = await apiRequest('/admin/feed/hashtags');
          setHashtags(r.data.items);
          return;
        }
        if (tab === 'comments') {
          const r = await apiRequest(`/admin/feed/comments?${params}`);
          setComments((cur) => (before && cur ? [...cur, ...r.data.items] : r.data.items));
          setNext(r.data.next);
          return;
        }
        params.set('tab', tab);
        const r = await apiRequest(`/admin/feed/posts?${params}`);
        setPosts((cur) => (before && cur ? [...cur, ...r.data.items] : r.data.items));
        setNext(r.data.next);
      } catch (e) {
        setNotice({ tone: 'error', text: (e as Error).message });
      }
    },
    [tab, search],
  );

  useEffect(() => {
    setPosts(null);
    setComments(null);
    setNext(null);
    void loadList();
  }, [loadList, reload]);

  function act(p: ModPost, action: Action) {
    if (action === 'warn' || action === 'ban' || action === 'remove') {
      setNote('');
      setConfirm({ p, action });
      return;
    }
    void send(p, action);
  }

  async function send(p: ModPost, action: Action, text = '') {
    setBusyId(p.id);
    try {
      const r = await apiRequest(`/admin/feed/posts/${p.id}/action`, { method: 'POST', body: { action, note: text } });
      setNotice({ tone: 'ok', text: r.message });
      window.dispatchEvent(new Event(SIDEBAR_BADGES_EVENT));
      setReload((n) => n + 1);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    } finally {
      setBusyId(null);
    }
  }

  async function saveSettings(patch: Partial<{ rules: Partial<Rules>; blockedKeywords: string[]; pinnedHashtags: string[] }>) {
    try {
      const r = await apiRequest('/admin/feed/settings', { method: 'PUT', body: patch });
      setSettings(r.data);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }

  async function deleteComment(id: string) {
    try {
      const r = await apiRequest(`/admin/feed/comments/${id}`, { method: 'DELETE' });
      setComments((cur) => cur?.filter((c) => c.id !== id) ?? null);
      setNotice({ tone: 'ok', text: r.message });
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    }
  }

  const togglePin = (tag: string) => {
    if (!settings) return;
    const pinned = settings.pinnedHashtags.some((t) => t.toLowerCase() === tag.toLowerCase())
      ? settings.pinnedHashtags.filter((t) => t.toLowerCase() !== tag.toLowerCase())
      : [...settings.pinnedHashtags, tag].slice(0, 5);
    void saveSettings({ pinnedHashtags: pinned });
  };

  const counts = overview?.counts;
  const confirmText: Record<Action, string> = {
    remove: 'Post remove করবে? Author notification পাবে।',
    warn: 'User-এর কাছে warning notification যাবে; post থাকবে।',
    ban: 'Post remove হবে আর account ban হবে, সব device থেকে logout।',
    restore: '',
    dismiss: '',
  };

  return (
    <div className="mx-auto max-w-[1400px] space-y-[22px]">
      <AdminHeader
        crumb="Content › Social Feed"
        title="Social Feed Moderation"
        actions={
          <>
            {tab !== 'hashtags' && <SearchInput value={query} onChange={setQuery} placeholder={tab === 'comments' ? 'Search comments' : 'Search posts'} className="w-[222px]" />}
            <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Range" className={selectClass}>
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </>
        }
      />

      <div className="grid gap-[18px] sm:grid-cols-2 xl:grid-cols-4">
        {overview ? (
          <>
            <KpiCard icon={MessageCircle} tone="bg-brand-600/10 text-brand-600" kpi={overview.kpis.posts} label={days === 7 ? 'Posts this week' : 'Posts (30 days)'} period="vs last period" />
            <KpiCard icon={Users} tone="bg-indigo-500/10 text-indigo-500" kpi={overview.kpis.posters} label="Active posters" period="vs last period" />
            <KpiCard icon={ShieldCheck} invert tone="bg-danger/10 text-danger" kpi={overview.kpis.reported} label="Reported" period="vs last period" />
            <KpiCard icon={Sparkles} tone="bg-amber-500/10 text-amber-500" kpi={overview.kpis.autoRemoved} label="Held by spam filter" period="vs last period" />
          </>
        ) : (
          [0, 1, 2, 3].map((i) => <div key={i} className="h-[157px] animate-pulse rounded-2xl bg-white" />)
        )}
      </div>

      <Notice notice={notice} />

      <div className="grid grid-cols-1 items-start gap-[22px] xl:grid-cols-[minmax(0,1fr)_339px]">
        <div className="min-w-0 space-y-4">
          <StatusTabs tabs={TABS} value={tab} counts={counts ? { reported: counts.reported, flagged: counts.flagged, hidden: counts.hidden } : undefined} onChange={setTab} label="Moderation view" />

          {tab === 'hashtags' ? (
            <Panel title="Top hashtags (30 days)">
              {!hashtags ? (
                <div className="h-32 animate-pulse rounded-xl bg-page" />
              ) : hashtags.length === 0 ? (
                <p className="text-sm text-ink-muted">কোনো hashtag নেই।</p>
              ) : (
                <ul className="divide-y divide-line">
                  {hashtags.map((h) => {
                    const pinned = settings?.pinnedHashtags.some((t) => t.toLowerCase() === h.tag.toLowerCase());
                    return (
                      <li key={h.tag} className="flex items-center justify-between gap-3 py-3">
                        <a href={`/feed?tag=${encodeURIComponent(h.tag)}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 hover:underline">
                          #{h.tag}
                        </a>
                        <span className="flex items-center gap-3 text-sm text-ink-muted">
                          {h.posts} post
                          <Button size="sm" variant={pinned ? 'lime' : 'outline'} icon={Pin} onClick={() => togglePin(h.tag)}>
                            {pinned ? 'Pinned' : 'Pin'}
                          </Button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          ) : tab === 'comments' ? (
            <section className="space-y-3">
              {!comments ? (
                <div className="h-40 animate-pulse rounded-2xl bg-white" />
              ) : comments.length === 0 ? (
                <p className="rounded-2xl bg-white p-8 text-center text-ink-muted">কোনো comment নেই।</p>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-5">
                    <UserAvatar name={c.author?.name ?? '?'} src={c.author?.avatar ?? undefined} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">
                        <span className="font-bold text-ink">{c.author?.name ?? 'Deleted user'}</span>
                        <span className="text-ink-muted"> · {timeAgo(c.createdAt)}</span>
                      </p>
                      <p className="mt-1 whitespace-pre-line break-words text-ink">{c.text}</p>
                      {c.post && (
                        <a href={`/feed?post=${c.post.id}`} target="_blank" rel="noopener noreferrer" className="mt-1 block truncate text-xs text-ink-muted hover:underline">
                          on: {c.post.snippet}
                        </a>
                      )}
                    </div>
                    <Button size="sm" variant="ghost" className="text-danger" onClick={() => deleteComment(c.id)}>
                      Delete
                    </Button>
                  </div>
                ))
              )}
            </section>
          ) : (
            <section className="space-y-3.5">
              {!posts ? (
                <div className="h-48 animate-pulse rounded-2xl bg-white" />
              ) : posts.length === 0 ? (
                <p className="rounded-2xl bg-white p-8 text-center text-ink-muted">{tab === 'reported' ? 'কোনো open report নেই 🎉' : 'কিছু নেই।'}</p>
              ) : (
                posts.map((p) => <PostCard key={p.id} p={p} onAct={act} busy={busyId === p.id} />)
              )}
            </section>
          )}

          {next && tab !== 'hashtags' && (
            <div className="text-center">
              <Button variant="outline" size="sm" onClick={() => loadList(next)}>
                Load more
              </Button>
            </div>
          )}
        </div>

        <div className="space-y-5">
          <Panel title="Moderation rules">
            {!settings ? (
              <div className="h-48 animate-pulse rounded-xl bg-page" />
            ) : (
              <div className="-mt-2.5">
                {RULES.map((r) => (
                  <div key={r.key} title={r.description} className={toggleRowClass}>
                    <Toggle
                      label={<span className="font-normal">{r.key === 'autoHide' ? `Auto-hide after ${settings.rules.autoHideReports} reports` : r.label}</span>}
                      checked={Boolean(settings.rules[r.key])}
                      onChange={(v) => saveSettings({ rules: { [r.key]: v } })}
                    />
                    {r.key === 'autoHide' && settings.rules.autoHide && (
                      <select
                        value={settings.rules.autoHideReports}
                        onChange={(e) => saveSettings({ rules: { autoHideReports: Number(e.target.value) } })}
                        aria-label="Reports before hiding"
                        className={cn(selectClass, 'mt-2')}
                      >
                        {[3, 5, 10, 20].map((n) => (
                          <option key={n} value={n}>
                            {n} reports
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                ))}
              </div>
            )}
            <p className="mt-3 text-xs text-ink-muted">&ldquo;AI&rdquo; score এখন rule-based (blocked word, phone, link, টাকা / প্রশ্ন ফাঁসের লোভ)। ৮০% বা বেশি হলে post review-এ যায়। New user = ৭ দিনের কম পুরনো account।</p>
          </Panel>

          <Panel title="Blocked keywords">
            <div className="flex flex-wrap gap-2">
              {settings?.blockedKeywords.map((k) => (
                <span key={k} className="inline-flex items-center gap-1 rounded-[10px] bg-chip px-3 py-1.5 text-[13px] font-semibold leading-[18px] text-ink">
                  {k}
                  <button
                    type="button"
                    aria-label={`Remove ${k}`}
                    onClick={() => saveSettings({ blockedKeywords: settings.blockedKeywords.filter((x) => x !== k) })}
                    className="cursor-pointer text-ink hover:text-danger"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </span>
              ))}
            </div>
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const k = keyword.trim();
                if (!k || !settings) return;
                void saveSettings({ blockedKeywords: [...settings.blockedKeywords, k] });
                setKeyword('');
              }}
            >
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                maxLength={60}
                placeholder="প্রশ্ন ফাঁস, earn from home…"
                aria-label="New keyword"
                className="h-9 min-w-0 flex-1 rounded-[10px] border border-line px-3 text-sm placeholder:text-ink-subtle focus:border-brand-400 focus:outline-none"
              />
              <Button type="submit" variant="mint" size="sm" icon={Plus}>
                Add
              </Button>
            </form>
          </Panel>

          <Panel title="Pinned / Trending">
            <p className="-mt-2 text-[13px] leading-5 text-ink-muted">Hashtags tab থেকে trending hashtag pin করো (max 5)।</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {settings?.pinnedHashtags.length ? (
                settings.pinnedHashtags.map((t) => (
                  <button key={t} type="button" onClick={() => togglePin(t)} className="cursor-pointer rounded-lg bg-lime px-[9px] py-1 text-xs font-semibold text-forest" title="Unpin">
                    📌 #{t}
                  </button>
                ))
              ) : (
                <span className="text-sm text-ink-muted">কিছু pin করা নেই।</span>
              )}
            </div>
          </Panel>
        </div>
      </div>

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.action === 'ban' ? 'Ban user' : confirm?.action === 'warn' ? 'Warn user' : 'Remove post'}
        description={confirm ? confirmText[confirm.action] : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              variant={confirm?.action === 'warn' ? 'primary' : 'danger'}
              onClick={() => {
                const c = confirm!;
                setConfirm(null);
                void send(c.p, c.action, note.trim());
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        {confirm?.action !== 'ban' && (
          <label className="block text-sm font-semibold text-ink">
            Message to user <span className="font-normal text-ink-muted">(optional)</span>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              rows={3}
              className={textareaClass}
            />
          </label>
        )}
      </Modal>
    </div>
  );
}
