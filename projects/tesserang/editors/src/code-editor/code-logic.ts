/** Pure helpers behind `tng-code-editor`: line tokenizers for a few languages, editing commands and an undo history. No Angular, no DOM. */

/** Languages with a built-in tokenizer. */
export type TngCodeLanguage = 'plain' | 'json' | 'html' | 'css' | 'js' | 'ts' | 'sql' | 'markdown';

/** What a stretch of code is, which decides its colour. */
export type TngCodeTokenType =
  | 'plain'
  | 'comment'
  | 'string'
  | 'number'
  | 'keyword'
  | 'literal'
  | 'fn'
  | 'type'
  | 'tag'
  | 'attr'
  | 'component'
  | 'binding'
  | 'event'
  | 'ref'
  | 'prop'
  | 'key'
  | 'punct'
  | 'meta'
  | 'heading'
  | 'quote'
  | 'strong'
  | 'emph'
  | 'code'
  | 'link';

/** One coloured stretch of a line. */
export interface TngCodeToken {
  t: TngCodeTokenType;
  s: string;
}

/** Tokens of one line and the state that carries into the next line (an open block comment, template string or code fence). */
export interface TngCodeLine {
  tokens: TngCodeToken[];
  state: string;
}

/** Lines longer than this are not tokenized (they stay plain) so a minified file cannot stall the editor. */
export const TNG_CODE_MAX_TOKENIZED_LINE = 2000;

const ALIASES: Record<string, TngCodeLanguage> = {
  plain: 'plain',
  text: 'plain',
  txt: 'plain',
  json: 'json',
  jsonc: 'json',
  html: 'html',
  htm: 'html',
  xml: 'html',
  svg: 'html',
  css: 'css',
  scss: 'css',
  js: 'js',
  javascript: 'js',
  jsx: 'js',
  mjs: 'js',
  ts: 'ts',
  typescript: 'ts',
  tsx: 'ts',
  sql: 'sql',
  md: 'markdown',
  markdown: 'markdown',
};

/** Maps a language name or alias (`javascript`, `tsx`, `md` ...) to a supported language; unknown names give `plain`. */
export function tngCodeLanguage(name: string | null | undefined): TngCodeLanguage {
  return ALIASES[String(name ?? '').toLowerCase().trim()] ?? 'plain';
}

const words = (s: string) => new Set(s.split(' '));
const JS_KEYWORDS = words(
  'abstract as async await break case catch class const continue debugger declare default delete do else enum export extends finally for from function get if implements import in instanceof interface is keyof let namespace new of override private protected public readonly return satisfies set static super switch this throw try type typeof var void while with yield',
);
const JS_LITERALS = words('true false null undefined NaN Infinity');
const JS_TYPE_WORDS = words('string number boolean any unknown never object symbol bigint');
const SQL_KEYWORDS = words(
  'select from where and or not in is null like between join inner left right full outer cross on as group by order having limit offset union all distinct insert into values update set delete create table alter drop index view primary key foreign references default constraint unique check if exists case when then else end asc desc with begin commit rollback truncate add column database schema grant revoke returning over partition using natural top fetch next rows only',
);
const SQL_LITERALS = words('true false null');

type Rule = { re: RegExp; type: TngCodeTokenType | ((m: RegExpExecArray, line: string, end: number) => TngCodeTokenType) };

function push(out: TngCodeToken[], t: TngCodeTokenType, s: string): void {
  if (!s) return;
  const last = out[out.length - 1];
  if (last && last.t === t) last.s += s;
  else out.push({ t, s });
}

/** Runs ordered sticky rules over the line from `pos`; characters no rule accepts stay plain. */
function scan(line: string, pos: number, rules: Rule[], out: TngCodeToken[]): void {
  while (pos < line.length) {
    let hit = false;
    for (const r of rules) {
      r.re.lastIndex = pos;
      const m = r.re.exec(line);
      if (m && m[0].length > 0) {
        const end = pos + m[0].length;
        push(out, typeof r.type === 'function' ? r.type(m, line, end) : r.type, m[0]);
        pos = end;
        hit = true;
        break;
      }
    }
    if (!hit) {
      push(out, 'plain', line[pos]);
      pos++;
    }
  }
}

const sticky = (src: string, flags = '') => new RegExp(src, flags + 'y');
const followedBy = (line: string, end: number, re: RegExp) => re.test(line.slice(end, end + 80));

