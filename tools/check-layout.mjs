// Checks the layout layer: it compiles, sits entirely in the cascade layer `tng-layout`, defines the classes the Bootstrap mapping points at,
// and every `--tng-*` variable it reads exists in tokens.scss. Run with `npm run test:layout`.
import { readFileSync } from 'node:fs';
import * as sass from 'sass';

const css = sass.compile('projects/tesserang/src/styles/layout.scss', { style: 'expanded' }).css;
const map = JSON.parse(readFileSync('projects/tesserang/src/styles/bootstrap-map.json', 'utf8'));
const tokens = readFileSync('projects/tesserang/src/lib/theme/tokens.scss', 'utf8');
const failures = [];

// 1. everything is inside @layer tng-layout { ... } (the only top-level statements are the layer declaration and that block)
const top = css.replace(/\/\*[\s\S]*?\*\//g, '');
let depth = 0;
let outside = '';
for (const ch of top) {
  if (ch === '{') depth++;
  if (depth === 0) outside += ch;
  if (ch === '}') depth--;
}
if (outside.replace(/@layer tng-layout\s*;/g, '').replace(/@layer tng-layout\s*/g, '').replace(/[}\s;]/g, '')) failures.push(`CSS outside the layer: ${outside.trim().slice(0, 80)}`);
if (/!important/.test(css)) failures.push('the layer must not use !important (an important rule in a layer beats the app)');

// 2. each mapped class exists
const have = new Set([...css.matchAll(/\.(tng-[a-z0-9-]+)/g)].map((m) => m[1]));
const samples = 'container row g-3 col col-6 col-auto col-md-4 offset-md-2 d-none d-md-block d-flex flex-column flex-md-row justify-content-between align-items-center text-center text-md-start gap-2 mb-3 mt-md-0 px-4 mx-auto ms-2 me-3 w-100 text-muted text-truncate fw-bold rounded shadow-sm border'.split(' ');
for (const t of samples) {
  const rule = map.classes.find((r) => new RegExp(r.from).test(t));
  const out = rule ? t.replace(new RegExp(rule.from), rule.to) : null;
  if (!out || !have.has(out)) failures.push(`${t} -> ${out ?? '(no rule)'} is not defined`);
}

// 3. every --tng-* the layer reads is a token
const read = new Set([...css.matchAll(/var\(--tng-([a-z0-9-]+)/g)].map((m) => m[1]));
for (const v of read) if (!['gutter', 'gutter-y', 'gap', 'min'].includes(v) && !new RegExp(`--tng-${v}:`).test(tokens)) failures.push(`--tng-${v} is read but not defined in tokens.scss`);

// 4. every mapped variable target exists
for (const v of map.variables) if (!new RegExp(`${v.tesserang}:`).test(tokens)) failures.push(`${v.bootstrap} maps to ${v.tesserang}, which is not a token`);

console.log(failures.length ? failures.join('\n') : `check-layout: ok (${have.size} classes, ${read.size} variables read, ${map.variables.length} variables mapped)`);
process.exit(failures.length ? 1 : 0);
