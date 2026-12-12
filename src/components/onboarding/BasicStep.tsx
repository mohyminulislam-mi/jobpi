'use client';

import { useRef, useState, type FormEvent } from 'react';
import { BadgeCheck, Camera, Loader2, Mail, Phone, Trash2, User } from 'lucide-react';
import { Button, Input, Select, Textarea, UserAvatar } from '@/components/ui';
import { DIVISIONS } from '@/lib/constants';
import { removeFile, runSave, saveStep, SaveError, StepError, StepFooter, StepHeading, uploadFile, useEditMode, type StepProps } from './shared';

const GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

const today = () => new Date().toISOString().slice(0, 10);

/** Step 1: photo, name (English + বাংলা), mobile / email from sign-up, dob, gender, division. */
export function BasicStep({ state, onSaved, onChange, onSkip, last }: StepProps) {
  const { account } = state;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  // Edit Profile adds headline, about and links (they live on the diploma profile).
  const edit = useEditMode();
  const profile = edit ? state.profile : null;

  async function onPhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setPhotoError('JPG, PNG ba WebP chobi dao.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Chobi 5 MB-er choto hote hobe.');
      return;
    }
    setPhotoBusy(true);
    try {
      onChange(await uploadFile('avatar', file));
    } catch (e) {
      setPhotoError(e instanceof SaveError ? e.message : 'Upload hoyni.');
    } finally {
      setPhotoBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function onRemovePhoto() {
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      onChange(await removeFile('avatar'));
    } catch (e) {
      setPhotoError(e instanceof SaveError ? e.message : 'Remove hoyni.');
    } finally {
      setPhotoBusy(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const v = (k: string) => String(form.get(k) ?? '').trim();
    const found: Record<string, string> = {};
    if (v('name').length < 2) found.name = 'Full name dao.';
    if (!v('dob')) found.dob = 'Date of birth dao (job-er age limit milate lage).';
    if (!v('gender')) found.gender = 'Gender select koro.';
    if (!v('division')) found.division = 'Division select koro.';
    setErrors(found);
    if (Object.keys(found).length) return;

    runSave(setBusy, setError, () =>
      saveStep('basic', {
        name: v('name'),
        nameBn: v('nameBn'),
        dob: v('dob'),
        gender: v('gender'),
        division: v('division'),
        ...(profile
          ? { headline: v('headline'), about: v('about'), facebook: v('facebook'), linkedin: v('linkedin') }
          : {}),
      }),
      onSaved,
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <StepHeading index={0} title="Basic Info">
        {edit ? null : 'Recruiter prothome eigulo dekhe.'}
      </StepHeading>

      <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-dashed border-line p-4">
        <UserAvatar name={account.name} src={account.avatar} size="xl" />
        <div className="flex-1">
          <p className="font-semibold text-ink">Profile photo</p>
          <p className="text-sm text-ink-muted">Formal ছবি দিলে recruiter response ২x বাড়ে · JPG / PNG, 5 MB porjonto.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              variant="mint"
              size="sm"
              icon={photoBusy ? undefined : Camera}
              disabled={photoBusy}
              onClick={() => fileRef.current?.click()}
            >
              {photoBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
              {account.avatar ? 'Change' : 'Upload photo'}
            </Button>
            {account.avatar && (
              <Button variant="ghost" size="sm" icon={Trash2} disabled={photoBusy} onClick={onRemovePhoto}>
                Remove
              </Button>
            )}
          </div>
          {photoError && <p className="mt-2 text-xs text-danger">{photoError}</p>}
          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-label="Profile photo"
            onChange={(e) => onPhoto(e.target.files?.[0])}
          />
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Input name="name" label="Full name (English)" icon={User} defaultValue={account.name} required error={errors.name} autoComplete="name" />
        <Input name="nameBn" label="নাম (বাংলায়)" defaultValue={account.nameBn} placeholder="রাকিব হাসান" />
        <Input
          label="Mobile number"
          icon={Phone}
          value={account.phone}
          readOnly
          disabled
          hint={
            account.phoneVerified ? (
              <span className="inline-flex items-center gap-1 text-brand-700">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Verified
              </span>
            ) : (
              'OTP verify শীঘ্রই আসছে।'
            )
          }
        />
        <Input
          label="Email"
          icon={Mail}
          value={account.email}
          readOnly
          disabled
          hint={edit ? <a href="/settings#general" className="font-semibold text-brand-700 hover:underline">Mobile / email Settings theke bodlao</a> : undefined}
        />
        <Input
          name="dob"
          type="date"
          label="Date of birth"
          defaultValue={account.dob ?? ''}
          max={today()}
          required
          error={errors.dob}
        />
        <Select
          name="gender"
          label="Gender"
          options={GENDERS}
          placeholder="Select"
          defaultValue={account.gender ?? ''}
          required
          error={errors.gender}
        />
        <Select
          name="division"
          label="Division (ekhon kothay thako)"
          options={DIVISIONS.map((d) => ({ value: d.key, label: `${d.label} · ${d.labelBn}` }))}
          placeholder="Select division"
          defaultValue={account.division ?? ''}
          required
          error={errors.division}
          wrapperClassName="sm:col-span-2"
        />
        {profile && (
          <>
            <Input
              name="headline"
              label="Headline"
              defaultValue={profile.headline}
              placeholder="Diploma in Civil · Site Supervision · AutoCAD"
              maxLength={120}
              hint="Profile-এ নামের নিচে দেখাবে"
              wrapperClassName="sm:col-span-2"
            />
            <Textarea
              name="about"
              label="About me"
              defaultValue={profile.about}
              rows={4}
              maxLength={2000}
              placeholder="Kon polytechnic, ki kaj korecho, ki shikhte chao…"
              wrapperClassName="sm:col-span-2"
            />
            <Input name="facebook" label="Facebook" defaultValue={profile.links.facebook ?? ''} placeholder="facebook.com/…" maxLength={300} />
            <Input name="linkedin" label="LinkedIn" defaultValue={profile.links.linkedin ?? ''} placeholder="linkedin.com/in/…" maxLength={300} />
          </>
        )}
      </div>

      <StepError message={error} />
      <StepFooter onSkip={onSkip} busy={busy} last={last} />
    </form>
  );
}
