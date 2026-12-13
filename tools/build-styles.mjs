// Compiles the library's global stylesheet (design tokens, directive control styles, shell helpers)
// to dist/tesserang/styles/tesserang.css so consumers can add it to angular.json "styles".
// Runs after `ng build tesserang` (see npm run build:lib).
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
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
console.log(`build-styles: ${result.css.length} bytes -> dist/tesserang/styles/tesserang.css`);
