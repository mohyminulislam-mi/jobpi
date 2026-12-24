'use client';

import { createContext, useContext, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui';
import type { MyProfileState, ProfileSaveStep, ProfileStep, Technology } from '@/lib/types';

/**
 * Edit Profile (design 17) shows the same step forms as Setup Profile, but
 * with a plain heading and Cancel / Save Changes instead of the wizard's
 * "Step 2 of 5" and Skip / Save & Continue.
 */
const EditMode = createContext<{ cancelHref: string } | null>(null);
export const EditModeProvider = EditMode.Provider;
export const useEditMode = () => useContext(EditMode);

export { STEPS, isProfileStep } from './steps';
import { STEPS } from './steps';

/** Server error → message the form can show. */
export class SaveError extends Error {}

async function call(path: string, init: RequestInit): Promise<MyProfileState> {
  let res: Response;
  try {
    res = await fetch(`/api/me/${path}`, init);
  } catch {
    throw new SaveError('Network problem। Internet check করে আবার try করো।');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new SaveError(json?.message ?? 'Save হয়নি। আবার try করো।');
  }
  return json.data as MyProfileState;
}

/** PUT /api/me/profile with one step's fields; returns the fresh state. */
export function saveStep(step: ProfileSaveStep, fields: Record<string, unknown>) {
  return call('profile', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ step, ...fields }),
  });
}

/** Photo (field "image") or CV (field "cv") upload. */
export function uploadFile(kind: 'avatar' | 'cv', file: File) {
  const body = new FormData();
  body.set(kind === 'avatar' ? 'image' : 'cv', file);
  return call(kind, { method: 'POST', body });
}

export function removeFile(kind: 'avatar' | 'cv') {
  return call(kind, { method: 'DELETE' });
}

/** Props every step form gets from the wizard. */
export interface StepProps {
  state: MyProfileState;
  /** Step saved: the wizard stores the server's state and moves on. */
  onSaved: (state: MyProfileState) => void;
  /** Photo / CV changed: store the state, stay on the step. */
  onChange: (state: MyProfileState) => void;
  onBack?: () => void;
  onSkip: () => void;
  goTo: (step: ProfileStep) => void;
  last: boolean;
}

/** Runs a save, keeping busy / error state for the form. */
export async function runSave(
  setBusy: (b: boolean) => void,
  setError: (e: string | null) => void,
  save: () => Promise<MyProfileState>,
  done: (s: MyProfileState) => void,
) {
  setBusy(true);
  setError(null);
  try {
    done(await save());
  } catch (e) {
    setError(e instanceof SaveError ? e.message : 'Save হয়নি। আবার try করো।');
  } finally {
    setBusy(false);
  }
}

/** Card heading: "STEP 2 OF 5" + title. */
export function StepHeading({ index, title, children }: { index: number; title: string; children?: ReactNode }) {
  const edit = useEditMode();
  if (edit) {
    return (
      <div className="mb-6">
        <h2 className="text-2xl font-extrabold tracking-tight text-forest">{title}</h2>
        {children && <p className="mt-1 text-sm text-ink-muted">{children}</p>}
      </div>
    );
  }
  return (
    <div className="mb-6">
      <p className="text-sm font-bold uppercase tracking-[0.2em] text-brand-600">
        Step {index + 1} of {STEPS.length}
      </p>
      <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-forest sm:text-3xl">{title}</h2>
      {children && <p className="mt-1 text-sm text-ink-muted">{children}</p>}
    </div>
  );
}

/** Steps 3–5 need the diploma profile first. */
export function NeedsDiploma({ onGo }: { onGo: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-page p-6 text-center">
      <p className="font-semibold text-ink">আগে Diploma Details দাও</p>
      <p className="mt-1 text-sm text-ink-muted">Technology, institute আর passing year দিলে এই step save করা যাবে।</p>
      <Button variant="dark" className="mt-4" onClick={onGo}>
        Diploma Details-এ যাও
      </Button>
    </div>
  );
}

/** Back · Skip for now · Save & Continue (design 16). */
export function StepFooter({
  onBack,
  onSkip,
  busy,
  last,
}: {
  onBack?: () => void;
  onSkip: () => void;
  busy: boolean;
  last: boolean;
}) {
  const edit = useEditMode();
  if (edit) return <EditFooter busy={busy} cancelHref={edit.cancelHref} />;
  return (
    <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-6">
      {onBack && (
        <Button variant="outline" size="lg" icon={ArrowLeft} onClick={onBack} disabled={busy}>
          Back
        </Button>
      )}
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="lg" onClick={onSkip} disabled={busy}>
          Skip for now
        </Button>
        <Button type="submit" size="lg" iconRight={busy ? undefined : ArrowRight} disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {busy ? 'Saving…' : last ? 'Save & Finish' : 'Save & Continue'}
        </Button>
      </div>
    </div>
  );
}

/** Edit Profile: Cancel (back to the public profile) · Save Changes. */
export function EditFooter({ busy, cancelHref }: { busy: boolean; cancelHref: string }) {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-line pt-6">
      <Link
        href={cancelHref}
        className="inline-flex h-12 items-center rounded-xl border border-line bg-white px-6 font-semibold text-ink hover:bg-page"
      >
        Cancel
      </Link>
      <Button type="submit" size="lg" disabled={busy}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
        {busy ? 'Saving…' : 'Save Changes'}
      </Button>
    </div>
  );
}

/** Red line above the footer. */
export function StepError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm text-danger">
      {message}
    </p>
  );
}

/** Common skills per technology: one-tap chips on the Skills step. */
export const SKILL_SUGGESTIONS: Record<Technology, string[]> = {
  civil: ['AutoCAD', 'Estimating', 'Site Supervision', 'Surveying', 'RCC Design', 'BOQ', 'MS Excel', 'Total Station'],
  electrical: ['Electrical Wiring', 'Substation', 'PLC', 'AutoCAD Electrical', 'Motor Control', 'Safety', 'MS Excel'],
  mechanical: ['AutoCAD', 'SolidWorks', 'Maintenance', 'Welding', 'Lathe Machine', 'Production Planning', 'Safety'],
  computer: ['Networking', 'Linux', 'Python', 'HTML/CSS', 'JavaScript', 'MS Office', 'Hardware Troubleshooting'],
  electronics: ['PCB Design', 'Arduino', 'Soldering', 'Embedded C', 'Proteus', 'Troubleshooting'],
  power: ['Substation', 'Power Plant Operation', 'Generator Maintenance', 'Switchgear', 'Safety'],
  rac: ['AC Installation', 'Refrigeration', 'Chiller', 'HVAC', 'Troubleshooting', 'Brazing'],
  automobile: ['Engine Overhaul', 'Diagnostics', 'Auto Electrical', 'Workshop Management', 'Safety'],
  chemical: ['Lab Testing', 'Water Treatment', 'Quality Control', 'ETP Operation', 'Safety'],
  textile: ['Knitting', 'Dyeing', 'Quality Control', 'Merchandising', 'Garments Production', 'MS Excel'],
  architecture: ['AutoCAD', 'SketchUp', '3ds Max', 'Lumion', 'Photoshop', 'Interior Design', 'Working Drawing'],
};
