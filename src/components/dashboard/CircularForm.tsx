'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Calendar, ExternalLink, Landmark, Paperclip, Plus, Trash2 } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import { TECHNOLOGIES } from '@/lib/constants';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Choice';
import { Input } from '@/components/ui/Input';
import {
  AdminHeader,
  formSelectClass,
  inputClass as input,
  labelClass as label,
  Notice,
  Panel,
  selectClass,
  shortDate,
  textareaClass,
  toggleRowClass,
  useDebounced,
  type NoticeState,
} from './adminUi';

/* Add / Edit Govt Circular (design 34). Server: /api/admin/circulars. */

type Stage = 'open' | 'admit' | 'exam' | 'result' | 'expired';
type Kind = 'admit' | 'exam' | 'viva' | 'result';

interface TimelineRow {
  kind: Kind;
  date: string;
  note: string;
}

interface Form {
  title: string;
  org: string;
  orgShort: string;
  posts: string;
  technology: string[];
  grade: string;
  salary: string;
  ageMax: string;
  applyStart: string;
  deadline: string;
  fee: string;
  applyUrl: string;
  sourceUrl: string;
  applyGuide: string;
  stage: Stage;
  timeline: TimelineRow[];
  featured: boolean;
  urgent: boolean;
  push: boolean;
  reminders: number[];
  slug: string;
  metaDescription: string;
}

const KIND: Record<Kind, { label: string; tone: string }> = {
  admit: { label: 'Admit card', tone: 'bg-amber-100 text-amber-700' },
  exam: { label: 'MCQ exam', tone: 'bg-violet-100 text-violet-700' },
  viva: { label: 'Viva', tone: 'bg-sky-100 text-sky-700' },
  result: { label: 'Result', tone: 'bg-brand-100 text-brand-700' },
};
const GRADES = ['Grade-9', 'Grade-10', 'Grade-11', 'Grade-12', 'Grade-13', 'Grade-14', 'Grade-15', 'Grade-16'];
const REMINDERS = [
  { days: 3, label: '3 days before' },
  { days: 1, label: '1 day before' },
  { days: 0, label: 'Same day' },
];

const EMPTY: Form = {
  title: '',
  org: '',
  orgShort: '',
  posts: '',
  technology: [],
  grade: '',
  salary: '',
  ageMax: '32',
  applyStart: '',
  deadline: '',
  fee: '',
  applyUrl: '',
  sourceUrl: '',
  applyGuide: '',
  stage: 'open',
  timeline: [
    { kind: 'admit', date: '', note: '' },
    { kind: 'exam', date: '', note: '' },
    { kind: 'result', date: '', note: '' },
  ],
  featured: false,
  urgent: false,
  push: true,
  reminders: [3, 1],
  slug: '',
  metaDescription: '',
};

const day = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' }) : '');
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .slice(0, 80);

