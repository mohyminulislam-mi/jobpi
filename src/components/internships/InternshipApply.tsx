'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, FileUp, X } from 'lucide-react';
import { Button, Modal, Textarea } from '@/components/ui';

/** What the Apply button needs to know about the viewer (decided on the server). */
export type ApplyState =
  | { kind: 'login'; href: string }
  | { kind: 'onboarding'; href: string }
  | { kind: 'applied' }
  | { kind: 'full' }
  | { kind: 'hidden' }
  | {
      kind: 'ready';
      /** "Rakib Hasan · Diploma in Civil · 7th semester". */
      applyingAs: string;
      /** Profile technology not in the internship's list. */
      techMismatch: string | null;
      /** Already passed: attachment is usually done while studying. */
      passed: boolean;
    };

const MAX_FILE = 2 * 1024 * 1024;
const LETTER_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

interface Props {
  internshipId: string;
  company: string;
  deadline: string;
  state: ApplyState;
}

/** Apply button on an internship card, and the request form in a modal. */
export function InternshipApply({ internshipId, company, deadline, state }: Props) {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  if (state.kind === 'hidden') return null;
  if (state.kind === 'login' || state.kind === 'onboarding') return <Button size="sm" href={state.href}>Apply</Button>;
  if (state.kind === 'applied' || done) {
    return (
      <Button size="sm" href="/applications?tab=active" variant="mint">
        Applied
      </Button>
    );
  }
  if (state.kind === 'full') {
    return (
      <Button size="sm" disabled variant="outline">
        Seat full
      </Button>
    );
  }

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>Apply</Button>
      <ApplyModal
        open={open}
        onClose={() => setOpen(false)}
        onDone={() => setDone(true)}
        internshipId={internshipId}
        company={company}
        deadline={deadline}
        state={state}
      />
    </>
  );
}

function ApplyModal({
  open,
  onClose,
  onDone,
  internshipId,
  company,
  deadline,
  state,
}: Omit<Props, 'state'> & { open: boolean; onClose: () => void; onDone: () => void; state: Extract<ApplyState, { kind: 'ready' }> }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [letter, setLetter] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const pick = (file: File | undefined) => {
    setError('');
    if (!file) return;
    if (!LETTER_TYPES.includes(file.type)) return setError('Letter PDF, JPG বা PNG হতে হবে।');
    if (file.size > MAX_FILE) return setError('Letter 2 MB-এর বেশি হতে পারবে না।');
    setLetter(file);
  };

  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      const form = new FormData();
      form.set('data', JSON.stringify({ internshipId, note: note.trim() }));
      if (letter) form.set('letter', letter);
      const res = await fetch('/api/me/internship-applications', { method: 'POST', body: form });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.message || 'Apply করা গেল না। আবার চেষ্টা করো।');
      setSent(true);
      router.refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    if (sent) onDone();
    onClose();
  };

  if (sent) {
    return (
      <Modal open={open} onClose={close} size="md">
        <div className="py-4 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-brand-600" aria-hidden />
          <p className="mt-3 text-xl font-extrabold text-forest">Request পাঠানো হয়েছে!</p>
          <p className="mt-2 text-sm text-ink-muted">
            {company} confirm করলে joining letter My Applications-এ পাবে। Seat confirm না হওয়া পর্যন্ত অন্য জায়গায়ও apply করতে পারো।
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button href="/applications">My Applications</Button>
            <Button variant="outline" onClick={close}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      open={open}
      onClose={close}
      size="md"
      title={`Apply — ${company}`}
      description={`Industrial attachment · apply by ${new Date(deadline).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Dhaka' })}`}
      footer={
        <>
          <Button variant="outline" onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? 'Sending…' : 'Send request'}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="rounded-xl bg-page p-4 text-sm">
          <p className="text-ink-muted">Applying as</p>
          <p className="font-semibold text-ink">{state.applyingAs}</p>
          <p className="mt-1 text-xs text-ink-muted">Company তোমার profile (technology, institute, CGPA) দেখতে পাবে।</p>
        </div>

        {(state.techMismatch || state.passed) && (
          <div className="flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <div className="space-y-1">
              {state.techMismatch && <p>{state.techMismatch}</p>}
              {state.passed && <p>তুমি diploma pass করেছো — attachment সাধারণত 7th/8th semester-এ হয়। তবুও apply করতে পারো।</p>}
            </div>
          </div>
        )}

        <div>
          <p className="text-sm font-semibold text-ink">Institute letter</p>
          <p className="text-xs text-ink-muted">Polytechnic থেকে attachment-এর letter (PDF / JPG / PNG, 2 MB)। এখন না থাকলে পরে company চাইলে দেবে।</p>
          <input
            ref={input}
            type="file"
            accept={LETTER_TYPES.join(',')}
            className="sr-only"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          {letter ? (
            <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm">
              <span className="truncate font-medium text-ink">{letter.name}</span>
              <button type="button" onClick={() => setLetter(null)} aria-label="Remove letter" className="text-ink-muted hover:text-danger">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line px-4 py-4 text-sm font-semibold text-ink-muted hover:border-brand-500 hover:text-brand-700"
            >
              <FileUp className="h-4 w-4" aria-hidden /> Upload letter
            </button>
          )}
        </div>

        <Textarea
          label="Note to company (optional)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="কবে থেকে join করতে পারবে, hostel লাগবে কিনা…"
          hint={`${note.length}/1000`}
        />

        {error && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
