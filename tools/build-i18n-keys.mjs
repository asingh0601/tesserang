// Writes dist/tesserang/i18n/keys.json (flat: key -> English default) and en.json (the same as a nested tree, ready to
// merge into an app's own English messages) by reading every `tng.*` key the library asks TngI18n for.
// Run after `ng build tesserang`:  node tools/build-i18n-keys.mjs
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'projects/tesserang');
const out = join(root, 'dist/tesserang/i18n');

const files = [];
const walk = (d) => {
  for (const n of readdirSync(d)) {
    if (n === 'node_modules' || n === 'schematics' || n === 'ai' || n === 'mcp') continue;
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.ts') && !p.endsWith('.spec.ts') && !p.endsWith('.d.ts')) files.push(p);
  }
};
walk(src);

const str = String.raw`'((?:[^'\\]|\\.)*)'`;
const fromCall = new RegExp(String.raw`'(tng\.[\w.]+)'\s*,\s*[^,()]+(?:\([^)]*\))?\s*,\s*` + str, 'g');
const fromPipe = new RegExp(String.raw`'(tng\.[\w.]+)'\s*:\s*` + str, 'g');
const fromTr = new RegExp(String.raw`\.tr\(\s*'(tng\.[\w.]+)'\s*,\s*` + str, 'g');
const anyKey = /'(tng\.[\w.]+)'/g;
const unescape = (s) => s.replace(/\\(['\\])/g, '$1').replace(/\\n/g, '\n');

const keys = new Map();
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  for (const re of [fromCall, fromPipe, fromTr]) for (const m of text.matchAll(re)) keys.set(m[1], unescape(m[2]));
  for (const m of text.matchAll(anyKey)) if (!keys.has(m[1])) keys.set(m[1], null);
}

// a key ending in a dot is the start of keys built at run time (for example `tng.apiKeyList.expiry.` + a kind)
const dynamic = [...keys.keys()].filter((k) => k.endsWith('.')).sort();
for (const k of dynamic) keys.delete(k);
const flat = Object.fromEntries([...keys].sort(([a], [b]) => a.localeCompare(b)));
const tree = {};
for (const [k, v] of Object.entries(flat)) {
  if (v == null) continue;
  const parts = k.split('.');
  let o = tree;
  for (const [i, p] of parts.entries()) {
    if (i === parts.length - 1) o[p] = v;
    else o = typeof o[p] === 'object' && o[p] !== null ? o[p] : (o[p] = {});
  }
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'keys.json'), JSON.stringify(flat, null, 2) + '\n');
writeFileSync(join(out, 'dynamic-prefixes.json'), JSON.stringify(dynamic, null, 2) + '\n');
writeFileSync(join(out, 'en.json'), JSON.stringify(tree, null, 2) + '\n');
const withDefault = Object.values(flat).filter((v) => v != null).length;
console.log(`build-i18n-keys: ${keys.size} keys, ${withDefault} with an English default -> dist/tesserang/i18n`);
