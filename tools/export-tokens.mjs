// Writes the design tokens in every format (W3C Design Tokens JSON, Tokens Studio / Figma Variables JSON, CSS, SCSS, Tailwind)
// to dist/tesserang/tokens. Runs from `npm run build:lib`; run it by hand for a custom brand:
//   node tools/export-tokens.mjs [--out <dir>] [--format w3c,css] [--mode both|light|dark] [--brand #7c3aed] [--radius 12] [--prefix acme]
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = join(root, 'projects', 'tesserang', 'src', 'lib', 'theme', 'tokens-export.ts');

/** Loads tokens-export.ts (it has no imports) by transpiling it to a temporary module. */
export async function loadExporter() {
  const js = ts.transpileModule(readFileSync(source, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const dir = mkdtempSync(join(tmpdir(), 'tng-tokens-'));
  const file = join(dir, 'tokens-export.mjs');
  writeFileSync(file, js);
  try {
    return await import(pathToFileURL(file).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function args(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : 'true';
  }
  return out;
}

/** Writes the files and returns their paths. */
export async function exportTokens({ out = join(root, 'dist', 'tesserang', 'tokens'), formats, ...options } = {}) {
  const { tngExportTokens, TNG_TOKEN_FILES } = await loadExporter();
  const wanted = formats?.length ? formats : Object.keys(TNG_TOKEN_FILES);
  mkdirSync(out, { recursive: true });
  return wanted.map((format) => {
    if (!TNG_TOKEN_FILES[format]) throw new Error(`Unknown format "${format}". Use ${Object.keys(TNG_TOKEN_FILES).join(', ')}.`);
    const file = join(out, TNG_TOKEN_FILES[format].name);
    writeFileSync(file, tngExportTokens(format, options));
    return file;
  });
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const a = args(process.argv.slice(2));
  try {
    if (a.brand && !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(a.brand)) throw new Error(`--brand must be a hex colour such as #7c3aed, not "${a.brand}".`);
    const files = await exportTokens({
      out: a.out ? resolve(a.out) : undefined,
      formats: a.format?.split(',').map((s) => s.trim()),
      mode: a.mode,
      brand: a.brand,
      radius: a.radius ? Number(a.radius) : undefined,
      prefix: a.prefix,
    });
    for (const f of files) console.log(`export-tokens: ${relative(root, f)}`);
  } catch (e) {
    console.error(String(e.message ?? e));
    process.exit(1);
  }
}
