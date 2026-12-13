// Copies the root README into the library package folder so the npm page shows it.
// The repository-only sections (layout, develop, versioned docs) are dropped too: their links do not resolve on npm.
// The logo uses a repo-relative path that does not resolve on npm, so that block is dropped.
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const text = readFileSync(join(root, 'README.md'), 'utf8').replace(/## Repository layout[\s\S]*?(?=## Author)/, '').replace(/<p align="center">\s*<img src="projects\/website\/public\/logo\/mark\.svg"[^>]*\/>\s*<\/p>\s*/, '');
writeFileSync(join(root, 'projects', 'tesserang', 'README.md'), text);
console.log('sync-readme: projects/tesserang/README.md updated');
