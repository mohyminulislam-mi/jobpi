'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { FileSpreadsheet, Loader2, Upload } from 'lucide-react';

import { importArticles, previewArticleImport } from '@/lib/api/blogs';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Choice';
import { Notice, Panel, StatusText, tdClass, thClass, type NoticeState } from './adminUi';

/* Import Articles: pick an .xlsx → preview (nothing saved) → confirm → every row saved as a draft. */

const MAX_SIZE = 10 * 1024 * 1024; // same limit as the API

type Action = 'new' | 'update' | 'exists' | 'skipped' | 'error';

interface ImportRow {
  row: number;
  title: string;
  slug: string;
  action: Action;
  message: string;
  warnings: string[];
}

interface ImportResult {
  items: ImportRow[];
  counts: Record<Action, number>;
}

const ACTIONS: { key: Action; label: string; doneLabel?: string; tone: 'green' | 'amber' | 'red' | 'gray' }[] = [
  { key: 'new', label: 'New', doneLabel: 'Saved', tone: 'green' },
  { key: 'update', label: 'Update draft', doneLabel: 'Updated', tone: 'green' },
  { key: 'exists', label: 'Already exists', tone: 'gray' },
  { key: 'skipped', label: 'Skipped', tone: 'gray' },
  { key: 'error', label: 'Error', tone: 'red' },
];

export default function ImportArticles() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [updateDrafts, setUpdateDrafts] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState<'preview' | 'import' | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);

  async function preview(nextFile: File, nextUpdate: boolean) {
    setBusy('preview');
    setNotice(null);
    setResult(null);
    setDone(false);
    try {
      setResult((await previewArticleImport(nextFile, nextUpdate)).data);
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  function pick(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.files?.[0];
    event.target.value = ''; // the same file can be picked again after fixing it
    if (!next) return;
    if (!/\.xlsx$/i.test(next.name) || next.size > MAX_SIZE) {
      setNotice({ tone: 'error', text: 'Sudhu .xlsx file, 10 MB porjonto.' });
      return;
    }
    setFile(next);
    void preview(next, updateDrafts);
  }

  function toggleUpdate(checked: boolean) {
    setUpdateDrafts(checked);
    if (file && !done) void preview(file, checked);
  }

  async function confirm() {
    if (!file) return;
    setBusy('import');
    setNotice(null);
    try {
      const r = await importArticles(file, updateDrafts);
      setResult(r.data);
      setDone(true);
      setNotice({ tone: 'ok', text: r.message });
    } catch (e) {
      setNotice({ tone: 'error', text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  const toSave = result ? result.counts.new + result.counts.update : 0;

  return (
    <div className="space-y-6">
      <Panel title="Excel file">
        <p className="text-sm text-ink-muted">
          .xlsx, max 10 MB, sheet name &ldquo;Blog Posts&rdquo;. Status &ldquo;Ready&rdquo; row gulo-i import hobe, shob draft hisebe.
        </p>
        <input ref={inputRef} type="file" accept=".xlsx" onChange={pick} className="hidden" aria-label="Excel file" />
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button variant="outline" icon={Upload} disabled={!!busy} onClick={() => inputRef.current?.click()} className="cursor-pointer">
            {file ? 'Change file' : 'Choose file'}
          </Button>
          {file && (
            <span className="inline-flex items-center gap-2 text-sm text-ink">
              <FileSpreadsheet className="h-4 w-4 text-brand-600" aria-hidden /> {file.name}
            </span>
          )}
        </div>
        <Checkbox
          className="mt-3"
          label="Update existing drafts"
          checked={updateDrafts}
          disabled={!!busy}
          onChange={(e) => toggleUpdate(e.target.checked)}
        />
        <p className="text-xs text-ink-muted">Published ba scheduled article kokhono bodlay na.</p>
      </Panel>

      <Notice notice={notice} />

      {busy === 'preview' && (
        <p className="flex items-center gap-2 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> File porchi…
        </p>
      )}

      {result && (
        <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 p-5">
            <div>
              <h2 className="text-lg font-bold text-ink">{done ? 'Result' : 'Preview'}</h2>
              <p className="text-sm text-ink-muted">
                {ACTIONS.map((a) => `${(done && a.doneLabel) || a.label}: ${result.counts[a.key]}`).join(' · ')}
              </p>
            </div>
            {done ? (
              <Button href="/dashboard/blogs">Go to articles</Button>
            ) : (
              <Button onClick={confirm} disabled={!!busy || !toSave} className="cursor-pointer">
                {busy === 'import' && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                Save {toSave} as draft
              </Button>
            )}
          </div>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="bg-page">
                <tr>
                  <th className={thClass}>Row</th>
                  <th className={thClass}>Article</th>
                  <th className={thClass}>Result</th>
                  <th className={thClass}>Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.items.map((r) => {
                  const action = ACTIONS.find((a) => a.key === r.action)!;
                  return (
                    <tr key={r.row}>
                      <td className={cn(tdClass, 'text-sm text-ink-muted')}>{r.row}</td>
                      <td className={tdClass}>
                        <p className="font-semibold text-ink">{r.title || '—'}</p>
                        {r.slug && <p className="break-all text-sm text-ink-muted">/blog/{r.slug}</p>}
                      </td>
                      <td className={tdClass}>
                        <StatusText tone={action.tone}>{(done && action.doneLabel) || action.label}</StatusText>
                      </td>
                      <td className={cn(tdClass, 'text-sm text-ink-muted')}>
                        {r.message}
                        {r.warnings.map((w) => (
                          <span key={w} className="block text-amber-700">
                            {w}
                          </span>
                        ))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
