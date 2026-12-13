// Compiles the `ng add` schematic (projects/tesserang/schematics) to CommonJS and copies collection.json and
// the schema files next to it. Default output: dist/tesserang/schematics (runs from `npm run build:lib`).
// Usage: node tools/build-schematics.mjs [outDir]
import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'projects', 'tesserang', 'schematics');

/** Compiles the schematic into outDir and returns the list of written files. Throws on a type error. */
export function buildSchematics(outDir = join(root, 'dist', 'tesserang', 'schematics')) {
  const configPath = join(srcDir, 'tsconfig.json');
  const raw = ts.readConfigFile(configPath, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(raw.config, ts.sys, srcDir);
  const program = ts.createProgram(parsed.fileNames, { ...parsed.options, outDir, rootDir: srcDir, noEmit: false });
  const emitted = program.emit();
  const diagnostics = ts.getPreEmitDiagnostics(program).concat(emitted.diagnostics);
  if (diagnostics.length) {
    const text = ts.formatDiagnosticsWithColorAndContext(diagnostics, {
      getCanonicalFileName: (f) => f,
      getCurrentDirectory: () => root,
      getNewLine: () => '\n',
    });
    throw new Error(`build-schematics: type errors\n${text}`);
  }
  const copied = [];
  // The published package.json says "type": "module", which would make Node read these compiled .js files as ES modules
  // and fail with "exports is not defined". A package.json next to them switches the folder back to CommonJS.
  mkdirSync(outDir, { recursive: true });
  const marker = join(outDir, 'package.json');
  writeFileSync(marker, JSON.stringify({ type: 'commonjs' }, null, 2) + '\n');
  copied.push(marker);
  (function walk(dir) {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name);
      if (statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.json') && name !== 'tsconfig.json') {
        const target = join(outDir, relative(srcDir, p));
        mkdirSync(dirname(target), { recursive: true });
        copyFileSync(p, target);
        copied.push(target);
      }
    }
  })(srcDir);
  return copied;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const out = process.argv[2] ? resolve(process.argv[2]) : undefined;
  try {
    const files = buildSchematics(out);
    console.log(`build-schematics: compiled and copied ${files.length} json files -> ${relative(root, out ?? join(root, 'dist', 'tesserang', 'schematics'))}`);
  } catch (e) {
    console.error(String(e.message ?? e));
    process.exit(1);
  }
}
