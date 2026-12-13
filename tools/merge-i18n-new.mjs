// Merges tools/i18n/out-new/<lang>-cNN.json (translations of the strings in tools/i18n/chunks-new/cNN.json) into
// projects/website/public/i18n/site/<lang>.json, keeping the existing entries, and reports the gaps per language.
//   node tools/merge-i18n-new.mjs
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const langs = ['zh', 'hi', 'es', 'fr', 'ar', 'bn', 'pt', 'ru', 'ur', 'id', 'de', 'ja', 'tr', 'ko'];
const wanted = new Set(JSON.parse(readFileSync(join(root, 'tools/i18n/to-translate.json'), 'utf8')));
const outDir = join(root, 'tools/i18n/out-new');
const siteDir = join(root, 'projects/website/public/i18n/site');
const files = readdirSync(outDir);

for (const lang of langs) {
  const target = join(siteDir, `${lang}.json`);
  const dict = existsSync(target) ? JSON.parse(readFileSync(target, 'utf8')) : {};
  let added = 0;
  let badFiles = 0;
  for (const f of files.filter((x) => x.startsWith(`${lang}-c`))) {
    let part;
    try {
      part = JSON.parse(readFileSync(join(outDir, f), 'utf8'));
    } catch {
      badFiles++;
      console.log(`${f}: invalid JSON`);
      continue;
    }
    for (const [en, tr] of Object.entries(part)) {
      if (wanted.has(en) && typeof tr === 'string' && tr.trim() && tr !== en && dict[en] !== tr) {
        dict[en] = tr;
        added++;
      }
    }
  }
  writeFileSync(target, JSON.stringify(dict));
  const missing = [...wanted].filter((s) => !dict[s]).length;
  console.log(`${lang}: added ${added}, total ${Object.keys(dict).length}, still missing ${missing}${badFiles ? `, invalid files ${badFiles}` : ''}`);
}
