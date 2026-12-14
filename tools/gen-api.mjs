// Reads the library sources and writes the API reference of every component and directive
// (inputs, outputs, two-way models: name, type, default, description) for the docs site.
// Run: node tools/gen-api.mjs   (npm run gen runs this and gen-selectors)
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { FAMILY_ENTRIES, importPathOf } from './entries.mjs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const libDir = join(root, 'projects', 'tesserang', 'src', 'lib');
const out = join(root, 'projects', 'website', 'src', 'app', 'shared', 'api.generated.ts');

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.ts') && !name.endsWith('.spec.ts')) files.push(p);
  }
})(libDir);
for (const entry of ['chart', 'captcha', ...FAMILY_ENTRIES.map((e) => e.name)]) (function walkChart(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkChart(p);
    else if (name.endsWith('.ts') && !name.endsWith('.spec.ts')) files.push(p);
  }
})(join(root, 'projects', 'tesserang', entry, 'src'));

/** Reads a balanced (...) or <...> group starting at index i (which holds the opening char). */
function group(text, i) {
  const open = text[i];
  const close = open === '(' ? ')' : open === '<' ? '>' : open === '{' ? '}' : ']';
  let depth = 0;
  let quote = '';
  for (let j = i; j < text.length; j++) {
    const c = text[j];
    if (quote) {
      if (c === '\\') j++;
      else if (c === quote) quote = '';
      continue;
    }
    if (c === "'" || c === '"' || c === '`') quote = c;
    else if (c === open) depth++;
    else if (c === close && !(close === '>' && text[j - 1] === '=')) {
      depth--;
      if (depth === 0) return [text.slice(i + 1, j), j + 1];
    }
  }
  return ['', i + 1];
}

