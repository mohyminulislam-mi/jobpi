'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, BadgeCheck, Clock, FileText, ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';

import { cn } from '@/lib/cn';
import { DIVISIONS } from '@/lib/constants';
import type { Company, CompanyDocument } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { employerFetch } from './shared';

export type OwnCompany = Company & { requestNote?: string; docsSubmittedAt?: string | null };

const SIZES = ['1-10', '11-50', '51-200', '201-500', '500+'];
const DOC_KINDS: { key: CompanyDocument['kind']; label: string }[] = [
  { key: 'tradeLicense', label: 'Trade License' },
  { key: 'tin', label: 'TIN Certificate' },
  { key: 'officePhoto', label: 'Office photo' },
  { key: 'other', label: 'Onno document' },
];

const input = 'mt-1.5 h-11 w-full rounded-xl border border-line bg-white px-3 text-sm focus:border-brand-400 focus:outline-none';
const label = 'block text-sm font-semibold text-ink';

/** Multipart upload through the same-origin proxy (Content-Type is set by the browser). */
async function upload(path: string, form: FormData): Promise<{ company: OwnCompany }> {
  const res = await fetch(`/api/employer/${path}`, { method: 'POST', body: form });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Upload hoy ni, abar chesta koro.');
  return json.data;
}

/** Name / division / industry / … — shared by setup (create) and the profile page (edit). */
function ProfileFields({ company }: { company?: OwnCompany | null }) {
  return (
    <>
      <label className={label}>
        Company-r naam
        <input name="name" required minLength={2} maxLength={150} defaultValue={company?.name} className={input} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className={label}>
          Division
          <select name="division" required defaultValue={company?.division ?? ''} className={input}>
            <option value="" disabled>
              Select
            </option>
            {DIVISIONS.map((d) => (
              <option key={d.key} value={d.key}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          Area
          <input name="area" maxLength={150} placeholder="Tejgaon, Dhaka" defaultValue={company?.area} className={input} />
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <label className={label}>
          Industry
          <input name="industry" maxLength={100} placeholder="Construction" defaultValue={company?.industry} className={input} />
        </label>
        <label className={label}>
          Employees
          <select name="size" defaultValue={company?.size ?? ''} className={input}>
            <option value="">—</option>
            {company?.size && !SIZES.includes(company.size) && <option value={company.size}>{company.size}</option>}
            {SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          Founded
          <input name="founded" type="number" min={1900} max={new Date().getFullYear()} defaultValue={company?.founded || ''} className={input} />
        </label>
      </div>
      <label className={label}>
        Website
        <input name="website" maxLength={300} placeholder="www.company.com" defaultValue={company?.website} className={input} />
      </label>
      <label className={label}>
        Company somporke
        <textarea
          name="about"
          rows={5}
          maxLength={5000}
          defaultValue={company?.about}
          placeholder="Ki kaj koren, kon project-e engineer lage, office culture…"
          className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
        />
      </label>
    </>
  );
}

/* ---------------------------------------------------------------- setup */

/** Employer account without a company (employer layout) → create one (status: pending). */
export function CompanySetup() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await employerFetch('company', { method: 'POST', body: Object.fromEntries(new FormData(e.currentTarget)) });
      router.push('/employer/company?new=1');
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-line bg-white p-6 shadow-card sm:p-8">
      <p className="text-sm font-semibold text-brand-700">Step 1 / 2</p>
      <h1 className="mt-1 text-2xl font-bold text-ink">Tomar company toiri koro</h1>
      <p className="mt-2 text-sm text-ink-muted">
        Company toiri hole Trade License / TIN upload koro. Admin verify korle job post kora jabe ar &ldquo;Verified&rdquo; badge dekhabe.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <ProfileFields />
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <Button type="submit" disabled={busy} fullWidth>
          {busy ? 'Toiri hocche…' : 'Company toiri koro'}
        </Button>
      </form>
    </div>
  );
}

/* --------------------------------------------------------- profile page */

function StatusBanner({ company }: { company: OwnCompany }) {
  if (company.status === 'verified') {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-800">
        <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <p>
          <span className="font-bold">Verified company.</span> Naam bodlale admin abar verify korbe.
        </p>
      </div>
    );
  }
  if (company.status === 'suspended') {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <p>
          <span className="font-bold">Company suspended.</span> {company.requestNote || 'Support-e jogajog koro.'}
        </p>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
      <Clock className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div>
        <p className="font-bold">{company.documents.length ? 'Verification-er opekkhay' : 'Verification-er kagoj upload koro'}</p>
        <p className="mt-0.5">
          {company.requestNote
            ? `Admin bolechen: ${company.requestNote}`
            : company.documents.length
              ? 'Admin sadharonoto 1–2 kormodiboshe review koren.'
              : 'Trade License ba TIN certificate (PDF/JPG/PNG, 5 MB porjonto) din.'}
        </p>
      </div>
    </div>
  );
}

export function CompanyProfileEditor({ initial, justCreated }: { initial: OwnCompany; justCreated?: boolean }) {
  const router = useRouter();
  const [company, setCompany] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(
    justCreated ? { ok: true, text: 'Company toiri hoyeche. Ebar verification-er kagoj upload koro.' } : null,
  );
  const [kind, setKind] = useState<CompanyDocument['kind']>('tradeLicense');
  const docInput = useRef<HTMLInputElement>(null);
  const photoInput = useRef<HTMLInputElement>(null);
  const locked = company.status === 'suspended';

  async function run(key: string, fn: () => Promise<{ company: OwnCompany; message?: string }>, okText?: string) {
    setBusy(key);
    setMsg(null);
    try {
      const r = await fn();
      setCompany(r.company);
      if (okText) setMsg({ ok: true, text: okText });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    void run('save', () => employerFetch('company', { method: 'PUT', body }), 'Company profile save hoyeche.');
  }

  function pickDoc(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const form = new FormData();
    form.set('kind', kind);
    form.set('file', file);
    void run('doc', () => upload('company/documents', form), 'Document upload hoyeche — admin review korbe.');
  }

  function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const form = new FormData();
    form.set('image', file);
    void run('photo', () => upload('company/photos', form));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink">Company Profile</h1>
          <p className="mt-1 text-sm text-ink-muted">Student-ra ei tottho company page-e dekhbe.</p>
        </div>
        <a href={`/company/${company.slug}`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand-700 hover:underline">
          Public page dekho →
        </a>
      </div>

      <StatusBanner company={company} />

      {msg && (
        <p role={msg.ok ? 'status' : 'alert'} className={cn('rounded-xl px-4 py-3 text-sm', msg.ok ? 'bg-brand-50 text-brand-800' : 'bg-danger-soft text-danger')}>
          {msg.text}
        </p>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <form onSubmit={save} className="space-y-4 rounded-2xl border border-line bg-white p-6 shadow-card">
          <h2 className="text-lg font-bold text-ink">Profile</h2>
          <fieldset disabled={locked} className="space-y-4">
            <ProfileFields company={company} />
          </fieldset>
          <Button type="submit" disabled={locked || busy === 'save'}>
            {busy === 'save' ? 'Save hocche…' : 'Save changes'}
          </Button>
        </form>

        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-ink">Verification documents</h2>
            <p className="mt-1 text-sm text-ink-muted">Shudhu admin dekhte pay. PDF / JPG / PNG, 5 MB.</p>
            <ul className="mt-4 space-y-2">
              {company.documents.map((d, i) => (
                <li key={`${d.url}-${i}`} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5">
                  <FileText className="h-5 w-5 shrink-0 text-danger" aria-hidden />
                  <a href={d.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-sm text-ink hover:underline">
                    {d.name}
                  </a>
                  <button
                    type="button"
                    disabled={!!busy || locked}
                    onClick={() => run('doc', () => employerFetch(`company/documents/${i}`, { method: 'DELETE' }))}
                    aria-label={`${d.name} muche fel`}
                    className="rounded-lg p-1.5 text-ink-muted hover:bg-page hover:text-danger disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex gap-2">
              <select value={kind} onChange={(e) => setKind(e.target.value as CompanyDocument['kind'])} aria-label="Document type" className="h-10 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-sm">
                {DOC_KINDS.map((k) => (
                  <option key={k.key} value={k.key}>
                    {k.label}
                  </option>
                ))}
              </select>
              <Button size="sm" variant="outline" icon={Upload} disabled={!!busy || locked || company.documents.length >= 6} onClick={() => docInput.current?.click()}>
                {busy === 'doc' ? 'Uploading…' : 'Upload'}
              </Button>
              <input ref={docInput} type="file" accept="application/pdf,image/jpeg,image/png" hidden onChange={pickDoc} />
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-white p-6 shadow-card">
            <h2 className="text-lg font-bold text-ink">Office photos</h2>
            <p className="mt-1 text-sm text-ink-muted">Company page-er &ldquo;Overview&rdquo;-e dekhabe (6ta porjonto).</p>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {company.photos.map((src, i) => (
                <div key={`${src}-${i}`} className="group relative aspect-square overflow-hidden rounded-xl bg-page">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`Office photo ${i + 1}`} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    disabled={!!busy || locked}
                    onClick={() => run('photo', () => employerFetch(`company/photos/${i}`, { method: 'DELETE' }))}
                    aria-label={`Photo ${i + 1} muche fel`}
                    className="absolute right-1 top-1 rounded-lg bg-white/90 p-1 text-danger opacity-0 transition group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ))}
              {company.photos.length < 6 && (
                <button
                  type="button"
                  disabled={!!busy || locked}
                  onClick={() => photoInput.current?.click()}
                  className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line text-xs font-semibold text-ink-muted hover:border-brand-300 hover:text-brand-700 disabled:opacity-50"
                >
                  {busy === 'photo' ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <ImagePlus className="h-5 w-5" aria-hidden />}
                  Add photo
                </button>
              )}
              <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickPhoto} />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
