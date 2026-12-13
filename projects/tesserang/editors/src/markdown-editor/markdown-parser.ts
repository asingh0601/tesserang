/**
 * A small, safe Markdown parser. `tngParseMarkdown` returns an AST; `tngRenderMarkdown` builds DOM nodes from it
 * (never `innerHTML`). Raw HTML is not interpreted: it stays visible as text. Links and images pass a protocol allowlist.
 */

export type TngMdInline =
  | { type: 'text'; value: string }
  | { type: 'strong'; children: TngMdInline[] }
  | { type: 'em'; children: TngMdInline[] }
  | { type: 'del'; children: TngMdInline[] }
  | { type: 'code'; value: string }
  | { type: 'link'; href: string; title: string; children: TngMdInline[] }
  | { type: 'image'; src: string; alt: string; title: string }
  | { type: 'br' };

export interface TngMdListItem {
  /** true or false for a task item (`[x]` / `[ ]`), null for an ordinary item. */
  checked: boolean | null;
  children: TngMdBlock[];
}

export type TngMdAlign = 'left' | 'center' | 'right' | null;

export type TngMdBlock =
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; children: TngMdInline[] }
  | { type: 'paragraph'; children: TngMdInline[] }
  | { type: 'blockquote'; children: TngMdBlock[] }
  | { type: 'list'; ordered: boolean; start: number; items: TngMdListItem[] }
  | { type: 'code'; lang: string; value: string }
  | { type: 'hr' }
  | { type: 'table'; align: TngMdAlign[]; head: TngMdInline[][]; rows: TngMdInline[][][] };

const MAX_DEPTH = 24;
const LINK_SCHEMES = new Set(['http', 'https', 'mailto', 'tel']);
const IMAGE_SCHEMES = new Set(['https']);
// Control, invisible and bidi characters browsers ignore inside a URL scheme ("java\tscript:").
function hasHidden(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c <= 0x1f || (c >= 0x7f && c <= 0x9f) || c === 0xad || (c >= 0x200b && c <= 0x200f) || (c >= 0x2028 && c <= 0x202f) || c === 0x2060 || c === 0xfeff) return true;
  }
  return false;
}

/**
 * Returns the URL when it is safe to use as a link (`http`, `https`, `mailto`, `tel`, or relative) or as an image
 * (`https` or relative), otherwise null. Protocol-relative (`//host`) URLs and URLs with hidden characters are refused.
 */
export function tngSafeUrl(url: string, kind: 'link' | 'image' = 'link'): string | null {
  const u = url.trim();
  if (!u || hasHidden(u)) return null;
  const out = u.replace(/ /g, '%20');
  const scheme = /^([a-zA-Z][a-zA-Z0-9+.-]*):/.exec(out);
  if (scheme) return (kind === 'image' ? IMAGE_SCHEMES : LINK_SCHEMES).has(scheme[1].toLowerCase()) ? out : null;
  if (out.startsWith('//') || out.startsWith('\\') || out.startsWith('/\\')) return null;
  if (out.split(/[/?]/)[0].includes(':')) return null;
  return out;
}

// ---------------------------------------------------------------- blocks

const RE_FENCE_BT = /^ {0,3}(`{3,})([^`]*)$/;
const RE_FENCE_TL = /^ {0,3}(~{3,})(.*)$/;
const RE_HEADING = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const RE_HR = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;
const RE_LIST = /^( {0,3})([-*+]|\d{1,9}[.)])(?:([ \t]+)(.*)|$)/;
const RE_QUOTE = /^ {0,3}>/;
const RE_SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;
const RE_TABLE_DELIM = /^ {0,3}\|?[ \t]*:?-+:?[ \t]*(?:\|[ \t]*:?-+:?[ \t]*)*\|?[ \t]*$/;

const isBlank = (l: string): boolean => l.trim() === '';
const indentOf = (l: string): number => l.length - l.trimStart().length;

