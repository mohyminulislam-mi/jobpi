'use client';

import { useEffect, useRef, useState } from 'react';
import { BarChart3, Briefcase, FileText, HelpCircle, ImageIcon, Loader2, Plus, X } from 'lucide-react';
import { Button, UserAvatar } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { FeedPost, PostTopic } from '@/lib/types';
import { feedRequest, fileSize, useLoginRedirect } from './shared';

type Mode = 'text' | 'jobTip' | 'question' | 'poll';

export interface ShareableJob {
  id: string;
  title: string;
}

interface Props {
  loggedIn: boolean;
  canWrite: boolean;
  me: { name: string; avatar: string | null };
  /** Employers: their live jobs, to attach one to the post. */
  jobs?: ShareableJob[];
  onPosted: (post: FeedPost) => void;
}

const MAX_IMAGES = 6;
const MAX_BYTES = 5 * 1024 * 1024;

const MODES: { key: Exclude<Mode, 'text'> | 'photo'; label: string; icon: typeof ImageIcon; color: string }[] = [
  { key: 'photo', label: 'Photo', icon: ImageIcon, color: 'text-sky-600' },
  { key: 'jobTip', label: 'Job Tip', icon: Briefcase, color: 'text-brand-600' },
  { key: 'question', label: 'Ask Question', icon: HelpCircle, color: 'text-amber-600' },
  { key: 'poll', label: 'Poll', icon: BarChart3, color: 'text-violet-600' },
];

const TOPICS: { key: PostTopic; label: string }[] = [
  { key: 'general', label: 'General' },
  { key: 'exam', label: 'Exam Prep' },
  { key: 'site', label: 'Site Life' },
];

const PLACEHOLDER: Record<Mode, string> = {
  text: 'কী ভাবছো? Site photo, job tip বা প্রশ্ন share করো...',
  jobTip: 'Interview, exam ba site-er kaje-r ekta tip likho…',
  question: 'Tomar proshno likho — community uttor debe…',
  poll: 'Poll-er proshno likho, jemon "Diploma shesh kore konta korbe?"',
};