// ---- JavaScript and TypeScript

const JS_RULES: Rule[] = [
  { re: sticky('//.*'), type: 'comment' },
  { re: sticky('"(?:[^"\\\\]|\\\\.)*"?'), type: 'string' },
  { re: sticky("'(?:[^'\\\\]|\\\\.)*'?"), type: 'string' },
  { re: sticky('0[xX][\\da-fA-F_]+n?|0[bB][01_]+n?|\\d[\\d_]*(?:\\.\\d[\\d_]*)?(?:[eE][+-]?\\d+)?n?|\\.\\d+'), type: 'number' },
  {
    re: sticky('[A-Za-z_$][\\w$]*'),
    type: (m, line, end) => {
      const w = m[0];
      if (JS_KEYWORDS.has(w)) return 'keyword';
      if (JS_LITERALS.has(w)) return 'literal';
      if (JS_TYPE_WORDS.has(w)) return 'type';
      if (followedBy(line, end, /^\s*(?:<[^>]*>)?\(/)) return 'fn';
      if (/^[A-Z]/.test(w)) return 'type';
      if (line[end - w.length - 1] === '.') return 'prop';
      return 'plain';
    },
  },
  { re: sticky('@[A-Za-z_$][\\w$]*'), type: 'meta' },
  { re: sticky('[{}()\\[\\];,.:?<>=!+\\-*/%&|^~@]+'), type: 'punct' },
];

/** Reads a template string from `from` (the opening backtick or the line start) with the body starting at `bodyStart`. */
function scanTemplate(line: string, from: number, bodyStart: number, out: TngCodeToken[]): { pos: number; state: string } {
  let i = bodyStart;
  while (i < line.length) {
    if (line[i] === '\\') i += 2;
    else if (line[i] === '`') {
      push(out, 'string', line.slice(from, i + 1));
      return { pos: i + 1, state: '' };
    } else i++;
  }
  push(out, 'string', line.slice(from));
  return { pos: line.length, state: 'tpl' };
}

function tokenizeJs(line: string, state: string): TngCodeLine {
  const out: TngCodeToken[] = [];
  let pos = 0;
  let st = state;
  while (pos < line.length) {
    if (st === 'bc') {
      const e = line.indexOf('*/', pos);
      if (e < 0) {
        push(out, 'comment', line.slice(pos));
        return { tokens: out, state: 'bc' };
      }
      push(out, 'comment', line.slice(pos, e + 2));
      pos = e + 2;
      st = '';
      continue;
    }
    if (st === 'tpl') {
      const r = scanTemplate(line, pos, pos, out);
      pos = r.pos;
      st = r.state;
      continue;
    }
    if (line.startsWith('/*', pos)) {
      st = 'bc';
      const e = line.indexOf('*/', pos + 2);
      if (e < 0) {
        push(out, 'comment', line.slice(pos));
        return { tokens: out, state: 'bc' };
      }
      push(out, 'comment', line.slice(pos, e + 2));
      pos = e + 2;
      st = '';
      continue;
    }
    if (line[pos] === '`') {
      const r = scanTemplate(line, pos, pos + 1, out);
      pos = r.pos;
      st = r.state;
      continue;
    }
    // plain run until the next special start
    let next = line.length;
    for (const marker of ['/*', '`']) {
      const k = line.indexOf(marker, pos + 1);
      if (k >= 0 && k < next) next = k;
    }
    scan(line.slice(0, next), pos, JS_RULES, out);
    pos = next;
  }
  return { tokens: out, state: st };
}

// ---- JSON

const JSON_RULES: Rule[] = [
  { re: sticky('//.*'), type: 'comment' },
  { re: sticky('"(?:[^"\\\\]|\\\\.)*"?'), type: (_m, line, end) => (followedBy(line, end, /^\s*:/) ? 'key' : 'string') },
  { re: sticky('-?\\d+(?:\\.\\d+)?(?:[eE][+-]?\\d+)?'), type: 'number' },
  { re: sticky('true|false|null'), type: 'literal' },
  { re: sticky('[{}\\[\\],:]'), type: 'punct' },
];

// ---- CSS

function tokenizeCss(line: string, state: string): TngCodeLine {
  const out: TngCodeToken[] = [];
  let comment = state.startsWith('c');
  let depth = Number(state.replace('c', '')) || 0;
  let pos = 0;
  while (pos < line.length) {
    if (comment) {
      const e = line.indexOf('*/', pos);
      if (e < 0) {
        push(out, 'comment', line.slice(pos));
        pos = line.length;
      } else {
        push(out, 'comment', line.slice(pos, e + 2));
        pos = e + 2;
        comment = false;
      }
      continue;
    }
    const rest = line.slice(pos);
    let m: RegExpExecArray | null;
    if (rest.startsWith('/*')) {
      comment = true;
      push(out, 'comment', '/*');
      pos += 2;
    } else if ((m = /^"(?:[^"\\]|\\.)*"?|^'(?:[^'\\]|\\.)*'?/.exec(rest))) {
      push(out, 'string', m[0]);
      pos += m[0].length;
    } else if ((m = /^@[\w-]+/.exec(rest))) {
      push(out, 'meta', m[0]);
      pos += m[0].length;
    } else if ((m = /^#[\da-fA-F]{3,8}\b/.exec(rest)) && depth > 0) {
      push(out, 'number', m[0]);
      pos += m[0].length;
    } else if ((m = /^-?[A-Za-z_][\w-]*/.exec(rest))) {
      const end = pos + m[0].length;
      let type: TngCodeTokenType = 'plain';
      if (depth === 0) type = 'tag';
      else if (/^\s*:(?!:)/.test(line.slice(end, end + 40)) && !/^\s*:\s*$/.test(line.slice(end))) type = 'prop';
      else if (line[end] === '(') type = 'fn';
      push(out, type, m[0]);
      pos = end;
    } else if ((m = /^[.#][\w-]+/.exec(rest))) {
      push(out, depth === 0 ? 'tag' : 'plain', m[0]);
      pos += m[0].length;
    } else if ((m = /^-?(?:\d+\.?\d*|\.\d+)(?:%|[A-Za-z]+)?/.exec(rest))) {
      push(out, 'number', m[0]);
      pos += m[0].length;
    } else if (rest[0] === '{') {
      depth++;
      push(out, 'punct', '{');
      pos++;
    } else if (rest[0] === '}') {
      depth = Math.max(0, depth - 1);
      push(out, 'punct', '}');
      pos++;
    } else if (/^[;:,()>+~*=!]/.test(rest)) {
      push(out, 'punct', rest[0]);
      pos++;
    } else {
      push(out, 'plain', rest[0]);
      pos++;
    }
  }
  return { tokens: out, state: (comment ? 'c' : '') + depth };
}

// ---- HTML and XML

const NG_BLOCK = /^@(?:else if|if|else|for|switch|case|default|empty|placeholder|loading|error|defer|let)\b/;

/** Colours an expression (the inside of `{{ }}`, a binding value or a block header) with the JavaScript rules. */
function pushExpr(out: TngCodeToken[], expr: string): void {
  if (expr) scan(expr, 0, JS_RULES, out);
}

/** Kind of the value of the attribute that ends just before `pos`: `e` for a binding (an expression), `s` for a plain string. */
function attrValueKind(line: string, pos: number): 'e' | 's' {
  const m = /([^\s=/>"']+)\s*=\s*$/.exec(line.slice(Math.max(0, pos - 120), pos));
  return m && /^[[(*@]/.test(m[1]) ? 'e' : 's';
}

function tokenizeHtml(line: string, state: string): TngCodeLine {
  const out: TngCodeToken[] = [];
  let st = state;
  let pos = 0;
  while (pos < line.length) {
    const rest = line.slice(pos);
    let m: RegExpExecArray | null;
    if (st === 'cm') {
      const e = line.indexOf('-->', pos);
      if (e < 0) {
        push(out, 'comment', rest);
        pos = line.length;
      } else {
        push(out, 'comment', line.slice(pos, e + 3));
        pos = e + 3;
        st = '';
      }
    } else if (st === 'ix') {
      // inside {{ }} that started on an earlier line
      const e = line.indexOf('}}', pos);
      if (e < 0) {
        pushExpr(out, rest);
        pos = line.length;
      } else {
        pushExpr(out, line.slice(pos, e));
        push(out, 'meta', '}}');
        pos = e + 2;
        st = '';
      }
    } else if (st[0] === 'v') {
      // inside a quoted attribute value that started on an earlier line: v + quote + kind
      const q = st[1];
      const e = line.indexOf(q, pos);
      const inner = e < 0 ? rest : line.slice(pos, e);
      if (st[2] === 'e') pushExpr(out, inner);
      else push(out, 'string', inner);
      if (e < 0) pos = line.length;
      else {
        push(out, 'string', q);
        pos = e + 1;
        st = 'tag';
      }
    } else if (st === 'tag') {
      if ((m = /^\s+/.exec(rest))) {
        push(out, 'plain', m[0]);
      } else if ((m = /^\/?>/.exec(rest))) {
        push(out, 'tag', m[0]);
        st = '';
      } else if (rest[0] === '"' || rest[0] === "'") {
        const q = rest[0];
        const kind = attrValueKind(line, pos);
        const e = rest.indexOf(q, 1);
        push(out, 'string', q);
        const inner = e < 0 ? rest.slice(1) : rest.slice(1, e);
        if (kind === 'e') pushExpr(out, inner);
        else push(out, 'string', inner);
        if (e < 0) st = 'v' + q + kind;
        else push(out, 'string', q);
        m = [e < 0 ? rest : rest.slice(0, e + 1)] as unknown as RegExpExecArray;
      } else if (rest[0] === '=') {
        push(out, 'punct', '=');
        m = ['='] as unknown as RegExpExecArray;
      } else if ((m = /^[^\s=/>"']+/.exec(rest))) {
        const afterEq = /=\s*$/.test(line.slice(0, pos));
        const w = m[0];
        const type: TngCodeTokenType = afterEq ? 'string' : w.startsWith('[') ? 'binding' : w.startsWith('(') ? 'event' : w[0] === '#' ? 'ref' : w[0] === '*' ? 'keyword' : w[0] === '@' ? 'event' : 'attr';
        push(out, type, w);
      } else {
        push(out, 'plain', rest[0]);
        m = [rest[0]] as unknown as RegExpExecArray;
      }
      pos += m![0].length;
    } else if (rest.startsWith('<!--')) {
      st = 'cm';
      push(out, 'comment', '<!--');
      pos += 4;
    } else if ((m = /^<![A-Za-z][^>]*>?/.exec(rest))) {
      push(out, 'meta', m[0]);
      pos += m[0].length;
    } else if ((m = /^<\/?[A-Za-z][\w:.-]*/.exec(rest))) {
      push(out, m[0].includes('-') ? 'component' : 'tag', m[0]);
      pos += m[0].length;
      st = 'tag';
    } else if ((m = /^&[#\w]+;/.exec(rest))) {
      push(out, 'literal', m[0]);
      pos += m[0].length;
    } else if (rest.startsWith('{{')) {
      push(out, 'meta', '{{');
      pos += 2;
      const e = line.indexOf('}}', pos);
      if (e < 0) {
        pushExpr(out, line.slice(pos));
        pos = line.length;
        st = 'ix';
      } else {
        pushExpr(out, line.slice(pos, e));
        push(out, 'meta', '}}');
        pos = e + 2;
      }
    } else if ((m = NG_BLOCK.exec(rest))) {
      // control flow: @if (cond) {  @for (x of xs; track x.id) {  @let name = expr;
      push(out, 'keyword', m[0]);
      pos += m[0].length;
      const tail = line.slice(pos);
      let h: RegExpExecArray | null;
      if (m[0] === '@let' && (h = /^(\s+)([A-Za-z_$][\w$]*)(\s*=\s*)/.exec(tail))) {
        push(out, 'plain', h[1] + h[2]);
        push(out, 'punct', h[3]);
        pos += h[0].length;
        const semi = line.indexOf(';', pos);
        const end = semi < 0 ? line.length : semi;
        pushExpr(out, line.slice(pos, end));
        pos = end;
      } else if ((h = /^\s*\(/.exec(tail))) {
        push(out, 'plain', h[0].slice(0, -1));
        push(out, 'punct', '(');
        pos += h[0].length;
        let depth = 1;
        let i = pos;
        for (; i < line.length && depth > 0; i++) {
          if (line[i] === '(') depth++;
          else if (line[i] === ')') depth--;
        }
        const close = depth === 0 ? i - 1 : line.length;
        pushExpr(out, line.slice(pos, close));
        if (depth === 0) push(out, 'punct', ')');
        pos = depth === 0 ? close + 1 : line.length;
      }
      if ((h = /^\s*\{/.exec(line.slice(pos)))) {
        push(out, 'plain', h[0].slice(0, -1));
        push(out, 'punct', '{');
        pos += h[0].length;
      }
    } else if (rest[0] === '}' && /^\s*\}*$/.test(line.slice(0, pos))) {
      push(out, 'punct', '}');
      pos++;
    } else {
      // plain text up to the next thing that needs colouring
      let len = rest.length;
      for (let i = 1; i < rest.length; i++) {
        const c = rest[i];
        if (c === '<' || c === '&' || (c === '{' && rest[i + 1] === '{') || (c === '@' && NG_BLOCK.test(rest.slice(i)) && /\s/.test(rest[i - 1])) || (c === '}' && /^\s*\}*$/.test(line.slice(0, pos + i)))) {
          len = i;
          break;
        }
      }
      push(out, 'plain', rest.slice(0, len));
      pos += len;
    }
  }
  return { tokens: out, state: st };
}

// ---- SQL

function tokenizeSql(line: string, state: string): TngCodeLine {
  const out: TngCodeToken[] = [];
  let st = state;
  let pos = 0;
  const rules: Rule[] = [
    { re: sticky('--.*'), type: 'comment' },
    { re: sticky("'(?:[^']|'')*'?"), type: 'string' },
    { re: sticky('"[^"]*"?|`[^`]*`?'), type: 'plain' },
    { re: sticky('\\d+(?:\\.\\d+)?'), type: 'number' },
    {
      re: sticky('[A-Za-z_][\\w$]*'),
      type: (m, ln, end) => {
        const w = m[0].toLowerCase();
        if (SQL_LITERALS.has(w)) return 'literal';
        if (SQL_KEYWORDS.has(w)) return 'keyword';
        return followedBy(ln, end, /^\s*\(/) ? 'fn' : 'plain';
      },
    },
    { re: sticky('[(),;.*=<>!+\\-/%]+'), type: 'punct' },
  ];
  while (pos < line.length) {
    if (st === 'bc') {
      const e = line.indexOf('*/', pos);
      if (e < 0) {
        push(out, 'comment', line.slice(pos));
        return { tokens: out, state: 'bc' };
      }
      push(out, 'comment', line.slice(pos, e + 2));
      pos = e + 2;
      st = '';
      continue;
    }
    const k = line.indexOf('/*', pos);
    if (k === pos) {
      st = 'bc';
      push(out, 'comment', '/*');
      pos += 2;
      continue;
    }
    const upto = k < 0 ? line.length : k;
    scan(line.slice(0, upto), pos, rules, out);
    pos = upto;
  }
  return { tokens: out, state: st };
}

// ---- Markdown

const MD_INLINE: Rule[] = [
  { re: sticky('`[^`]+`'), type: 'code' },
  { re: sticky('\\*\\*[^*]+\\*\\*|__[^_]+__'), type: 'strong' },
  { re: sticky('\\*[^*\\s][^*]*\\*|_[^_\\s][^_]*_'), type: 'emph' },
  { re: sticky('!?\\[[^\\]]*\\]\\([^)]*\\)'), type: 'link' },
];

function tokenizeMarkdown(line: string, state: string): TngCodeLine {
  const out: TngCodeToken[] = [];
  const fence = /^\s*(```|~~~)/.test(line);
  if (state === 'fence') {
    push(out, 'code', line);
    return { tokens: out, state: fence ? '' : 'fence' };
  }
  if (fence) {
    push(out, 'code', line);
    return { tokens: out, state: 'fence' };
  }
  if (/^#{1,6}(\s|$)/.test(line)) {
    push(out, 'heading', line);
    return { tokens: out, state: '' };
  }
  if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
    push(out, 'punct', line);
    return { tokens: out, state: '' };
  }
  let pos = 0;
  const lead = /^(\s*)(>|[-*+]\s|\d+[.)]\s)/.exec(line);
  if (lead) {
    push(out, 'plain', lead[1]);
    push(out, 'punct', lead[2]);
    pos = lead[0].length;
    if (lead[2] === '>') {
      push(out, 'quote', line.slice(pos));
      return { tokens: out, state: '' };
    }
  }
  scan(line, pos, MD_INLINE, out);
  return { tokens: out, state: '' };
}

/**
 * Splits one line into coloured tokens. `state` is what the previous line returned (start with `''`), so block comments, template strings and code fences continue across lines.
 * Lines longer than {@link TNG_CODE_MAX_TOKENIZED_LINE} come back as a single plain token. Never throws.
 */
export function tngCodeTokenizeLine(line: string, language: TngCodeLanguage, state = ''): TngCodeLine {
  if (line === '' || language === 'plain') return { tokens: line === '' ? [] : [{ t: 'plain', s: line }], state };
  if (line.length > TNG_CODE_MAX_TOKENIZED_LINE) return { tokens: [{ t: 'plain', s: line }], state };
  try {
    switch (language) {
      case 'js':
      case 'ts':
        return tokenizeJs(line, state);
      case 'json': {
        const out: TngCodeToken[] = [];
        scan(line, 0, JSON_RULES, out);
        return { tokens: out, state: '' };
      }
      case 'css':
        return tokenizeCss(line, state);
      case 'html':
        return tokenizeHtml(line, state);
      case 'sql':
        return tokenizeSql(line, state);
      case 'markdown':
        return tokenizeMarkdown(line, state);
    }
  } catch {
    /* fall through to plain */
  }
  return { tokens: [{ t: 'plain', s: line }], state };
}

/** Tokenizes a whole text line by line. */
export function tngCodeTokenize(code: string, language: TngCodeLanguage): TngCodeToken[][] {
  const out: TngCodeToken[][] = [];
  let state = '';
  for (const line of code.split('\n')) {
    const r = tngCodeTokenizeLine(line, language, state);
    out.push(r.tokens);
    state = r.state;
  }
  return out;
}

// ---------------------------------------------------------------- editing commands

/** A text and the selection after a command ran. */
export interface TngCodeEdit {
  value: string;
  start: number;
  end: number;
}

const lineStartOf = (v: string, pos: number) => v.lastIndexOf('\n', pos - 1) + 1;

/** 1-based line number and 1-based column of a position. */
export function tngCodePosition(value: string, pos: number): { line: number; column: number } {
  const p = Math.max(0, Math.min(pos, value.length));
  let line = 1;
  for (let i = value.indexOf('\n'); i >= 0 && i < p; i = value.indexOf('\n', i + 1)) line++;
  return { line, column: p - lineStartOf(value, p) + 1 };
}

/** Tab and Shift+Tab: inserts or removes one indent unit at the caret, or on every selected line. */
export function tngCodeIndent(value: string, start: number, end: number, unit = '  ', outdent = false): TngCodeEdit {
  const s = Math.max(0, Math.min(start, end, value.length));
  const e = Math.max(0, Math.min(Math.max(start, end), value.length));
  const multi = value.slice(s, e).includes('\n');
  if (!outdent && s === e) {
    return { value: value.slice(0, s) + unit + value.slice(e), start: s + unit.length, end: s + unit.length };
  }
  if (!outdent && !multi && s !== e) {
    // a selection inside one line is replaced by the indent, like most editors do for Tab on a partial selection
    const first = lineStartOf(value, s);
    return { value: value.slice(0, first) + unit + value.slice(first), start: s + unit.length, end: e + unit.length };
  }
  const first = lineStartOf(value, s);
  let last = e;
  if (e > s && value[e - 1] === '\n') last = e - 1;
  const lineEnd = value.indexOf('\n', last);
  const blockEnd = lineEnd < 0 ? value.length : lineEnd;
  const lines = value.slice(first, blockEnd).split('\n');
  let firstDelta = 0;
  let total = 0;
  const changed = lines.map((ln, i) => {
    let next: string;
    if (!outdent) next = unit + ln;
    else if (ln.startsWith('\t')) next = ln.slice(1);
    else {
      const lead = /^ */.exec(ln)![0].length;
      next = ln.slice(Math.min(lead, unit.length));
    }
    const d = next.length - ln.length;
    if (i === 0) firstDelta = d;
    total += d;
    return next;
  });
  const body = changed.join('\n');
  return {
    value: value.slice(0, first) + body + value.slice(blockEnd),
    start: Math.max(first, s + firstDelta),
    end: Math.max(first, e + total),
  };
}

const PAIRS: Record<string, string> = { '(': ')', '[': ']', '{': '}', '"': '"', "'": "'", '`': '`' };
const CLOSERS = new Set([')', ']', '}', '"', "'", '`']);

/**
 * Auto-closing brackets and quotes for a typed character. Returns the edit to apply instead of the default, or `null` to let the character be typed normally.
 * Typing an opener inserts the pair (or wraps the selection); typing a closer that is already next skips over it; quotes next to a word character are left alone.
 */
export function tngCodeTypeChar(value: string, start: number, end: number, ch: string): TngCodeEdit | null {
  if (ch.length !== 1) return null;
  const s = Math.min(start, end);
  const e = Math.max(start, end);
  const next = value[e];
  const prev = value[s - 1];
  if (s === e && CLOSERS.has(ch) && next === ch) {
    return { value, start: s + 1, end: s + 1 };
  }
  const close = PAIRS[ch];
  if (!close) return null;
  if (s !== e) {
    return { value: value.slice(0, s) + ch + value.slice(s, e) + close + value.slice(e), start: s + 1, end: e + 1 };
  }
  const quote = ch === close;
  if (quote) {
    if ((prev && /[\w]/.test(prev)) || (next && /[\w]/.test(next))) return null;
  } else if (next && !/[\s)\]}.,;:]/.test(next)) {
    return null;
  }
  return { value: value.slice(0, s) + ch + close + value.slice(e), start: s + 1, end: s + 1 };
}

/** Backspace between an auto-closed pair (`(|)`) removes both characters. Returns `null` for the default behaviour. */
export function tngCodeBackspace(value: string, start: number, end: number): TngCodeEdit | null {
  if (start !== end || start === 0) return null;
  const a = value[start - 1];
  const b = value[start];
  if (b !== undefined && PAIRS[a] === b) return { value: value.slice(0, start - 1) + value.slice(start + 1), start: start - 1, end: start - 1 };
  return null;
}

/** Enter: keeps the indent of the current line, adds one unit after an opening bracket and opens a blank line between `{` and `}`. */
export function tngCodeEnter(value: string, start: number, end: number, unit = '  '): TngCodeEdit {
  const s = Math.min(start, end);
  const e = Math.max(start, end);
  const ls = lineStartOf(value, s);
  const indent = /^[ \t]*/.exec(value.slice(ls, s))![0];
  const before = value.slice(0, s).trimEnd().slice(-1);
  const after = value[e];
  const opener = '([{'.includes(before) && before !== '';
  if (opener && after !== undefined && PAIRS[before] === after) {
    const mid = '\n' + indent + unit;
    return { value: value.slice(0, s) + mid + '\n' + indent + value.slice(e), start: s + mid.length, end: s + mid.length };
  }
  const ins = '\n' + indent + (opener ? unit : '');
  return { value: value.slice(0, s) + ins + value.slice(e), start: s + ins.length, end: s + ins.length };
}

// ---------------------------------------------------------------- undo history

/** One point of the undo history. */
export interface TngCodeSnapshot {
  value: string;
  start: number;
  end: number;
}

/** An undo/redo history that merges quick typing into one step. */
export class TngCodeHistory {
  private entries: { snap: TngCodeSnapshot; kind: string; time: number }[];
  private cursor = 0;

  /** @param limit Most steps kept. */
  constructor(initial: TngCodeSnapshot, private readonly limit = 500, private readonly mergeMs = 700) {
    this.entries = [{ snap: initial, kind: 'init', time: 0 }];
  }

  /** True when there is a step to go back to. */
  get canUndo(): boolean {
    return this.cursor > 0;
  }

  /** True when a step was undone and can be redone. */
  get canRedo(): boolean {
    return this.cursor < this.entries.length - 1;
  }

  /** The current point. */
  get current(): TngCodeSnapshot {
    return this.entries[this.cursor].snap;
  }

  /** Records a new state. Consecutive `type` records within the merge window replace each other, so Ctrl+Z undoes a burst of typing at once. */
  record(snap: TngCodeSnapshot, kind: string, now: number): void {
    if (this.current.value === snap.value) {
      this.entries[this.cursor].snap = snap;
      return;
    }
    const top = this.entries[this.cursor];
    this.entries.length = this.cursor + 1;
    if (kind === 'type' && top.kind === 'type' && now - top.time < this.mergeMs && this.cursor > 0) {
      this.entries[this.cursor] = { snap, kind, time: now };
      return;
    }
    this.entries.push({ snap, kind, time: now });
    if (this.entries.length > this.limit) this.entries.shift();
    this.cursor = this.entries.length - 1;
  }

  /** Goes back one step and returns the state to show, or `null`. */
  undo(): TngCodeSnapshot | null {
    if (!this.canUndo) return null;
    this.cursor--;
    return this.current;
  }

  /** Goes forward one step and returns the state to show, or `null`. */
  redo(): TngCodeSnapshot | null {
    if (!this.canRedo) return null;
    this.cursor++;
    return this.current;
  }
}
