import { TngCodeLanguage } from './code-logic';

/** Indent used by the formatters: a number of spaces, or `'tab'`. */
export type TngFormatIndent = 2 | 4 | 'tab';

/** Options of {@link tngFormatJson}. */
export interface TngJsonFormatOptions {
  /** Spaces per level, or `'tab'`. Default 2. Ignored when `minify` is set. */
  indent?: TngFormatIndent;
  /** Write the value on one line with no spaces. */
  minify?: boolean;
  /** Sort the keys of every object alphabetically (arrays keep their order). */
  sortKeys?: boolean;
}

const unit = (indent: TngFormatIndent | undefined): string => (indent === 'tab' ? '\t' : ' '.repeat(indent ?? 2));

function sortDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortDeep);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(value as object).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) out[k] = sortDeep((value as Record<string, unknown>)[k]);
    return out;
  }
  return value;
}

/**
 * Formats JSON text: pretty-prints with the chosen indent, minifies, and can sort object keys. Returns `null` when the text is
 * not valid JSON. Numbers go through `JSON.parse`, so integers beyond 2^53 lose precision (as they do in any JavaScript reader).
 */
export function tngFormatJson(text: string, options: TngJsonFormatOptions = {}): string | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (options.sortKeys) value = sortDeep(value);
  return options.minify ? JSON.stringify(value) : JSON.stringify(value, null, unit(options.indent));
}

/** Languages {@link tngFormatCode} can re-indent. */
export const TNG_FORMATTABLE_LANGUAGES: readonly TngCodeLanguage[] = ['json', 'js', 'ts', 'css', 'html'];

/** True when {@link tngFormatCode} handles the language. */
export function tngCanFormat(language: TngCodeLanguage): boolean {
  return TNG_FORMATTABLE_LANGUAGES.includes(language);
}

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

/** Net depth change of one line of HTML and whether it starts by closing a tag. */
function htmlLine(line: string): { delta: number; lead: number } {
  let delta = 0;
  let lead = /^\s*<\/[A-Za-z]/.test(line) ? 1 : 0;
  const re = /<!--[\s\S]*?-->|<(\/?)([A-Za-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
  for (let m = re.exec(line); m; m = re.exec(line)) {
    if (m[0].startsWith('<!--')) continue;
    const name = m[2].toLowerCase();
    if (m[1]) delta -= 1;
    else if (!m[4] && !VOID.has(name)) delta += 1;
  }
  if (lead && delta > 0) lead = 0;
  return { delta, lead };
}

/**
 * Re-indents code by its brackets (JSON, JavaScript, TypeScript, CSS) or tags (HTML). Only the leading white space of each line
 * changes: lines are never joined, split or reordered, text inside strings, template literals and block comments is left
 * alone, and trailing white space is removed. Other languages come back unchanged. This is an indenter, not a pretty-printer:
 * use {@link tngFormatJson} to rewrite JSON completely.
 */
export function tngFormatCode(text: string, language: TngCodeLanguage, indent: TngFormatIndent = 2): string {
  if (!tngCanFormat(language)) return text;
  const u = unit(indent);
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  const out: string[] = [];
  let depth = 0;
  let quote = ''; // open ` string carried across lines
  let block = false; // open /* comment carried across lines
  for (const raw of lines) {
    const line = raw.replace(/[ \t]+$/, '');
    if (quote || block) {
      out.push(line);
    } else if (language === 'html') {
      const body = line.trim();
      if (!body) {
        out.push('');
        continue;
      }
      const { delta, lead } = htmlLine(body);
      depth = Math.max(0, depth - lead);
      out.push(u.repeat(depth) + body);
      depth = Math.max(0, depth + delta + lead);
      continue;
    } else {
      const body = line.trim();
      if (!body) {
        out.push('');
        continue;
      }
      out.push(u.repeat(Math.max(0, depth - (/^[}\])]/.test(body) ? 1 : 0))) + body);
    }
    if (language === 'html') continue;
    // update the depth from this line, skipping strings and comments
    let opens = 0;
    let closes = 0;
    const s = line;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (block) {
        if (ch === '*' && s[i + 1] === '/') {
          block = false;
          i++;
        }
        continue;
      }
      if (quote) {
        if (ch === '\\') i++;
        else if (ch === quote) quote = '';
        continue;
      }
      if (ch === '/' && s[i + 1] === '*') {
        block = true;
        i++;
      } else if (ch === '/' && s[i + 1] === '/' && language !== 'css' && language !== 'json') break;
      else if (ch === '"' || ch === "'") {
        // a quoted string ends on its own line
        const end = (() => {
          for (let j = i + 1; j < s.length; j++) {
            if (s[j] === '\\') j++;
            else if (s[j] === ch) return j;
          }
          return -1;
        })();
        if (end < 0) break;
        i = end;
      } else if (ch === '`' && (language === 'js' || language === 'ts')) quote = '`';
      else if (ch === '{' || ch === '[' || ch === '(') opens++;
      else if (ch === '}' || ch === ']' || ch === ')') closes++;
    }
    depth = Math.max(0, depth + opens - closes);
  }
  return out.join('\n');
}
