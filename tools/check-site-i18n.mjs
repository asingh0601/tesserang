// Checks the keyed texts of the docs site.
//   node tools/check-site-i18n.mjs            keys used in code vs the English files; exit 1 on a missing key
//   node tools/check-site-i18n.mjs --langs    also reports, per language, keys still missing and keys that no longer exist in English
// Keys look like 'badge.badge.heading': the first segment is the namespace (the <name> of <name>-page.en.json or shared/<name>.en.json),
// the rest is the path inside that file.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = join(root, 'projects/website/src/app');
const siteDir = join(root, 'projects/website/public/i18n/site');
const langs = ['zh', 'hi', 'es', 'fr', 'ar', 'bn', 'pt', 'ru', 'ur', 'id', 'de', 'ja', 'tr', 'ko'];

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const files = walk(app);

/** English files: each registers one namespace through registerEn('<ns>', en). */
const en = {};
for (const f of files.filter((x) => x.endsWith('.ts') && !x.endsWith('.spec.ts'))) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/registerEn\(\s*'([\w-]+)'\s*,\s*(\w+)\s*\)/g)) {
    const imp = new RegExp(`import\\s+${m[2]}\\s+from\\s+'([^']+\\.json)'`).exec(src);
    if (!imp) continue;
    const jf = join(dirname(f), imp[1]);
    if (existsSync(jf)) en[m[1]] = JSON.parse(readFileSync(jf, 'utf8'));
  }
}
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[p + k, v]] : flat(v, p + k + '.')));
const known = new Map();
for (const [ns, tree] of Object.entries(en)) for (const [k, v] of flat(tree)) known.set(`${ns}.${k}`, v);

// API reference descriptions come from tools/gen-api.mjs (namespaces 'api-<Class>'); they are used by the API table, not by a literal key
const apiFile = join(root, 'tools/i18n/api-en.json');
if (existsSync(apiFile)) for (const [cls, tree] of Object.entries(JSON.parse(readFileSync(apiFile, 'utf8')))) for (const [k, v] of flat(tree)) known.set(`api-${cls}.${k}`, v);

const used = new Map();
const keyRe = /'((?:[a-z][\w-]*)(?:\.[\w-]+)+)'\s*\|\s*t\b|tHtml\]?="'((?:[a-z][\w-]*)(?:\.[\w-]+)+)'"|tHtml="((?:[a-z][\w-]*)(?:\.[\w-]+)+)"/g;
for (const f of files.filter((x) => (x.endsWith('.ts') || x.endsWith('.html')) && !x.endsWith('site-i18n.ts'))) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(keyRe)) {
    const key = m[1] ?? m[2] ?? m[3];
    if (!used.has(key)) used.set(key, f.replace(root, '').replaceAll('\\', '/'));
  }
}

let bad = 0;
const missing = [...used].filter(([k]) => !known.has(k));
for (const [k, f] of missing) console.log(`MISSING in English: ${k}  (used in ${f})`);
bad += missing.length;
const unused = [...known.keys()].filter((k) => !used.has(k) && !/\.(?:api|dyn)\./.test(k) && !k.startsWith('api-'));
console.log(`English keys: ${known.size}, used in code: ${used.size}, unused: ${unused.length}${unused.length ? ' (first: ' + unused.slice(0, 5).join(', ') + ')' : ''}`);

if (process.argv.includes('--langs')) {
  for (const lang of langs) {
    const dir = join(siteDir, lang);
    const have = new Set();
    if (existsSync(dir)) {
      for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
        const ns = f.slice(0, -5);
        for (const [k] of flat(JSON.parse(readFileSync(join(dir, f), 'utf8')))) have.add(`${ns}.${k}`);
      }
    }
    const gaps = [...known.keys()].filter((k) => !have.has(k)).length;
    const stale = [...have].filter((k) => !known.has(k)).length;
    console.log(`${lang}: missing ${gaps}, no longer in English ${stale}`);
  }
}
process.exit(bad ? 1 : 0);
