// Scans every docs page template for headings (h1, h2, h3) and demo titles and writes
// projects/website/src/app/shared/search-index.generated.ts for the site search.
// Run: node tools/gen-search-index.mjs   (npm run gen runs it)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const appDir = join(root, 'projects', 'website', 'src', 'app');
const out = join(appDir, 'shared', 'search-index.generated.ts');

/** The id the docs give a heading: the same rule as the table of contents and the demo block. */
export function slug(text) {
  return text.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rarr: '→', larr: '←', middot: '·', hellip: '…', ndash: '–', mdash: '—' };
function decode(text) {
  return text
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}
const clean = (html) => decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

/** Returns the template literals that follow `template:` in a component file (one per component), joined; '' when there is none. */
export function extractTemplate(source) {
  const parts = [];
  for (const m of source.matchAll(/\btemplate:\s*`/g)) {
    let i = m.index + m[0].length;
    let text = '';
    while (i < source.length && source[i] !== '`') {
      if (source[i] === '\\') {
        text += source[i + 1] ?? '';
        i += 2;
      } else text += source[i++];
    }
    parts.push(text);
  }
  return parts.join('\n');
}

/** Headings and demo titles of one template: [{ h, a, t }] with t = 1, 2, 3 for h1..h3 and 4 for a demo title. */
export function extractHeadings(template) {
  const found = [];
  const seen = new Set();
  const add = (h, a, t) => {
    if (!h || h.length > 120 || /\{\{|[{}@]|\$\{/.test(h)) return; // interpolated or generated text cannot be indexed
    const key = `${t === 4 ? 'd' : 'h'}|${h.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    found.push({ h, a, t });
  };
  // demo titles first (a demo's body may hold its own headings, which are not page headings)
  const events = [];
  for (const m of template.matchAll(/<web-demo\b[^>]*?\btitle="([^"]+)"/g)) events.push({ at: m.index, h: decode(m[1]).trim(), t: 4 });
  const body = template.replace(/<web-demo\b[^>]*>[\s\S]*?<\/web-demo>/g, (m) => ' '.repeat(m.length));
  for (const m of body.matchAll(/<h([1-3])\b([^>]*)>([\s\S]*?)<\/h\1>/g)) {
    const level = +m[1];
    const id = /\bid="([^"{}]+)"/.exec(m[2])?.[1];
    const first = decode(m[3].split('<')[0]).trim() || clean(m[3]); // the table of contents slugs the first text node
    events.push({ at: m.index, h: clean(m[3]), t: level, a: level === 1 ? '' : (id ?? (level === 2 ? slug(first) : '')) });
  }
  events.sort((x, y) => x.at - y.at);
  for (const e of events) add(e.h, e.t === 4 ? slug(e.h) : (e.a ?? ''), e.t);
  return found;
}

/** Maps the lazy routes of app.routes.ts to their page files: [{ link, file }]. */
export function readRoutes(routesSource) {
  const routes = [];
  for (const m of routesSource.matchAll(/path:\s*'([^']*)'[^\n]*?loadComponent:\s*\(\)\s*=>\s*import\('\.\/pages\/([^']+)'\)/g)) {
    if (m[1] === '' || m[1] === '**') continue;
    routes.push({ link: `/${m[1]}`, file: m[2] });
  }
  return routes;
}

/** The English text of a dotted key in a page's `<page>.en.json` (the file holds the keys without the page namespace's first segment). */
function lookupKey(tree, key) {
  let node = tree;
  for (const part of key.split('.').slice(1)) node = node?.[part];
  return typeof node === 'string' ? node : undefined;
}

/**
 * Pages show their texts through keys (`{{ 'badge.title' | t }}`, `[title]="'badge.x' | t"`, `[tHtml]="'badge.y'"`). The index holds English, so
 * the keys are replaced by the English text of the page's own `.en.json` before the headings are read.
 */
export function resolveKeys(template, tree) {
  if (!tree) return template;
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return template
    .replace(/\{\{\s*'([\w.-]+)'\s*\|\s*t\s*\}\}/g, (m, k) => lookupKey(tree, k) ?? m)
    .replace(/\[title\]="'([\w.-]+)'\s*\|\s*t"/g, (m, k) => (lookupKey(tree, k) !== undefined ? `title="${esc(lookupKey(tree, k))}"` : m))
    .replace(/<(h[1-3])\b([^>]*?)\s\[tHtml\]="'([\w.-]+)'"([^>]*)><\/\1>/g, (m, tag, a, k, b) => (lookupKey(tree, k) !== undefined ? `<${tag}${a}${b}>${lookupKey(tree, k)}</${tag}>` : m));
}

export function buildSearchIndex(base = appDir) {
  const routes = readRoutes(readFileSync(join(base, 'app.routes.ts'), 'utf8'));
  const entries = [];
  for (const r of routes) {
    const file = join(base, 'pages', `${r.file}.ts`);
    if (!existsSync(file)) continue;
    const enFile = join(base, 'pages', `${r.file}.en.json`);
    const tree = existsSync(enFile) ? JSON.parse(readFileSync(enFile, 'utf8')) : null;
    for (const h of extractHeadings(resolveKeys(extractTemplate(readFileSync(file, 'utf8')), tree))) entries.push({ l: r.link, h: h.h, a: h.a, t: h.t });
  }
  return entries;
}

export function renderIndex(entries) {
  const lines = entries.map((e) => ` ${JSON.stringify(e)},`);
  return `// Generated by tools/gen-search-index.mjs. Do not edit.
/** One searchable heading: l = page link, h = text, a = element id to scroll to ('' for none), t = 1..3 for h1..h3 and 4 for a demo title. */
export interface SearchHeading { l: string; h: string; a: string; t: 1 | 2 | 3 | 4 }
export const SEARCH_INDEX: SearchHeading[] = [
${lines.join('\n')}
] as SearchHeading[];
`;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const entries = buildSearchIndex();
  writeFileSync(out, renderIndex(entries));
  console.log(`gen-search-index: ${entries.length} headings from ${new Set(entries.map((e) => e.l)).size} pages`);
}
