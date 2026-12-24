'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Banknote,
  FileText,
  HelpCircle,
  History,
  Loader2,
  MessageSquare,
  Mic,
  MoreHorizontal,
  Paperclip,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react';
import { CompanyAvatar, Modal } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { AiChat, AiChatSummary, AiMessage, AiUsage } from '@/lib/types';
import { AiText } from './AiText';

interface Props {
  firstName: string;
  /** "Civil" etc., for the prompts. Null before onboarding / employers. */
  technology: string | null;
  initialChats: AiChatSummary[];
  initialChat: AiChat | null;
  usage: AiUsage;
  /** Opened from a job / circular page: goes with the first message of a new chat. */
  context: { job?: string; circular?: string; label?: string } | null;
  /** Prefilled input (not sent until the user presses send). */
  draft: string;
}

const TOOLS = (tech: string): { icon: LucideIcon; title: string; desc: string; prompt: string; tone: string }[] => [
  { icon: FileText, title: 'CV Builder', desc: 'Profile থেকে ATS-friendly CV', prompt: 'আমার profile থেকে একটা ATS-friendly CV-র content বানিয়ে দাও — কী কী section, কী লিখবো।', tone: 'bg-brand-100 text-brand-700' },
  { icon: Mic, title: 'Mock Viva', desc: 'Technology-wise viva practice', prompt: `Mock viva নাও (${tech}) — একটা একটা করে প্রশ্ন করো, আমি উত্তর দিলে check করো।`, tone: 'bg-amber-100 text-amber-600' },
  { icon: HelpCircle, title: 'SAE Exam Prep', desc: 'MCQ + previous year questions', prompt: `SAE (${tech}) exam-এর জন্য ১০টা MCQ দাও, উত্তর সহ।`, tone: 'bg-violet-100 text-violet-600' },
  { icon: MessageSquare, title: 'Cover Letter', desc: 'Job অনুযায়ী auto-generate', prompt: 'আমার জন্য সবচেয়ে match করা job-এর জন্য একটা short cover letter লিখে দাও।', tone: 'bg-teal-100 text-teal-700' },
  { icon: TrendingUp, title: 'Salary Guide', desc: 'Technology ও area-wise salary', prompt: `Diploma in ${tech} fresher-এর salary কত হয়, area অনুযায়ী?`, tone: 'bg-pink-100 text-pink-600' },
];

const QUICK = (tech: string): { icon: LucideIcon; text: string }[] => [
  { icon: FileText, text: 'আমার CV review করো' },
  { icon: Mic, text: `Mock viva নাও (${tech})` },
  { icon: HelpCircle, text: 'SAE exam syllabus কী?' },
  { icon: Banknote, text: 'Diploma engineer-এর salary কত?' },
];

/** Today / This week / Earlier, by Dhaka calendar day. */
function groupChats(chats: AiChatSummary[]) {
  const day = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
  const today = Date.parse(day(new Date()));
  const groups: { label: string; items: AiChatSummary[] }[] = [
    { label: 'Today', items: [] },
    { label: 'This week', items: [] },
    { label: 'Earlier', items: [] },
  ];
  for (const c of chats) {
    const diff = Math.round((today - Date.parse(day(new Date(c.updatedAt)))) / 86_400_000);
    groups[diff <= 0 ? 0 : diff < 7 ? 1 : 2].items.push(c);
  }
  return groups.filter((g) => g.items.length);
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', ...init });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message ?? 'AI এখন উত্তর দিতে পারছে না। আবার চেষ্টা করো।');
  return json.data as T;
}

