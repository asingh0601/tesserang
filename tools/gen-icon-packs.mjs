// Copies the icon sets of the major providers (Iconify JSON, from the @iconify-json/* dev dependencies) into
// projects/website/public/icons/ so the docs site can fetch one set at a time, and writes packs.json with the name,
// licence, author and icon count of each. The sets are NOT part of the npm package and the folder is git-ignored:
// run `npm run gen` (or `node tools/gen-icon-packs.mjs`) before building the site.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { transform } from 'sucrase';

const OUT = process.argv[2] ?? 'projects/website/public/icons';
// Order is the order of the picker on the icons page.
const PACKS = [
  'lucide', 'tabler', 'heroicons', 'bi', 'ph', 'ri', 'ion', 'feather', 'carbon', 'mdi', 'material-symbols', 'fa6-solid', 'fa6-regular',
  'fa6-brands', 'simple-icons',
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

// ---- the TesseraNG extra set (prefix tng-plus): original line glyphs, the solid style (`name-fill`) and simple brand marks, all drawn for this library
// (projects/tesserang-icons/src/tessera-extra-icons.ts). One lazy set that wins bare names before the third-party sets.
async function buildOwnSet() {
  const file = 'projects/tesserang-icons/src/tessera-extra-icons.ts';
  const js = transform(readFileSync(file, 'utf8'), { transforms: ['typescript'] }).code;
  const tmp = join('out-tsc', 'tessera-extra-icons.tmp.mjs');
  mkdirSync('out-tsc', { recursive: true });
  writeFileSync(tmp, js);
  const { TESSERA_EXTRA_LINE_PATHS, TESSERA_SOLID_PATHS, TESSERA_BRAND_PATHS } = await import(pathToFileURL(join(process.cwd(), tmp)).href);
  const line = (d) => ({ body: `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></g>` });
  const solid = (d) => ({ body: `<path fill="currentColor" fill-rule="evenodd" d="${d}"/>` });
  const icons = {};
  for (const [n, d] of Object.entries(TESSERA_EXTRA_LINE_PATHS)) icons[n] = line(d);
  for (const [n, d] of Object.entries(TESSERA_SOLID_PATHS)) icons[n] = solid(d);
  for (const [n, d] of Object.entries(TESSERA_BRAND_PATHS)) icons[n] = line(d);
  const sorted = Object.fromEntries(Object.entries(icons).sort(([x], [y]) => (x < y ? -1 : 1)));
  return {
    prefix: 'tng-plus',
    width: 24,
    height: 24,
    icons: sorted,
    info: {
      name: 'TesseraNG extra',
      license: { title: 'MIT', spdx: 'MIT', url: 'https://github.com/asingh0601/tesserang/blob/main/LICENSE' },
      author: { name: 'Abhishek Singh', url: 'https://tesserang.dev/icons' },
    },
  };
}

const manifest = [];
// names are bare (`home`), so the first set in PACKS that has a name wins it; `index.json` lists the names each set wins
const taken = new Set();
const index = {};
for (const p of ['tng-plus', ...PACKS]) {
  let set;
  let info;
  if (p === 'tng-plus') {
    set = await buildOwnSet();
    info = set.info;
  } else {
    const dir = join('node_modules', '@iconify-json', p);
    if (!existsSync(join(dir, 'icons.json'))) {
      console.warn(`skipped ${p}: @iconify-json/${p} is not installed`);
      continue;
    }
    set = JSON.parse(readFileSync(join(dir, 'icons.json'), 'utf8'));
    info = JSON.parse(readFileSync(join(dir, 'info.json'), 'utf8'));
  }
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
// Country flags (4:3), one SVG per country, copied from the `flag-icons` package (MIT): `<OUT>/flags/us.svg`. Used with `tng-phone-input`'s `flagUrl`.
let flagCount = 0;
const flagDir = join('node_modules', 'flag-icons', 'flags', '4x3');
if (existsSync(flagDir)) {
  mkdirSync(join(OUT, 'flags'), { recursive: true });
  for (const f of readdirSync(flagDir)) {
    if (!f.endsWith('.svg')) continue;
    copyFileSync(join(flagDir, f), join(OUT, 'flags', f));
    flagCount++;
  }
} else {
  console.warn('skipped flags: flag-icons is not installed');
}
writeFileSync(join(OUT, 'packs.json'), JSON.stringify(manifest, null, 1));
writeFileSync(join(OUT, 'index.json'), JSON.stringify(index));
const credit = (m) => `- ${m.name} by ${m.author.name ?? 'its authors'}: ${m.license.title ?? m.license.spdx}${m.license.url ? ` (${m.license.url})` : ''}${m.license.spdx === 'CC-BY-4.0' ? ' - attribution required: keep this credit where you show these icons' : ''}`;
writeFileSync(
  join(OUT, 'NOTICE.md'),
  `# Icons in this package

## TesseraNG pack (prefix \`tng\`)

Line icons drawn for this library. MIT.

## TesseraNG extra set (prefix \`tng-plus\`)

More line icons, the solid style (\`name-fill\`) and simple brand marks (\`brand-*\`), also drawn for this library. MIT. All TesseraNG artwork is original; none of it is traced or copied from another icon set. Names that match Bootstrap Icons or Font Awesome (see \`tngIconAlias()\`) are names only.

The brand marks are simple letter and shape marks that stand for a service (a card network or a messenger), not copies of the logos; the trademarks stay with their owners.

## Country flags (\`flags/<code>.svg\`)

Flag artwork from the flag-icons project, MIT, Copyright (c) 2013 Panayiotis Lipiridis (https://github.com/lipis/flag-icons/blob/main/LICENSE).

## Other icon sets

The sets below are other projects' icons, redistributed in Iconify JSON format and used under their own licences. Their copyright and licence terms stay with their authors.

${manifest.filter((m) => m.prefix !== 'tng-plus').map(credit).join('\n')}
`,
);
console.log(`gen-icon-packs: ${flagCount} flags, ${manifest.length} sets, ${manifest.reduce((n, m) => n + m.count, 0)} icons, ${Math.round(manifest.reduce((n, m) => n + m.kb, 0) / 1024)} MB -> ${OUT}`);
