// Compiles the library's global stylesheet (design tokens, directive control styles, shell helpers)
// to dist/tesserang/styles/tesserang.css so consumers can add it to angular.json "styles".
// Runs after `ng build tesserang` (see npm run build:lib).
import { mkdirSync, writeFileSync, existsSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const entry = join(root, 'projects', 'tesserang', 'src', 'styles', 'index.scss');
const outDir = join(root, 'dist', 'tesserang', 'styles');

if (!existsSync(join(root, 'dist', 'tesserang'))) {
  console.error('build-styles: dist/tesserang is missing, run `ng build tesserang` first.');
  process.exit(1);
}
const result = sass.compile(entry, { style: 'compressed' });
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'tesserang.css'), result.css);
const layout = sass.compile(join(root, 'projects', 'tesserang', 'src', 'styles', 'layout.scss'), { style: 'compressed' });
writeFileSync(join(outDir, 'tesserang-layout.css'), layout.css);
const base = sass.compile(join(root, 'projects', 'tesserang', 'src', 'styles', 'base.scss'), { style: 'compressed' });
writeFileSync(join(outDir, 'tesserang-base.css'), base.css);
// the Sass hook for app stylesheets: @use 'tesserang/styles/dark' as tng;  @include tng.dark { ... }
copyFileSync(join(root, 'projects', 'tesserang', 'src', 'styles', 'dark.scss'), join(outDir, '_dark.scss'));
copyFileSync(join(root, 'projects', 'tesserang', 'src', 'styles', 'bootstrap-map.json'), join(outDir, 'bootstrap-map.json'));
console.log(`build-styles: layout ${layout.css.length} bytes -> dist/tesserang/styles/tesserang-layout.css`);
console.log(`build-styles: ${result.css.length} bytes -> dist/tesserang/styles/tesserang.css`);
