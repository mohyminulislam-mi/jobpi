'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowDown, ArrowUp, BarChart3, Building2, Eye, GripVertical, ListTree, Send, ShieldCheck } from 'lucide-react';

import { apiRequest } from '@/lib/api';
import { cn } from '@/lib/cn';
import type { HomeSectionKey } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Choice';
import { AdminHeader, inputClass, labelClass, Notice, Panel as Card, rowButtonClass, textareaClass } from './adminUi';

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
  stats: 'Stats band (auto from database)',
  adH01: 'Ad slot H-01 — leaderboard',
  departments: 'Browse by Technology',
  govtCirculars: 'Govt Circulars (featured + list)',
  latestJobs: 'Latest Jobs (cards, tabs)',
  features: 'Feature cards (AI, Feed, Verify, Alerts)',
  employerCta: 'Employer CTA',
};

/** Title of the options card. */
const SECTION_TITLE: Record<HomeSectionKey, string> = {
  hero: 'Hero section',
  stats: 'Stats band',
  adH01: 'Ad slot H-01',
  departments: 'Browse by Technology',
  govtCirculars: 'Govt Circulars',
  latestJobs: 'Latest Jobs',
  features: 'Feature cards',
  employerCta: 'Employer CTA',
};

const STAT_FIELDS = [
  ['liveJobs', 'Live jobs'],
  ['govtCircularsOpen', 'Govt circulars open'],
  ['companies', 'Companies'],
  ['diplomaEngineers', 'Diploma engineers'],
  ['polytechnics', 'Polytechnics'],
  ['hired', 'Hired (total)'],
  ['internships', 'Internships'],
] as const;
type StatKey = (typeof STAT_FIELDS)[number][0];

type Panel = 'home' | 'stats';

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/* ---------------------------------------------------- section option form */

function SectionOptions({ section, onChange }: { section: Section; onChange: (config: Record<string, unknown>) => void }) {
  const c = section.config;
  const set = (patch: Record<string, unknown>) => onChange({ ...c, ...patch });

  if (section.key === 'hero') {
    const tags = Array.isArray(c.popularTags) ? (c.popularTags as string[]) : [];
    return (
      <div className="space-y-3.5">
        <label className="block">
          <span className={labelClass}>Headline</span>
          <textarea rows={2} maxLength={120} value={str(c.headline)} onChange={(e) => set({ headline: e.target.value })} className={textareaClass} />
        </label>
        <label className="block">
          <span className={labelClass}>Highlight words</span>
          <input maxLength={60} value={str(c.highlight)} onChange={(e) => set({ highlight: e.target.value })} className={inputClass} />
          <span className="mt-1 block text-xs text-ink-muted">Headline-এর যে অংশ সবুজ দেখাবে — হুবহু headline-এ থাকতে হবে।</span>
        </label>
        <label className="block">
          <span className={labelClass}>Sub text (Bangla)</span>
          <textarea rows={4} maxLength={300} value={str(c.subtitleBn)} onChange={(e) => set({ subtitleBn: e.target.value })} className={textareaClass} />
        </label>
        <label className="block">
          <span className={labelClass}>Popular tags</span>
          <input
            value={tags.join(', ')}
            onChange={(e) => set({ popularTags: e.target.value.split(',').map((t) => t.trimStart()) })}
            onBlur={() => set({ popularTags: tags.map((t) => t.trim()).filter(Boolean) })}
            className={inputClass}
          />
          <span className="mt-1 block text-xs text-ink-muted">Comma দিয়ে আলাদা করো, সর্বোচ্চ ৮টা।</span>
        </label>
      </div>
    );
  }

  if (section.key === 'latestJobs' || section.key === 'govtCirculars') {
    return (
      <label className="block">
        <span className={labelClass}>How many cards</span>
        <input
          type="number"
          min={1}
          max={12}
          value={Number(c.limit) || ''}
          onChange={(e) => set({ limit: e.target.value === '' ? '' : Number(e.target.value) })}
          className={inputClass}
        />
      </label>
    );
  }

  if (section.key === 'adH01') {
    return (
      <>
        <p className="text-sm text-ink-muted">এই slot-এ কোন ad চলবে তা Ads &amp; Sponsors page থেকে ঠিক হয়।</p>
        <Button size="sm" variant="outline" href="/dashboard/ads" className="mt-3">
          Ads &amp; Sponsors
        </Button>
      </>
    );
  }

  if (section.key === 'stats') {
    return <p className="text-sm text-ink-muted">সংখ্যাগুলো database থেকে নিজে থেকেই আসে।</p>;
  }

  return <p className="text-sm text-ink-muted">এই section-এর কোনো option নেই — শুধু order আর on/off।</p>;
}

/* -------------------------------------------------------------- the page */

