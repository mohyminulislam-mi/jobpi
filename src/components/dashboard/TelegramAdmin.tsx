'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ChevronLeft, RefreshCw, Send, Unplug } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { timeAgo } from '@/lib/format';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Choice';
import { AdminHeader, inputClass, labelClass, Notice, Panel, StatusText, type NoticeState } from './adminUi';

type PostStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'skipped';

interface TelegramState {
  enabled: boolean;
  hasToken: boolean;
  botUsername: string;
  chatId: string;
  chatTitle: string;
  siteUrl: string;
  siteUrlPublic: boolean;
  counts: { sent: number; pending: number; failed: number };
  recent: { jobId: string; title: string; slug: string | null; status: PostStatus; error: string; at: string }[];
}

const STATUS: Record<PostStatus, { label: string; tone: 'green' | 'amber' | 'red' | 'gray' }> = {
  sent: { label: 'Posted', tone: 'green' },
  pending: { label: 'Queued', tone: 'amber' },
  sending: { label: 'Sending', tone: 'amber' },
  failed: { label: 'Failed', tone: 'red' },
  skipped: { label: 'Skipped', tone: 'gray' },
};

const STEPS = [
  'Telegram-এ @BotFather খুলে /newbot পাঠাও। Bot-এর নাম দিলে একটা token পাবে।',
  'তোমার channel → Administrators → Add Admin → bot-টা add করো, "Post messages" on রাখো।',
  'নিচে token আর channel-এর নাম (@channelname) দিয়ে Save করো।',
];

