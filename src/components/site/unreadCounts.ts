'use client';

import { useEffect, useState } from 'react';

const EVENT = 'jobpi:counts';
const POLL_MS = 60_000;

/** Ask the Navbar to re-read its badges now (after reading a chat or notifications). */
export function refreshUnreadCounts() {
  window.dispatchEvent(new Event(EVENT));
}

/**
 * Navbar badges from `/api/me/counts` (proxied to jobfy-server): on mount,
 * every minute while the tab is visible, on focus, and on refreshUnreadCounts().
 * Realtime (sockets) later, README 8.6.
 */
export function useUnreadCounts(enabled: boolean) {
  const [counts, setCounts] = useState({ messages: 0, notifications: 0 });

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const load = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const res = await fetch('/api/me/counts', { cache: 'no-store' });
        const json = await res.json();
        if (alive && res.ok && json?.success) setCounts(json.data);
      } catch {
        /* offline: keep the last numbers */
      }
    };
    load();
    const timer = window.setInterval(load, POLL_MS);
    window.addEventListener('focus', load);
    window.addEventListener(EVENT, load);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
      window.removeEventListener(EVENT, load);
    };
  }, [enabled]);

  return counts;
}
