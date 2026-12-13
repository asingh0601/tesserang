/** Pure helpers behind the autocomplete of `tng-code-editor`: word at the caret, matching, ranking and applying a suggestion. No Angular, no DOM. */

/** What a suggestion is; decides the letter and colour of its icon. */
export type TngCompletionKind = 'keyword' | 'class' | 'function' | 'property' | 'variable' | 'snippet' | 'tag' | 'attribute';

/** One suggestion in the autocomplete list. */
export interface TngCompletionItem {
  /** Text shown in the list and matched against what was typed. */
  label: string;
  /** Text put in the editor when accepted (defaults to the label). `$0` marks where the caret ends up; line breaks keep the current indent. */
  insert?: string;
  /** Icon of the suggestion. */
  kind?: TngCompletionKind;
  /** Short text shown after the label, such as a type or a one-line description. */
  detail?: string;
  /** Longer description shown in the strip under the list while the suggestion is active. */
  documentation?: string;
}

/** What a `completionProvider` is told about the caret. */
export interface TngCompletionContext {
  /** The whole text (not copied). */
  text: string;
  /** Caret offset in `text`. */
  caret: number;
  /** The caret's line (at most a window of 4,000 characters either side of the caret). */
  line: string;
  /** The word being typed, which an accepted suggestion replaces. */
  word: string;
  /** The line up to the caret (at most 4,000 characters). */
  before: string;
}

/** Returns suggestions for the caret, or null for none. */
export type TngCompletionProvider = (ctx: TngCompletionContext) => TngCompletionItem[] | null;

/** Emitted when a suggestion is accepted. */
export interface TngCompletionAccepted {
  /** The accepted suggestion. */
  item: TngCompletionItem;
  /** Offset where the replaced word started. */
  from: number;
}

/** Characters (besides identifier characters) that open the list when typed. */
export const TNG_COMPLETION_TRIGGERS = '.<[(*#@|:';

const WINDOW = 4000;
const WORD_PLAIN = /[\w$]*$/;
const CLOSERS = ')]}>"\'`';

/** Context for the caret: the line, the text before the caret and the word to replace. Costs O(length of the line), not of the text. */
export function tngCompletionContext(text: string, caret: number, language = 'plain'): TngCompletionContext {
  const c = Math.max(0, Math.min(Number.isFinite(caret) ? Math.floor(caret) : 0, text.length));
  const ls = text.lastIndexOf('\n', c - 1) + 1;
  let le = text.indexOf('\n', c);
  if (le < 0) le = text.length;
  const from = Math.max(ls, c - WINDOW);
  const to = Math.min(le, c + WINDOW);
  const before = text.slice(from, c);
  const line = text.slice(from, to);
  return { text, caret: c, line, before, word: tngCompletionWord(before, language) };
}

