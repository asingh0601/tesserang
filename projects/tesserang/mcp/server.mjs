#!/usr/bin/env node
// TesseraNG MCP server: zero dependencies, stdio transport (newline-delimited JSON-RPC 2.0).
// Serves the AI files that ship in the package: ../ai/manifest.json, ../ai/components/<slug>.md and ../AGENTS.md.
//
//   npx -y tesserang mcp          (or: node node_modules/tesserang/mcp/server.mjs)
//
// Tools: list_components, search_components, get_component, get_manifest, get_setup_guide.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const AI = join(HERE, '..', 'ai');
const AGENTS = join(HERE, '..', 'AGENTS.md');
const SUPPORTED = ['2025-06-18', '2025-03-26', '2024-11-05'];

if (process.argv.includes('--help') || process.argv.includes('-h')) {
  process.stderr.write('tesserang MCP server (stdio). Tools: list_components, search_components, get_component, get_manifest, get_setup_guide.\n');
  process.exit(0);
}

const readText = (p) => readFileSync(p, 'utf8');
const loadManifest = () => JSON.parse(readText(join(AI, 'manifest.json')));

const TOOLS = [
  {
    name: 'list_components',
    description: 'List TesseraNG docs pages (components and guides) with their selectors and a one-line description. Optionally filter by category (Form, Data, Media, Overlay, Navigation, Layout, Display, Guides).',
    inputSchema: { type: 'object', properties: { category: { type: 'string', description: 'Category name, case insensitive.' } }, additionalProperties: false },
  },
  {
    name: 'search_components',
    description: 'Search TesseraNG components by name, selector, class name, synonym or description. Returns the best matches with their slug; follow up with get_component.',
    inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'What you need, for example "date range picker" or "tng-select".' } }, required: ['query'], additionalProperties: false },
  },
  {
    name: 'get_component',
    description: 'Get the markdown page of a component or guide: example, full API, forms notes, accessibility and gotchas. Accepts a slug (select), class name (TngSelect), selector (tng-select) or title.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'Slug, class name, selector or title.' } }, required: ['name'], additionalProperties: false },
  },
  {
    name: 'get_manifest',
    description: 'Get the whole machine-readable manifest (tesserang.manifest.json) as JSON text: setup, theming, i18n, forms and every component.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_setup_guide',
    description: 'Get AGENTS.md: install, setup, conventions, forms, theming, overlays, pitfalls and an "I need X, use Y" table.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
];