function fenceOf(line: string): { ch: string; len: number; lang: string } | null {
  const m = RE_FENCE_BT.exec(line) ?? RE_FENCE_TL.exec(line);
  if (!m) return null;
  return { ch: m[1][0], len: m[1].length, lang: m[2].trim().split(/\s+/)[0] ?? '' };
}

function startsBlock(l: string): boolean {
  if (fenceOf(l) || RE_HEADING.test(l) || RE_HR.test(l) || RE_QUOTE.test(l)) return true;
  const m = RE_LIST.exec(l);
  if (!m || !m[4] || !m[4].trim()) return false;
  return /^[-*+]$/.test(m[2]) || m[2].slice(0, -1) === '1';
}

function splitRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|') && !s.endsWith('\\|')) s = s.slice(0, -1);
  const cells: string[] = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') {
      cur += '|';
      i++;
    } else if (s[i] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else cur += s[i];
  }
  cells.push(cur.trim());
  return cells;
}

function parseBlocks(lines: string[], depth: number): TngMdBlock[] {
  const out: TngMdBlock[] = [];
  const n = lines.length;
  let i = 0;
  while (i < n) {
    const line = lines[i];
    if (isBlank(line)) {
      i++;
      continue;
    }
    if (depth >= MAX_DEPTH) {
      // Too deep: keep the rest as text so crafted input cannot exhaust the stack.
      out.push({ type: 'paragraph', children: [{ type: 'text', value: lines.slice(i).join('\n').trim() }] });
      break;
    }

    const fence = fenceOf(line);
    if (fence) {
      const strip = indentOf(line);
      const body: string[] = [];
      i++;
      while (i < n) {
        const t = lines[i].trim();
        if (indentOf(lines[i]) < 4 && t.length >= fence.len && [...t].every((c) => c === fence.ch)) {
          i++;
          break;
        }
        body.push(lines[i].replace(new RegExp(`^ {0,${strip}}`), ''));
        i++;
      }
      out.push({ type: 'code', lang: fence.lang, value: body.join('\n') });
      continue;
    }

    if (/^ {4}/.test(line)) {
      const body: string[] = [];
      while (i < n && (isBlank(lines[i]) || /^ {4}/.test(lines[i]))) {
        body.push(lines[i].slice(4));
        i++;
      }
      while (body.length && isBlank(body[body.length - 1])) body.pop();
      out.push({ type: 'code', lang: '', value: body.join('\n') });
      continue;
    }

    const h = RE_HEADING.exec(line);
    if (h) {
      out.push({ type: 'heading', level: h[1].length as 1 | 2 | 3 | 4 | 5 | 6, children: parseInline(h[2] ?? '') });
      i++;
      continue;
    }

    if (RE_HR.test(line)) {
      out.push({ type: 'hr' });
      i++;
      continue;
    }

    if (RE_QUOTE.test(line)) {
      const q: string[] = [];
      while (i < n) {
        const l = lines[i];
        if (RE_QUOTE.test(l)) {
          q.push(l.replace(/^ {0,3}> ?/, ''));
          i++;
        } else if (!isBlank(l) && q.length && !isBlank(q[q.length - 1]) && !startsBlock(l)) {
          q.push(l);
          i++;
        } else break;
      }
      out.push({ type: 'blockquote', children: parseBlocks(q, depth + 1) });
      continue;
    }

    if (RE_LIST.test(line)) {
      const [node, next] = parseList(lines, i, depth);
      out.push(node);
      i = next;
      continue;
    }

    if (line.includes('|') && i + 1 < n && RE_TABLE_DELIM.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      const head = splitRow(line);
      const delim = splitRow(lines[i + 1]);
      if (head.length === delim.length) {
        const align = delim.map<TngMdAlign>((d) =>
          d.startsWith(':') && d.endsWith(':') ? 'center' : d.endsWith(':') ? 'right' : d.startsWith(':') ? 'left' : null,
        );
        i += 2;
        const rows: TngMdInline[][][] = [];
        while (i < n && !isBlank(lines[i]) && !startsBlock(lines[i])) {
          const cells = splitRow(lines[i]);
          rows.push(head.map((_, c) => parseInline(cells[c] ?? '')));
          i++;
        }
        out.push({ type: 'table', align, head: head.map((c) => parseInline(c)), rows });
        continue;
      }
    }

    // Paragraph (or a setext heading when an underline follows).
    const para = [line.trimStart()];
    i++;
    let heading: 1 | 2 | null = null;
    while (i < n) {
      const l = lines[i];
      if (isBlank(l)) break;
      const s = RE_SETEXT.exec(l);
      if (s) {
        heading = s[1][0] === '=' ? 1 : 2;
        i++;
        break;
      }
      if (startsBlock(l)) break;
      para.push(l.trimStart());
      i++;
    }
    const text = para.join('\n').replace(/[ \t]+$/, '');
    out.push(heading ? { type: 'heading', level: heading, children: parseInline(text) } : { type: 'paragraph', children: parseInline(text) });
  }
  return out;
}