export function AskAiApp({ firstName, technology, initialChats, initialChat, usage: initialUsage, context, draft }: Props) {
  const router = useRouter();
  const tech = technology ?? 'Civil';
  const [chats, setChats] = useState(initialChats);
  const [chat, setChat] = useState<AiChat | null>(initialChat);
  const [usage, setUsage] = useState(initialUsage);
  const [text, setText] = useState(draft);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [ctx, setCtx] = useState(context);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const messages = chat?.messages ?? [];
  const left = Math.max(0, usage.limit - usage.used);
  const busy = pending !== null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, pending]);

  const setUrl = (id: string | null) => window.history.replaceState(null, '', id ? `/ai?c=${encodeURIComponent(id)}` : '/ai');

  const newChat = () => {
    setChat(null);
    setCtx(null);
    setError('');
    setText('');
    setMenuOpen(false);
    setUrl(null);
    inputRef.current?.focus();
  };

  const openChat = async (id: string) => {
    setHistoryOpen(false);
    if (id === chat?.id) return;
    setLoadingChat(true);
    setError('');
    try {
      setChat(await call<AiChat>(`/api/me/ai/chats/${encodeURIComponent(id)}`));
      setCtx(null);
      setUrl(id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingChat(false);
    }
  };

  const deleteChat = async () => {
    if (!chat) return;
    setMenuOpen(false);
    if (!window.confirm('এই chat মুছে ফেলবে?')) return;
    try {
      await call(`/api/me/ai/chats/${encodeURIComponent(chat.id)}`, { method: 'DELETE' });
      setChats((l) => l.filter((c) => c.id !== chat.id));
      newChat();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const send = async (raw?: string, fresh = false) => {
    const msg = (raw ?? text).trim();
    if (!msg || busy) return;
    if (left <= 0) {
      setError(`আজকের ${usage.limit}টা message শেষ। কাল আবার পাবে।`);
      return;
    }
    const target = fresh ? null : chat;
    if (fresh) {
      setChat(null);
      setUrl(null);
    }
    setError('');
    setPending(msg);
    if (raw === undefined) setText('');
    try {
      const body = target ? { chatId: target.id, text: msg } : { text: msg, ...(ctx?.job ? { job: ctx.job } : {}), ...(ctx?.circular ? { circular: ctx.circular } : {}) };
      const r = await call<{ chat: AiChatSummary; messages: AiMessage[]; usage: AiUsage }>('/api/me/ai/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      setChat((c) => (c && c.id === r.chat.id ? { ...c, ...r.chat, messages: [...c.messages, ...r.messages] } : { ...r.chat, messages: r.messages }));
      setChats((l) => [r.chat, ...l.filter((c) => c.id !== r.chat.id)]);
      setUsage((u) => ({ ...u, ...r.usage }));
      setCtx(null);
      setUrl(r.chat.id);
    } catch (e) {
      setError((e as Error).message);
      if (raw === undefined) setText(msg);
    } finally {
      setPending(null);
    }
  };

  const history = (
    <>
      <button
        type="button"
        onClick={() => {
          newChat();
          setHistoryOpen(false);
        }}
        className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-600 text-[15px] font-semibold text-white hover:bg-brand-700"
      >
        <Plus className="h-[18px] w-[18px]" aria-hidden /> New Chat
      </button>
      {chats.length === 0 ? (
        <p className="mt-5 px-2 text-sm text-ink-muted">এখনো কোনো chat নেই। নিচে একটা প্রশ্ন করো!</p>
      ) : (
        groupChats(chats).map((g) => (
          <div key={g.label} className="mt-4">
            <p className="px-3 text-xs font-bold uppercase tracking-[0.08em] text-ink-subtle">{g.label}</p>
            <ul className="mt-1.5">
              {g.items.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => openChat(c.id)}
                    aria-current={chat?.id === c.id ? 'page' : undefined}
                    className={cn(
                      'flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-[11px] text-left text-sm',
                      chat?.id === c.id ? 'bg-brand-100 font-semibold text-brand-700' : 'text-ink-soft hover:bg-page',
                    )}
                  >
                    <MessageSquare className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="truncate">{c.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </>
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[280px_minmax(0,1fr)_300px]">
      {/* History */}
      <aside aria-label="Chat history" className="hidden self-start rounded-2xl border border-line bg-white p-[18px] shadow-card xl:block">
        {history}
      </aside>

      {/* Chat */}
      <section aria-label="Jobpi AI chat" className="flex h-[calc(100dvh-8.5rem)] min-h-[560px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-card">
        <header className="flex items-center gap-3 border-b border-line px-4 py-4 sm:px-6">
          <button type="button" onClick={() => router.back()} aria-label="Back" className="hidden h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-page sm:flex">
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </button>
          <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-forest text-lime">
            <Sparkles className="h-6 w-6" aria-hidden />
            <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-brand-500" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[17px] font-bold leading-6 text-ink">Jobpi AI Assistant</h1>
            <p className="truncate text-[13px] text-brand-600">Diploma career-এর জন্য trained · বাংলা ও English</p>
          </div>
          <button type="button" onClick={() => setHistoryOpen(true)} aria-label="Chat history" className="flex h-9 w-9 items-center justify-center rounded-lg text-ink hover:bg-page xl:hidden">
            <History className="h-5 w-5" aria-hidden />
          </button>
          <button type="button" onClick={newChat} aria-label="New chat" title="New chat" className="flex h-9 w-9 items-center justify-center rounded-lg text-ink hover:bg-page">
            <RefreshCw className="h-5 w-5" aria-hidden />
          </button>
          <div className="relative">
            <button type="button" onClick={() => setMenuOpen((o) => !o)} aria-label="More" aria-expanded={menuOpen} className="flex h-9 w-9 items-center justify-center rounded-lg text-ink hover:bg-page">
              <MoreHorizontal className="h-5 w-5" aria-hidden />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-10 z-20 w-44 overflow-hidden rounded-xl border border-line bg-white py-1 text-sm shadow-soft-lg">
                <button type="button" onClick={newChat} className="flex w-full items-center gap-2 px-4 py-2.5 hover:bg-page">
                  <Plus className="h-4 w-4" aria-hidden /> New chat
                </button>
                <button type="button" onClick={deleteChat} disabled={!chat} className="flex w-full items-center gap-2 px-4 py-2.5 text-danger hover:bg-danger-soft disabled:opacity-40">
                  <Trash2 className="h-4 w-4" aria-hidden /> Delete chat
                </button>
              </div>
            )}
          </div>
        </header>

        <div className="flex-1 space-y-[22px] overflow-y-auto bg-gradient-to-b from-white to-page/70 px-4 py-6 sm:px-7" aria-live="polite" aria-busy={busy || loadingChat}>
          {loadingChat ? (
            <p className="flex items-center gap-2 text-sm text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading chat…
            </p>
          ) : (
            <>
              <AiBubble>
                <AiText text={`আসসালামু আলাইকুম ${firstName}! আমি Jobpi AI 👋 job খোঁজা, CV ঠিক করা, viva আর SAE exam prep — সবকিছুতে সাহায্য করতে পারি। কী জানতে চাও?`} />
              </AiBubble>
              {ctx?.label && !chat && (
                <p className="text-center text-sm text-ink-muted">
                  এই chat <span className="font-semibold text-ink">{ctx.label}</span> নিয়ে — প্রথম message-এর সাথে AI details পাবে।
                </p>
              )}
              {messages.map((m) =>
                m.role === 'user' ? <UserBubble key={m.id} text={m.text} /> : <AssistantMessage key={m.id} m={m} />,
              )}
              {pending && (
                <>
                  <UserBubble text={pending} />
                  <AiBubble>
                    <span className="flex gap-1.5 py-1" aria-label="Jobpi AI is typing">
                      {[0, 1, 2].map((i) => (
                        <span key={i} className="h-2.5 w-2.5 animate-bounce rounded-full bg-brand-500" style={{ animationDelay: `${i * 150}ms` }} />
                      ))}
                    </span>
                  </AiBubble>
                </>
              )}
            </>
          )}
          <div ref={endRef} />
        </div>

        <div className="bg-white px-4 pb-4 pt-1 sm:px-7">
          <div className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-2.5 sm:overflow-visible sm:px-0">
            {QUICK(tech).map((qp) => (
              <button
                key={qp.text}
                type="button"
                disabled={busy}
                onClick={() => send(qp.text)}
                className="inline-flex h-[50px] shrink-0 cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-white px-4 text-left text-sm font-medium text-ink hover:border-brand-400 hover:bg-brand-50 disabled:opacity-50"
              >
                <qp.icon className="h-[18px] w-[18px] shrink-0 text-brand-600" aria-hidden />
                <span className="truncate">{qp.text}</span>
              </button>
            ))}
          </div>
          {error && (
            <p role="alert" className="mb-2 text-sm text-danger">
              {error}
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex items-end gap-2 rounded-2xl border border-line px-3 py-2 focus-within:border-brand-400"
          >
            <button type="button" aria-disabled title="File attach — শীঘ্রই আসছে" className="flex h-11 w-9 cursor-not-allowed items-center justify-center text-ink-muted">
              <Paperclip className="h-5 w-5" aria-hidden />
              <span className="sr-only">Attach file (coming soon)</span>
            </button>
            <label htmlFor="ai-input" className="sr-only">
              Ask Jobpi AI
            </label>
            <textarea
              id="ai-input"
              ref={inputRef}
              rows={1}
              value={text}
              maxLength={2000}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder="যেকোনো প্রশ্ন করো... (বাংলা বা English)"
              className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-[15px] text-ink placeholder:text-ink-muted focus:outline-none"
            />
            <button type="button" aria-disabled title="Voice — শীঘ্রই আসছে" className="flex h-11 w-9 cursor-not-allowed items-center justify-center text-ink-muted">
              <Mic className="h-5 w-5" aria-hidden />
              <span className="sr-only">Voice input (coming soon)</span>
            </button>
            <button
              type="submit"
              disabled={busy || !text.trim()}
              aria-label="Send"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl bg-brand-600 text-white hover:bg-brand-700 disabled:cursor-default disabled:opacity-50"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Send className="h-5 w-5" aria-hidden />}
            </button>
          </form>
          <p className="mt-2 text-center text-xs text-ink-muted">Jobpi AI can make mistakes. Govt circular-এর তথ্য official notice থেকে মিলিয়ে নাও।</p>
        </div>
      </section>

      {/* Tools + limit */}
      <aside className="space-y-6" aria-label="AI career tools">
        <section className="rounded-2xl border border-line bg-white p-[22px] shadow-card">
          <h2 className="text-[17px] font-bold text-ink">AI Career Tools</h2>
          <ul className="mt-3 space-y-2.5">
            {TOOLS(tech).map((t) => (
              <li key={t.title}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => send(t.prompt, true)}
                  className="flex w-full cursor-pointer items-center gap-3.5 rounded-[14px] border border-line px-3.5 py-3 text-left hover:border-brand-400 hover:bg-brand-50 disabled:opacity-50"
                >
                  <span className={cn('flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl', t.tone)}>
                    <t.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold leading-5 text-ink">{t.title}</span>
                    <span className="mt-0.5 block text-[13px] leading-[17px] text-ink-muted">{t.desc}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl bg-forest p-[22px] text-white" aria-label="Daily limit">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Daily limit</h2>
            <p className="text-base font-bold text-lime">
              {usage.used} / {usage.limit}
            </p>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuemin={0} aria-valuemax={usage.limit} aria-valuenow={usage.used} aria-label="AI messages used today">
            <span className="block h-full rounded-full bg-lime" style={{ width: `${Math.min(100, (usage.used / usage.limit) * 100)}%` }} />
          </div>
          <p className="mt-3.5 text-[13px] leading-5 text-white/70">
            Students-দের জন্য free। প্রতিদিন রাত ১২টায় নতুন করে শুরু।{' '}
            <Link href="/pricing" className="font-semibold text-lime hover:underline">
              Unlimited-এর জন্য Pro নাও।
            </Link>
          </p>
          {usage.live === false && <p className="mt-3 rounded-lg bg-white/10 px-3 py-2 text-xs text-white/80">Demo mode: server-এ AI key set করা নেই, তাই built-in উত্তর আসছে।</p>}
        </section>
      </aside>

      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title="Chat history">
        {history}
      </Modal>
    </div>
  );
}

function AiBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px] bg-brand-100 text-brand-600" aria-hidden>
        <Sparkles className="h-4 w-4" />
      </span>
      <div className="min-w-0 max-w-[85%] rounded-2xl rounded-tl-[6px] border border-line bg-white px-[18px] py-3.5 text-[15px] leading-[25px] text-ink shadow-card sm:max-w-[78%]">{children}</div>
    </div>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[85%] whitespace-pre-line break-words rounded-2xl rounded-tr-[6px] bg-brand-600 px-[18px] py-3.5 text-[15px] leading-[25px] text-white sm:max-w-[78%]">{text}</p>
    </div>
  );
}

function AssistantMessage({ m }: { m: AiMessage }) {
  return (
    <AiBubble>
      {m.text && <AiText text={m.text} />}
      {m.cards.length > 0 && (
        <ul className="mt-3 space-y-2.5">
          {m.cards.map((c) => (
            <li key={`${c.type}-${c.id}`}>
              <Link href={c.href} className="flex items-center gap-3 rounded-[14px] border border-line bg-page px-3.5 py-3 hover:border-brand-400">
                <CompanyAvatar name={c.title} initials={c.initials} color={c.color} size="md" className={c.type === 'circular' ? '!h-10 !w-10 !text-xs' : '!h-10 !w-10'} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold leading-5 text-ink">{c.title}</span>
                  <span className="block truncate text-[13px] leading-5 text-ink-muted">{c.subtitle}</span>
                </span>
                {c.score != null && <span className="text-[15px] font-bold text-brand-600">{c.score}%</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {m.tip && (
        <p className="mt-2.5 rounded-xl bg-lime px-3.5 py-2.5 text-sm leading-6 text-forest">
          💡 <strong>Tip:</strong> {m.tip}
        </p>
      )}
      {m.offline && <p className="mt-3 text-xs text-ink-muted">Built-in উত্তর (AI key ছাড়া)</p>}
    </AiBubble>
  );
}
