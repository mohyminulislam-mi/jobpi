'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, Star } from 'lucide-react';
import { Button, Textarea } from '@/components/ui';
import { meRequest } from '@/components/settings/account';
import { cn } from '@/lib/cn';

/** Students write (or edit / remove) their one review of a company. The page reloads with the new rating. */
export function ReviewForm({ companyId, initial }: { companyId: string; initial: { rating: number; text: string } | null }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(initial?.rating ?? 0);
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const path = `companies/${encodeURIComponent(companyId)}/review`;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const text = String(new FormData(e.currentTarget).get('text') ?? '').trim();
    if (!rating) return setError('Star diye rating dao.');
    setBusy(true);
    setError('');
    try {
      await meRequest(path, { method: 'PUT', body: { rating, text } });
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm('Tomar review muche felbe?')) return;
    setBusy(true);
    try {
      await meRequest(path, { method: 'DELETE' });
      setRating(0);
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} icon={Star}>
        {initial ? 'Edit your review' : 'Write a review'}
      </Button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 w-full rounded-2xl border border-line bg-page p-5">
      <fieldset>
        <legend className="text-sm font-semibold text-ink">Tomar rating</legend>
        <div className="mt-2 flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n} star`}
              aria-pressed={rating === n}
              className="p-0.5"
            >
              <Star className={cn('h-7 w-7', n <= (hover || rating) ? 'fill-amber-400 text-amber-400' : 'text-line')} aria-hidden />
            </button>
          ))}
        </div>
      </fieldset>
      <Textarea
        name="text"
        label="Review"
        rows={3}
        defaultValue={initial?.text ?? ''}
        placeholder="Kaj-er poribesh, shekhar shujog, salary — tomar obhiggota likho"
        required
        minLength={10}
        maxLength={1000}
        className="mt-4"
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="submit" disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          Save review
        </Button>
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        {initial && (
          <Button type="button" variant="ghost" onClick={remove} disabled={busy} className="text-danger">
            Delete
          </Button>
        )}
      </div>
    </form>
  );
}