function parseList(lines: string[], start: number, depth: number): [TngMdBlock, number] {
  const n = lines.length;
  const first = RE_LIST.exec(lines[start]) as RegExpExecArray;
  const ordered = /\d/.test(first[2]);
  const delim = ordered ? first[2].slice(-1) : first[2];
  const items: TngMdListItem[] = [];
  let i = start;
  while (i < n) {
    const m = RE_LIST.exec(lines[i]);
    if (!m) break;
    const mOrdered = /\d/.test(m[2]);
    if (mOrdered !== ordered || (mOrdered ? m[2].slice(-1) : m[2]) !== delim) break;
    let spaces = m[3]?.length ?? 1;
    let rest = m[4] ?? '';
    if (spaces > 4) {
      rest = ' '.repeat(spaces - 1) + rest;
      spaces = 1;
    }
    const contentIndent = m[1].length + m[2].length + spaces;
    const body = [rest];
    i++;
    while (i < n) {
      const l = lines[i];
      if (isBlank(l)) {
        let j = i;
        while (j < n && isBlank(lines[j])) j++;
        if (j < n && indentOf(lines[j]) >= contentIndent && body.some((b) => !isBlank(b))) {
          for (; i < j; i++) body.push('');
          continue;
        }
        break;
      }
      if (indentOf(l) >= contentIndent) {
        body.push(l.slice(contentIndent));
        i++;
      } else if (RE_LIST.test(l) || startsBlock(l) || isBlank(body[body.length - 1])) {
        break;
      } else {
        body.push(l.trimStart());
        i++;
      }
    }
    let checked: boolean | null = null;
    const task = /^\[([ xX])\](?:[ \t]+|$)/.exec(body[0]);
    if (task) {
      checked = task[1] !== ' ';
      body[0] = body[0].slice(task[0].length);
    }
    items.push({ checked, children: parseBlocks(body, depth + 1) });
    let j = i;
    while (j < n && isBlank(lines[j])) j++;
    if (j < n && RE_LIST.test(lines[j])) i = j;
    else break;
  }
  return [{ type: 'list', ordered, start: ordered ? parseInt(first[2], 10) : 1, items }, i];
}

// ---------------------------------------------------------------- inlines

interface Delim {
  k: 'd';
  ch: string;
  count: number;
  orig: number;
  canOpen: boolean;
  canClose: boolean;
}
interface Node_ {
  k: 'n';
  node: TngMdInline;
}
type Tok = Delim | Node_;

const RE_AUTO = /<([a-zA-Z][a-zA-Z0-9+.-]{1,31}:[^\s<>]*)>/y;
const RE_EMAIL = /<([^\s<>@]+@[^\s<>@]+\.[^\s<>@]+)>/y;
const RE_BARE = /https?:\/\/[^\s<]+/iy;
const RE_PUNCT = /[\p{P}\p{S}]/u;
const RE_SPACE = /\s/u;