/** The word that ends at the end of `before`. In HTML a leading `[`, `[(`, `(`, `*`, `#` or `@` (after a space) belongs to the word, and `-` and `:` are word characters. */
export function tngCompletionWord(before: string, language = 'plain'): string {
  if (language !== 'html') {
    const m = WORD_PLAIN.exec(before);
    return m ? m[0] : '';
  }
  let i = before.length;
  while (i > 0 && /[\w$:-]/.test(before[i - 1])) i--;
  const boundary = (k: number) => k < 0 || /\s/.test(before[k]);
  // [x], (x), #x and *x are attribute prefixes only inside an open tag (or on a line of their own), never in {{ (a + b) }} or @if (a)
  const inTag = (k: number) => before.lastIndexOf('<') > before.lastIndexOf('>') || /^\s*(?:[^\s<>{}@"']+(?:="[^"]*")?\s+)*$/.test(before.slice(0, k));
  if (i >= 2 && before[i - 2] === '[' && before[i - 1] === '(' && boundary(i - 3) && inTag(i - 2)) i -= 2;
  else if (i >= 1 && '[(*#'.includes(before[i - 1]) && boundary(i - 2) && inTag(i - 1)) i -= 1;
  else if (i >= 1 && before[i - 1] === '@' && boundary(i - 2)) i -= 1;
  return before.slice(i);
}

/** Result of matching one label. */
export interface TngCompletionMatch {
  /** Higher is better. */
  score: number;
  /** Matched character ranges `[start, end)` in the label, for highlighting. */
  ranges: [number, number][];
}

const isBoundary = (label: string, i: number): boolean => {
  if (i === 0) return true;
  const p = label[i - 1];
  const c = label[i];
  if (!/[A-Za-z0-9]/.test(p)) return true;
  return /[A-Z]/.test(c) && /[a-z0-9]/.test(p);
};

function toRanges(idx: number[]): [number, number][] {
  const out: [number, number][] = [];
  for (const i of idx) {
    const last = out[out.length - 1];
    if (last && last[1] === i) last[1] = i + 1;
    else out.push([i, i + 1]);
  }
  return out;
}

/** Matches `query` against `label`: prefix beats word-boundary beats subsequence; null when it does not match. An empty query matches everything with score 0. */
export function tngCompletionMatch(label: string, query: string): TngCompletionMatch | null {
  if (!query) return { score: 0, ranges: [] };
  if (query.length > label.length) return null;
  const l = label.toLowerCase();
  const q = query.toLowerCase();
  if (l.startsWith(q)) return { score: 1000 + (label.startsWith(query) ? 50 : 0) - label.length, ranges: [[0, q.length]] };
  // a run of the query that starts a word of the label
  for (let at = l.indexOf(q); at >= 0; at = l.indexOf(q, at + 1)) {
    if (isBoundary(label, at)) return { score: 600 - at - label.length / 4, ranges: [[at, at + q.length]] };
  }
  // letters that start words (or follow the previous match)
  const idx: number[] = [];
  let from = 0;
  let gaps = 0;
  for (let k = 0; k < q.length; k++) {
    let found = -1;
    for (let j = from; j < l.length; j++) {
      // every letter must start a word or continue the previous match, so `sT` finds setTimeout but `this` does not find TngChips
      if (l[j] === q[k] && (k === 0 ? isBoundary(label, j) : j === from || isBoundary(label, j))) {
        found = j;
        break;
      }
    }
    if (found < 0) return null;
    gaps += found - from;
    idx.push(found);
    from = found + 1;
  }
  return { score: 300 - gaps * 3 - idx[0] - label.length / 4, ranges: toRanges(idx) };
}

/** A suggestion with its match. */
export interface TngCompletionRanked {
  item: TngCompletionItem;
  score: number;
  ranges: [number, number][];
}

/** Filters `items` by `query` and ranks them: best match first, then the more often accepted, then alphabetical (with an empty query the given order is kept, most accepted first). Duplicate labels are dropped. At most `limit` come back. */
export function tngCompletionFilter(items: readonly TngCompletionItem[], query: string, frequency?: ReadonlyMap<string, number>, limit = 200): TngCompletionRanked[] {
  const seen = new Set<string>();
  const out: TngCompletionRanked[] = [];
  for (const item of items) {
    if (!item || typeof item.label !== 'string' || !item.label || seen.has(item.label)) continue;
    seen.add(item.label);
    const m = tngCompletionMatch(item.label, query);
    if (m) out.push({ item, score: m.score, ranges: m.ranges });
  }
  // with nothing typed yet the order the list was given in is kept (a provider puts the likeliest first)
  if (query) out.sort((a, b) => b.score - a.score || (frequency?.get(b.item.label) ?? 0) - (frequency?.get(a.item.label) ?? 0) || (a.item.label < b.item.label ? -1 : a.item.label > b.item.label ? 1 : 0));
  else if (frequency?.size) out.sort((a, b) => (frequency.get(b.item.label) ?? 0) - (frequency.get(a.item.label) ?? 0));
  // a lone suggestion that is exactly what was typed has nothing left to complete
  if (out.length === 1 && query && (out[0].item.insert ?? out[0].item.label) === query) return [];
  return out.slice(0, Math.max(1, limit));
}

/** What accepting a suggestion does to the text. */
export interface TngCompletionEdit {
  value: string;
  /** Where the caret goes. */
  caret: number;
  /** Offset where the replaced word started. */
  from: number;
}

const OPENERS: Record<string, string> = { '[(': ')]', '[': ']', '(': ')' };

/** Replaces the `wordLength` characters before `caret` with the suggestion. `$0` places the caret, new lines keep the line's indent, and closing characters the editor already added are not doubled. */
export function tngCompletionApply(text: string, caret: number, wordLength: number, item: TngCompletionItem): TngCompletionEdit {
  const c = Math.max(0, Math.min(caret, text.length));
  const from = Math.max(0, c - Math.max(0, wordLength));
  const ls = text.lastIndexOf('\n', from - 1) + 1;
  const indent = /^[ \t]*/.exec(text.slice(ls, from))![0];
  let insert = String(item.insert ?? item.label).replace(/\r?\n/g, '\n' + indent);
  const word = text.slice(from, c);
  let after = text.slice(c);
  // [val|] + [value]="$0" : the closer typed by auto-close is already inside the suggestion
  const prefix = word.startsWith('[(') ? '[(' : word[0] === '[' || word[0] === '(' ? word[0] : '';
  let skip = 0;
  if (prefix && insert.startsWith(prefix) && after.startsWith(OPENERS[prefix]) && insert.includes(OPENERS[prefix])) skip = OPENERS[prefix].length;
  else {
    const tail = insert.replace(/\$0$/, '');
    for (let k = Math.min(3, after.length, tail.length); k > 0; k--) {
      const t = after.slice(0, k);
      if ([...t].every((ch) => CLOSERS.includes(ch)) && tail.endsWith(t)) {
        skip = k;
        break;
      }
    }
  }
  if (skip) after = after.slice(skip);
  const mark = insert.indexOf('$0');
  let caretAt: number;
  if (mark >= 0) {
    insert = insert.slice(0, mark) + insert.slice(mark + 2);
    caretAt = from + mark;
  } else caretAt = from + insert.length;
  return { value: text.slice(0, from) + insert + after, caret: caretAt, from };
}
