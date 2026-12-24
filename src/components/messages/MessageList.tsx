'use client';

import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { CalendarDays, CheckCheck, Clock, FileText, MapPin } from 'lucide-react';
import { UserAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { ConversationSummary } from '@/lib/db';
import type { Message } from '@/lib/types';
import { bubbleTime, dayKey, dayLabel, fileSize, inviteTime } from './shared';

export function MessageList({
  me,
  role,
  conversation,
  messages,
  hasMore,
  onLoadOlder,
  onInvite,
}: {
  me: string;
  role: 'student' | 'employer';
  conversation: ConversationSummary;
  messages: Message[];
  hasMore: boolean;
  onLoadOlder: () => Promise<void>;
  onInvite: (m: Message, status: 'accepted' | 'reschedule') => Promise<void>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const lastId = useRef<string | null>(null);
  const [busyInvite, setBusyInvite] = useState<string | null>(null);
  const people = new Map(conversation.participants.map((p) => [p.id, p]));
  // Read by everyone else (for the ✓✓ on my messages).
  const othersIds = conversation.participants.filter((p) => p.id !== me).map((p) => p.id);

  // Stick to the bottom when a new message arrives at the end (not when older ones load on top).
  useLayoutEffect(() => {
    const el = box.current;
    const newest = messages[messages.length - 1]?.id ?? null;
    if (el && newest !== lastId.current) el.scrollTop = el.scrollHeight;
    lastId.current = newest;
  }, [messages]);

  // Keep the scroll position when older messages are prepended.
  const prevHeight = useRef(0);
  const older = async () => {
    prevHeight.current = box.current?.scrollHeight ?? 0;
    await onLoadOlder();
  };
  useEffect(() => {
    const el = box.current;
    if (el && prevHeight.current) {
      el.scrollTop += el.scrollHeight - prevHeight.current;
      prevHeight.current = 0;
    }
  }, [messages.length]);

  return (
    <div ref={box} className="min-h-0 flex-1 overflow-y-auto bg-page/40 px-6 py-5" aria-live="polite" aria-relevant="additions">
      {hasMore && (
        <div className="mb-4 text-center">
          <button type="button" onClick={older} className="text-sm font-semibold text-brand-600 hover:underline">
            Load older messages
          </button>
        </div>
      )}
      {messages.length === 0 && <p className="py-10 text-center text-sm text-ink-muted">এখনো কোনো message নেই। Hello বলো 👋</p>}
      <ol className="flex flex-col gap-4">
        {messages.map((m, i) => {
          const mine = m.senderId === me;
          const newDay = i === 0 || dayKey(messages[i - 1].createdAt) !== dayKey(m.createdAt);
          const sender = people.get(m.senderId);
          const seen = mine && othersIds.length > 0 && othersIds.every((id) => m.readBy.includes(id));
          return (
            <Fragment key={m.id}>
              {newDay && (
                <li className="flex justify-center" aria-hidden>
                  <span className="rounded-full bg-chip px-3 py-1 text-xs font-medium text-ink-muted">{dayLabel(m.createdAt)}</span>
                </li>
              )}
              {m.kind === 'system' ? (
                <li className="flex justify-center">
                  <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                    {sender?.name ? `${sender.name}: ` : ''}
                    {m.text}
                  </span>
                </li>
              ) : (
                <li className={cn('flex items-end gap-2', mine && 'flex-row-reverse')}>
                  {!mine && <UserAvatar name={sender?.name ?? 'User'} src={sender?.avatar ?? undefined} size="xs" />}
                  <div className={cn('flex max-w-[75%] flex-col gap-1', mine && 'items-end')}>
                    {conversation.kind === 'group' && !mine && <span className="text-xs font-semibold text-ink-muted">{sender?.name}</span>}
                    {m.kind === 'interviewInvite' && m.invite ? (
                      <div className="w-[330px] max-w-full rounded-2xl rounded-bl-[6px] bg-forest p-4 text-white">
                        <p className="flex items-center gap-2 text-base font-bold">
                          <CalendarDays className="h-5 w-5" aria-hidden /> Interview Invitation
                        </p>
                        <ul className="mt-2.5 space-y-2 text-sm leading-5 text-white/80">
                          <li className="flex gap-2">
                            <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {inviteTime(m.invite.at)}
                          </li>
                          {m.invite.place && (
                            <li className="flex gap-2">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {m.invite.place}
                            </li>
                          )}
                          {m.invite.note && (
                            <li className="flex gap-2">
                              <FileText className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> {m.invite.note}
                            </li>
                          )}
                        </ul>
                        {m.invite.status === 'pending' && role === 'student' && !mine ? (
                          <div className="mt-4 grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={busyInvite === m.id}
                              onClick={async () => {
                                setBusyInvite(m.id);
                                await onInvite(m, 'accepted');
                                setBusyInvite(null);
                              }}
                              className="h-9 cursor-pointer rounded-[10px] bg-lime text-sm font-semibold text-forest hover:brightness-95 disabled:opacity-60"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              disabled={busyInvite === m.id}
                              onClick={async () => {
                                setBusyInvite(m.id);
                                await onInvite(m, 'reschedule');
                                setBusyInvite(null);
                              }}
                              className="h-9 cursor-pointer rounded-[10px] bg-white/10 text-sm font-semibold text-white hover:bg-white/20 disabled:opacity-60"
                            >
                              Reschedule
                            </button>
                          </div>
                        ) : (
                          <p className="mt-4 rounded-lg bg-white/10 px-3 py-2 text-center text-sm font-semibold">
                            {m.invite.status === 'accepted' ? '✅ Accepted' : m.invite.status === 'reschedule' ? '🔁 Reschedule চাওয়া হয়েছে' : 'Candidate-এর উত্তরের অপেক্ষায়'}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div
                        className={cn(
                          'whitespace-pre-line break-words rounded-2xl px-4 py-2.5 text-[15px] leading-[23px]',
                          mine ? 'rounded-br-[6px] bg-brand-600 text-white' : 'rounded-bl-[6px] border border-line bg-white text-ink',
                        )}
                      >
                        {m.file && (
                          <a
                            href={m.file.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={cn('mb-1 flex items-center gap-2 font-semibold underline-offset-2 hover:underline', !m.text && 'mb-0')}
                          >
                            <FileText className="h-4 w-4 shrink-0" aria-hidden />
                            <span className="truncate">{m.file.name}</span>
                            <span className={cn('shrink-0 text-xs font-normal', mine ? 'text-white/75' : 'text-ink-muted')}>{fileSize(m.file.size)}</span>
                          </a>
                        )}
                        {m.text}
                      </div>
                    )}
                    <span className="flex items-center gap-1 text-xs text-ink-subtle">
                      {bubbleTime(m.createdAt)}
                      {mine && <CheckCheck className={cn('h-3.5 w-3.5', seen ? 'text-brand-600' : 'text-ink-subtle')} aria-label={seen ? 'Seen' : 'Sent'} />}
                    </span>
                  </div>
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </div>
  );
}
