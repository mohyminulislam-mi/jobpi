'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, BarChart3, Eye, GripVertical, LayoutTemplate, ShieldCheck } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import type { HomeSectionKey } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Choice';

/* ------------------------------------------------------------------ types */

interface Section {
  key: HomeSectionKey;
  visible: boolean;
  order: number;
  config: Record<string, unknown>;
}

type Stats = Record<StatKey, number>;

interface Settings {
  homeSections: Section[];
  stats: Stats;
  updatedAt?: string;
}

/* ------------------------------------------------------------- constants */

const SECTION_LABEL: Record<HomeSectionKey, string> = {
  hero: 'Hero (headline, search, popular tags)',
  stats: 'Stats band',
  adH01: 'Ad slot H-01 — leaderboard',
  departments: 'Browse by Technology',
  govtCirculars: 'Govt Circulars (featured + list)',
  latestJobs: 'Latest Jobs (cards, tabs)',
  features: 'Feature cards (AI, Feed, Verify, Alerts)',
  employerCta: 'Employer CTA',
};

const STAT_FIELDS = [
  ['liveJobs', 'Live jobs'],
  ['govtCircularsOpen', 'Govt circulars open'],
  ['companies', 'Companies'],
  ['diplomaEngineers', 'Diploma engineers'],
  ['polytechnics', 'Polytechnics'],
  ['hiredToday', 'Hired today'],
  ['hired', 'Hired (total)'],
  ['internships', 'Internships'],
] as const;
type StatKey = (typeof STAT_FIELDS)[number][0];

type Panel = 'home' | 'stats';

const field =
  'w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-brand-500';
const str = (v: unknown) => (typeof v === 'string' ? v : '');

/* ---------------------------------------------------- section option form */

function SectionOptions({ section, onChange }: { section: Section; onChange: (config: Record<string, unknown>) => void }) {
  const c = section.config;
  const set = (patch: Record<string, unknown>) => onChange({ ...c, ...patch });

  if (section.key === 'hero') {
    const tags = Array.isArray(c.popularTags) ? (c.popularTags as string[]) : [];
    return (
      <div className="space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Headline</span>
          <textarea rows={2} maxLength={120} value={str(c.headline)} onChange={(e) => set({ headline: e.target.value })} className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Highlight words</span>
          <input maxLength={60} value={str(c.highlight)} onChange={(e) => set({ highlight: e.target.value })} className={field} />
          <span className="mt-1 block text-xs text-ink-muted">Headline-এর যে অংশ সবুজ দেখাবে — হুবহু headline-এ থাকতে হবে।</span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Sub text (Bangla)</span>
          <textarea rows={4} maxLength={300} value={str(c.subtitleBn)} onChange={(e) => set({ subtitleBn: e.target.value })} className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-ink">Popular tags</span>
          <input
            value={tags.join(', ')}
            onChange={(e) => set({ popularTags: e.target.value.split(',').map((t) => t.trimStart()) })}
            onBlur={() => set({ popularTags: tags.map((t) => t.trim()).filter(Boolean) })}
            className={field}
          />
          <span className="mt-1 block text-xs text-ink-muted">Comma দিয়ে আলাদা করো, সর্বোচ্চ ৮টা।</span>
        </label>
      </div>
    );
  }

  if (section.key === 'latestJobs' || section.key === 'govtCirculars') {
    return (
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-ink">How many cards</span>
        <input
          type="number"
          min={1}
          max={12}
          value={Number(c.limit) || ''}
          onChange={(e) => set({ limit: e.target.value === '' ? '' : Number(e.target.value) })}
          className={field}
        />
      </label>
    );
  }

  if (section.key === 'adH01') {
    return <p className="text-sm text-ink-muted">এই slot-এ কোন ad চলবে তা Ads &amp; Sponsors page থেকে ঠিক হবে (Step 23)।</p>;
  }

  if (section.key === 'stats') {
    return <p className="text-sm text-ink-muted">সংখ্যাগুলো বাঁ দিকের “Stats numbers” থেকে বদলাও।</p>;
  }

  return <p className="text-sm text-ink-muted">এই section-এর কোনো option নেই — শুধু order আর on/off।</p>;
}

/* -------------------------------------------------------------- the page */