const norm = (s) => String(s ?? '').toLowerCase().replace(/[<>/]/g, '').trim();
const words = (s) => norm(s).split(/[^a-z0-9+#]+/).filter(Boolean);

function pageLine(p, manifest) {
  const sels = [...new Set(p.classNames.flatMap((c) => manifest.components.find((x) => x.name === c)?.selectors ?? []))];
  return `- ${p.title} (slug: ${p.slug}, ${p.category})${sels.length ? ` [${sels.slice(0, 4).join(', ')}]` : ''}: ${p.description}`;
}

function listComponents(args) {
  const manifest = loadManifest();
  const cat = norm(args?.category);
  const pages = manifest.pages.filter((p) => !cat || norm(p.category) === cat);
  if (!pages.length) {
    const cats = [...new Set(manifest.pages.map((p) => p.category))].join(', ');
    return `No pages in category "${args?.category}". Categories: ${cats}.`;
  }
  return pages.map((p) => pageLine(p, manifest)).join('\n');
}

function searchComponents(args) {
  const q = norm(args?.query);
  if (!q) throw new Error('query is required');
  const manifest = loadManifest();
  const qw = words(q);
  const scored = [];
  for (const p of manifest.pages) {
    const comps = p.classNames.map((c) => manifest.components.find((x) => x.name === c)).filter(Boolean);
    const sels = comps.flatMap((c) => c.selectors.map(norm));
    const classes = comps.map((c) => norm(c.name));
    const syn = new Set(comps.flatMap((c) => c.synonyms));
    const desc = new Set([...words(p.description), ...comps.flatMap((c) => words(c.description))]);
    const title = norm(p.title);
    let s = 0;
    if (p.slug === q || title === q) s += 100;
    if (sels.some((x) => x === q || x.replace(/[\[\]]/g, '') === q)) s += 90;
    if (classes.includes(q)) s += 90;
    if (title.includes(q)) s += 40;
    if (sels.some((x) => x.includes(q)) || classes.some((x) => x.includes(q))) s += 30;
    for (const w of qw) {
      if (title.split(/[^a-z0-9]+/).includes(w)) s += 12;
      if (syn.has(w)) s += 8;
      if (desc.has(w)) s += 4;
      if (sels.some((x) => x.includes(w)) || classes.some((x) => x.includes(w))) s += 6;
    }
    if (s > 0) scored.push({ p, s });
  }
  scored.sort((a, b) => b.s - a.s || a.p.slug.localeCompare(b.p.slug));
  if (!scored.length) return `No match for "${args.query}". Use list_components to browse every page.`;
  return scored.slice(0, 10).map((x) => pageLine(x.p, manifest)).join('\n');
}

function resolvePage(name, manifest) {
  const q = norm(name);
  const bare = q.replace(/\.md$/, '').replace(/^\//, '').replace(/[\[\]]/g, '');
  const pages = manifest.pages;
  const bySlug = pages.find((p) => p.slug === bare);
  if (bySlug) return [bySlug];
  const comps = manifest.components.filter((c) => norm(c.name) === bare || c.selectors.some((s) => norm(s).replace(/[\[\]]/g, '') === bare || norm(s).replace(/^[\w-]*\[|\]$/g, '') === bare));
  const viaClass = [...new Set(comps.map((c) => c.page).filter(Boolean))].map((s) => pages.find((p) => p.slug === s)).filter(Boolean);
  if (viaClass.length) return viaClass;
  const byTitle = pages.filter((p) => norm(p.title) === bare);
  if (byTitle.length) return byTitle;
  return pages.filter((p) => norm(p.title).includes(bare) || p.slug.includes(bare));
}

function getComponent(args) {
  if (!args?.name) throw new Error('name is required');
  const manifest = loadManifest();
  const found = resolvePage(args.name, manifest);
  if (!found.length) {
    const comp = manifest.components.find((c) => norm(c.name) === norm(args.name));
    if (comp) return JSON.stringify(comp, null, 2);
    return `No component or guide matches "${args.name}". Try search_components.`;
  }
  if (found.length > 1) return `"${args.name}" matches several pages; call get_component with one slug:\n` + found.map((p) => pageLine(p, manifest)).join('\n');
  const file = join(AI, found[0].markdownPath);
  if (!existsSync(file)) throw new Error(`markdown file missing: ${found[0].markdownPath}`);
  return readText(file);
}

const HANDLERS = {
  list_components: listComponents,
  search_components: searchComponents,
  get_component: getComponent,
  get_manifest: () => readText(join(AI, 'manifest.json')),
  get_setup_guide: () => {
    if (!existsSync(AGENTS)) throw new Error('AGENTS.md is missing from the package');
    return readText(AGENTS);
  },
};

function reply(id, result) {
  send({ jsonrpc: '2.0', id, result });
}
function fail(id, code, message) {
  send({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
}
function send(message) {
  process.stdout.write(JSON.stringify(message) + '\n');
}

function handle(msg) {
  const { id, method, params } = msg;
  const isRequest = id !== undefined && id !== null;
  if (typeof method !== 'string') {
    if (isRequest) fail(id, -32600, 'Invalid request');
    return;
  }
  switch (method) {
    case 'initialize': {
      const wanted = params?.protocolVersion;
      reply(id, {
        protocolVersion: SUPPORTED.includes(wanted) ? wanted : SUPPORTED[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'tesserang', version: safeVersion() },
        instructions: 'TesseraNG Angular UI suite. Call search_components or list_components, then get_component for the page with the example and API. get_setup_guide returns the rules for using the library.',
      });
      return;
    }
    case 'ping':
      if (isRequest) reply(id, {});
      return;
    case 'tools/list':
      reply(id, { tools: TOOLS });
      return;
    case 'tools/call': {
      const handler = HANDLERS[params?.name];
      if (!handler) {
        fail(id, -32602, `Unknown tool: ${params?.name}`);
        return;
      }
      try {
        const text = handler(params.arguments ?? {});
        reply(id, { content: [{ type: 'text', text: String(text) }], isError: false });
      } catch (e) {
        reply(id, { content: [{ type: 'text', text: `Error: ${e.message}` }], isError: true });
      }
      return;
    }
    default:
      if (method.startsWith('notifications/')) return; // initialized, cancelled, ...
      if (isRequest) fail(id, -32601, `Method not found: ${method}`);
  }
}

function safeVersion() {
  try {
    return JSON.parse(readText(join(AI, 'manifest.json'))).version ?? '0.0.0';
  } catch {
    return '0.0.0';
  }
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    fail(null, -32700, 'Parse error');
    return;
  }
  if (Array.isArray(msg)) msg.forEach(handle);
  else handle(msg);
});
rl.on('close', () => process.exit(0));
