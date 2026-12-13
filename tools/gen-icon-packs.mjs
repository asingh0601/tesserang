// Copies the icon sets of the major providers (Iconify JSON, from the @iconify-json/* dev dependencies) into
// projects/website/public/icons/ so the docs site can fetch one set at a time, and writes packs.json with the name,
// licence, author and icon count of each. The sets are NOT part of the npm package and the folder is git-ignored:
// run `npm run gen` (or `node tools/gen-icon-packs.mjs`) before building the site.
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] ?? 'projects/website/public/icons';
// Order is the order of the picker on the icons page.
const PACKS = [
  'lucide', 'tabler', 'heroicons', 'bi', 'ph', 'ri', 'ion', 'feather', 'carbon', 'mdi', 'material-symbols', 'fa6-solid', 'fa6-regular',
  'fa6-brands', 'simple-icons',
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const manifest = [];
// names are bare (`home`), so the first set in PACKS that has a name wins it; `index.json` lists the names each set wins
const taken = new Set();
const index = {};
for (const p of PACKS) {
  const dir = join('node_modules', '@iconify-json', p);
  if (!existsSync(join(dir, 'icons.json'))) {
    console.warn(`skipped ${p}: @iconify-json/${p} is not installed`);
    continue;
  }
  const set = JSON.parse(readFileSync(join(dir, 'icons.json'), 'utf8'));
  const info = JSON.parse(readFileSync(join(dir, 'info.json'), 'utf8'));
  const names = [...Object.keys(set.icons), ...Object.keys(set.aliases ?? {})];
  index[p] = names.filter((n) => !taken.has(n));
  for (const n of index[p]) taken.add(n);
  const slim = { prefix: set.prefix, width: set.width, height: set.height, icons: set.icons, aliases: set.aliases };
  const file = join(OUT, `${p}.json`);
  writeFileSync(file, JSON.stringify(slim));
  manifest.push({
    prefix: p,
    name: info.name,
    count: Object.keys(set.icons).length + Object.keys(set.aliases ?? {}).length,
    license: { title: info.license?.title, spdx: info.license?.spdx, url: info.license?.url },
    author: { name: info.author?.name, url: info.author?.url },
    homepage: info.author?.url,
    kb: Math.round(statSync(file).size / 1024),
  });
}
writeFileSync(join(OUT, 'packs.json'), JSON.stringify(manifest, null, 1));
writeFileSync(join(OUT, 'index.json'), JSON.stringify(index));
const credit = (m) => `- ${m.name} by ${m.author.name ?? 'its authors'}: ${m.license.title ?? m.license.spdx}${m.license.url ? ` (${m.license.url})` : ''}${m.license.spdx === 'CC-BY-4.0' ? ' - attribution required: keep this credit where you show these icons' : ''}`;
writeFileSync(
  join(OUT, 'NOTICE.md'),
  `# Icon sets in this package\n\nThe TesseraNG pack (prefix \`tng\`) is MIT, drawn for this library. The sets below are other projects' icons, redistributed in Iconify JSON format and used under their own licences. Their copyright and licence terms stay with their authors.\n\n${manifest.map(credit).join('\n')}\n`,
);
console.log(`gen-icon-packs: ${manifest.length} sets, ${manifest.reduce((n, m) => n + m.count, 0)} icons, ${Math.round(manifest.reduce((n, m) => n + m.kb, 0) / 1024)} MB -> ${OUT}`);
