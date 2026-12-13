// Merges tools/i18n/out/<lang>-<n>.json into projects/website/public/i18n/site/<lang>.json and reports gaps.
//   node tools/merge-i18n.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = JSON.parse(readFileSync(join(root, 'tools/i18n/source-en.json'), 'utf8'));
const langs = ['zh', 'hi', 'es', 'fr', 'ar', 'bn', 'pt', 'ru', 'ur', 'id', 'de', 'ja', 'tr', 'ko'];
const outDir = join(root, 'projects/website/public/i18n/site');
mkdirSync(outDir, { recursive: true });

for (const lang of langs) {
  const merged = {};
  let parts = 0;
  for (let n = 1; n <= 3; n++) {
    const f = join(root, `tools/i18n/out/${lang}-${n}.json`);
    if (!existsSync(f)) continue;
    try {
      Object.assign(merged, JSON.parse(readFileSync(f, 'utf8')));
      parts++;
    } catch (e) {
      console.log(`${lang}-${n}: invalid JSON (${e.message.slice(0, 60)})`);
    }
  }
  // keep only entries that are real translations of a source string
  const keep = {};
  let missing = 0;
  for (const s of source) {
    const t = merged[s];
    if (typeof t === 'string' && t.trim()) {
      if (t !== s) keep[s] = t;
    } else missing++;
  }
  writeFileSync(join(outDir, `${lang}.json`), JSON.stringify(keep));
  console.log(`${lang}: parts ${parts}/3, translated ${Object.keys(keep).length}, missing ${missing}`);
}
