// Copies the icon sets of the major providers (Iconify JSON, from the @iconify-json/* dev dependencies) into
// projects/website/public/icons/ so the docs site can fetch one set at a time, and writes packs.json with the name,
// licence, author and icon count of each. The sets are NOT part of the npm package and the folder is git-ignored:
// run `npm run gen` (or `node tools/gen-icon-packs.mjs`) before building the site.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = process.argv[2] ?? 'projects/website/public/icons';
// Order is the order of the picker on the icons page.
const PACKS = [
  'lucide', 'tabler', 'heroicons', 'bi', 'ph', 'ri', 'ion', 'feather', 'carbon', 'mdi', 'material-symbols', 'fa6-solid', 'fa6-regular',
  'fa6-brands', 'simple-icons',
];

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

// ---- the TesseraNG extra set (prefix tng-plus): glyphs adapted from Bootstrap Icons (MIT) and Font Awesome Free 6 (icons CC BY 4.0), listed in
// tools/own-icons.json, in one lazy set that wins bare names before the third-party sets. The built-in pack's own names are skipped.
function ownNames() {
  const names = new Set();
  for (const f of ['projects/tesserang-icons/src/tessera-icons.ts', 'projects/tesserang/src/lib/icons/core-icons.ts']) {
    for (const m of readFileSync(f, 'utf8').matchAll(/^\s*'?([a-z0-9][a-z0-9-]*)'?\s*:\s*['"`]/gm)) names.add(m[1]);
  }
  return names;
}
function buildOwnSet() {
  const plan = JSON.parse(readFileSync('tools/own-icons.json', 'utf8'));
  const core = ownNames();
  const load = (p) => JSON.parse(readFileSync(join('node_modules', '@iconify-json', p, 'icons.json'), 'utf8'));
  const icons = {};
  const missing = [];
  const take = (src, from, to) => {
    if (core.has(to) || icons[to]) return;
    let d = src.icons[from];
    if (!d && src.aliases?.[from]) {
      const al = src.aliases[from];
      d = { ...src.icons[al.parent], ...al };
      delete d.parent;
    }
    if (!d) return missing.push(from);
    icons[to] = { body: d.body, width: d.width ?? src.width ?? 16, height: d.height ?? src.height ?? 16 };
  };
  const bi = load('bi');
  for (const n of plan.bi) {
    take(bi, n, n);
    if (!n.endsWith('-fill')) {
      if (bi.icons[`${n}-fill`] || bi.aliases?.[`${n}-fill`]) take(bi, `${n}-fill`, `${n}-fill`);
    }
  }
  const fa = load('fa6-solid');
  for (const n of plan['fa6-solid']) take(fa, n, n);
  const brands = load('fa6-brands');
  for (const [to, from] of Object.entries(plan.brands)) take(brands, from, to);
  const sorted = Object.fromEntries(Object.entries(icons).sort(([x], [y]) => (x < y ? -1 : 1)));
  if (missing.length) console.warn(`tng-plus: not found in the source sets: ${[...new Set(missing)].join(', ')}`);
  return {
    prefix: 'tng-plus',
    width: 16,
    height: 16,
    icons: sorted,
    info: {
      name: 'TesseraNG extra',
      license: { title: 'MIT and CC BY 4.0', spdx: 'MIT AND CC-BY-4.0', url: 'https://tesserang.dev/icons#licences' },
      author: { name: 'Bootstrap Icons, Font Awesome Free and the TesseraNG authors', url: 'https://tesserang.dev/icons' },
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
    set = buildOwnSet();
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

160 line icons drawn for this library. MIT.

## TesseraNG extra set (prefix \`tng-plus\`)

The solid style (\`name-fill\`), brand marks and more glyphs, collected in one set so an app can use only TesseraNG's own names. The drawings are adapted from:

- Bootstrap Icons, MIT, Copyright (c) 2019-2024 The Bootstrap Authors (https://github.com/twbs/icons/blob/main/LICENSE)
- Font Awesome Free 6, the icons under CC BY 4.0, Copyright Fonticons, Inc. (https://fontawesome.com/license/free). Attribution required: keep this credit where you show these icons.

Brand marks (names starting with \`brand-\`) show the logos of their owners only to identify the service; the trademarks stay with their owners.

## Country flags (\`flags/<code>.svg\`)

Flag artwork from the flag-icons project, MIT, Copyright (c) 2013 Panayiotis Lipiridis (https://github.com/lipis/flag-icons/blob/main/LICENSE).

## Other icon sets

The sets below are other projects' icons, redistributed in Iconify JSON format and used under their own licences. Their copyright and licence terms stay with their authors.

${manifest.filter((m) => m.prefix !== 'tng-plus').map(credit).join('\n')}
`,
);
console.log(`gen-icon-packs: ${flagCount} flags, ${manifest.length} sets, ${manifest.reduce((n, m) => n + m.count, 0)} icons, ${Math.round(manifest.reduce((n, m) => n + m.kb, 0) / 1024)} MB -> ${OUT}`);