function pushText(list: TngMdInline[], value: string): void {
  const last = list[list.length - 1];
  if (last && last.type === 'text') last.value += value;
  else if (value) list.push({ type: 'text', value });
}

function toNodes(toks: Tok[]): TngMdInline[] {
  const out: TngMdInline[] = [];
  for (const t of toks) {
    if (t.k === 'n') {
      if (t.node.type === 'text') pushText(out, t.node.value);
      else out.push(t.node);
    } else pushText(out, t.ch.repeat(t.count));
  }
  return out;
}

function processEmphasis(toks: Tok[]): void {
  let ci = 0;
  while (ci < toks.length) {
    const c = toks[ci];
    if (c.k !== 'd' || !c.canClose || c.count === 0) {
      ci++;
      continue;
    }
    let found = -1;
    for (let oi = ci - 1; oi >= 0; oi--) {
      const o = toks[oi];
      if (o.k !== 'd' || o.ch !== c.ch || !o.canOpen || o.count === 0) continue;
      if ((o.canClose || c.canOpen) && (o.orig + c.orig) % 3 === 0 && !(o.orig % 3 === 0 && c.orig % 3 === 0)) continue;
      if (c.ch === '~' && (o.count < 2 || c.count < 2)) continue;
      found = oi;
      break;
    }
    if (found < 0) {
      ci++;
      continue;
    }
    const o = toks[found] as Delim;
    const use = c.ch === '~' ? 2 : o.count >= 2 && c.count >= 2 ? 2 : 1;
    const children = toNodes(toks.slice(found + 1, ci));
    const node: TngMdInline = c.ch === '~' ? { type: 'del', children } : use === 2 ? { type: 'strong', children } : { type: 'em', children };
    o.count -= use;
    c.count -= use;
    toks.splice(found + 1, ci - found - 1, { k: 'n', node });
    ci = found + 2;
    if (o.count === 0) {
      toks.splice(found, 1);
      ci--;
    }
    if (c.count === 0) toks.splice(ci, 1);
  }
}

function plain(nodes: TngMdInline[]): string {
  let s = '';
  for (const n of nodes) {
    if (n.type === 'text' || n.type === 'code') s += n.value;
    else if (n.type === 'image') s += n.alt;
    else if (n.type === 'br') s += ' ';
    else s += plain(n.children);
  }
  return s;
}

/** Finds the `]` that closes the `[` at `open`, skipping escapes, nested brackets and code spans; -1 if none. */
function closeBracket(src: string, open: number): number {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '\\') i++;
    else if (c === '`') {
      let k = i;
      while (src[k] === '`') k++;
      const ticks = src.slice(i, k);
      const end = src.indexOf(ticks, k);
      if (end >= 0) i = end + ticks.length - 1;
      else i = k - 1;
    } else if (c === '[') depth++;
    else if (c === ']' && --depth === 0) return i;
  }
  return -1;
}

