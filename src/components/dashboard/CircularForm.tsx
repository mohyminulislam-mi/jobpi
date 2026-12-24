'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, Landmark, Paperclip, Plus, Trash2 } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import { TECHNOLOGIES } from '@/lib/constants';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Choice';
import { AdminHeader, Notice, Panel, useDebounced, type NoticeState } from './adminUi';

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
  admit: { label: 'Admit card', tone: 'bg-amber-50 text-amber-700' },
  exam: { label: 'MCQ exam', tone: 'bg-violet-50 text-violet-700' },
  viva: { label: 'Viva', tone: 'bg-sky-50 text-sky-700' },
  result: { label: 'Result', tone: 'bg-brand-50 text-brand-700' },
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

const input = 'mt-2 h-12 w-full rounded-xl border border-line bg-white px-4 text-sm text-ink focus:border-brand-400 focus:outline-none';
const label = 'block text-sm font-semibold text-ink';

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
      setNotice({ tone: 'error', text: 'Publish korte official notice-er link lagbe.' });
      setBusy(null);
      return;
    }
    if (!draft && (!meta || meta.draft) && !file && !meta?.pdfUrl) {
      setNotice({ tone: 'error', text: 'Publish korte circular-er PDF lagbe.' });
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
          msg = `Draft hishebe save hoyeche, publish hoy ni: ${(e as Error).message}`;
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
          msg += ` Kintu file upload hoy ni: ${(e as Error).message}`;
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
    if (saved === 'draft') setNotice({ tone: 'error', text: 'Draft hishebe save hoyeche, kintu PDF upload ba publish hoy ni. Abar Publish chapo.' });
    else if (saved) setNotice({ tone: 'ok', text: 'Circular save hoyeche.' });
  }, [id]);

  if (!loaded) {
    return (
      <div className="mx-auto max-w-[1400px] space-y-6">
        <Notice notice={notice} />
        <div className="h-96 animate-pulse rounded-2xl bg-white" />
      </div>
    );
  }

  const updateRow = (i: number, patch: Partial<TimelineRow>) => set('timeline', f.timeline.map((t, j) => (j === i ? { ...t, ...patch } : t)));

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <AdminHeader
        crumb={`Content › Govt Circulars › ${id ? 'Edit' : 'New'}`}
        title={id ? 'Edit Govt Circular' : 'Add Govt Circular'}
        actions={
          <>
            {meta && !meta.draft && (
              <Button variant="ghost" href={`/govt-circular/${meta.slug}`} target="_blank" icon={ExternalLink}>
                View
              </Button>
            )}
            <Button variant="outline" onClick={() => save(true)} disabled={!!busy}>
              {busy === 'draft' ? 'Saving…' : 'Save draft'}
            </Button>
            <Button onClick={() => save(false)} disabled={!!busy}>
              {busy === 'publish' ? 'Publishing…' : meta && !meta.draft ? 'Update' : 'Publish'}
            </Button>
          </>
        }
      />
      <Notice notice={notice} />

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <Panel title="Circular details">
            <div className="space-y-5">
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

              <div className="grid gap-5 sm:grid-cols-[1fr_160px_1fr]">
                <label className={label}>
                  Organization <span className="text-danger">*</span>
                  <span className="relative block">
                    <Landmark className="pointer-events-none absolute left-4 top-1/2 mt-1 h-4 w-4 -translate-y-1/2 text-ink-subtle" aria-hidden />
                    <input value={f.org} onChange={(e) => set('org', e.target.value)} maxLength={200} placeholder="Public Works Department" className={cn(input, 'pl-10')} />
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
                <div className="mt-2 flex flex-wrap gap-2">
                  {TECHNOLOGIES.map((t) => {
                    const on = f.technology.includes(t.key);
                    return (
                      <button
                        key={t.key}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleTech(t.key)}
                        className={cn('rounded-xl border px-4 py-2 text-sm font-semibold transition', on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink hover:border-brand-300')}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-pressed={allTech}
                    onClick={() => set('technology', allTech ? [] : TECHNOLOGIES.map((t) => t.key))}
                    className={cn('rounded-xl border px-4 py-2 text-sm font-semibold transition', allTech ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink hover:border-brand-300')}
                  >
                    Any
                  </button>
                </div>
              </fieldset>

              <div className="grid gap-5 sm:grid-cols-3">
                <label className={label}>
                  Grade
                  <select value={f.grade} onChange={(e) => set('grade', e.target.value)} className={input}>
                    <option value="">—</option>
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

              <div className="grid gap-5 sm:grid-cols-3">
                <label className={label}>
                  Apply starts
                  <input type="date" value={f.applyStart} onChange={(e) => set('applyStart', e.target.value)} className={input} />
                </label>
                <label className={label}>
                  Deadline <span className="text-danger">*</span>
                  <input type="date" value={f.deadline} onChange={(e) => set('deadline', e.target.value)} className={input} />
                </label>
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
                  label="Ajke official site-er sathe milie dekhechi"
                  description={meta?.lastCheckedAt ? `Shesh jachai: ${day(meta.lastCheckedAt)}` : 'Site-e "শেষ যাচাই" tarikh dekhabe'}
                  checked={checked}
                  onChange={setChecked}
                  className="py-3"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <label className={label}>
                  Apply link (official)
                  <input value={f.applyUrl} onChange={(e) => set('applyUrl', e.target.value)} maxLength={2048} placeholder="pwd.teletalk.com.bd" className={input} />
                </label>
                <div className={label}>
                  Circular PDF / image
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className={cn(input, 'flex items-center gap-2 text-left font-normal')}
                  >
                    <Paperclip className="h-4 w-4 text-ink-subtle" aria-hidden />
                    <span className="min-w-0 flex-1 truncate">
                      {file ? `${file.name} — save korle upload hobe` : meta?.pdfUrl ? 'Uploaded ✓ — bodlate click koro' : 'PDF / JPG / PNG, 5 MB'}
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
                        setNotice({ tone: 'error', text: 'File 5 MB-er beshi.' });
                        return;
                      }
                      setFile(picked);
                    }}
                  />
                  {meta?.pdfUrl && meta.pdfUrl.startsWith('http') && (
                    <a href={meta.pdfUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-semibold text-brand-700 hover:underline">
                      Current file dekho
                    </a>
                  )}
                </div>
              </div>

              <label className={label}>
                Apply guide (Bangla) <span className="font-normal text-ink-muted">— protita line ekta step</span>
                <textarea
                  value={f.applyGuide}
                  onChange={(e) => set('applyGuide', e.target.value)}
                  rows={5}
                  placeholder={'Teletalk site-এ যাও\nছবি ও স্বাক্ষর upload করো\nSMS-এ fee দাও'}
                  className="mt-2 w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-brand-400 focus:outline-none"
                />
              </label>
            </div>
          </Panel>

          <Panel
            title="Exam timeline"
            aside={
              <label className="flex items-center gap-2 text-sm font-semibold text-ink">
                Current stage
                <select value={f.stage} onChange={(e) => set('stage', e.target.value as Stage)} className="h-10 rounded-xl border border-line bg-white px-3 text-sm">
                  <option value="open">Open (apply cholche)</option>
                  <option value="admit">Admit card</option>
                  <option value="exam">Exam</option>
                  <option value="result">Result</option>
                  <option value="expired">Expired</option>
                </select>
              </label>
            }
          >
            <ul className="divide-y divide-line">
              {f.timeline.map((t, i) => (
                <li key={i} className="flex flex-wrap items-center gap-3 py-3">
                  <select
                    value={t.kind}
                    onChange={(e) => updateRow(i, { kind: e.target.value as Kind })}
                    aria-label="Stage type"
                    className={cn('h-9 rounded-lg border-0 px-2 text-sm font-bold', KIND[t.kind].tone)}
                  >
                    {(Object.keys(KIND) as Kind[]).map((k) => (
                      <option key={k} value={k}>
                        {KIND[k].label}
                      </option>
                    ))}
                  </select>
                  <input type="date" value={t.date} onChange={(e) => updateRow(i, { date: e.target.value })} aria-label="Date" className="h-10 rounded-xl border border-line px-3 text-sm" />
                  <input
                    value={t.note}
                    onChange={(e) => updateRow(i, { note: e.target.value })}
                    maxLength={150}
                    placeholder={t.kind === 'exam' ? 'Dhaka' : t.kind === 'admit' ? 'Download from teletalk' : 'Add later'}
                    aria-label="Note"
                    className="h-10 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm"
                  />
                  <span className="w-20 text-right text-sm text-ink-muted">{t.date ? 'Scheduled' : '—'}</span>
                  <button type="button" onClick={() => set('timeline', f.timeline.filter((_, j) => j !== i))} aria-label="Remove stage" className="rounded-lg p-2 text-ink-subtle hover:bg-page hover:text-danger">
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            {f.timeline.length < 8 && (
              <Button variant="mint" size="sm" icon={Plus} className="mt-3" onClick={() => set('timeline', [...f.timeline, { kind: 'viva', date: '', note: '' }])}>
                Add stage
              </Button>
            )}
            <p className="mt-3 text-xs text-ink-muted">Admit / Exam stage-e site-er countdown ar Exam Tracker exam-er date (na thakle admit card-er date) dekhay.</p>
          </Panel>
        </div>

        <div className="space-y-6 xl:sticky xl:top-24">
          <Panel title="Publish settings">
            <div className="divide-y divide-line">
              <Toggle label="Show on homepage (big card)" checked={f.featured} onChange={(v) => set('featured', v)} className="py-3" />
              <Toggle label="Mark as Urgent" checked={f.urgent} onChange={(v) => set('urgent', v)} className="py-3" />
              <Toggle
                label={`Notify ${techNames || '…'} users`}
                description={meta?.notified ? 'Already pathano hoyeche' : 'Publish-e in-app notification + SMS (SMS channel on, mobile verified)'}
                checked={f.push && !meta?.notified}
                disabled={meta?.notified}
                onChange={(v) => set('push', v)}
                className="py-3"
              />
              <Toggle label="Auto-post to Facebook page" description="শীঘ্রই আসছে" checked={false} disabled className="py-3" />
            </div>
            {audience && (
              <p className="mt-3 rounded-xl bg-page px-4 py-3 text-sm text-ink">
                SMS পাবে ≈ <b>{audience.sms.toLocaleString('en-US')}</b> জন · খরচ ≈ ৳{audience.cost.toLocaleString('en-US')}
                <span className="block text-xs text-ink-muted">In-app: {audience.users.toLocaleString('en-US')} jon (profile technology onujayi)</span>
              </p>
            )}
          </Panel>

          <Panel title="Reminders">
            <p className="-mt-2 text-sm text-ink-muted">Save করা user-দের deadline reminder</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {REMINDERS.map((r) => {
                const on = f.reminders.includes(r.days);
                return (
                  <button
                    key={r.days}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set('reminders', on ? f.reminders.filter((d) => d !== r.days) : [...f.reminders, r.days])}
                    className={cn('rounded-xl border px-4 py-2 text-sm font-bold', on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line bg-white text-ink')}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-ink-muted">Protidin sokal 9tay (Dhaka) in-app + SMS reminder jay.</p>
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
                className="mt-2 w-full rounded-xl border border-line px-4 py-3 text-sm focus:border-brand-400 focus:outline-none"
              />
            </label>
          </Panel>
        </div>
      </div>
    </div>
  );
}
