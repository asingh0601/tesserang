// Copies the AI layer into the built package so it ships with the library:
//   projects/tesserang/ai/     -> dist/tesserang/ai/     (manifest.json, llms.txt, llms-full.txt, components/*.md)
//   projects/tesserang/mcp/    -> dist/tesserang/mcp/    (the stdio MCP server, bin `tesserang` and `tesserang-mcp`)
//   projects/tesserang/AGENTS.md -> dist/tesserang/AGENTS.md
// Runs after `ng build tesserang` (see npm run build:lib). The ai folder is produced by `npm run gen` (tools/gen-llm.mjs).
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = join(root, 'projects', 'tesserang');
const dist = join(root, 'dist', 'tesserang');

if (!existsSync(dist)) {
  console.error('build-ai: dist/tesserang is missing, run `ng build tesserang` first.');
  process.exit(1);
}
for (const needed of [join(lib, 'ai', 'manifest.json'), join(lib, 'ai', 'llms.txt'), join(lib, 'mcp', 'server.mjs'), join(lib, 'AGENTS.md')]) {
  if (!existsSync(needed)) {
    console.error(`build-ai: ${needed} is missing, run \`npm run gen\` first.`);
    process.exit(1);
  }
}
for (const dir of ['ai', 'mcp']) {
  rmSync(join(dist, dir), { recursive: true, force: true });
  cpSync(join(lib, dir), join(dist, dir), { recursive: true });
}
cpSync(join(lib, 'AGENTS.md'), join(dist, 'AGENTS.md'));
console.log('build-ai: ai/, mcp/ and AGENTS.md copied to dist/tesserang');