/** Parses `(url "title")` starting at the `(` at `open`; returns the pieces and the index after `)`. */
function linkTail(src: string, open: number): { url: string; title: string; end: number } | null {
  let i = open + 1;
  while (i < src.length && /[ \t\n]/.test(src[i])) i++;
  let url = '';
  if (src[i] === '<') {
    const e = src.indexOf('>', i);
    if (e < 0 || src.slice(i, e).includes('\n')) return null;
    url = src.slice(i + 1, e);
    i = e + 1;
  } else {
    let parens = 0;
    const s = i;
    while (i < src.length) {
      const c = src[i];
      if (c === '\\' && i + 1 < src.length) {
        i += 2;
        continue;
      }
      if (/\s/.test(c)) break;
      if (c === '(') parens++;
      else if (c === ')') {
        if (parens === 0) break;
        parens--;
      }
      i++;
    }
    url = src.slice(s, i);
  }
  url = url.replace(/\\([!-/:-@[-`{-~])/g, '$1');
  while (i < src.length && /[ \t\n]/.test(src[i])) i++;
  let title = '';
  const q = src[i];
  if (q === '"' || q === "'" || q === '(') {
    const closeCh = q === '(' ? ')' : q;
    let j = i + 1;
    let t = '';
    while (j < src.length && src[j] !== closeCh) {
      if (src[j] === '\\' && j + 1 < src.length) j++;
      t += src[j];
      j++;
    }
    if (j >= src.length) return null;
    title = t;
    i = j + 1;
    while (i < src.length && /[ \t\n]/.test(src[i])) i++;
  }
  if (src[i] !== ')') return null;
  return { url, title, end: i + 1 };
}

function parseInline(src: string, depth = 0, inLink = false): TngMdInline[] {
  if (depth > 12) return src ? [{ type: 'text', value: src }] : [];
  const toks: Tok[] = [];
  let buf = '';
  let i = 0;
  const n = src.length;
  const flush = (): void => {
    if (buf) {
      toks.push({ k: 'n', node: { type: 'text', value: buf } });
      buf = '';
    }
  };
  const push = (node: TngMdInline): void => {
    flush();
    toks.push({ k: 'n', node });
  };

  while (i < n) {
    const c = src[i];
    if (c === '\\') {
      const nx = src[i + 1];
      if (nx === '\n') {
        push({ type: 'br' });
        i += 2;
        while (src[i] === ' ') i++;
        continue;
      }
      if (nx !== undefined && /[!-/:-@[-`{-~]/.test(nx)) {
        buf += nx;
        i += 2;
        continue;
      }
      buf += c;
      i++;
      continue;
    }
    if (c === '`') {
      let k = i;
      while (src[k] === '`') k++;
      const ticks = k - i;
      let j = k;
      let end = -1;
      while (j < n) {
        const p = src.indexOf('`', j);
        if (p < 0) break;
        let q = p;
        while (src[q] === '`') q++;
        if (q - p === ticks) {
          end = p;
          break;
        }
        j = q;
      }
      if (end >= 0) {
        let code = src.slice(k, end).replace(/\n/g, ' ');
        if (code.length > 2 && code.startsWith(' ') && code.endsWith(' ') && code.trim()) code = code.slice(1, -1);
        push({ type: 'code', value: code });
        i = end + ticks;
      } else {
        buf += '`'.repeat(ticks);
        i = k;
      }
      continue;
    }
    if (c === '\n') {
      if (/ {2,}$/.test(buf)) {
        buf = buf.replace(/ +$/, '');
        push({ type: 'br' });
      } else buf = buf.replace(/ +$/, '') + '\n';
      i++;
      while (src[i] === ' ') i++;
      continue;
    }
    const isImage = c === '!' && src[i + 1] === '[';
    if (isImage || (c === '[' && !inLink)) {
      const open = isImage ? i + 1 : i;
      const close = closeBracket(src, open);
      if (close > 0 && src[close + 1] === '(') {
        const tail = linkTail(src, close + 1);
        if (tail) {
          const inner = src.slice(open + 1, close);
          if (isImage) {
            const alt = plain(parseInline(inner, depth + 1, true));
            const safe = tngSafeUrl(tail.url, 'image');
            if (safe) push({ type: 'image', src: safe, alt, title: tail.title });
            else push({ type: 'text', value: alt });
          } else {
            const children = parseInline(inner, depth + 1, true);
            const safe = tngSafeUrl(tail.url, 'link');
            if (safe) push({ type: 'link', href: safe, title: tail.title, children });
            else for (const ch of children) push(ch);
          }
          i = tail.end;
          continue;
        }
      }
      buf += c;
      i++;
      continue;
    }
    if (c === '<') {
      RE_AUTO.lastIndex = i;
      const a = RE_AUTO.exec(src);
      if (a && !inLink) {
        const safe = tngSafeUrl(a[1], 'link');
        if (safe) {
          push({ type: 'link', href: safe, title: '', children: [{ type: 'text', value: a[1] }] });
          i += a[0].length;
          continue;
        }
      }
      RE_EMAIL.lastIndex = i;
      const e = RE_EMAIL.exec(src);
      if (e && !inLink) {
        push({ type: 'link', href: 'mailto:' + e[1], title: '', children: [{ type: 'text', value: e[1] }] });
        i += e[0].length;
        continue;
      }
      buf += c;
      i++;
      continue;
    }
    if ((c === 'h' || c === 'H') && !inLink && !/[\p{L}\p{N}]/u.test(src[i - 1] ?? ' ')) {
      RE_BARE.lastIndex = i;
      const b = RE_BARE.exec(src);
      if (b) {
        let url = b[0];
        while (/[.,:;!?*_~'"]$/.test(url) || (url.endsWith(')') && (url.match(/\(/g)?.length ?? 0) < (url.match(/\)/g)?.length ?? 0))) {
          url = url.slice(0, -1);
        }
        const safe = tngSafeUrl(url, 'link');
        if (safe && url.length > 8) {
          push({ type: 'link', href: safe, title: '', children: [{ type: 'text', value: url }] });
          i += url.length;
          continue;
        }
      }
    }
    if (c === '*' || c === '_' || c === '~') {
      let k = i;
      while (src[k] === c) k++;
      const count = k - i;
      const before = src[i - 1] ?? ' ';
      const after = src[k] ?? ' ';
      const afterSpace = RE_SPACE.test(after);
      const beforeSpace = RE_SPACE.test(before);
      const afterPunct = RE_PUNCT.test(after);
      const beforePunct = RE_PUNCT.test(before);
      const left = !afterSpace && (!afterPunct || beforeSpace || beforePunct);
      const right = !beforeSpace && (!beforePunct || afterSpace || afterPunct);
      const canOpen = c === '_' ? left && (!right || beforePunct) : left;
      const canClose = c === '_' ? right && (!left || afterPunct) : right;
      flush();
      toks.push({ k: 'd', ch: c, count, orig: count, canOpen, canClose });
      i = k;
      continue;
    }
    buf += c;
    i++;
  }
  flush();
  processEmphasis(toks);
  return toNodes(toks);
}

/** Parses Markdown source into an AST (see `TngMdBlock`). Never throws; raw HTML is kept as text. */
export function tngParseMarkdown(src: string): TngMdBlock[] {
  const text = src.replace(/\r\n?/g, '\n').replace(/\u0000/g, '�');
  const lines = text.split('\n').map((l) => l.replace(/^\t+/, (t) => '    '.repeat(t.length)));
  return parseBlocks(lines, 0);
}

// ---------------------------------------------------------------- rendering

function el<K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, cls?: string): HTMLElementTagNameMap[K] {
  const e = doc.createElement(tag);
  if (cls) e.className = cls;
  return e;
}