/** "কী ভাবছো?" box (design 04): collapsed bar + Photo / Job Tip / Ask Question / Poll; expands to write. */
export function Composer({ loggedIn, canWrite, me, jobs = [], onPosted }: Props) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('text');
  const [content, setContent] = useState('');
  const [topic, setTopic] = useState<PostTopic>('general');
  const [images, setImages] = useState<File[]>([]);
  const [pdf, setPdf] = useState<File | null>(null);
  const [options, setOptions] = useState(['', '']);
  const [days, setDays] = useState(3);
  const [jobId, setJobId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // Held by the moderation rules (spam filter / poll approval): not in the feed yet
  const [info, setInfo] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const textRef = useRef<HTMLTextAreaElement>(null);
  const toLogin = useLoginRedirect();

  const previews = useObjectUrls(images);

  if (loggedIn && !canWrite) return null; // staff: read-only

  const start = (m: Mode | 'photo') => {
    if (!loggedIn) return toLogin();
    setOpen(true);
    setError('');
    if (m === 'photo') {
      if (mode === 'poll') setMode('text');
      fileRef.current?.click();
    } else {
      setMode(m);
      if (m === 'poll') {
        setImages([]);
        setPdf(null);
        setJobId('');
      }
    }
    setTimeout(() => textRef.current?.focus(), 0);
  };

  const reset = () => {
    setOpen(false);
    setMode('text');
    setContent('');
    setTopic('general');
    setImages([]);
    setPdf(null);
    setOptions(['', '']);
    setDays(3);
    setJobId('');
    setError('');
  };

  const pickFiles = (list: FileList | null) => {
    if (!list) return;
    setError('');
    let nextImages = [...images];
    let nextPdf = pdf;
    for (const f of Array.from(list)) {
      if (f.size > MAX_BYTES) {
        setError(`${f.name}: 5 MB-er beshi.`);
        continue;
      }
      if (f.type === 'application/pdf') nextPdf = f;
      else if (['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) nextImages.push(f);
      else setError(`${f.name}: shudhu JPG, PNG, WebP ba PDF.`);
    }
    if (nextImages.length > MAX_IMAGES) {
      setError(`Ekta post-e ${MAX_IMAGES}tar beshi photo na.`);
      nextImages = nextImages.slice(0, MAX_IMAGES);
    }
    setImages(nextImages);
    setPdf(nextPdf);
    setJobId('');
    if (mode === 'poll') setMode('text');
  };

  const submit = async () => {
    const text = content.trim();
    if (!text) {
      setError(mode === 'poll' ? 'Poll-er proshno likho.' : 'Kichu likho.');
      return;
    }
    const data: Record<string, unknown> = { content: text, topic };
    if (mode === 'jobTip' || mode === 'question') data.type = mode;
    if (mode === 'poll') {
      const opts = options.map((o) => o.trim()).filter(Boolean);
      if (opts.length < 2) {
        setError('Poll-e kompokkhe 2ta option dao.');
        return;
      }
      data.poll = { options: opts, days };
    }
    if (jobId) data.jobId = jobId;

    const form = new FormData();
    form.set('data', JSON.stringify(data));
    images.forEach((f) => form.append('images', f));
    if (pdf) form.set('pdf', pdf);

    setBusy(true);
    setError('');
    try {
      const post = await feedRequest<FeedPost | null>('/api/me/posts', { body: form });
      if (post) {
        setInfo('');
        onPosted(post);
      } else {
        setInfo('Post-ti admin review-e ache — approve hole feed-e dekhabe.');
      }
      reset();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label="Create a post" className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-start gap-4">
        <UserAvatar name={loggedIn ? me.name : 'Guest'} src={me.avatar} size="lg" className="hidden sm:inline-flex" />
        <UserAvatar name={loggedIn ? me.name : 'Guest'} src={me.avatar} size="md" className="sm:hidden" />
        {open ? (
          <div className="flex-1">
            <label htmlFor="composer-text" className="sr-only">
              Post text
            </label>
            <textarea
              id="composer-text"
              ref={textRef}
              rows={4}
              maxLength={3000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={PLACEHOLDER[mode]}
              className="w-full resize-y rounded-2xl border border-line bg-page px-4 py-3 text-[15px] text-ink placeholder:text-ink-muted focus:border-brand-400 focus:outline-none"
            />
            <p className="mt-1 text-right text-xs text-ink-muted">#hashtag dile trending-e ashe · {content.length}/3000</p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => start('text')}
            className="flex h-14 flex-1 items-center rounded-full border border-line bg-page px-6 text-left text-[15px] text-ink-muted hover:bg-brand-50"
          >
            {loggedIn ? PLACEHOLDER.text : 'Login kore community-te post koro…'}
          </button>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(e) => {
          pickFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {open && (
        <div className="mt-4 space-y-4 sm:pl-20">
          {mode === 'poll' && (
            <div className="space-y-2">
              {options.map((o, i) => (
                <div key={i} className="flex items-center gap-2">
                  <label htmlFor={`poll-${i}`} className="sr-only">
                    Option {i + 1}
                  </label>
                  <input
                    id={`poll-${i}`}
                    value={o}
                    maxLength={80}
                    onChange={(e) => setOptions((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))}
                    placeholder={`Option ${i + 1}`}
                    className="h-11 flex-1 rounded-xl border border-line px-4 text-sm focus:border-brand-400 focus:outline-none"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setOptions((prev) => prev.filter((_, j) => j !== i))}
                      aria-label={`Remove option ${i + 1}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-page"
                    >
                      <X className="h-4 w-4" aria-hidden />
                    </button>
                  )}
                </div>
              ))}
              <div className="flex flex-wrap items-center gap-3">
                {options.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setOptions((prev) => [...prev, ''])}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700"
                  >
                    <Plus className="h-4 w-4" aria-hidden /> Add option
                  </button>
                )}
                <label className="ml-auto flex items-center gap-2 text-sm text-ink-muted">
                  Cholbe
                  <select
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value))}
                    className="h-9 rounded-lg border border-line bg-white px-2 text-sm text-ink"
                  >
                    <option value={1}>1 din</option>
                    <option value={3}>3 din</option>
                    <option value={7}>7 din</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          {(images.length > 0 || pdf) && (
            <ul className="flex flex-wrap gap-2">
              {pdf && (
                <li className="flex items-center gap-2 rounded-xl border border-line bg-page py-2 pl-3 pr-2 text-sm">
                  <FileText className="h-4 w-4 text-brand-600" aria-hidden />
                  <span className="max-w-[180px] truncate">{pdf.name}</span>
                  <span className="text-xs text-ink-muted">{fileSize(pdf.size)}</span>
                  <button type="button" onClick={() => setPdf(null)} aria-label={`Remove ${pdf.name}`} className="rounded p-1 hover:bg-white">
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </li>
              )}
              {images.map((f, i) => (
                <li key={`${f.name}-${i}`} className="relative h-20 w-20 overflow-hidden rounded-xl border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                  {previews[i] && <img src={previews[i]} alt={f.name} className="h-full w-full object-cover" />}
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, j) => j !== i))}
                    aria-label={`Remove ${f.name}`}
                    className="absolute right-1 top-1 rounded-full bg-forest/80 p-1 text-white"
                  >
                    <X className="h-3 w-3" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-ink-muted">Topic:</span>
            {TOPICS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTopic(t.key)}
                aria-pressed={topic === t.key}
                className={cn(
                  'rounded-full border px-3 py-1 text-sm font-medium',
                  topic === t.key ? 'border-forest bg-forest text-white' : 'border-line bg-white text-ink hover:bg-page',
                )}
              >
                {t.label}
              </button>
            ))}
            {jobs.length > 0 && mode !== 'poll' && !images.length && !pdf && (
              <label className="ml-auto flex items-center gap-2 text-sm text-ink-muted">
                Job attach
                <select
                  value={jobId}
                  onChange={(e) => setJobId(e.target.value)}
                  className="h-9 max-w-[200px] rounded-lg border border-line bg-white px-2 text-sm text-ink"
                >
                  <option value="">None</option>
                  {jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
        </div>
      )}

      {info && !open && (
        <p role="status" className="mt-3 rounded-xl bg-amber-50 px-4 py-2 text-sm text-amber-800">
          {info}
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-1">
        {MODES.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => start(m.key)}
            aria-pressed={open && (m.key === 'photo' ? images.length > 0 || Boolean(pdf) : mode === m.key)}
            className={cn(
              'inline-flex h-10 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold hover:bg-page',
              m.color,
              open && m.key !== 'photo' && mode === m.key && 'bg-page',
            )}
          >
            <m.icon className="h-5 w-5" aria-hidden />
            <span className={m.key === 'question' ? 'hidden sm:inline' : ''}>{m.label}</span>
            {m.key === 'question' && <span className="sm:hidden">Ask</span>}
          </button>
        ))}
        <div className="ml-auto flex items-center gap-2">
          {open && (
            <Button variant="ghost" onClick={reset} disabled={busy}>
              Cancel
            </Button>
          )}
          <Button onClick={open ? submit : () => start('text')} disabled={busy} className="px-7">
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Post
          </Button>
        </div>
      </div>
    </section>
  );
}

/** Blob URLs for image previews, revoked when the list changes. */
function useObjectUrls(files: File[]) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);
  return urls;
}
