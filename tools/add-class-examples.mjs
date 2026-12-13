// Adds an `@example` (short HTML, taken from the docs demos) to the class level JSDoc of every exported
// component, directive, pipe and service in the library that does not have one yet. Safe to re-run: classes that
// already have an @example or a fenced code block in their doc are left alone. Each file is re-read right before it
// is written and only the doc comment is touched.
//
// Run: node tools/add-class-examples.mjs [--dry]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LIB, PAGES, loadApi, loadRoutes, pageDemos, pageTemplate, read, stringDefs, walk } from './llm-lib.mjs';

const dry = process.argv.includes('--dry');
const { API } = loadApi();

// every demo snippet and every code string of every page
const demos = [];
const codeStrings = [];
for (const r of loadRoutes()) {
  if (!r.file) continue;
  const source = read(r.file);
  const defs = stringDefs(source);
  for (const d of pageDemos(pageTemplate(source), defs)) if (d.source === 'code') demos.push(d.html);
  for (const v of defs.values()) codeStrings.push(v);
}

/** Opening tag end (quote aware): index of the `>` that closes the tag starting at i. */
function tagEnd(text, i) {
  let quote = '';
  for (let j = i; j < text.length; j++) {
    const c = text[j];
    if (quote) {
      if (c === quote) quote = '';
    } else if (c === '"' || c === "'") quote = c;
    else if (c === '>') return j;
  }
  return -1;
}

/** The complete element that starts at `start` (an `<tag` position), or '' when it cannot be found. */
function elementAt(text, start, tag) {
  const end = tagEnd(text, start);
  if (end === -1) return '';
  if (text[end - 1] === '/') return text.slice(start, end + 1);
  let depth = 1;
  const re = new RegExp(`<(/?)${tag}(?![\\w-])`, 'g');
  re.lastIndex = end;
  let m;
  while ((m = re.exec(text))) {
    if (m[1]) {
      if (--depth === 0) return text.slice(start, tagEnd(text, m.index) + 1);
    } else if (text[tagEnd(text, m.index) - 1] !== '/') depth++;
  }
  return '';
}

/** Removes the indentation the element had in the page (the indent of the line it starts on) from its other lines. */
function tidy(html, at, snippet) {
  const lineStart = html.lastIndexOf('\n', at - 1) + 1;
  const indent = /^[ \t]*/.exec(html.slice(lineStart, at))[0].length;
  return snippet.split('\n').map((l, i) => (i ? l.replace(new RegExp('^[ \\t]{0,' + indent + '}'), '') : l)).join('\n').trim();
}