function renderInlines(doc: Document, nodes: readonly TngMdInline[], parent: Node): void {
  for (const n of nodes) {
    switch (n.type) {
      case 'text':
        parent.appendChild(doc.createTextNode(n.value));
        break;
      case 'strong':
      case 'em':
      case 'del': {
        const e = doc.createElement(n.type === 'del' ? 'del' : n.type);
        renderInlines(doc, n.children, e);
        parent.appendChild(e);
        break;
      }
      case 'code': {
        const e = el(doc, 'code', 'tng-md__code');
        e.textContent = n.value;
        parent.appendChild(e);
        break;
      }
      case 'br':
        parent.appendChild(doc.createElement('br'));
        break;
      case 'link': {
        const href = tngSafeUrl(n.href, 'link');
        if (!href) {
          renderInlines(doc, n.children, parent);
          break;
        }
        const a = doc.createElement('a');
        a.setAttribute('href', href);
        a.setAttribute('rel', 'noopener noreferrer');
        if (/^https?:/i.test(href)) a.setAttribute('target', '_blank');
        if (n.title) a.setAttribute('title', n.title);
        renderInlines(doc, n.children, a);
        parent.appendChild(a);
        break;
      }
      case 'image': {
        const src = tngSafeUrl(n.src, 'image');
        if (!src) {
          parent.appendChild(doc.createTextNode(n.alt));
          break;
        }
        const img = doc.createElement('img');
        img.setAttribute('src', src);
        img.setAttribute('alt', n.alt);
        img.setAttribute('loading', 'lazy');
        img.setAttribute('referrerpolicy', 'no-referrer');
        if (n.title) img.setAttribute('title', n.title);
        parent.appendChild(img);
        break;
      }
    }
  }
}

