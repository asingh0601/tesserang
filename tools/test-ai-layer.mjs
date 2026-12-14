// Checks the AI layer (run `npm run gen` first, then `npm run test:ai`):
//  - the manifest validates against its JSON Schema and agrees with the generated API reference
//  - every docs page in the nav has a markdown file with the required sections, in the site folder and in the package
//  - llms.txt links resolve to files that exist (site copy and package copy)
//  - AGENTS.md copies are identical and every selector / class it names exists
//  - the _headers file serves the AI files with the right content types and CORS
//  - the MCP server answers initialize, ping, tools/list and every tool over stdio
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { LIB, PUBLIC, ROOT, SITE, libraryPackage, loadApi, loadNav, loadRoutes, read, walk } from './llm-lib.mjs';

let failed = 0;
let passed = 0;
function check(ok, message) {
  if (ok) passed++;
  else {
    failed++;
    console.log(`FAIL ${message}`);
  }
}

const { API, SELECTORS } = loadApi();
const nav = loadNav();
const routes = loadRoutes();
const AI = join(LIB, 'ai');

// ---------------------------------------------------------------------------------------------------------------
// tiny JSON Schema validator (type, enum, const, required, properties, items, $ref to #/$defs)

function validate(value, schema, root, path, errors) {
  if (schema.$ref) {
    const target = schema.$ref.replace(/^#\//, '').split('/').reduce((o, k) => o?.[k], root);
    return validate(value, target, root, path, errors);
  }
  const typeOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v);
  if (schema.type) {
    const types = [].concat(schema.type);
    const t = typeOf(value);
    if (!types.includes(t) && !(t === 'integer' && types.includes('number'))) {
      errors.push(`${path}: expected ${types.join('|')}, got ${t}`);
      return;
    }
  }
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${path}: ${JSON.stringify(value)} not in enum`);
  if ('const' in schema && value !== schema.const) errors.push(`${path}: expected ${JSON.stringify(schema.const)}`);
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const k of schema.required ?? []) if (!(k in value)) errors.push(`${path}: missing "${k}"`);
    for (const [k, s] of Object.entries(schema.properties ?? {})) if (k in value) validate(value[k], s, root, `${path}.${k}`, errors);
  }
  if (Array.isArray(value) && schema.items) value.forEach((v, i) => validate(v, schema.items, root, `${path}[${i}]`, errors));
}

const manifest = JSON.parse(readFileSync(join(PUBLIC, 'tesserang.manifest.json'), 'utf8'));
const schema = JSON.parse(readFileSync(join(PUBLIC, 'tesserang.manifest.schema.json'), 'utf8'));
{
  const errors = [];
  validate(manifest, schema, schema, '$', errors);
  check(errors.length === 0, `manifest does not match its schema:\n  ${errors.slice(0, 10).join('\n  ')}`);
  check(manifest.components.length === Object.keys(API).length, `manifest has ${manifest.components.length} components but the API reference has ${Object.keys(API).length} classes`);
  for (const cls of Object.keys(API)) check(manifest.components.some((c) => c.name === cls), `class ${cls} is missing from the manifest`);
  check(JSON.stringify(manifest) === JSON.stringify(JSON.parse(readFileSync(join(AI, 'manifest.json'), 'utf8'))), 'ai/manifest.json differs from the public manifest');
  const pkg = libraryPackage();
  check(manifest.version === pkg.version, 'manifest version differs from projects/tesserang/package.json');
  check(manifest.theming.darkModeAttribute === 'data-tng-mode', 'manifest dark mode attribute');
  for (const c of manifest.components) {
    if (c.kind === 'component' && c.selector) check(c.selectors.some((s) => SELECTORS[/\[([\w-]+)\]/.exec(s)?.[1] ?? s]), `selector of ${c.name} not in the selector map`);
  }
  check(manifest.components.filter((c) => c.formControl).length > 10, 'fewer than 10 form controls detected');
  check(manifest.components.find((c) => c.name === 'TngChart')?.importPath === 'tesserang/chart', 'TngChart import path');
  check(manifest.components.find((c) => c.name === 'TngCaptcha')?.requiresPackages.includes('@angx/ngx-easy-captcha'), 'TngCaptcha required package');
}

// ---------------------------------------------------------------------------------------------------------------
// markdown files

const REQUIRED_FOR_CLASSES = ['## Install and import', '## Minimal example', '## API'];
const navLinks = nav.components.map((c) => c.link.replace(/^\//, ''));
const routePaths = new Set(routes.map((r) => r.path));
for (const dir of [join(PUBLIC, 'components'), join(AI, 'components')]) {
  const where = dir.startsWith(PUBLIC) ? 'site' : 'package';
  for (const slug of navLinks) {
    if (!routePaths.has(slug)) continue; // a nav entry whose route is not registered yet
    const file = join(dir, slug + '.md');
    check(existsSync(file), `${where}: no markdown file for nav entry ${slug}`);
    if (!existsSync(file)) continue;
    const text = readFileSync(file, 'utf8');
    const page = manifest.pages.find((p) => p.slug === slug);
    check(/^# .+/.test(text), `${where}/${slug}.md: no title`);
    check(text.includes('Docs page: https://'), `${where}/${slug}.md: no docs link`);
    check(text.includes('## When to use'), `${where}/${slug}.md: no "When to use" section`);
    if (page?.classNames.length) for (const h of REQUIRED_FOR_CLASSES) check(text.includes(h), `${where}/${slug}.md: missing "${h}"`);
    check(!/\[object Object\]/.test(text) && !/\bundefined\b/.test(text.split('\n').slice(0, 14).join('\n')), `${where}/${slug}.md: contains [object Object] or an undefined header value`);
  }
}
for (const p of manifest.pages) {
  check(existsSync(join(PUBLIC, p.markdownPath)), `manifest page ${p.slug}: markdown file missing in the site folder`);
  check(existsSync(join(AI, p.markdownPath)), `manifest page ${p.slug}: markdown file missing in the package`);
  if (existsSync(join(PUBLIC, p.markdownPath)) && existsSync(join(AI, p.markdownPath)))
    check(read(join(PUBLIC, p.markdownPath)) === read(join(AI, p.markdownPath)), `${p.slug}.md differs between the site and the package`);
}
for (const dir of [join(PUBLIC, 'components'), join(AI, 'components')]) {
  for (const f of readdirSync(dir)) check(manifest.pages.some((p) => p.slug + '.md' === f), `stray markdown file ${f} in ${dir}`);
}

// ---------------------------------------------------------------------------------------------------------------
// llms.txt links

function linkTargets(text) {
  return [...text.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]);
}
for (const [label, file, base] of [
  ['site llms.txt', join(PUBLIC, 'llms.txt'), null],
  ['package llms.txt', join(AI, 'llms.txt'), AI],
  ['site llms-full.txt', join(PUBLIC, 'llms-full.txt'), null],
]) {
  const text = readFileSync(file, 'utf8');
  check(text.startsWith('# TesseraNG'), `${label}: must start with an H1 title`);
  check(/\n> .+/.test(text), `${label}: needs a blockquote summary`);
  if (label === 'site llms-full.txt') continue;
  const targets = linkTargets(text);
  check(targets.length > 50, `${label}: only ${targets.length} links`);
  for (const t of targets) {
    let target;
    if (t.startsWith(SITE)) {
      const rel = t.slice(SITE.length).replace(/^\//, '');
      if (!rel) continue; // the site root
      target = join(PUBLIC, rel);
    } else if (/^https?:/.test(t)) continue;
    else target = join(base, t);
    check(existsSync(target), `${label}: link ${t} does not resolve to a file`);
  }
}
for (const p of manifest.pages) check(read(join(PUBLIC, 'llms.txt')).includes(`/components/${p.slug}.md`) || p.kind === 'guide', `llms.txt does not link ${p.slug}`);

// ---------------------------------------------------------------------------------------------------------------
// AGENTS.md

{
  const root = read(join(ROOT, 'AGENTS.md'));
  check(root === read(join(LIB, 'AGENTS.md')), 'projects/tesserang/AGENTS.md differs from the root AGENTS.md (run npm run gen)');
  check(root === read(join(PUBLIC, 'AGENTS.md')), 'public/AGENTS.md differs from the root AGENTS.md (run npm run gen)');
  const exported = new Set();
  for (const f of walk(join(LIB, 'src'), (p) => p.endsWith('.ts') && !p.endsWith('.spec.ts'))) {
    for (const m of read(f).matchAll(/export (?:declare )?(?:abstract )?(?:class|interface|type|const|function|enum)\s+(\w+)/g)) exported.add(m[1]);
  }
  const mentioned = [...root.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
  const tags = new Set();
  const classes = new Set();
  for (const m of mentioned) {
    for (const t of m.matchAll(/<(tng-[\w-]+)/g)) tags.add(t[1]);
    for (const t of m.matchAll(/(?<![-\w])(tng-[a-z][\w-]*)\b/g)) tags.add(t[1]);
    for (const t of m.matchAll(/\b(Tng[A-Z]\w*)\b/g)) if (t[1] !== 'TngXxx') classes.add(t[1]);
  }
  for (const m of root.matchAll(/<(tng-[\w-]+)/g)) tags.add(m[1]);
  const notSelectors = new Set(['tng-mode', 'tng-brand', 'tng-xxx', 'tng-button', 'tng-data-grid-x', 'tng-i', 'tng-i-user', 'tng-icons']);
  for (const t of tags) {
    if (notSelectors.has(t) && t !== 'tng-button') continue;
    check(!!SELECTORS[t] || t === 'tng-button', `AGENTS.md names selector "${t}" which does not exist`);
  }
  for (const c of classes) check(exported.has(c) || !!API[c], `AGENTS.md names class "${c}" which is not exported`);
  for (const name of ['TesserangOptions', 'TngI18nConfig', 'TngNavItem', 'provideTesserang', 'provideTngI18n', 'TNG_DIALOG_DATA', 'TngDialogRef']) check(exported.has(name), `AGENTS.md relies on "${name}" which is not exported`);
  check(!!SELECTORS['tngInputText'] && !!SELECTORS['tngTextarea'], 'tngInputText / tngTextarea directives');
  check(!!SELECTORS['tngTooltip'], 'tngTooltip directive');
}

// ---------------------------------------------------------------------------------------------------------------
// package.json wiring and _headers

{
  const pkg = JSON.parse(read(join(LIB, 'package.json')));
  check(String(pkg.bin?.['tesserang-mcp']).replace(/^\.\//, '') === 'mcp/server.mjs', 'package.json bin tesserang-mcp');
  check(String(pkg.bin?.tesserang).replace(/^\.\//, '') === 'mcp/server.mjs', 'package.json bin tesserang (for `npx tesserang mcp`)');
  check(Array.isArray(pkg.files) && ['ai', 'mcp', 'AGENTS.md'].every((f) => pkg.files.includes(f)), 'package.json "files" must list ai, mcp and AGENTS.md');
  check(pkg.tesserang?.manifest === './ai/manifest.json', 'package.json tesserang.manifest field');
  const root = JSON.parse(read(join(ROOT, 'package.json')));
  check(/gen-llm/.test(root.scripts.gen), 'npm run gen does not run gen-llm');
  check(/test-ai-layer/.test(root.scripts['test:ai'] ?? ''), 'npm run test:ai missing');
  check(/build-ai/.test(root.scripts['build:lib'] ?? ''), 'npm run build:lib does not copy the AI files');
  const headers = read(join(PUBLIC, '_headers'));
  for (const [path, type] of [['/llms.txt', 'text/plain'], ['/llms-full.txt', 'text/plain'], ['/AGENTS.md', 'text/markdown'], ['/components/*.md', 'text/markdown'], ['/tesserang.manifest.json', 'application/json'], ['/tesserang.manifest.schema.json', 'application/schema+json']]) {
    const block = new RegExp(`^${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\n((?:[ \\t]+.*\\n?)+)`, 'm').exec(headers)?.[1] ?? '';
    check(block.includes(`Content-Type: ${type}`), `_headers: ${path} needs Content-Type ${type}`);
    check(/Access-Control-Allow-Origin:\s*\*/.test(block), `_headers: ${path} needs Access-Control-Allow-Origin: *`);
  }
  check(/Content-Security-Policy:/.test(headers) && !/script-src[^;]*unsafe-inline/.test(headers), '_headers keeps the strict script CSP');
}

// ---------------------------------------------------------------------------------------------------------------
// MCP over stdio

async function mcp() {
  const child = spawn(process.execPath, [join(LIB, 'mcp', 'server.mjs'), 'mcp'], { stdio: ['pipe', 'pipe', 'inherit'] });
  const pending = new Map();
  let buffer = '';
  child.stdout.on('data', (d) => {
    buffer += d;
    let i;
    while ((i = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, i);
      buffer = buffer.slice(i + 1);
      if (!line.trim()) continue;
      const msg = JSON.parse(line);
      pending.get(msg.id)?.(msg);
      pending.delete(msg.id);
    }
  });
  let n = 0;
  const call = (method, params) =>
    new Promise((resolve, reject) => {
      const id = ++n;
      const timer = setTimeout(() => reject(new Error(`no response to ${method}`)), 8000);
      pending.set(id, (m) => {
        clearTimeout(timer);
        resolve(m);
      });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  const tool = (name, args) => call('tools/call', { name, arguments: args });
  try {
    const init = await call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
    check(init.result?.serverInfo?.name === 'tesserang' && init.result.capabilities.tools, 'mcp initialize');
    check(init.result?.protocolVersion === '2025-06-18', 'mcp protocol version negotiation');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const ping = await call('ping', {});
    check(JSON.stringify(ping.result) === '{}', 'mcp ping');
    const list = await call('tools/list', {});
    const names = list.result?.tools?.map((t) => t.name) ?? [];
    for (const t of ['list_components', 'search_components', 'get_component', 'get_manifest', 'get_setup_guide']) check(names.includes(t), `mcp tools/list lacks ${t}`);
    check(list.result.tools.every((t) => t.inputSchema?.type === 'object'), 'mcp tool input schemas');
    const all = await tool('list_components', {});
    check(all.result?.content?.[0]?.text.includes('slug: select'), 'mcp list_components');
    const form = await tool('list_components', { category: 'form' });
    check(form.result?.content?.[0]?.text.includes('slug: select') && !form.result.content[0].text.includes('slug: grid'), 'mcp list_components category filter');
    const found = await tool('search_components', { query: 'date range picker' });
    check(/slug: datepicker/.test(found.result?.content?.[0]?.text ?? ''), 'mcp search_components finds the date picker');
    const bySel = await tool('search_components', { query: 'tng-data-grid' });
    check((bySel.result?.content?.[0]?.text ?? '').split('\n')[0].includes('slug: grid'), 'mcp search by selector ranks the grid first');
    for (const q of ['select', 'TngSelect', 'tng-select', 'tngTooltip', 'button[tng-button]']) {
      const r = await tool('get_component', { name: q });
      check(!r.result?.isError && /^# /.test(r.result?.content?.[0]?.text ?? ''), `mcp get_component "${q}"`);
    }
    const missing = await tool('get_component', { name: 'no-such-thing-xyz' });
    check(/No component or guide matches/.test(missing.result?.content?.[0]?.text ?? ''), 'mcp get_component unknown name');
    const noArg = await tool('get_component', {});
    check(noArg.result?.isError === true, 'mcp get_component without a name is a tool error');
    const man = await tool('get_manifest', {});
    check(JSON.parse(man.result.content[0].text).components.length === manifest.components.length, 'mcp get_manifest');
    const setup = await tool('get_setup_guide', {});
    check(setup.result?.content?.[0]?.text.startsWith('# TesseraNG: instructions for AI coding agents'), 'mcp get_setup_guide');
    const unknownTool = await tool('nope', {});
    check(unknownTool.error?.code === -32602, 'mcp unknown tool is an error');
    const unknownMethod = await call('does/not/exist', {});
    check(unknownMethod.error?.code === -32601, 'mcp unknown method');
  } catch (e) {
    check(false, `mcp: ${e.message}`);
  } finally {
    child.stdin.end();
  }
}
// a malformed line must produce a parse error with id null, tested separately because it has no id to wait on
async function parseError() {
  const child = spawn(process.execPath, [join(LIB, 'mcp', 'server.mjs')], { stdio: ['pipe', 'pipe', 'inherit'] });
  const out = await new Promise((resolve) => {
    let b = '';
    child.stdout.on('data', (d) => {
      b += d;
      if (b.includes('\n')) resolve(b.split('\n')[0]);
    });
    setTimeout(() => resolve(''), 5000);
    child.stdin.write('{not json\n');
  });
  child.kill();
  check(JSON.parse(out || '{}').error?.code === -32700, 'mcp parse error response');
}

await mcp();
await parseError();

console.log(`test-ai-layer: ${passed} checks passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
