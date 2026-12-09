/** `?next=` target after login: same-site paths only ("/jobs?x=1"), never "//evil.com" or "/\evil.com". */
export function safeNext(next: unknown): string | null {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\')
    ? next
    : null;
}