/** Splits "a, b, c" at top level commas. */
function splitTop(s) {
  const parts = [];
  let depth = 0, quote = '', cur = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { cur += c; if (c === '\\') cur += s[++i]; else if (c === quote) quote = ''; continue; }
    if (c === "'" || c === '"' || c === '`') { quote = c; cur += c; continue; }
    if ('([{<'.includes(c) && !(c === '<' && s[i - 1] === ' ')) depth++;
    else if (')]}>'.includes(c) && !(c === '>' && s[i - 1] === '=')) depth--;
    if (c === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += c;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function inferType(def, opts) {
  if (/booleanAttribute/.test(opts)) return 'boolean';
  if (/numberAttribute/.test(opts)) return 'number';
  if (def === undefined || def === '') return 'unknown';
  if (/^(true|false)$/.test(def)) return 'boolean';
  if (/^-?\d/.test(def)) return 'number';
  if (/^['"`]/.test(def)) return 'string';
  if (def === '[]') return 'unknown[]';
  if (def === 'null') return 'null';
  return 'unknown';
}

function docBefore(text, start) {
  const before = text.slice(0, start).replace(/\s+$/, '');
  if (before.endsWith('*/')) {
    const open = before.lastIndexOf('/**');
    const body = open === -1 ? '' : before.slice(open + 3, -2);
    if (open !== -1 && !body.includes('*/')) {
      return body.split('\n').map((l) => l.replace(/^\s*\*?\s?/, '')).join(' ').replace(/\s+/g, ' ').trim();
    }
    return '';
  }
  const line = /(?:^|\n)[ \t]*\/\/ ([^\n]+)$/.exec(before);
  return line ? line[1].trim() : '';
}

/**
 * Class level JSDoc right above a decorator: { description, example }. The description is the prose before the first
 * tag (whitespace collapsed); the example is the body of an @example tag (or the first fenced block of the prose) with the
 * code fence markers removed.
 */
function classDoc(text, start) {
  const before = text.slice(0, start).replace(/\s+$/, '');
  if (!before.endsWith('*/')) return { description: '', example: '' };
  const open = before.lastIndexOf('/**');
  const body = open === -1 ? '' : before.slice(open + 3, -2);
  if (open === -1 || body.includes('*/')) return { description: '', example: '' };
  const lines = body.split('\n').map((l) => l.replace(/^\s*\*? ?/, '').replace(/\s+$/, ''));
  const prose = [];
  let example = [];
  let tag = '';
  let fence = false;
  for (const l of lines) {
    if (/^```/.test(l.trim())) fence = !fence;
    const t = !fence ? /^@(\w+)/.exec(l.trim()) : null;
    if (t) {
      tag = t[1];
      if (tag === 'example') {
        const rest = l.trim().slice(8).trim();
        if (rest) example.push(rest);
      }
      continue;
    }
    if (tag === 'example') example.push(l);
    else if (!tag) prose.push(l);
  }
  let proseText = prose.join('\n');
  if (!example.length) {
    const m = /```\w*\n([\s\S]*?)\n```/.exec(proseText);
    if (m) {
      example = m[1].split('\n');
      proseText = proseText.replace(m[0], '');
    }
  }
  const strip = (s) => s.replace(/^\s*```\w*\s*$/gm, '').replace(/^\n+|\s+$/g, '');
  return { description: proseText.replace(/```[\s\S]*?```/g, ' ').replace(/\s+/g, ' ').trim(), example: strip(example.join('\n')) };
}

const api = {};
for (const file of files) {
  const importPath = importPathOf(file);
  const text = readFileSync(file, 'utf8');
  const decl = /@(Component|Directive)\(\{(?:(?!\bexport class\b)[\s\S])*?\}\)\s*export class (\w+)|@(Injectable)\([^)]*\)\s*export class (\w+)|@(Pipe)\(\{[^}]*\}\)\s*export class (\w+)/g;
  let d;
  while ((d = decl.exec(text))) {
    const cls = d[2] ?? d[4] ?? d[6];
    const sel = d[5] ? /name:\s*'([^']+)'/.exec(d[0]) : /selector:\s*'([^']+)'/.exec(d[0]);
    const bodyStart = d.index + d[0].length;
    // class body up to the next top-level "\n}\n"
    const end = text.indexOf('\n}\n', bodyStart);
    const body = text.slice(bodyStart, end === -1 ? undefined : end);
    const entry = { selector: sel ? sel[1] : '', kind: d[3] ? 'service' : d[5] ? 'pipe' : d[1] === 'Component' ? 'component' : 'directive', inputs: [], outputs: [], models: [], templates: [], methods: [] };
    const doc = classDoc(text, d.index);
    if (doc.description) entry.description = doc.description;
    if (doc.example) entry.example = doc.example;
    if (/NG_VALUE_ACCESSOR|ControlValueAccessor/.test(d[0]) || new RegExp('class ' + cls + '[^{]*ControlValueAccessor').test(text)) entry.formControl = true;
    entry.importPath = importPath;
    const member = /\n[ \t]*(?:public )?readonly ([\w$]+)\s*(?::[^=\n]+)?=\s*(input|output|model)(\.required)?\s*/g;
    let m;
    while ((m = member.exec(body))) {
      const [, property, fn, req] = m;
      let name = property;
      let i = member.lastIndex;
      let generic = '';
      if (body[i] === '<') {
        const [g, next] = group(body, i);
        generic = g.trim();
        i = next;
      }
      while (body[i] === ' ') i++;
      let args = [];
      if (body[i] === '(') args = splitTop(group(body, i)[0]);
      const def = req ? undefined : args[0];
      const opts = (fn === 'output' ? args[0] : args[1]) ?? '';
      // the name an app binds is the alias, not the class property (`tooltipShowDelay`, not `showDelay`)
      const alias = /\balias:\s*['"]([^'"]+)['"]/.exec(opts);
      if (alias) name = alias[1];
      const type = (generic || inferType(def, opts)).replace(/\s*\|\s*(null|undefined)\b/g, '').replace(/^(null|undefined)\s*\|\s*/, '') || 'unknown';
      const description = docBefore(body, m.index + 1);
      const row = { name, type, default: req ? '' : (def ?? ''), required: !!req, description };
      if (fn === 'input') entry.inputs.push(row);
      else if (fn === 'output') entry.outputs.push({ name, type: generic || 'void', description });
      else entry.models.push(row);
    }
    // template slots: contentChild<TemplateRef<...>>('item') is used as <ng-template #item let-x>
    const slot = /\n[ \t]*(?:public |protected |private )?readonly (\w+)\s*=\s*contentChild(?:<[^(]*>)?\('(\w+)'/g;
    let sm;
    while ((sm = slot.exec(body))) {
      entry.templates.push({ name: '#' + sm[2], type: 'ng-template', description: docBefore(body, sm.index + 1) });
    }
    // public methods: two-space indent, no private/protected/static keyword
    const skip = new Set(['constructor', 'ngOnInit', 'ngOnDestroy', 'ngOnChanges', 'ngAfterViewInit', 'writeValue', 'registerOnChange', 'registerOnTouched', 'setDisabledState', 'if', 'for', 'while', 'switch', 'catch', 'function']);
    const method = /^  (?:async )?([a-z]\w*)(?:<[^>\n]*>)?\(([^\n]*?)\)(?:: ([^\n{]+?))? \{$/gm;
    let mm;
    while ((mm = method.exec(body))) {
      if (skip.has(mm[1])) continue;
      entry.methods.push({ name: mm[1], type: `(${mm[2]})${mm[3] ? ': ' + mm[3].trim() : ''}`, description: docBefore(body, mm.index) });
    }
    api[cls] = entry;
  }
}

const documented = Object.values(api).flatMap((e) => [...e.inputs, ...e.outputs, ...e.models, ...e.templates, ...e.methods]);
const withDoc = documented.filter((r) => r.description).length;
writeFileSync(
  out,
  `// Generated by tools/gen-api.mjs. Do not edit.\nexport interface ApiRow { name: string; type: string; default?: string; required?: boolean; description: string }\nexport interface ApiEntry { selector: string; kind: 'component' | 'directive' | 'service' | 'pipe'; description?: string; example?: string; formControl?: boolean; importPath?: string; inputs: ApiRow[]; outputs: ApiRow[]; models: ApiRow[]; templates: ApiRow[]; methods: ApiRow[] }\nexport const API: Record<string, ApiEntry> = ${JSON.stringify(api, null, 1)};\n`,
);
console.log(`gen-api: ${Object.keys(api).length} classes, ${documented.length} members, ${withDoc} with a description -> ${out}`);

// The English descriptions by class and section, for the translation tooling (tools/rekey-translations.mjs).
// Translations are keyed 'api-<Class>.<section>.<member>' and live in public/i18n/site/<lang>/api-<Class>.json.
{
  const en = {};
  for (const [cls, e] of Object.entries(api)) {
    for (const kind of ['inputs', 'models', 'templates', 'outputs']) {
      for (const r of e[kind]) if (r.description) ((en[cls] ??= {})[kind] ??= {})[r.name] = r.description;
    }
  }
  writeFileSync(join(root, 'tools', 'i18n', 'api-en.json'), JSON.stringify(en, null, 1));
}
