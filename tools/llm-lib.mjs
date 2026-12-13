// Shared readers for the AI layer generators (tools/gen-llm.mjs, tools/add-class-examples.mjs).
// Everything is read from the repository at run time, so the generators keep working while components and
// docs pages are being added. Nothing here writes files.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE = 'https://tesserang.dev';
export const APP = join(ROOT, 'projects', 'website', 'src', 'app');
export const PAGES = join(APP, 'pages');
export const PUBLIC = join(ROOT, 'projects', 'website', 'public');
export const LIB = join(ROOT, 'projects', 'tesserang');

export const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
export const slugOf = (link) => link.replace(/^\//, '');

/** The text between the first `open` match and its balanced close (for a top level `[...]` or `{...}` literal). */
export function literalAfter(source, marker) {
  const i = source.indexOf(marker);
  if (i === -1) return null;
  const start = i + marker.length - 1; // the opening bracket is the last char of the marker
  const open = source[start];
  const close = open === '[' ? ']' : '}';
  let depth = 0;
  let quote = '';
  for (let j = start; j < source.length; j++) {
    const c = source[j];
    if (quote) {
      if (c === '\\') j++;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === '/' && source[j + 1] === '/') j = source.indexOf('\n', j) - 1;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return source.slice(start, j + 1);
  }
  return null;
}

function evalLiteral(text, what) {
  try {
    return new Function(`"use strict"; return (${text});`)();
  } catch (e) {
    throw new Error(`llm-lib: cannot read ${what} from nav.ts (${e.message})`);
  }
}

/** Evaluates the array or object literal that follows `marker` (which ends with its opening bracket) in a source text. */
export function readLiteral(source, marker, fallback = null) {
  const lit = literalAfter(source, marker);
  return lit ? evalLiteral(lit, marker) : fallback;
}

/** COMPONENTS, SYNONYMS, CATEGORIES and EXTRA_API_TAGS from the docs site's nav.ts. */
export function loadNav() {
  const src = read(join(APP, 'nav.ts'));
  const take = (marker, fallback) => {
    const lit = literalAfter(src, marker);
    return lit ? evalLiteral(lit, marker) : fallback;
  };
  return {
    components: take('export const COMPONENTS: ComponentDoc[] = [', []),
    synonyms: take('export const SYNONYMS: Record<string, string> = {', {}),
    categories: take('export const CATEGORIES = [', []),
    extraApiTags: take('export const EXTRA_API_TAGS: Record<string, string[]> = {', {}),
  };
}

/** The generated API reference and selector map as plain objects. */
export function loadApi() {
  const shared = join(APP, 'shared');
  const api = read(join(shared, 'api.generated.ts'));
  const sel = read(join(shared, 'selectors.generated.ts'));
  const objectOf = (text, marker) => JSON.parse(literalAfter(text, marker));
  return {
    API: objectOf(api, 'export const API: Record<string, ApiEntry> = {'),
    SELECTORS: objectOf(sel, 'export const SELECTOR_CLASSES: Record<string, string> = {'),
  };
}

/** Routes: [{ path, title, file }] where file is the page source (or null for the not-found route). */
export function loadRoutes() {
  const src = read(join(APP, 'app.routes.ts'));
  const routes = [];
  for (const m of src.matchAll(/\{\s*path:\s*'([^']*)'[^\n]*?title:\s*'((?:[^'\\]|\\.)*)'[^\n]*?import\('\.\/pages\/([\w-]+)'\)/g)) {
    const file = join(PAGES, m[3] + '.ts');
    routes.push({ path: m[1], title: m[2].replace(/\\'/g, "'").replace(/\s*·\s*TesseraNG$/, ''), file: existsSync(file) ? file : null });
  }
  return routes;
}

export function libraryPackage() {
  return JSON.parse(read(join(LIB, 'package.json')));
}

// ---------------------------------------------------------------------------------------------------------------
// Reading TypeScript string literals

/** Reads a quoted literal starting at `i` (the opening quote). Returns [value, indexAfter]. `${}` parts are kept as text. */
export function readString(text, i) {
  const q = text[i];
  let j = i + 1;
  let raw = '';
  while (j < text.length) {
    const c = text[j];
    if (c === '\\') {
      raw += c + (text[j + 1] ?? '');
      j += 2;
      continue;
    }
    if (q === '`' && c === '$' && text[j + 1] === '{') {
      let depth = 0;
      let k = j + 1;
      for (; k < text.length; k++) {
        if (text[k] === '{') depth++;
        else if (text[k] === '}' && --depth === 0) break;
      }
      raw += text.slice(j, k + 1);
      j = k + 1;
      continue;
    }
    if (c === q) break;
    raw += c;
    j++;
  }
  return [unescape(raw), j + 1];
}

function unescape(raw) {
  return raw.replace(/\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|\r?\n|[\s\S])/g, (m, g, u1, u2, x) => {
    if (u1) return String.fromCodePoint(parseInt(u1, 16));
    if (u2) return String.fromCharCode(parseInt(u2, 16));
    if (x) return String.fromCharCode(parseInt(x, 16));
    if (g === 'n') return '\n';
    if (g === 't') return '\t';
    if (g === 'r') return '';
    if (g === '\n' || g === '\r\n') return '';
    return g;
  });
}

/** Every `name = 'literal'` or `name = \`literal\`` in a source file (class fields and top level consts), by name. */
export function stringDefs(source) {
  const defs = new Map();
  const re = /(?:^|\n)[ \t]*(?:(?:export|const|let|var|public|protected|private|static|readonly)\s+)+(\w+)\s*(?::\s*string\s*)?=\s*(?=[`'"])/g;
  let m;
  while ((m = re.exec(source))) {
    const at = m.index + m[0].length;
    const [value, end] = readString(source, at);
    // a plain concatenation ('a' + 'b') is not supported: skip definitions that continue with an operator
    if (/^\s*\+/.test(source.slice(end, end + 6))) continue;
    defs.set(m[1], value);
    re.lastIndex = end;
  }
  return defs;
}

/** The inline template of the docs page in a page file: the one with the <h1> (a page file may hold helper components too). */
export function pageTemplate(source) {
  const found = [];
  const re = /\btemplate:\s*`/g;
  let m;
  while ((m = re.exec(source))) {
    const [text, end] = readString(source, m.index + m[0].length - 1);
    found.push(text);
    re.lastIndex = end;
  }
  return found.find((x) => /<h1\b/.test(x)) ?? found[0] ?? '';
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rarr: '->', larr: '<-', middot: '·', hellip: '...', ndash: '-', mdash: '-', times: 'x', copy: '©' };
export function decode(text) {
  return text
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
}

/** Some demos hold `{{ '{{ x }}' }}` or `{{ '{' }}` so the page template can print braces; turn them back into the code they stand for. */
export function plainBraces(code) {
  return code
    .replace(/\{\{\s*'(\{\{[^']*\}\})'\s*\}\}/g, '$1')
    .replace(/\{\{\s*'\{'\s*\}\}/g, '{')
    .replace(/\{\{\s*'\}'\s*\}\}/g, '}');
}

function dedent(text) {
  const lines = text.replace(/^\n+|\s+$/g, '').split('\n');
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => /^\s*/.exec(l)[0].length), Infinity);
  return lines.map((l) => l.slice(Number.isFinite(indent) ? indent : 0)).join('\n');
}

// ---------------------------------------------------------------------------------------------------------------
// Demos and prose of a docs page

/** The attributes of an opening tag as a name -> raw value map. */
function attrsOf(text) {
  const out = {};
  for (const m of text.matchAll(/([\[\(]?[\w.\-]+[\]\)]?)(?:="([^"]*)"|='([^']*)')?/g)) {
    if (m[1] && (m[2] !== undefined || m[3] !== undefined)) out[m[1]] = m[2] ?? m[3];
  }
  return out;
}

/** Demos of a page: [{ title, html, ts, source }]; source is 'code' (the page's code string), or 'markup' (the live markup was used). */
export function pageDemos(template, defs) {
  const demos = [];
  const open = /<web-demo\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  let m;
  while ((m = open.exec(template))) {
    const attrs = attrsOf(m[1]);
    const endAt = template.indexOf('</web-demo>', open.lastIndex);
    const inner = endAt === -1 ? '' : template.slice(open.lastIndex, endAt);
    const value = (key) => {
      const bound = attrs[`[${key}]`];
      if (bound !== undefined) {
        const name = bound.trim().replace(/^this\./, '');
        if (/^[`'"]/.test(name)) return readString(name, 0)[0];
        return defs.get(name);
      }
      return attrs[key];
    };
    const titleRaw = attrs.title ?? (attrs['[title]'] ? readString(attrs['[title]'].trim(), 0)[0] : '');
    const code = value('code');
    const ts = value('ts');
    demos.push({
      title: decode(titleRaw ?? '').trim(),
      html: plainBraces(code ?? dedent(decode(inner.replace(/<(?:ng-content)\s*\/?>/g, '')))),
      ts: ts ? plainBraces(ts) : '',
      source: code ? 'code' : 'markup',
    });
    if (endAt !== -1) open.lastIndex = endAt;
  }
  return demos.filter((d) => d.html.trim());
}

function inline(html) {
  let s = html
    .replace(/<code[^>]*>([\s\S]*?)<\/code>/g, (_m, t) => '`' + decode(t.replace(/<[^>]*>/g, '')).replace(/`/g, "'") + '`')
    .replace(/<kbd[^>]*>([\s\S]*?)<\/kbd>/g, (_m, t) => '`' + t.replace(/<[^>]*>/g, '') + '`')
    .replace(/<(?:b|strong)\b[^>]*>([\s\S]*?)<\/(?:b|strong)>/g, '**$1**')
    .replace(/<a\b[^>]*\bhref="(https?:[^"]+)"[^>]*>([\s\S]*?)<\/a>/g, '[$2]($1)')
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/\{\{\s*'[^']*'\s*\}\}/g, (m) => plainBraces(m))
    .replace(/<[^>]*>/g, '');
  s = decode(s)
    .replace(/\{\{[^}]*\}\}/g, '')
    .replace(/@(?:if|for|else|switch|case|default|empty|let)\b[^{\n]*\{/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return s;
}

/**
 * Text of a docs page template as sections: { title, lead, sections: [{ level, heading, blocks }] }. A block is
 * { type: 'p' | 'li', text }, { type: 'demo', text: title }, { type: 'code', text, lang } or { type: 'row', cells }.
 * Demo blocks are kept so the reading order stays visible. `defs` resolves `[code]="name"` of tng-code-block.
 */
export function pageProse(template, defs = new Map()) {
  let t = template.replace(/<style[\s\S]*?<\/style>/g, '');
  // an interactive block that only makes sense on screen (its text is bindings and counters) is left out of the AI text
  t = t.replace(/<section\b[^>]*\bdata-ai-skip\b[^>]*>[\s\S]*?<\/section>/g, '');
  t = t.replace(/<web-demo\b((?:[^>"']|"[^"]*"|'[^']*')*)>[\s\S]*?<\/web-demo>/g, (_m, a) => {
    const at = attrsOf(a);
    return `\u0001D${decode(at.title ?? '')}\u0001`;
  });
  const codes = [];
  t = t.replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/g, (_m, body) => {
    codes.push({ text: decode(body.replace(/<[^>]*>/g, '')).replace(/^\n+|\s+$/g, ''), lang: '' });
    return `\u0001C${codes.length - 1}\u0001`;
  });
  t = t.replace(/<tng-code-block\b((?:[^>"']|"[^"]*"|'[^']*')*?)\/?>(?:\s*<\/tng-code-block>)?/g, (_m, a) => {
    const at = attrsOf(a);
    const bound = at['[code]']?.trim().replace(/^this\./, '');
    const text = bound ? (/^[`'"]/.test(bound) ? readString(bound, 0)[0] : defs.get(bound)) : at.code;
    if (!text) return '';
    codes.push({ text: plainBraces(text), lang: at.language ?? at['[language]']?.replace(/['"]/g, '') ?? '' });
    return `\u0001C${codes.length - 1}\u0001`;
  });
  const sections = [{ level: 1, heading: '', blocks: [] }];
  let title = '';
  let lead = '';
  const re = /<(h[1-4]|p|li|tr|summary)\b([^>]*)>([\s\S]*?)<\/\1>|\u0001([DC])([^\u0001]*)\u0001/g;
  let m;
  while ((m = re.exec(t))) {
    const cur = sections[sections.length - 1];
    if (m[4] !== undefined) {
      if (m[4] === 'D') {
        if (m[5]) cur.blocks.push({ type: 'demo', text: m[5] });
      } else cur.blocks.push({ type: 'code', ...codes[+m[5]] });
      continue;
    }
    const tag = m[1];
    if (tag[0] === 'h') {
      const text = inline(m[3]);
      if (!text) continue;
      if (tag === 'h1') title = title || text;
      else sections.push({ level: +tag[1], heading: text, blocks: [] });
      continue;
    }
    if (tag === 'tr') {
      const cells = [...m[3].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => inline(c[1]));
      if (cells.some(Boolean)) cur.blocks.push({ type: 'row', cells, head: /<th\b/.test(m[3]) });
      continue;
    }
    const text = inline(m[3]);
    if (!text || text.length < 2) continue;
    if (tag === 'p' && /\blead\b/.test(m[2]) && !lead) lead = text;
    else cur.blocks.push({ type: tag === 'li' ? 'li' : 'p', text });
  }
  return { title, lead, sections };
}

// ---------------------------------------------------------------------------------------------------------------
// TypeScript snippet (port of projects/website/src/app/shared/ts-snippet.ts, with entry point aware imports)

export function classesUsed(html, selectors) {
  const tokens = new Set();
  for (const m of html.matchAll(/<(tng-[\w-]+)/g)) tokens.add(m[1]);
  for (const m of html.matchAll(/[\s](tng[A-Z]\w*|tng-[a-z-]+)(?=[\s=>/])/g)) tokens.add(m[1]);
  const classes = new Set();
  for (const t of tokens) if (selectors[t]) classes.add(selectors[t]);
  return [...classes].sort();
}

export function tsSnippet(html, selectors, api) {
  const classes = classesUsed(html, selectors);
  const forms = /ngModel|formControl|formGroup/.test(html);
  const imports = [...(forms ? ['FormsModule'] : []), ...classes];
  const models = [...new Set([...html.matchAll(/\[\(\w+\)\]="(\w+)"/g)].map((m) => m[1]))];
  const handlers = [...new Set([...html.matchAll(/\(\w[\w.]*\)="(\w+)\(/g)].map((m) => m[1]))].filter((h) => !models.includes(h));
  const data = [...new Set([...html.matchAll(/\[[\w.-]+\]="([a-zA-Z_]\w*)"/g)].map((m) => m[1]))].filter(
    (d) => !models.includes(d) && !['true', 'false', 'null', 'undefined'].includes(d),
  );
  const body = [];
  for (const m of models) body.push(`  protected readonly ${m} = signal<any>(null); // set the initial value`);
  for (const d of data) body.push(`  protected readonly ${d} = []; // your data`);
  for (const h of handlers) body.push(`  protected ${h}(): void {\n    // your code\n  }`);
  const lines = [`import { Component${models.length ? ', signal' : ''} } from '@angular/core';`];
  if (forms) lines.push(`import { FormsModule } from '@angular/forms';`);
  const byPath = {};
  for (const c of classes) (byPath[api[c]?.importPath ?? 'tesserang'] ??= []).push(c);
  for (const [path, list] of Object.entries(byPath)) lines.push(`import { ${list.join(', ')} } from '${path}';`);
  lines.push('', '@Component({', `  selector: 'app-example',`, `  imports: [${imports.join(', ')}],`, '  template: `');
  for (const l of html.trim().split('\n')) lines.push(l.trim() ? `    ${l.replace(/^\s{0,2}/, '')}` : '');
  lines.push('  `,', '})', `export class Example {${body.length ? '\n' + body.join('\n') + '\n' : ''}}`);
  return lines.join('\n');
}

/** Source files under a folder, recursively. */
export function walk(dir, test = () => true, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, test, out);
    else if (test(p)) out.push(p);
  }
  return out;
}
