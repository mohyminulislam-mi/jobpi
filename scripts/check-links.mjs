/**
 * Broken link checker.
 *   npm run check:links                              every internal link written in src/ must match a page (no server needed)
 *   npm run check:links -- https://jobpi.com.bd      crawl a running site as a logged-out visitor
 * Exits 1 when something is broken.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MAX_PAGES = 300;
const PARALLEL = 4;

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

/* ------------------------------------------------------------ source check */

/** app/(site)/jobs/[slug]/page.tsx → ['jobs', '*'] */
function appRoutes() {
  const app = join(ROOT, 'src/app');
  return walk(app)
    .filter((f) => /[\\/](page|route)\.(tsx|ts|jsx|js)$/.test(f))
    .map((f) =>
      relative(app, f)
        .split(sep)
        .slice(0, -1)
        .filter((s) => !/^\(.*\)$/.test(s))
        .map((s) => (s.startsWith('[...') || s.startsWith('[[...') ? '**' : s.startsWith('[') ? '*' : s)),
    );
}

function matches(route, parts) {
  for (let i = 0; i < route.length; i++) {
    if (route[i] === '**') return true;
    if (i >= parts.length) return false;
    // A link segment with a ${value} can be any page there
    if (route[i] !== '*' && !parts[i].includes('*') && route[i] !== parts[i]) return false;
  }
  return route.length === parts.length;
}

function checkSource() {
  const routes = appRoutes();
  const publicFiles = new Set(walk(join(ROOT, 'public')).map((f) => `/${relative(join(ROOT, 'public'), f).split(sep).join('/')}`));
  const link = /\bhref\s*[=:]\s*\{?\s*(["'`])(\/(?!\/)[^"'`]*)\1/g;
  const broken = [];
  let count = 0;
  for (const file of walk(join(ROOT, 'src')).filter((f) => /\.(tsx|ts|jsx|js)$/.test(f))) {
    const text = readFileSync(file, 'utf8');
    for (const m of text.matchAll(link)) {
      count++;
      const path = m[2].replace(/\$\{[^}]*\}/g, '*').split(/[?#]/)[0];
      const parts = path.split('/').filter(Boolean);
      if (publicFiles.has(path) || routes.some((r) => matches(r, parts))) continue;
      // `/jobs${query}`: the value is a query string, not part of the path
      if (path.endsWith('*') && routes.some((r) => matches(r, path.replace(/\*+$/, '').split('/').filter(Boolean)))) continue;
      // Menu entry shown as "Soon", not as a link
      if (/^[^\n]*\bsoon: true/.test(text.slice(m.index))) continue;
      const line = text.slice(0, m.index).split('\n').length;
      broken.push(`${relative(ROOT, file)}:${line}  ${m[2]}`);
    }
  }
  return { count, broken };
}

/* ------------------------------------------------------------------ crawl */

async function crawl(base) {
  const origin = new URL(base).origin;
  const seen = new Map([['/', '(start)']]);
  const queue = ['/'];
  const broken = [];
  let count = 0;

  async function visit(path) {
    count++;
    let res;
    try {
      res = await fetch(origin + path, { headers: { 'User-Agent': 'link-checker' }, signal: AbortSignal.timeout(30_000) });
    } catch (e) {
      broken.push(`${path}  ${e.message}  (linked from ${seen.get(path)})`);
      return;
    }
    if (res.status >= 400) {
      await res.body?.cancel();
      broken.push(`${path}  ${res.status}  (linked from ${seen.get(path)})`);
      return;
    }
    if (new URL(res.url).origin !== origin || !res.headers.get('content-type')?.includes('text/html')) {
      await res.body?.cancel();
      return;
    }
    const html = await res.text();
    for (const m of html.matchAll(/<a\b[^>]*?\shref="([^"]+)"/g)) {
      const href = m[1].replace(/&amp;/g, '&');
      if (!URL.canParse(href, res.url)) continue;
      const url = new URL(href, res.url);
      if (url.origin !== origin || url.pathname.startsWith('/api/')) continue;
      // One visit per page: filters, tabs and ?next= are the same page
      if (seen.has(url.pathname) || seen.size >= MAX_PAGES) continue;
      seen.set(url.pathname, path);
      queue.push(url.pathname);
    }
  }

  let active = 0;
  await new Promise((done) => {
    const next = () => {
      if (!queue.length && !active) return done();
      while (active < PARALLEL && queue.length) {
        active++;
        visit(queue.shift()).finally(() => {
          active--;
          next();
        });
      }
    };
    next();
  });
  if (seen.size >= MAX_PAGES) console.log(`Stopped at ${MAX_PAGES} pages; the rest was not checked.`);
  return { count, broken };
}

const base = process.argv[2];
const { count, broken } = base ? await crawl(base) : checkSource();
for (const b of broken) console.error(`BROKEN  ${b}`);
console.log(`${count} links checked, ${broken.length} broken.`);
process.exitCode = broken.length ? 1 : 0;
