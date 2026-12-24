'use client';

import { useRef, useState, type FormEvent } from 'react';
import { CalendarDays, Check, ImageIcon, Loader2, Phone } from 'lucide-react';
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
      setPhotoError('JPG, PNG বা WebP ছবি দাও।');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('ছবি 5 MB-এর ছোট হতে হবে।');
      return;
    }
    setPhotoBusy(true);
    try {
      onChange(await uploadFile('avatar', file));
    } catch (e) {
      setPhotoError(e instanceof SaveError ? e.message : 'Upload হয়নি।');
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
      setPhotoError(e instanceof SaveError ? e.message : 'Remove হয়নি।');
    } finally {
      setPhotoBusy(false);
    }
  }

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const v = (k: string) => String(form.get(k) ?? '').trim();
    const found: Record<string, string> = {};
    if (v('name').length < 2) found.name = 'Full name দাও।';
    if (!v('dob')) found.dob = 'Date of birth দাও (job-এর age limit মেলাতে লাগে)।';
    if (!v('gender')) found.gender = 'Gender select করো।';
    if (!v('division')) found.division = 'Division select করো।';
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
        {edit ? null : 'Recruiter প্রথমে এগুলো দেখে।'}
      </StepHeading>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-dashed border-brand-300 bg-page p-5">
        <UserAvatar name={account.name} src={account.avatar} color="teal" size="xl" className="[&>span]:h-[88px] [&>span]:w-[88px]" />
        <div className="flex min-w-0 flex-1 basis-60 flex-wrap items-center gap-x-5 gap-y-3">
          <div className="min-w-0 flex-1 basis-52">
            <p className="text-base font-semibold leading-6 text-ink">Profile photo</p>
            <p className="text-[13px] leading-5 text-ink-muted">Formal ছবি দিলে recruiter response ২x বাড়ে · JPG/PNG, max 5MB</p>
            {photoError && <p className="mt-1 text-xs text-danger">{photoError}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              icon={photoBusy ? undefined : ImageIcon}
              disabled={photoBusy}
              onClick={() => fileRef.current?.click()}
            >
              {photoBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
              {account.avatar ? 'Change' : 'Upload photo'}
            </Button>
            {account.avatar && (
              <Button variant="ghost" size="sm" className="!text-danger hover:!bg-danger-soft" disabled={photoBusy} onClick={onRemovePhoto}>
                Remove
              </Button>
            )}
          </div>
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

      <div className="mt-[22px] grid gap-5 sm:grid-cols-2">
        <Input name="name" label="Full name (English)" defaultValue={account.name} required error={errors.name} autoComplete="name" />
        <Input name="nameBn" label="নাম (বাংলা)" defaultValue={account.nameBn} placeholder="রাকিব হাসান" />
        <Input
          label="Mobile"
          icon={Phone}
          value={account.phone}
          readOnly
          disabled
          hint={
            account.phoneVerified ? (
              <span className="inline-flex items-center gap-1">
                <Check className="h-3 w-3" aria-hidden /> Verified via OTP
              </span>
            ) : (
              'OTP verify শীঘ্রই আসছে।'
            )
          }
        />
        <Input
          label="Email"
          value={account.email}
          readOnly
          disabled
          hint={edit ? <a href="/settings#general" className="font-semibold text-brand-700 hover:underline">Mobile / email Settings থেকে বদলাও</a> : undefined}
        />
        <div className="grid gap-5 sm:col-span-2 sm:grid-cols-3">
        <Input
          name="dob"
          type="date"
          icon={CalendarDays}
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
          label="Division"
          options={DIVISIONS.map((d) => ({ value: d.key, label: `${d.label} · ${d.labelBn}` }))}
          placeholder="Select division"
          defaultValue={account.division ?? ''}
          required
          error={errors.division}
        />
        </div>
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
              placeholder="কোন polytechnic, কী কাজ করেছো, কী শিখতে চাও…"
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