function renderBlocks(doc: Document, nodes: readonly TngMdBlock[], parent: Node): void {
  for (const b of nodes) {
    switch (b.type) {
      case 'heading': {
        const e = doc.createElement(`h${b.level}` as 'h1');
        renderInlines(doc, b.children, e);
        parent.appendChild(e);
        break;
      }
      case 'paragraph': {
        const e = doc.createElement('p');
        renderInlines(doc, b.children, e);
        parent.appendChild(e);
        break;
      }
      case 'blockquote': {
        const e = doc.createElement('blockquote');
        renderBlocks(doc, b.children, e);
        parent.appendChild(e);
        break;
      }
      case 'list': {
        const e = doc.createElement(b.ordered ? 'ol' : 'ul');
        if (b.ordered && b.start !== 1) e.setAttribute('start', String(b.start));
        for (const it of b.items) {
          const li = el(doc, 'li', it.checked === null ? '' : 'tng-md__task');
          if (it.checked !== null) {
            const box = doc.createElement('input');
            box.type = 'checkbox';
            box.disabled = true;
            box.checked = it.checked;
            if (it.checked) box.setAttribute('checked', '');
            box.setAttribute('aria-label', it.checked ? 'done' : 'not done');
            li.appendChild(box);
          }
          renderBlocks(doc, it.children, li);
          e.appendChild(li);
        }
        parent.appendChild(e);
        break;
      }
      case 'code': {
        const pre = doc.createElement('pre');
        const code = doc.createElement('code');
        if (/^[\w+#.-]{1,30}$/.test(b.lang)) code.className = `language-${b.lang}`;
        code.textContent = b.value;
        pre.appendChild(code);
        parent.appendChild(pre);
        break;
      }
      case 'hr':
        parent.appendChild(doc.createElement('hr'));
        break;
      case 'table': {
        const wrap = el(doc, 'div', 'tng-md__table');
        const t = doc.createElement('table');
        const thead = doc.createElement('thead');
        const hr = doc.createElement('tr');
        b.head.forEach((cell, c) => {
          const th = doc.createElement('th');
          th.setAttribute('scope', 'col');
          if (b.align[c]) th.className = `tng-md__a-${b.align[c]}`;
          renderInlines(doc, cell, th);
          hr.appendChild(th);
        });
        thead.appendChild(hr);
        t.appendChild(thead);
        const tbody = doc.createElement('tbody');
        for (const row of b.rows) {
          const tr = doc.createElement('tr');
          row.forEach((cell, c) => {
            const td = doc.createElement('td');
            if (b.align[c]) td.className = `tng-md__a-${b.align[c]}`;
            renderInlines(doc, cell, td);
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        }
        t.appendChild(tbody);
        wrap.appendChild(t);
        parent.appendChild(wrap);
        break;
      }
    }
  }
}

/** Replaces the children of `target` with DOM built from the AST. Uses `createElement` and `textContent` only. */
export function tngRenderMarkdown(doc: Document, nodes: readonly TngMdBlock[], target: Element): void {
  target.textContent = '';
  renderBlocks(doc, nodes, target);
}
