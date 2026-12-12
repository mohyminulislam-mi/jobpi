'use client';

import { useRef, useState } from 'react';
import { FileText, Loader2, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui';
import type { CandidateProfile, MyProfileState } from '@/lib/types';
import { removeFile, SaveError, uploadFile } from './shared';

/** CV (PDF) upload / replace / remove: Setup Profile "Skills & CV" and Edit Profile "CV & Documents". */
export function CvUpload({ profile, onChange }: { profile: CandidateProfile; onChange: (s: MyProfileState) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onCv(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.type !== 'application/pdf') {
      setError('CV PDF file hote hobe.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('CV 2 MB-er choto hote hobe.');
      return;
    }
    setBusy(true);
    try {
      onChange(await uploadFile('cv', file));
    } catch (e) {
      setError(e instanceof SaveError ? e.message : 'Upload hoyni.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function onRemove() {
    setBusy(true);
    setError(null);
    try {
      onChange(await removeFile('cv'));
    } catch (e) {
      setError(e instanceof SaveError ? e.message : 'Remove hoyni.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="text-sm font-semibold text-ink">CV (PDF)</p>
      {profile.cvUrl ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-xl border border-line p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-red-500">
            <FileText className="h-5 w-5" aria-hidden />
          </span>
          <a href={profile.cvUrl} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate font-medium text-ink hover:text-brand-700">
            {profile.cvName || 'CV.pdf'}
          </a>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}>
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
            Replace
          </Button>
          <Button variant="ghost" size="sm" icon={Trash2} disabled={busy} onClick={onRemove} aria-label="Remove CV" />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="mt-1.5 flex w-full flex-col items-center gap-1 rounded-xl border-2 border-dashed border-line bg-page px-4 py-6 text-center hover:border-brand-300 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-6 w-6 animate-spin text-brand-600" aria-hidden /> : <Upload className="h-6 w-6 text-brand-600" aria-hidden />}
          <span className="font-semibold text-ink">{busy ? 'Uploading…' : 'Upload CV'}</span>
          <span className="text-xs text-ink-muted">PDF, 2 MB porjonto. Na thakle somossa nai — profile theke auto CV toiri hobe.</span>
        </button>
      )}
      {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
      <input
        ref={fileRef}
        type="file"
        accept="application/pdf"
        className="sr-only"
        tabIndex={-1}
        aria-label="CV file"
        onChange={(e) => onCv(e.target.files?.[0])}
      />
    </div>
  );
}
