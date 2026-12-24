'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { ArrowLeft, MessagesSquare, Paperclip, Plus, Search, Send, Sparkles, X } from 'lucide-react';
import { refreshUnreadCounts } from '@/components/site/unreadCounts';
import { Badge, Button, EmptyState, FilterChips, Input, Modal, UserAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { ConversationSummary, ConversationThread } from '@/lib/db';
import type { Message } from '@/lib/types';
import { MessageList } from './MessageList';
import { ThreadSidebar } from './ThreadSidebar';
import { listTime, others, STAGE_LABEL, threadName, threadSubtitle } from './shared';

type Filter = 'all' | 'recruiters' | 'unread' | 'groups';
const THREAD_POLL = 8_000;
const LIST_POLL = 30_000;
const QUICK_REPLIES = ['Ha, confirm korchi', 'Onno somoy deya jabe?'];

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', ...init });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Kichu ekta vul hoyeche.');
  return json.data as T;
}

export function ChatApp({
  me,
  role,
  initialConversations,
  initialThread,
}: {
  me: string;
  role: 'student' | 'employer';
  initialConversations: ConversationSummary[];
  initialThread: ConversationThread | null;
}) {
  const [convs, setConvs] = useState(initialConversations);
  const [thread, setThread] = useState(initialThread);
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, startSend] = useTransition();
  const [newChat, setNewChat] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const activeId = thread?.conversation.id ?? null;

  /* ---- read receipts */
  const markRead = useCallback(async (id: string) => {
    setConvs((l) => l.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
    await fetch(`/api/me/conversations/${id}/read`, { method: 'POST' }).catch(() => {});
    refreshUnreadCounts();
  }, []);

  useEffect(() => {
    if (initialThread && initialThread.conversation.unread > 0) markRead(initialThread.conversation.id);
  }, [initialThread, markRead]);

  /* ---- open a thread */
  const open = async (id: string) => {
    if (id === activeId) return;
    setError('');
    setLoading(true);
    window.history.replaceState(null, '', `/messages?c=${id}`);
    try {
      const t = await call<ConversationThread>(`/api/me/conversations/${id}`);
      setThread(t);
      setText('');
      setFile(null);
      if (t.conversation.unread > 0) markRead(id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const close = () => {
    setThread(null);
    window.history.replaceState(null, '', '/messages');
  };

  /* ---- polling: new messages in the open thread, and the list */
  const appendNew = useCallback(
    (incoming: Message[]) => {
      if (!incoming.length) return;
      setThread((t) => {
        if (!t) return t;
        const seen = new Set(t.messages.map((m) => m.id));
        const fresh = incoming.filter((m) => !seen.has(m.id));
        return fresh.length ? { ...t, messages: [...t.messages, ...fresh] } : t;
      });
    },
    [],
  );

  useEffect(() => {
    if (!activeId) return;
    const tick = async () => {
      if (document.visibilityState === 'hidden') return;
      const last = thread?.messages[thread.messages.length - 1]?.createdAt;
      try {
        const t = await call<ConversationThread>(`/api/me/conversations/${activeId}${last ? `?after=${encodeURIComponent(last)}` : ''}`);
        if (t.messages.some((m) => m.senderId !== me)) markRead(activeId);
        appendNew(t.messages);
        setThread((cur) => (cur && cur.conversation.id === activeId ? { ...cur, conversation: { ...t.conversation, unread: 0 } } : cur));
      } catch {
        /* next tick */
      }
    };
    const timer = window.setInterval(tick, THREAD_POLL);
    return () => window.clearInterval(timer);
  }, [activeId, thread?.messages, me, appendNew, markRead]);

  useEffect(() => {
    const tick = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const list = await call<ConversationSummary[]>('/api/me/conversations');
        setConvs(list.map((c) => (c.id === activeId ? { ...c, unread: 0 } : c)));
      } catch {
        /* next tick */
      }
    };
    const timer = window.setInterval(tick, LIST_POLL);
    return () => window.clearInterval(timer);
  }, [activeId]);

  /* ---- send */
  // "AI reply suggest" (Step 19): 3 replies from Jobpi AI; one tap puts it in the box.
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggesting, setSuggesting] = useState(false);
  useEffect(() => setSuggestions([]), [activeId]);
  const suggest = async () => {
    if (!activeId) return;
    setSuggesting(true);
    setError('');
    try {
      const r = await call<{ suggestions: string[] }>('/api/me/ai/reply-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conversationId: activeId }),
      });
      setSuggestions(r.suggestions);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSuggesting(false);
    }
  };

  const send = (body?: string) => {
    const msg = (body ?? text).trim();
    if (!activeId || (!msg && !file)) return;
    setError('');
    startSend(async () => {
      try {
        let init: RequestInit;
        if (file) {
          const fd = new FormData();
          fd.append('text', msg);
          fd.append('file', file);
          init = { method: 'POST', body: fd };
        } else {
          init = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: msg }) };
        }
        const m = await call<Message>(`/api/me/conversations/${activeId}/messages`, init);
        appendNew([m]);
        if (body === undefined) setText('');
        setFile(null);
        const preview = m.kind === 'file' ? `📎 ${m.file?.name ?? 'File'}` : m.text;
        setConvs((l) => {
          const cur = l.find((c) => c.id === activeId);
          if (!cur) return l;
          const updated = { ...cur, lastMessage: { text: preview, senderId: me, kind: m.kind, at: m.createdAt }, updatedAt: m.createdAt };
          return [updated, ...l.filter((c) => c.id !== activeId)];
        });
      } catch (e) {
        setError((e as Error).message);
      }
    });
  };

  const respondInvite = async (m: Message, status: 'accepted' | 'reschedule') => {
    setError('');
    try {
      const saved = await call<Message>(`/api/me/messages/${m.id}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      setThread((t) => (t ? { ...t, messages: t.messages.map((x) => (x.id === saved.id ? saved : x)) } : t));
      const t = await call<ConversationThread>(`/api/me/conversations/${m.conversationId}?after=${encodeURIComponent(m.createdAt)}`);
      appendNew(t.messages);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const loadOlder = async () => {
    if (!thread?.messages.length) return;
    try {
      const t = await call<ConversationThread>(
        `/api/me/conversations/${thread.conversation.id}?before=${encodeURIComponent(thread.messages[0].createdAt)}`,
      );
      setThread((cur) => (cur ? { ...cur, messages: [...t.messages, ...cur.messages], hasMore: t.hasMore } : cur));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  /* ---- list */
  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return convs.filter((c) => {
      if (filter === 'recruiters' && c.kind !== 'recruiter') return false;
      if (filter === 'groups' && c.kind !== 'group') return false;
      if (filter === 'unread' && !c.unread) return false;
      if (!term) return true;
      const hay = [threadName(c, me, role), c.company?.name, c.job?.title, c.lastMessage?.text].join(' ').toLowerCase();
      return hay.includes(term);
    });
  }, [convs, filter, q, me, role]);

  const active = thread?.conversation ?? null;
  const other = active ? others(active, me)[0] : null;

  return (
    <div className="grid grid-cols-1 h-[calc(100dvh-72px-3rem)] min-h-[560px] overflow-hidden rounded-3xl border border-line bg-white shadow-card md:grid-cols-[340px_minmax(0,1fr)] xl:grid-cols-[340px_minmax(0,1fr)_300px]">
      {/* ---------------- conversation list */}
      <aside className={cn('flex min-h-0 flex-col border-line md:border-r', active && 'hidden md:flex')}>
        <div className="flex items-center justify-between px-5 pb-4 pt-6">
          <h1 className="text-2xl font-extrabold tracking-tight text-forest">Messages</h1>
          {role === 'student' && (
            <Button variant="mint" size="icon" aria-label="New message" onClick={() => setNewChat(true)}>
              <Plus className="h-5 w-5" aria-hidden />
            </Button>
          )}
        </div>
        <div className="flex flex-col gap-3 px-5 pb-4">
          <Input icon={Search} type="search" aria-label="Search messages" placeholder="Search messages…" value={q} onChange={(e) => setQ(e.target.value)} />
          <FilterChips<Filter>
            aria-label="Filter conversations"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'recruiters', label: role === 'employer' ? 'Applicants' : 'Recruiters' },
              { value: 'unread', label: 'Unread' },
              { value: 'groups', label: 'Groups' },
            ]}
          />
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {shown.length === 0 && (
            <li className="px-5 py-10 text-center text-sm text-ink-muted">
              {convs.length ? 'Ei filter-e kono chat nai.' : role === 'employer' ? 'Applicants board theke candidate-ke message koro.' : 'Ekhono kono message nai.'}
            </li>
          )}
          {shown.map((c) => {
            const p = others(c, me)[0];
            const selected = c.id === activeId;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  onClick={() => open(c.id)}
                  aria-current={selected ? 'true' : undefined}
                  className={cn(
                    'flex w-full items-start gap-3 border-l-4 px-5 py-4 text-left transition-colors',
                    selected ? 'border-brand-600 bg-brand-50' : 'border-transparent hover:bg-page',
                  )}
                >
                  <UserAvatar name={c.kind === 'group' ? c.title || 'Group' : (p?.name ?? 'User')} src={c.kind === 'group' ? undefined : (p?.avatar ?? undefined)} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-bold text-ink">{threadName(c, me, role)}</span>
                      {c.lastMessage && (
                        <span className={cn('shrink-0 text-xs', c.unread ? 'font-semibold text-brand-600' : 'text-ink-subtle')}>
                          {listTime(c.lastMessage.at)}
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-xs text-ink-muted">{threadSubtitle(c, me, role)}</span>
                    <span className="mt-0.5 flex items-center gap-2">
                      <span className={cn('flex-1 truncate text-sm', c.unread ? 'font-semibold text-ink' : 'text-ink-muted')}>
                        {c.lastMessage ? `${c.lastMessage.senderId === me ? 'You: ' : ''}${c.lastMessage.text}` : 'No messages yet'}
                      </span>
                      {c.unread > 0 && (
                        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-[11px] font-bold text-white">
                          {c.unread}
                          <span className="sr-only"> unread</span>
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* ---------------- chat */}
      <section className={cn('flex min-h-0 flex-col', !active && 'hidden md:flex')} aria-label="Chat">
        {!active ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <EmptyState icon={MessagesSquare} title={loading ? 'Loading…' : 'Ekta chat bachai koro'} description="Recruiter-er message, interview invitation ar group chat ekhane." />
          </div>
        ) : (
          <>
            <header className="flex items-center gap-3 border-b border-line px-5 py-4">
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Back to conversations" onClick={close}>
                <ArrowLeft className="h-5 w-5" aria-hidden />
              </Button>
              <UserAvatar name={active.kind === 'group' ? active.title : (other?.name ?? 'User')} src={active.kind === 'group' ? undefined : (other?.avatar ?? undefined)} />
              <div className="min-w-0">
                <h2 className="truncate font-bold text-ink">{threadName(active, me, role)}</h2>
                <p className="truncate text-sm text-brand-600">{threadSubtitle(active, me, role)}</p>
              </div>
            </header>

            {active.kind === 'recruiter' && active.job && (
              <div className="mx-5 mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-dashed border-brand-300 bg-brand-50/50 px-4 py-3 text-sm">
                <span className="text-ink-muted">Regarding:</span>
                <span className="font-bold text-ink">{active.job.title}</span>
                {active.application && <Badge variant={active.application.stage === 'rejected' ? 'danger' : 'success'}>{STAGE_LABEL[active.application.stage]}</Badge>}
                <a
                  href={role === 'employer' ? `/employer/jobs/${active.job.id}/applicants` : `/jobs/${active.job.slug}`}
                  className="ml-auto font-semibold text-brand-600 hover:underline"
                >
                  {role === 'employer' ? 'Applicants board' : 'View Job'}
                </a>
              </div>
            )}

            <MessageList
              key={active.id}
              me={me}
              role={role}
              conversation={active}
              messages={thread!.messages}
              hasMore={thread!.hasMore}
              onLoadOlder={loadOlder}
              onInvite={respondInvite}
            />

            <div className="border-t border-line px-5 py-4">
              {error && (
                <p role="alert" className="mb-2 text-sm text-danger">
                  {error}
                </p>
              )}
              {role === 'student' && active.kind === 'recruiter' && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {QUICK_REPLIES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      disabled={sending}
                      onClick={() => send(r)}
                      className="rounded-full border border-brand-300 px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50"
                    >
                      {r}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={suggesting}
                    onClick={suggest}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand-300 px-3 py-1.5 text-sm font-semibold text-brand-700 hover:bg-brand-50 disabled:opacity-50"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden /> {suggesting ? 'Bhabchi…' : 'AI reply suggest'}
                  </button>
                </div>
              )}
              {suggestions.length > 0 && (
                <div className="mb-3 rounded-xl bg-brand-50 p-3">
                  <p className="mb-2 text-xs font-semibold text-brand-700">Jobpi AI suggestion — chap dile box-e boshbe:</p>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => {
                          setText(s);
                          setSuggestions([]);
                        }}
                        className="rounded-full bg-white px-3 py-1.5 text-left text-sm text-ink shadow-card hover:text-brand-700"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {file && (
                <p className="mb-2 inline-flex items-center gap-2 rounded-lg bg-page px-3 py-1.5 text-sm text-ink">
                  <Paperclip className="h-4 w-4" aria-hidden /> {file.name}
                  <button type="button" aria-label="Remove file" onClick={() => setFile(null)} className="text-ink-muted hover:text-danger">
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </p>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
                className="flex items-center gap-2 rounded-2xl border border-line bg-white p-1.5 pl-3 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100"
              >
                <input
                  ref={fileRef}
                  type="file"
                  hidden
                  accept=".pdf,.jpg,.jpeg,.png,.docx"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    e.target.value = '';
                    if (f && f.size > 5 * 1024 * 1024) return setError('File 5 MB-er beshi hote parbe na.');
                    setFile(f);
                  }}
                />
                <button type="button" aria-label="Attach file" onClick={() => fileRef.current?.click()} className="rounded-lg p-2 text-ink-muted hover:bg-page hover:text-ink">
                  <Paperclip className="h-5 w-5" aria-hidden />
                </button>
                <label htmlFor="chat-input" className="sr-only">
                  Message
                </label>
                <input
                  id="chat-input"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={2000}
                  placeholder="Message likhun…"
                  autoComplete="off"
                  className="min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-subtle focus:outline-none"
                />
                <Button type="submit" size="icon" aria-label="Send" disabled={sending || (!text.trim() && !file)}>
                  <Send className="h-5 w-5" aria-hidden />
                </Button>
              </form>
            </div>
          </>
        )}
      </section>

      {/* ---------------- details */}
      {active && <ThreadSidebar me={me} role={role} conversation={active} messages={thread!.messages} />}

      <NewChatModal open={newChat} onClose={() => setNewChat(false)} onStarted={(id) => {
        setNewChat(false);
        call<ConversationSummary[]>('/api/me/conversations').then(setConvs).catch(() => {});
        open(id);
      }} />
    </div>
  );
}

function NewChatModal({ open, onClose, onStarted }: { open: boolean; onClose: () => void; onStarted: (id: string) => void }) {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [busy, start] = useTransition();
  const submit = () =>
    start(async () => {
      setError('');
      try {
        const { id } = await call<{ id: string }>('/api/me/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: username.replace(/^@/, '') }),
        });
        setUsername('');
        onStarted(id);
      } catch (e) {
        setError((e as Error).message);
      }
    });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New message"
      description="Onno diploma student-ke message koro (tar username diye)."
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy || !username.trim()}>
            Start chat
          </Button>
        </>
      }
    >
      <Input label="Username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. tanvir-sarkar" error={error || undefined} />
    </Modal>
  );
}
