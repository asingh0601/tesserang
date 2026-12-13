// Writes dist/tesserang-icons/icons.css: one class per icon of the TesseraNG pack, so an icon can be used without the component:
//   <i class="tng-i tng-i-user"></i>
// Each class sets a mask (the icon shape) on a box filled with the current text colour. Run after `ng build tesserang-icons`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { transform } from 'sucrase';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(root, 'projects/tesserang-icons/src/tessera-icons.ts'), 'utf8');
const js = transform(source, { transforms: ['typescript'] }).code.replace(/^export /gm, 'export ');
const tmp = join(root, 'out-tsc', 'tessera-icons.tmp.mjs');
mkdirSync(dirname(tmp), { recursive: true });
writeFileSync(tmp, js);
const { TESSERA_ICON_PATHS } = await import(pathToFileURL(tmp).href);

const svg = (d) =>
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='${d}'/></svg>`;
const rules = Object.entries(TESSERA_ICON_PATHS).map(
  ([name, d]) => `.tng-i-${name}{--tng-i:url("data:image/svg+xml,${encodeURIComponent(svg(d)).replace(/'/g, '%27')}")}`,
);

const css = `/* TesseraNG icon pack as CSS classes: <i class="tng-i tng-i-user"></i>. MIT licence. ${rules.length} icons. */
.tng-i{display:inline-block;flex:none;width:1em;height:1em;vertical-align:-0.125em;background-color:currentColor;-webkit-mask:var(--tng-i) center/contain no-repeat;mask:var(--tng-i) center/contain no-repeat}
${rules.join('\n')}
`;
const out = process.argv[2] ? join(root, process.argv[2]) : join(root, 'dist/tesserang-icons/icons.css');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, css);
console.log(`build-icon-css: ${rules.length} classes, ${(css.length / 1024).toFixed(0)} kB -> ${out}`);
