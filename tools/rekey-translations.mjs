// Turns the old translations (English sentence -> translation) into the keyed files the site now reads.
//   node tools/rekey-translations.mjs
// Inputs : every English <name>.en.json registered with registerEn (found like tools/check-site-i18n.mjs does),
//          projects/website/public/i18n/site/<lang>.json (old, keyed by English), tools/i18n/out-new/<lang>-cNN.json (newer, keyed by English)
//          and, when present, tools/i18n/keyed-out/<lang>-<n>.json (fresh translations of the strings that had no match, keyed by English).
// Output : projects/website/public/i18n/site/<lang>/<namespace>.json (nested like the English file) for every key whose English text has a translation,
//          and tools/i18n/missing.json: the distinct English texts that still have no translation in at least one language (chunked by build-missing-chunks).
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const app = join(root, 'projects/website/src/app');
const siteDir = join(root, 'projects/website/public/i18n/site');
const langs = ['zh', 'hi', 'es', 'fr', 'ar', 'bn', 'pt', 'ru', 'ur', 'id', 'de', 'ja', 'tr', 'ko'];
const norm = (s) => s.replace(/\s+/g, ' ').trim();
/** Tags (with attributes) and {{placeholders}} of a text, sorted: a translation must carry exactly the same ones. */
const marks = (s) => [...(s.match(/<\/?[a-zA-Z][^>]*>|\{\{\s*\w+\s*\}\}|\{\w+\}/g) ?? [])].map((m) => m.replace(/\s+/g, ' ')).sort().join('|');
let rejected = 0;

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const en = {};
for (const f of walk(app).filter((x) => x.endsWith('.ts') && !x.endsWith('.spec.ts'))) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/registerEn\(\s*'([\w-]+)'\s*,\s*(\w+)\s*\)/g)) {
    const imp = new RegExp(`import\\s+${m[2]}\\s+from\\s+'([^']+\\.json)'`).exec(src);
    if (imp && existsSync(join(dirname(f), imp[1]))) en[m[1]] = JSON.parse(readFileSync(join(dirname(f), imp[1]), 'utf8'));
  }
}

// old dictionaries by language: normalised English -> translation
const dicts = {};
for (const lang of langs) {
  const d = new Map();
  const add = (obj) => {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v !== 'string' || !v.trim() || d.has(norm(k))) continue;
      if (marks(k) !== marks(v)) {
        rejected++;
        continue;
      }
      d.set(norm(k), v.trim());
    }
  };
  const old = join(root, 'tools/i18n/legacy', `${lang}.json`); // the first translations, keyed by English sentence (no longer served)
  if (existsSync(old)) add(JSON.parse(readFileSync(old, 'utf8')));
  for (const dir of ['out-new', 'keyed-out']) {
    const od = join(root, 'tools/i18n', dir);
    if (!existsSync(od)) continue;
    for (const f of readdirSync(od).filter((x) => x.startsWith(`${lang}-`) && x.endsWith('.json'))) {
      try {
        add(JSON.parse(readFileSync(join(od, f), 'utf8')));
      } catch {
        console.log('invalid JSON:', dir, f);
      }
    }
  }
  dicts[lang] = d;
}

// API reference descriptions (tools/gen-api.mjs writes them): each class becomes the namespace 'api-<Class>'
const apiEn = existsSync(join(root, 'tools/i18n/api-en.json')) ? JSON.parse(readFileSync(join(root, 'tools/i18n/api-en.json'), 'utf8')) : {};
for (const [cls, tree] of Object.entries(apiEn)) en[`api-${cls}`] = tree;

const flat = (o, p = []) => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[[...p, k], v]] : flat(v, [...p, k])));
const missing = new Set();
const stats = {};
for (const lang of langs) {
  const outRoot = join(siteDir, lang);
  rmSync(outRoot, { recursive: true, force: true });
  mkdirSync(outRoot, { recursive: true });
  let hit = 0;
  let total = 0;
  for (const [ns, tree] of Object.entries(en)) {
    const out = {};
    for (const [path, text] of flat(tree)) {
      total++;
      const tr = dicts[lang].get(norm(text));
      if (!tr) {
        missing.add(norm(text));
        continue;
      }
      hit++;
      let node = out;
      path.slice(0, -1).forEach((p) => (node = node[p] ??= {}));
      node[path.at(-1)] = tr;
    }
    if (Object.keys(out).length) writeFileSync(join(outRoot, `${ns}.json`), JSON.stringify(out));
  }
  stats[lang] = `${hit}/${total}`;
}
console.log(stats);
console.log('translations rejected because tags or placeholders differ from the English:', rejected);
const list = [...missing].filter((s) => /\p{L}/u.test(s)).sort();
writeFileSync(join(root, 'tools/i18n/missing.json'), JSON.stringify(list, null, 1));
console.log('distinct English texts without a translation in some language:', list.length);