export default function SiteSettingsAdmin() {
  const [saved, setSaved] = useState<Settings | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [panel, setPanel] = useState<Panel>('home');
  const [editing, setEditing] = useState<HomeSectionKey>('hero');
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null);

  function apply(data: Settings) {
    setSaved(data);
    setSections(data.homeSections);
  }

  useEffect(() => {
    apiRequest('/admin/site/settings')
      .then((res) => apply(res.data))
      .catch((e) => setLoadError(e instanceof Error ? e.message : 'Failed to load settings.'));
  }, []);

  const dirty = useMemo(
    () =>
      saved !== null && JSON.stringify(sections) !== JSON.stringify(saved.homeSections),
    [saved, sections],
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
        body: { homeSections: sections },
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
    <div className="mx-auto max-w-[1400px] space-y-[22px]">
      <AdminHeader
        crumb="System › Settings"
        title="Site Settings"
        actions={
          <>
            <Button size="sm" href="/" target="_blank" variant="outline" icon={Eye}>
              Preview home
            </Button>
            <Button size="sm" onClick={save} disabled={!dirty || saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </>
        }
      />

      <Notice notice={notice} />

      <div className="grid grid-cols-1 items-start gap-[21px] lg:grid-cols-[229px_minmax(0,1fr)] xl:grid-cols-[229px_minmax(0,1fr)_358px]">
        {/* Left nav */}
        <nav className="rounded-2xl border border-line bg-white p-2.5 shadow-card" aria-label="Settings sections">
          {(
            [
              ['home', 'Homepage builder', Building2],
              ['stats', 'Stats numbers', BarChart3],
            ] as const
          ).map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => setPanel(key)}
              aria-current={panel === key ? 'page' : undefined}
              className={cn(
                'flex h-[39px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 text-left text-sm font-medium transition',
                panel === key ? 'bg-brand-100 text-brand-700' : 'text-ink-soft hover:bg-page',
              )}
            >
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </button>
          ))}
          {(
            [
              ['/dashboard/settings/telegram', 'Telegram auto-post', Send],
              ['/dashboard/menu-management', 'Dashboard menus', ListTree],
              ['/dashboard/roles', 'Admins & roles', ShieldCheck],
            ] as const
          ).map(([href, label, Icon]) => (
            <Link key={href} href={href} className="flex h-[39px] items-center gap-2.5 rounded-xl px-3.5 text-sm font-medium text-ink-soft hover:bg-page">
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </Link>
          ))}
        </nav>

        {!saved ? (
          <div className="h-96 animate-pulse rounded-2xl bg-white" />
        ) : panel === 'home' ? (
          <>
            {/* Builder */}
            <section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-[30px]">
              <h2 className="text-lg font-bold leading-6 text-ink">Homepage builder</h2>
              <p className="mt-0.5 text-[14px] leading-5 text-ink-muted">
                Section drag করে order বদলাও, on/off করো — code ছাড়াই পুরো homepage dynamic।
              </p>

              <ol className="mt-4 space-y-2.5">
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
                      'flex min-h-[62px] items-center gap-2.5 rounded-[14px] border bg-white py-3 pl-4 pr-3.5 transition',
                      editing === s.key ? 'border-brand-400' : 'border-line',
                      dragIndex === i && 'opacity-50',
                    )}
                  >
                    <GripVertical className="h-[18px] w-[18px] shrink-0 cursor-grab text-ink-subtle" aria-hidden />
                    <span className="min-w-0 flex-1 text-sm font-semibold leading-[17px] text-ink">{SECTION_LABEL[s.key]}</span>

                    <span
                      className={cn(
                        'hidden rounded-lg px-[9px] py-1 text-xs font-semibold sm:inline',
                        s.visible ? 'bg-brand-100 text-brand-700' : 'bg-chip text-ink-muted',
                      )}
                    >
                      {s.visible ? 'Visible' : 'Hidden'}
                    </span>
                    <Button size="sm" className={rowButtonClass} variant="outline" onClick={() => setEditing(s.key)}>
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
            <aside className="lg:col-start-2 xl:col-start-auto">
              <Card title={current ? SECTION_TITLE[current.key] : 'Section'}>
                {current && <SectionOptions section={current} onChange={(config) => update(current.key, { config })} />}
                {current && (
                  // The same move as dragging, for touch screens and the keyboard
                  <div className="mt-4 flex items-center gap-2 border-t border-line pt-4">
                    <p className="flex-1 text-[13px] text-ink-muted">
                      Position {sections.indexOf(current) + 1} / {sections.length}
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      icon={ArrowUp}
                      className={rowButtonClass}
                      disabled={sections[0] === current}
                      onClick={() => move(sections.indexOf(current), sections.indexOf(current) - 1)}
                    >
                      Up
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      icon={ArrowDown}
                      className={rowButtonClass}
                      disabled={sections[sections.length - 1] === current}
                      onClick={() => move(sections.indexOf(current), sections.indexOf(current) + 1)}
                    >
                      Down
                    </Button>
                  </div>
                )}
              </Card>
            </aside>
          </>
        ) : (
          <section className="rounded-2xl border border-line bg-white p-5 shadow-card sm:p-[30px] xl:col-span-2">
            <h2 className="text-lg font-bold leading-6 text-ink">Stats numbers</h2>
            <p className="mt-0.5 text-[14px] leading-5 text-ink-muted">Database থেকে সরাসরি গোনা — হাতে বদলানো যায় না। ৫০-এর কম হলে site-এ সংখ্যাটা দেখায় না।</p>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              {STAT_FIELDS.map(([key, label]) => (
                <div key={key} className="rounded-xl bg-page p-4">
                  <dt className="text-sm text-ink-muted">{label}</dt>
                  <dd className="text-2xl font-bold text-ink">{(saved.stats[key] ?? 0).toLocaleString('en-US')}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </div>
  );
}