/** Pill of a multi-select group. */
const pill = (on: boolean) =>
  cn('h-8 cursor-pointer rounded-[10px] border px-3 text-[13px] font-semibold transition', on ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink hover:border-brand-300');

/** "Download from 05 Jan 2027", "10 Jan 2027 · Dhaka" or "Add later". */
function stageText(t: TimelineRow) {
  if (!t.date) return t.note || 'Add later';
  const date = shortDate(`${t.date}T00:00:00+06:00`);
  return [t.kind === 'admit' ? `Download from ${date}` : date, t.note].filter(Boolean).join(' · ');
}

export default function CircularForm({ id }: { id?: string }) {
  const router = useRouter();
  const [f, setF] = useState<Form>(EMPTY);
  const [loaded, setLoaded] = useState(!id);
  const [meta, setMeta] = useState<{ slug: string; draft: boolean; pdfUrl: string; notified: boolean; lastCheckedAt?: string | null } | null>(null);
  const [checked, setChecked] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!!id);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<'draft' | 'publish' | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [audience, setAudience] = useState<{ users: number; sms: number; cost: number } | null>(null);
  const [editRow, setEditRow] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((cur) => ({ ...cur, [k]: v }));

  useEffect(() => {
    if (!id) return;
    apiRequest(`/admin/circulars/${id}`)
      .then((r) => {
        const c = r.data;
        setF({
          title: c.title,
          org: c.org,
          orgShort: c.orgShort,
          posts: c.posts ? String(c.posts) : '',
          technology: c.technology,
          grade: c.grade,
          salary: c.salary,
          ageMax: c.ageMax ? String(c.ageMax) : '',
          applyStart: day(c.applyStart),
          deadline: day(c.deadline),
          fee: c.fee ? String(c.fee) : '',
          applyUrl: c.applyUrl,
          sourceUrl: c.sourceUrl ?? '',
          applyGuide: (c.applyGuide ?? []).join('\n'),
          stage: c.stage,
          timeline: (c.timeline ?? []).map((t: TimelineRow) => ({ kind: t.kind, date: day(t.date), note: t.note })),
          featured: !!c.featured,
          urgent: !!c.urgent,
          push: !c.notifiedAt,
          reminders: c.reminders ?? [],
          slug: c.slug,
          metaDescription: c.metaDescription ?? '',
        });
        setMeta({ slug: c.slug, draft: !!c.draft, pdfUrl: c.pdfUrl, notified: !!c.notifiedAt, lastCheckedAt: c.lastCheckedAt });
        setLoaded(true);
      })
      .catch((e: Error) => setNotice({ tone: 'error', text: e.message }));
  }, [id]);

  // "SMS পাবে ≈ N জন · খরচ ≈ ৳X" for the chosen technologies
  const techKey = useDebounced(f.technology.slice().sort().join(','), 400);
  useEffect(() => {
    if (!techKey) return setAudience(null);
    apiRequest(`/admin/circulars/audience?technology=${techKey}`)
      .then((r) => setAudience(r.data))
      .catch(() => setAudience(null));
  }, [techKey]);

  const allTech = f.technology.length === TECHNOLOGIES.length;
  const techNames = useMemo(
    () => (allTech ? 'all' : f.technology.map((t) => TECHNOLOGIES.find((x) => x.key === t)?.label).join(', ')),
    [f.technology, allTech],
  );

  function toggleTech(key: string) {
    set('technology', f.technology.includes(key) ? f.technology.filter((t) => t !== key) : [...f.technology, key]);
  }

  async function save(draft: boolean) {
    setBusy(draft ? 'draft' : 'publish');
    setNotice(null);
    const body = {
      ...f,
      posts: Number(f.posts) || 0,
      fee: Number(f.fee) || 0,
      ageMax: f.ageMax ? Number(f.ageMax) : null,
      applyGuide: f.applyGuide.split('\n'),
      timeline: f.timeline.filter((t) => t.date || t.note),
      slug: f.slug || slugify(f.title),
      draft,
      push: !draft && f.push && !meta?.notified,
      checked,
    };
    // The API publishes only a circular that already has its PDF, so a new file goes up between a draft save and the publish.
    const uploadFirst = !draft && !!file && (!meta || meta.draft);
    if (!draft && (!meta || meta.draft) && !f.sourceUrl.trim()) {
      setNotice({ tone: 'error', text: 'Publish করতে official notice-এর link লাগবে।' });
      setBusy(null);
      return;
    }
    if (!draft && (!meta || meta.draft) && !file && !meta?.pdfUrl) {
      setNotice({ tone: 'error', text: 'Publish করতে circular-এর PDF লাগবে।' });
      setBusy(null);
      return;
    }
    try {
      const first = uploadFirst ? { ...body, draft: true, push: false } : body;
      let r = id
        ? await apiRequest(`/admin/circulars/${id}`, { method: 'PUT', body: first })
        : await apiRequest('/admin/circulars', { method: 'POST', body: first });
      let saved = r.data;
      let msg = r.message as string;
      if (uploadFirst) {
        try {
          const fd = new FormData();
          fd.append('file', file!);
          await apiRequest(`/admin/circulars/${saved.id}/pdf`, { method: 'POST', body: fd });
          setFile(null);
          r = await apiRequest(`/admin/circulars/${saved.id}`, { method: 'PUT', body });
          saved = r.data;
          msg = r.message as string;
        } catch (e) {
          msg = `Draft হিসেবে save হয়েছে, publish হয়নি: ${(e as Error).message}`;
          if (id) {
            setMeta({ slug: saved.slug, draft: true, pdfUrl: saved.pdfUrl, notified: !!saved.notifiedAt, lastCheckedAt: saved.lastCheckedAt });
            setNotice({ tone: 'error', text: msg });
            return;
          }
          router.replace(`/dashboard/circulars/${saved.id}?saved=draft`);
          return;
        }
      } else if (file) {
        const fd = new FormData();
        fd.append('file', file);
        try {
          await apiRequest(`/admin/circulars/${saved.id}/pdf`, { method: 'POST', body: fd });
          setFile(null);
        } catch (e) {
          msg += ` কিন্তু file upload হয়নি: ${(e as Error).message}`;
        }
      }
      if (!id) {
        router.replace(`/dashboard/circulars/${saved.id}?saved=1`);
        return;
      }
      setMeta({ slug: saved.slug, draft: !!saved.draft, pdfUrl: file ? '(uploaded)' : saved.pdfUrl, notified: !!saved.notifiedAt, lastCheckedAt: saved.lastCheckedAt });
      setChecked(false);
      setNotice({ tone: 'ok', text: msg });
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => {
    const saved = id && typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('saved') : null;
    if (saved === 'draft') setNotice({ tone: 'error', text: 'Draft হিসেবে save হয়েছে, কিন্তু PDF upload বা publish হয়নি। আবার Publish চাপো।' });
    else if (saved) setNotice({ tone: 'ok', text: 'Circular save হয়েছে।' });
  }, [id]);

  if (!loaded) {
    return (
      <div className="mx-auto max-w-[1400px] space-y-[22px]">
        <Notice notice={notice} />
        <div className="h-96 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  const updateRow = (i: number, patch: Partial<TimelineRow>) => set('timeline', f.timeline.map((t, j) => (j === i ? { ...t, ...patch } : t)));

  return (
    <div className="mx-auto max-w-[1400px] space-y-[22px]">
      <AdminHeader
        crumb={`Content › Govt Circulars › ${id ? 'Edit' : 'New'}`}
        title={id ? 'Edit Govt Circular' : 'Add Govt Circular'}
        actions={
          <>
            {meta && !meta.draft && (
              <Button variant="ghost" size="sm" href={`/govt-circular/${meta.slug}`} target="_blank" icon={ExternalLink}>
                View
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => save(true)} disabled={!!busy}>
              {busy === 'draft' ? 'Saving…' : 'Save draft'}
            </Button>
            <Button size="sm" onClick={() => save(false)} disabled={!!busy}>
              {busy === 'publish' ? 'Publishing…' : meta && !meta.draft ? 'Update' : 'Publish'}
            </Button>
          </>
        }
      />
      <Notice notice={notice} />

      <div className="grid grid-cols-1 items-start gap-[22px] xl:grid-cols-[minmax(0,1fr)_358px]">
        <div className="space-y-[22px]">
          <Panel title="Circular details" className="!p-5 sm:!p-[30px]">
            <div className="space-y-4">
              <label className={label}>
                Post name <span className="text-danger">*</span>
                <input
                  value={f.title}
                  onChange={(e) => {
                    set('title', e.target.value);
                    if (!slugTouched) set('slug', slugify(e.target.value));
                  }}
                  maxLength={200}
                  placeholder="Sub-Assistant Engineer (Civil)"
                  className={input}
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,0.7fr)_minmax(0,1fr)]">
                <label className={label}>
                  Organization <span className="text-danger">*</span>
                  <span className="relative mt-1.5 block">
                    <Landmark className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
                    <input value={f.org} onChange={(e) => set('org', e.target.value)} maxLength={200} placeholder="Public Works Department" className={cn(input, '!mt-0 !pl-10')} />
                  </span>
                </label>
                <label className={label}>
                  Short name
                  <input value={f.orgShort} onChange={(e) => set('orgShort', e.target.value)} maxLength={30} placeholder="PWD" className={input} />
                </label>
                <label className={label}>
                  Total posts
                  <input type="number" min={0} value={f.posts} onChange={(e) => set('posts', e.target.value)} className={input} />
                </label>
              </div>

              <fieldset>
                <legend className={label}>
                  Eligible technology <span className="text-danger">*</span>
                </legend>
                <div className="mt-1.5 flex flex-wrap gap-[7px]">
                  {TECHNOLOGIES.map((t) => {
                    const on = f.technology.includes(t.key);
                    return (
                      <button
                        key={t.key}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleTech(t.key)}
                        className={pill(on)}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-pressed={allTech}
                    onClick={() => set('technology', allTech ? [] : TECHNOLOGIES.map((t) => t.key))}
                    className={pill(allTech)}
                  >
                    Any
                  </button>
                </div>
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className={label}>
                  Grade
                  <select value={f.grade} onChange={(e) => set('grade', e.target.value)} className={formSelectClass}>
                    <option value="">Select grade</option>
                    {GRADES.map((g) => (
                      <option key={g}>{g}</option>
                    ))}
                  </select>
                </label>
                <label className={label}>
                  Salary scale
                  <input value={f.salary} onChange={(e) => set('salary', e.target.value)} maxLength={100} placeholder="৳ 16,000 – 38,640" className={input} />
                </label>
                <label className={label}>
                  Age limit (max)
                  <input type="number" min={18} max={60} value={f.ageMax} onChange={(e) => set('ageMax', e.target.value)} className={input} />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Input label="Apply starts" icon={Calendar} type="date" value={f.applyStart} onChange={(e) => set('applyStart', e.target.value)} />
                <Input label="Deadline" required icon={Calendar} type="date" value={f.deadline} onChange={(e) => set('deadline', e.target.value)} />
                <label className={label}>
                  Application fee (BDT)
                  <input type="number" min={0} value={f.fee} onChange={(e) => set('fee', e.target.value)} placeholder="223" className={input} />
                </label>
              </div>

              <div>
                <label className={label}>
                  Official notice link <span className="text-danger">*</span>
                  <input value={f.sourceUrl} onChange={(e) => set('sourceUrl', e.target.value)} maxLength={2048} placeholder="https://pwd.gov.bd/notice/…" className={input} />
                </label>
                <Toggle
                  label={<span className="font-normal">আজকে official site-এর সাথে মিলিয়ে দেখেছি</span>}
                  description={meta?.lastCheckedAt ? `শেষ যাচাই: ${shortDate(meta.lastCheckedAt)}` : 'Site-এ "শেষ যাচাই" তারিখ দেখাবে'}
                  checked={checked}
                  onChange={setChecked}
                  className="pt-3"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Apply link (official)"
                  icon={ArrowRight}
                  value={f.applyUrl}
                  onChange={(e) => set('applyUrl', e.target.value)}
                  maxLength={2048}
                  placeholder="pwd.teletalk.com.bd"
                />
                <div className={label}>
                  Circular PDF / image
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className={cn(input, 'flex cursor-pointer items-center gap-2.5 text-left hover:border-brand-300')}
                  >
                    <Paperclip className="h-4 w-4 text-ink-subtle" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">
                      {file ? `${file.name} — save করলে upload হবে` : meta?.pdfUrl ? '✓ Uploaded — বদলাতে click করো' : 'PDF / JPG / PNG, 5 MB'}
                    </span>
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/pdf,image/jpeg,image/png"
                    className="sr-only"
                    onChange={(e) => {
                      const picked = e.target.files?.[0] ?? null;
                      if (picked && picked.size > 5 * 1024 * 1024) {
                        setNotice({ tone: 'error', text: 'File 5 MB-এর বেশি।' });
                        return;
                      }
                      setFile(picked);
                    }}
                  />
                  {meta?.pdfUrl && meta.pdfUrl.startsWith('http') && (
                    <a href={meta.pdfUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-semibold text-brand-700 hover:underline">
                      এখনকার file দেখো
                    </a>
                  )}
                </div>
              </div>

              <label className={label}>
                Apply guide (Bangla) <span className="font-normal text-ink-muted">— প্রতি লাইনে একটা step</span>
                <textarea
                  value={f.applyGuide}
                  onChange={(e) => set('applyGuide', e.target.value)}
                  rows={5}
                  placeholder={'Teletalk site-এ যাও\nছবি ও স্বাক্ষর upload করো\nSMS-এ fee দাও'}
                  className={textareaClass}
                />
              </label>
            </div>
          </Panel>

          <Panel
            className="!p-5 sm:!p-[30px]"
            title="Exam timeline"
            aside={
              <label className="flex items-center gap-2 text-[13px] text-ink-muted">
                Current stage
                <select value={f.stage} onChange={(e) => set('stage', e.target.value as Stage)} className={selectClass}>
                  <option value="open">Open (apply চলছে)</option>
                  <option value="admit">Admit card</option>
                  <option value="exam">Exam</option>
                  <option value="result">Result</option>
                  <option value="expired">Expired</option>
                </select>
              </label>
            }
          >
            <ul>
              {f.timeline.map((t, i) => editRow !== i ? (
                <li key={i} className="flex min-h-[49px] flex-wrap items-center gap-3 border-b border-line py-2.5">
                  <span className={cn('rounded-lg px-[9px] py-1 text-xs font-semibold', KIND[t.kind].tone)}>{KIND[t.kind].label}</span>
                  <span className="min-w-0 flex-1 truncate text-sm text-ink">{stageText(t)}</span>
                  <span className="text-[13px] text-ink-muted">{t.date ? 'Scheduled' : '—'}</span>
                  <button type="button" onClick={() => setEditRow(i)} aria-label={`Edit ${KIND[t.kind].label}`} className="cursor-pointer text-[13px] font-semibold text-brand-600 hover:underline">
                    Edit
                  </button>
                </li>
              ) : (
                <li key={i} className="flex flex-wrap items-center gap-2 border-b border-line py-2.5">
                  <select
                    value={t.kind}
                    onChange={(e) => updateRow(i, { kind: e.target.value as Kind })}
                    aria-label="Stage type"
                    className={selectClass}
                  >
                    {(Object.keys(KIND) as Kind[]).map((k) => (
                      <option key={k} value={k}>
                        {KIND[k].label}
                      </option>
                    ))}
                  </select>
                  <input type="date" value={t.date} onChange={(e) => updateRow(i, { date: e.target.value })} aria-label="Date" className="h-[38px] rounded-xl border border-line px-3 text-sm focus:border-brand-400 focus:outline-none" />
                  <input
                    value={t.note}
                    onChange={(e) => updateRow(i, { note: e.target.value })}
                    maxLength={150}
                    placeholder={t.kind === 'exam' ? 'Dhaka' : 'Note (optional)'}
                    aria-label="Note"
                    className="h-[38px] min-w-[120px] flex-1 rounded-xl border border-line px-3 text-sm focus:border-brand-400 focus:outline-none"
                  />
                  <Button variant="mint" size="sm" onClick={() => setEditRow(null)}>
                    Done
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      set('timeline', f.timeline.filter((_, j) => j !== i));
                      setEditRow(null);
                    }}
                    aria-label="Remove stage"
                    className="cursor-pointer rounded-lg p-2 text-ink-subtle hover:bg-page hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            {f.timeline.length < 8 && (
              <Button
                variant="mint"
                size="sm"
                icon={Plus}
                className="mt-3.5"
                onClick={() => {
                  setEditRow(f.timeline.length);
                  set('timeline', [...f.timeline, { kind: 'viva', date: '', note: '' }]);
                }}
              >
                Add stage
              </Button>
            )}
            <p className="mt-3 text-xs text-ink-muted">Admit / Exam stage-এ site-এর countdown আর Exam Tracker পরীক্ষার তারিখ দেখায়; না থাকলে admit card-এর তারিখ।</p>
          </Panel>
        </div>

        <div className="space-y-[22px]">
          <Panel title="Publish settings">
            <div className="-mt-2.5">
              <Toggle label={<span className="font-normal">Show on homepage (big card)</span>} checked={f.featured} onChange={(v) => set('featured', v)} className={toggleRowClass} />
              <Toggle label={<span className="font-normal">Mark as Urgent</span>} checked={f.urgent} onChange={(v) => set('urgent', v)} className={toggleRowClass} />
              <Toggle
                label={<span className="font-normal">Push + SMS to {techNames || '…'} users</span>}
                description={meta?.notified ? 'আগেই পাঠানো হয়েছে' : undefined}
                checked={f.push && !meta?.notified}
                disabled={meta?.notified}
                onChange={(v) => set('push', v)}
                className={toggleRowClass}
              />
              <Toggle label={<span className="font-normal">Auto-post to Facebook page</span>} description="শীঘ্রই আসছে" checked={false} disabled className="min-h-[51px] pt-3" />
            </div>
            {audience && (
              <p className="mt-3 rounded-[14px] bg-page px-3 py-3 text-[13px] text-ink">
                SMS পাবে ≈ <b>{audience.sms.toLocaleString('en-US')}</b> জন · খরচ ≈ ৳{audience.cost.toLocaleString('en-US')}
                <span className="block text-xs text-ink-muted">In-app: {audience.users.toLocaleString('en-US')} জন (profile-এর technology অনুযায়ী)</span>
              </p>
            )}
          </Panel>

          <Panel title="Reminders">
            <p className="-mt-3 text-[13px] text-ink-muted">Save করা user-দের deadline reminder</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {REMINDERS.map((r) => {
                const on = f.reminders.includes(r.days);
                return (
                  <button
                    key={r.days}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set('reminders', on ? f.reminders.filter((d) => d !== r.days) : [...f.reminders, r.days])}
                    className={pill(on)}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-ink-muted">প্রতিদিন সকাল ৯টায় (Dhaka) in-app + SMS reminder যায়।</p>
          </Panel>

          <Panel title="SEO">
            <label className={label}>
              Slug
              <input
                value={f.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  set('slug', slugify(e.target.value));
                }}
                className={input}
              />
            </label>
            <label className={cn(label, 'mt-4')}>
              Meta description <span className="font-normal text-ink-muted">({f.metaDescription.length}/170)</span>
              <textarea
                value={f.metaDescription}
                onChange={(e) => set('metaDescription', e.target.value.slice(0, 170))}
                rows={3}
                placeholder="PWD SAE Civil 2026 circular — 120 posts…"
                className={textareaClass}
              />
            </label>
          </Panel>
        </div>
      </div>
    </div>
  );
}
