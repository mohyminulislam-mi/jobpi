const BASE = 'https://jobpi.invalid';

/**
 * `?next=` target after login: same-site paths only ("/jobs?x=1"), never
 * "//evil.com", "/\evil.com" or "/\t/evil.com" (browsers drop tabs and
 * newlines in URLs, which turns that last one into "//evil.com").
 */
export function safeNext(next: unknown): string | null {
  if (typeof next !== 'string' || !next.startsWith('/') || next.length > 2048) return null;
  // Control characters and backslashes have no place in our own paths.
  if (/[\u0000-\u001f\u007f\\]/.test(next)) return null;
  try {
    const url = new URL(next, BASE);
    // "/..//evil.com" normalises to "//evil.com": check the result too.
    if (url.origin !== BASE || url.pathname.startsWith('//')) return null;
    return url.pathname + url.search + url.hash;
  } catch {
    return null;
  }
}
