import type { ReactNode } from 'react';

export type SignupRole = 'student' | 'employer';

export const BD_MOBILE = /^(?:\+?880|0)1[3-9]\d{8}$/;
export const isMobile = (value: string) => BD_MOBILE.test(value.replace(/[\s-]/g, ''));

/** Where a new account goes first: students set up their profile, employers their company. */
export function afterSignup(role: SignupRole, next: string | null): string {
  if (role === 'employer') return next ?? '/employer';
  return `/onboarding${next ? `?next=${encodeURIComponent(next)}` : ''}`;
}

/** POST to our own API; throws with the server's message. */
export async function postJson<T = unknown>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new Error('Network problem। Internet check করে আবার try করো।');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.success) throw new Error(data.message || 'কিছু একটা সমস্যা হয়েছে — আবার চেষ্টা করো।');
  return data as T;
}

/** Form-level error / note under the fields. */
export function FormMessage({ tone, children }: { tone: 'error' | 'info'; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={
        tone === 'error'
          ? 'rounded-xl bg-red-50 px-4 py-3 text-sm text-danger'
          : 'rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700'
      }
    >
      {children}
    </p>
  );
}