function score(snippet) {
  const lines = snippet.split('\n').length;
  if (lines > 8 || snippet.length > 420 || /(?:^|\n)\s*@\w/.test(snippet) || snippet.includes('*/')) return -1;
  const attrs = (snippet.split('>')[0].match(/\s[\[\(]?[\w.-]+[\]\)]?(?==|\s|\/|$)/g) ?? []).length;
  return Math.min(attrs, 3) * 2 - lines * 0.2 + (/\bngModel\b|\[\(/.test(snippet) ? 0.5 : 0);
}

function best(candidates) {
  let top = null;
  let topScore = -1;
  for (const c of candidates) {
    const s = score(c);
    if (s > topScore) {
      top = c;
      topScore = s;
    }
  }
  return top;
}

function exampleFor(cls, info) {
  const found = [];
  const sels = info.selector.split(',').map((s) => s.trim());
  if (info.kind === 'pipe') {
    for (const html of demos) for (const m of html.matchAll(new RegExp(`\\{\\{[^}]*\\|\\s*${info.selector}\\b[^}]*\\}\\}`, 'g'))) found.push(m[0]);
    return best(found);
  }
  if (info.kind === 'service') {
    for (const code of codeStrings) {
      const m = new RegExp(`^([ \\t]*)(?:(?:private|protected|public|readonly|const|let)\\s+)*(\\w+)\\s*=\\s*inject\\(${cls}\\)[^\\n]*`, 'm').exec(code);
      if (!m) continue;
      const lines = [m[0].trim()];
      const rest = code.slice(m.index + m[0].length).split('\n').slice(1);
      for (const l of rest) {
        const one = l.trim();
        if (new RegExp(`\\b${m[2]}\\.`).test(one) && /;$/.test(one) && lines.length < 3 && (one.match(/[({]/g) ?? []).length === (one.match(/[)}]/g) ?? []).length) lines.push(one);
      }
      found.push(lines.join('\n'));
    }
    return found.find((x) => x.includes('\n')) ?? found[0] ?? null;
  }
  for (const sel of sels) {
    const attr = /^(?:[\w-]*)\[([\w-]+)\]$/.exec(sel);
    for (const html of demos) {
      if (attr) {
        const re = new RegExp(`<([\\w-]+)\\b(?=[^>]*[\\s]${attr[1]}(?![\\w-]))`, 'g');
        for (const m of html.matchAll(re)) found.push(tidy(html, m.index, elementAt(html, m.index, m[1])));
      } else if (/^[\w-]+$/.test(sel)) {
        const re = new RegExp(`<${sel}(?![\\w-])`, 'g');
        for (const m of html.matchAll(re)) found.push(tidy(html, m.index, elementAt(html, m.index, sel)));
      }
    }
    const pick = best(found.filter(Boolean));
    if (pick) return pick;
  }
  // nothing in the demos: a bare tag is a valid example when no input is required
  const first = sels[0];
  const required = (info.inputs ?? []).some((i) => i.required);
  if (info.kind === 'component' && /^[\w-]+$/.test(first) && !required) return `<${first} />`;
  return null;
}

const files = walk(LIB, (p) => p.endsWith('.ts') && !p.endsWith('.spec.ts') && !/[\\/](node_modules|schematics)[\\/]/.test(p));
let added = 0;
let skipped = 0;
const noExample = [];
for (const file of files) {
  const peek = readFileSync(file, 'utf8');
  if (!/@(Component|Directive|Injectable|Pipe)\(/.test(peek) || /@example/.test(peek) && !/@(Component|Directive|Injectable|Pipe)\(/.test(peek)) continue;
  // re-read right before editing; the edit below is one string splice on this fresh copy
  let text = readFileSync(file, 'utf8');
  const crlf = text.includes('\r\n');
  const eol = crlf ? '\r\n' : '\n';
  let changed = false;
  const decl = /@(Component|Directive|Injectable|Pipe)\(/g;
  const spots = [];
  let m;
  while ((m = decl.exec(text))) {
    const cls = /^[\s\S]*?\bexport (?:abstract )?class (\w+)/.exec(text.slice(m.index))?.[1];
    if (cls) spots.push({ at: m.index, cls });
  }
  // work from the end of the file so earlier offsets stay valid
  for (const { at, cls } of spots.reverse()) {
    const info = API[cls];
    if (!info) continue;
    const before = text.slice(0, at);
    const trimmed = before.replace(/\s+$/, '');
    if (!trimmed.endsWith('*/')) {
      skipped++;
      continue; // no class doc yet: the description has to be written by hand
    }
    const open = trimmed.lastIndexOf('/**');
    const block = trimmed.slice(open);
    if (open === -1 || block.slice(3, -2).includes('*/') || /@example|```/.test(block)) continue;
    const ex = exampleFor(cls, info);
    if (!ex) {
      noExample.push(cls);
      continue;
    }
    if (process.argv.includes('--show')) console.log('--- ' + cls + '\n' + ex);
    const lang = info.kind === 'service' || /^\s*(?:import |const |let |private |protected |public |readonly |inject\()/.test(ex) ? 'ts' : 'html';
    const exLines = ex.split('\n').map((l) => ' * ' + l.replace(/\s+$/, '')).map((l) => l.replace(/\s+$/, ''));
    const tail = [' *', ' * @example', ' * ```' + lang, ...exLines, ' * ```'];
    let body = block.slice(0, -2).replace(/\s+$/, '');
    if (!body.includes('\n')) body = '/**' + eol + ' * ' + body.slice(3).trim();
    const next = body + eol + tail.join(eol) + eol + ' */';
    text = text.slice(0, open) + next + text.slice(open + block.length);
    changed = true;
    added++;
  }
  if (changed && !dry) writeFileSync(file, text);
}
console.log(`add-class-examples: ${added} examples ${dry ? 'would be ' : ''}added; ${skipped} classes without a class doc; no example found for ${noExample.length}`);
if (noExample.length) console.log('  no example: ' + noExample.join(', '));