/** Site Settings → Telegram: approved jobs go to the channel by themselves. */
export default function TelegramAdmin() {
  const [state, setState] = useState<TelegramState | null>(null);
  const [token, setToken] = useState('');
  const [chatId, setChatId] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState<'save' | 'test' | 'send' | 'disconnect' | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);

  function apply(data: TelegramState) {
    setState(data);
    setToken('');
    setChatId(data.chatId);
    // First setup: saving should also switch it on
    setEnabled(data.hasToken ? data.enabled : true);
  }

  useEffect(() => {
    apiRequest('/admin/telegram')
      .then((res) => apply(res.data))
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'Failed to load Telegram settings.'));
  }, []);

  async function run(name: NonNullable<typeof busy>, endpoint: string, method: string, body?: unknown) {
    setBusy(name);
    setNotice(null);
    try {
      const res = await apiRequest(endpoint, { method, ...(body ? { body } : {}) });
      if (res.data) apply(res.data);
      setNotice({ tone: 'ok', text: res.message || 'Done.' });
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Action failed.' });
    } finally {
      setBusy(null);
    }
  }

  function save(e: FormEvent) {
    e.preventDefault();
    void run('save', '/admin/telegram', 'PUT', {
      enabled,
      ...(token.trim() ? { botToken: token.trim() } : {}),
      ...(chatId.trim() ? { chatId: chatId.trim() } : {}),
    });
  }

  function disconnect() {
    if (!window.confirm('Telegram disconnect করবে? Bot token মুছে যাবে, নতুন job আর channel-এ যাবে না।')) return;
    void run('disconnect', '/admin/telegram', 'DELETE');
  }

  if (loadError) return <p className="rounded-2xl bg-danger-soft px-6 py-5 text-danger">{loadError}</p>;

  const connected = Boolean(state?.hasToken && state.chatId);
  const waiting = state ? state.counts.pending + state.counts.failed : 0;

  return (
    <div className="mx-auto max-w-[1400px] space-y-[22px]">
      <AdminHeader
        crumb="System › Settings › Telegram"
        title="Telegram auto-post"
        actions={
          <Button size="sm" variant="outline" href="/dashboard/settings" icon={ChevronLeft}>
            Site Settings
          </Button>
        }
      />
      <Notice notice={notice} />

      {!state ? (
        <div className="h-96 animate-pulse rounded-2xl bg-white" />
      ) : (
        <div className="grid grid-cols-1 items-start gap-[21px] xl:grid-cols-2">
          <Panel
            title="Bot & channel"
            aside={
              <StatusText tone={!connected ? 'gray' : state.enabled ? 'green' : 'amber'}>
                {!connected ? 'Not connected' : state.enabled ? 'Auto-post on' : 'Auto-post off'}
              </StatusText>
            }
          >
            {!connected && (
              <ol className="mb-5 list-decimal space-y-1.5 rounded-xl bg-page py-4 pl-9 pr-4 text-sm leading-6 text-ink-soft">
                {STEPS.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            )}
            {!state.siteUrlPublic && (
              <p className="mb-5 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
                Job link এখন <b>{state.siteUrl}</b> দিয়ে যাবে — channel থেকে কেউ খুলতে পারবে না। Live server-এর env-এ SITE_URL=https://… দাও।
              </p>
            )}
            <form onSubmit={save} className="space-y-4" noValidate>
              <label className="block">
                <span className={labelClass}>Bot token</span>
                <input
                  type="password"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder={state.hasToken ? 'Saved — বদলাতে চাইলে নতুন token দাও' : '123456789:AAE…'}
                  autoComplete="off"
                  spellCheck={false}
                  className={inputClass}
                />
                <span className="mt-1 block text-xs text-ink-muted">
                  {state.botUsername ? `Bot: @${state.botUsername} · ` : ''}Token encrypt হয়ে save হয়, আর কখনো দেখানো হয় না।
                </span>
              </label>
              <label className="block">
                <span className={labelClass}>Channel</span>
                <input
                  value={chatId}
                  onChange={(e) => setChatId(e.target.value)}
                  placeholder="@channelname"
                  autoComplete="off"
                  spellCheck={false}
                  className={inputClass}
                />
                <span className="mt-1 block text-xs text-ink-muted">
                  {state.chatTitle ? `Channel: ${state.chatTitle} · ` : ''}Private channel হলে -100 দিয়ে শুরু ID দাও।
                </span>
              </label>
              <Toggle checked={enabled} onChange={setEnabled} label="Job approve হলে নিজে থেকে post হবে" />
              <div className="flex flex-wrap gap-2.5 border-t border-line pt-4">
                <Button type="submit" size="sm" disabled={busy !== null}>
                  {busy === 'save' ? 'Checking…' : 'Save'}
                </Button>
                {connected && (
                  <>
                    <Button size="sm" variant="outline" icon={Send} disabled={busy !== null} onClick={() => run('test', '/admin/telegram/test', 'POST')}>
                      {busy === 'test' ? 'Sending…' : 'Send test message'}
                    </Button>
                    <Button size="sm" variant="ghost" icon={Unplug} className="text-danger" disabled={busy !== null} onClick={disconnect}>
                      Disconnect
                    </Button>
                  </>
                )}
              </div>
            </form>
          </Panel>

          <Panel
            title="Recent posts"
            aside={
              waiting > 0 && state.enabled ? (
                <Button size="sm" variant="outline" icon={RefreshCw} disabled={busy !== null} onClick={() => run('send', '/admin/telegram/send-pending', 'POST')}>
                  {busy === 'send' ? 'Sending…' : `Send pending (${waiting})`}
                </Button>
              ) : undefined
            }
          >
            <p className="text-sm text-ink-muted">
              {state.counts.sent} posted · {state.counts.pending} queued · {state.counts.failed} failed
            </p>
            {state.recent.length === 0 ? (
              <p className="mt-4 rounded-xl bg-page px-4 py-6 text-center text-sm text-ink-muted">
                এখনো কোনো job post হয়নি। Jobs page থেকে job approve করলেই এখানে দেখাবে।
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {state.recent.map((p) => (
                  <li key={p.jobId} className="flex items-start justify-between gap-4 py-3">
                    <div className="min-w-0">
                      {p.slug ? (
                        <Link href={`/jobs/${p.slug}`} target="_blank" className="block truncate text-sm font-semibold text-ink hover:text-brand-700">
                          {p.title}
                        </Link>
                      ) : (
                        <p className="truncate text-sm font-semibold text-ink-muted">{p.title}</p>
                      )}
                      <p className="break-words text-xs text-ink-muted">
                        {timeAgo(p.at)}
                        {p.error && ` · ${p.error}`}
                      </p>
                    </div>
                    <StatusText tone={STATUS[p.status].tone}>{STATUS[p.status].label}</StatusText>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}
    </div>
  );
}
