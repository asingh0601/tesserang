// Audit: which library folders have no spec, and which docs pages have no live demo.
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = join(root, 'projects/tesserang/src/lib');
const pages = join(root, 'projects/website/src/app/pages');

const noSpec = [];
const noLogicSpec = [];
for (const dir of readdirSync(lib)) {
  const p = join(lib, dir);
  if (!statSync(p).isDirectory()) continue;
  const files = readdirSync(p);
  const ts = files.filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts'));
  if (!ts.length) continue;
  const specs = files.filter((f) => f.endsWith('.spec.ts'));
  if (!specs.length) noSpec.push(dir);
  // logic/math/utils files without a spec that imports them
  const specSrc = specs.map((s) => readFileSync(join(p, s), 'utf8')).join('\n');
  for (const f of ts) {
    if (/(logic|math|utils|parse|writers|sanitize|export|lint|engine|formula)/.test(f)) {
      const base = f.replace(/\.ts$/, '');
      if (!specSrc.includes(`/${base}'`) && !specSrc.includes(`./${base}`)) noLogicSpec.push(`${dir}/${f}`);
    }
  }
}

const noDemo = [];
const fewDemo = [];
for (const f of readdirSync(pages)) {
  if (!f.endsWith('-page.ts')) continue;
  const src = readFileSync(join(pages, f), 'utf8');
  const n = (src.match(/<web-demo/g) || []).length;
  if (n === 0) noDemo.push(f);
  else if (n === 1) fewDemo.push(f);
}

console.log('FOLDERS WITHOUT ANY SPEC (' + noSpec.length + '):\n  ' + noSpec.join('\n  '));
console.log('\nLOGIC FILES NOT IMPORTED BY A SPEC IN THEIR FOLDER (' + noLogicSpec.length + '):\n  ' + noLogicSpec.join('\n  '));
console.log('\nPAGES WITH NO <web-demo> (' + noDemo.length + '):\n  ' + noDemo.join('\n  '));
console.log('\nPAGES WITH ONLY ONE DEMO (' + fewDemo.length + '):\n  ' + fewDemo.join('\n  '));
