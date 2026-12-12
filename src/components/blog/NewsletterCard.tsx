'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';

/** Lime "Newsletter" card on the Blog sidebar (design 09). */
export function NewsletterCard({ source = 'blog' }: { source?: string }) {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/site/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), source }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Subscribe hoy ni. Abar chesta koro.');
      setDone(json.message);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="newsletter" className="rounded-3xl bg-lime p-6">
      <h2 id="newsletter" className="text-xl font-extrabold text-forest">
        Newsletter
      </h2>
      <p className="mt-1 text-sm text-forest/80">প্রতি সপ্তাহে নতুন circular ও career tips।</p>
      {done ? (
        <p role="status" className="mt-4 flex items-center gap-2 font-semibold text-forest">
          <CheckCircle2 className="h-5 w-5" aria-hidden /> {done}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
          <label htmlFor="newsletter-email" className="sr-only">
            Email
          </label>
          <input
            id="newsletter-email"
            type="email"
            required
            maxLength={254}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Your email"
            autoComplete="email"
            className="h-12 rounded-xl border-0 bg-white px-4 text-ink placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-forest"
          />
          {error && (
            <p role="alert" className="text-sm font-semibold text-danger">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-forest font-bold text-white hover:bg-forest-700 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Subscribe
          </button>
        </form>
      )}
    </section>
  );
}
