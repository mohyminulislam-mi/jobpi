'use client';

/** Client calls to /api/me/* (through the Next proxy). Throws with the server's message. */
export async function meRequest<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/me/${path}`, {
      method: init.method ?? (init.body === undefined ? 'GET' : 'POST'),
      headers: init.body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new Error('Network problem. Internet check kore abar try koro.');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) throw new Error(json?.message ?? 'Kichu ekta somossa hoyeche. Abar chesta koro.');
  return json.data as T;
}

/** "Strong · 8+ characters, 1 number" meter: 0–4 bars. */
export function passwordStrength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  if (!pw) return { score: 0, label: 'At least 8 characters, 1 number' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (/\d/.test(pw) && /[a-zA-Z]/.test(pw)) score++;
  if (pw.length >= 12) score++;
  if (/[^a-zA-Z0-9]/.test(pw) || (/[a-z]/.test(pw) && /[A-Z]/.test(pw))) score++;
  if (pw.length < 8 || !/\d/.test(pw)) score = Math.min(score, 1);
  const label = ['Too short', 'Weak', 'Okay', 'Strong', 'Very strong'][score];
  return { score: score as 0 | 1 | 2 | 3 | 4, label };
}