export default function SiteSettingsAdmin() {
  const [saved, setSaved] = useState<Settings | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [panel, setPanel] = useState<Panel>('home');
  const [editing, setEditing] = useState<HomeSectionKey>('hero');
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  function apply(data: Settings) {
    setSaved(data);
    setSections(data.homeSections);
    setStats(data.stats);
  }

  useEffect(() => {
    apiRequest('/admin/site/settings')
      .then((res) => apply(res.data))
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'Failed to load settings.'));
  }, []);

  const dirty = useMemo(
    () =>
      saved !== null &&
      (JSON.stringify(sections) !== JSON.stringify(saved.homeSections) ||
        JSON.stringify(stats) !== JSON.stringify(saved.stats)),
    [saved, sections, stats],
  );

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= sections.length || from === to) return;
    setSections((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next.map((s, i) => ({ ...s, order: i + 1 }));
    });
  };

  const update = (key: HomeSectionKey, patch: Partial<Section>) =>
    setSections((prev) => prev.map((s) => (s.key === key ? { ...s, ...patch } : s)));

  async function save() {
    setSaving(true);
    setNotice(null);
    try {
      const res = await apiRequest('/admin/site/settings', {
        method: 'PUT',
        body: { homeSections: sections, stats },
      });
      apply(res.data);
      setNotice({ tone: 'ok', text: 'Saved. Homepage এখনই নতুন settings দেখাবে।' });
    } catch (e) {
      setNotice({ tone: 'error', text: e instanceof Error ? e.message : 'Save failed.' });
    } finally {
      setSaving(false);
    }
  }

  const current = sections.find((s) => s.key === editing);

  if (loadError) {
    return <p className="rounded-2xl bg-danger-soft px-6 py-5 text-danger">{loadError}</p>;
  }

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-ink-muted">System › Settings</p>
          <h1 className="text-3xl font-bold text-ink">Site Settings</h1>
        </div>
        <div className="flex gap-3">
          <Button href="/" target="_blank" variant="outline" icon={Eye}>
            Preview home
          </Button>
          <Button onClick={save} disabled={!dirty || saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </div>

      {notice && (
        <p
          role="status"
          className={cn(
            'rounded-xl px-4 py-3 text-sm font-medium',
            notice.tone === 'ok' ? 'bg-brand-50 text-brand-800' : 'bg-danger-soft text-danger',
          )}
        >
          {notice.text}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)_360px]">
        {/* Left nav */}
        <nav className="rounded-2xl border border-line bg-white p-3 shadow-card" aria-label="Settings sections">
          {(
            [
              ['home', 'Homepage builder', LayoutTemplate],
              ['stats', 'Stats numbers', BarChart3],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPanel(key)}
              aria-current={panel === key ? 'page' : undefined}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition',
                panel === key ? 'bg-brand-100 text-brand-700' : 'text-ink hover:bg-page',
              )}
            >
              <Icon className="h-[18px] w-[18px]" /> {label}
            </button>
          ))}
          <Link
            href="/dashboard/roles"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-page"
          >
            <ShieldCheck className="h-[18px] w-[18px]" /> Admins &amp; roles
          </Link>
        </nav>

        {!saved || !stats ? (
          <div className="h-96 animate-pulse rounded-2xl bg-white" />
        ) : panel === 'home' ? (
          <>
            {/* Builder */}
            <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
              <h2 className="text-xl font-bold text-ink">Homepage builder</h2>
              <p className="mt-1 text-sm text-ink-muted">
                Section drag করে order বদলাও, on/off করো — code ছাড়াই পুরো homepage dynamic।
              </p>

              <ol className="mt-5 space-y-3">
                {sections.map((s, i) => (
                  <li
                    key={s.key}
                    draggable
                    onDragStart={() => setDragIndex(i)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIndex !== null) move(dragIndex, i);
                      setDragIndex(null);
                    }}
                    onDragEnd={() => setDragIndex(null)}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border bg-white px-4 py-3.5 transition',
                      editing === s.key ? 'border-brand-400 ring-2 ring-brand-100' : 'border-line',
                      dragIndex === i && 'opacity-50',
                    )}
                  >
                    <GripVertical className="h-5 w-5 shrink-0 cursor-grab text-ink-subtle" aria-hidden />
                    <span className="min-w-0 flex-1 font-semibold text-ink">{SECTION_LABEL[s.key]}</span>

                    <div className="flex flex-col">
                      <button
                        type="button"
                        onClick={() => move(i, i - 1)}
                        disabled={i === 0}
                        aria-label={`Move ${SECTION_LABEL[s.key]} up`}
                        className="rounded p-0.5 text-ink-subtle hover:text-ink disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => move(i, i + 1)}
                        disabled={i === sections.length - 1}
                        aria-label={`Move ${SECTION_LABEL[s.key]} down`}
                        className="rounded p-0.5 text-ink-subtle hover:text-ink disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-xs font-semibold',
                        s.visible ? 'bg-brand-100 text-brand-700' : 'bg-page text-ink-muted',
                      )}
                    >
                      {s.visible ? 'Visible' : 'Hidden'}
                    </span>
                    <Button variant="outline" onClick={() => setEditing(s.key)}>
                      {s.key === 'adH01' ? 'Slot' : 'Edit'}
                    </Button>
                    <Toggle
                      checked={s.visible}
                      onChange={(visible) => update(s.key, { visible })}
                      label={<span className="sr-only">Show {SECTION_LABEL[s.key]}</span>}
                    />
                  </li>
                ))}
              </ol>
            </section>

            {/* Options of the selected section */}
            <aside className="rounded-2xl border border-line bg-white p-6 shadow-card lg:col-start-2 xl:col-start-auto">
              <h2 className="mb-4 text-lg font-bold text-ink">{current ? SECTION_LABEL[current.key] : 'Section'}</h2>
              {current && <SectionOptions section={current} onChange={(config) => update(current.key, { config })} />}
            </aside>
          </>
        ) : (
          <section className="rounded-2xl border border-line bg-white p-6 shadow-card xl:col-span-2">
            <h2 className="text-xl font-bold text-ink">Stats numbers</h2>
            <p className="mt-1 text-sm text-ink-muted">Home stats band, hero, login/register আর About page-এ এই সংখ্যাগুলো দেখায়।</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {STAT_FIELDS.map(([key, label]) => (
                <label key={key} className="block">
                  <span className="mb-1.5 block text-sm font-semibold text-ink">{label}</span>
                  <input
                    type="number"
                    min={0}
                    value={stats[key]}
                    onChange={(e) => setStats({ ...stats, [key]: e.target.value === '' ? 0 : Number(e.target.value) })}
                    className={field}
                  />
                </label>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
