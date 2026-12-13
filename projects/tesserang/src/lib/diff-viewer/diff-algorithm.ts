/** Own diff engine of the diff viewer: Myers O(ND) on interned tokens, with a guard for very different inputs. */

export type TngDiffType = 'equal' | 'add' | 'remove';

/** One step of a line diff. `aIndex` and `bIndex` are zero based; -1 where the side has no such line. */
export interface TngDiffOp {
  type: TngDiffType;
  text: string;
  aIndex: number;
  bIndex: number;
}

/** One piece of a word level diff. */
export interface TngDiffWordPart {
  type: TngDiffType;
  text: string;
}

export interface TngDiffOptions {
  /** Most edits (added plus removed tokens) the exact search follows before falling back to a coarse result. Default 3000. */
  maxEdits?: number;
}

/** Result of a diff with a flag telling whether the search gave up and returned a coarse (but valid) edit script. */
export interface TngDiffResult {
  ops: TngDiffOp[];
  /** True when the inputs differed by more than `maxEdits` and the unmatched middle was reported as a block replacement. */
  approximate: boolean;
}

const DEFAULT_MAX_EDITS = 3000;

/** Splits text into lines on LF, CRLF or CR; one trailing line break does not add an empty last line. */
export function tngSplitLines(text: string): string[] {
  if (text === '') return [];
  const lines = text.split(/\r\n|\r|\n/);
  if (lines.length > 1 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

function toLines(v: string | readonly string[]): readonly string[] {
  return typeof v === 'string' ? tngSplitLines(v) : v;
}

/** Edit script over interned ids: returns one of '=', '-', '+' per step, or null when more than maxD edits are needed. */
function myers(a: Int32Array, b: Int32Array, maxD: number): string[] | null {
  const n = a.length;
  const m = b.length;
  if (n === 0) return new Array<string>(m).fill('+');
  if (m === 0) return new Array<string>(n).fill('-');
  const max = Math.min(n + m, maxD);
  const off = max + 1;
  const v = new Int32Array(2 * max + 3);
  const trace: Int32Array[] = [];
  let found = -1;
  for (let d = 0; d <= max && found < 0; d++) {
    // Snapshot of the furthest-reaching points after step d - 1, for k in [-d - 1, d + 1].
    trace.push(v.slice(off - d - 1, off + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x: number;
      if (k === -d || (k !== d && v[off + k - 1] < v[off + k + 1])) x = v[off + k + 1];
      else x = v[off + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) {
        x++;
        y++;
      }
      v[off + k] = x;
      if (x >= n && y >= m) {
        found = d;
        break;
      }
    }
  }
  if (found < 0) return null;

  const script: string[] = [];
  let x = n;
  let y = m;
  for (let d = found; d > 0; d--) {
    const snap = trace[d];
    const k = x - y;
    const at = (kk: number): number => snap[kk + d + 1];
    const prevK = k === -d || (k !== d && at(k - 1) < at(k + 1)) ? k + 1 : k - 1;
    const prevX = at(prevK);
    const prevY = prevX - prevK;
    while (x > prevX && y > prevY) {
      script.push('=');
      x--;
      y--;
    }
    if (x === prevX) script.push('+');
    else script.push('-');
    x = prevX;
    y = prevY;
  }
  while (x > 0 && y > 0) {
    script.push('=');
    x--;
    y--;
  }
  return script.reverse();
}

function intern(a: readonly string[], b: readonly string[]): [Int32Array, Int32Array] {
  const ids = new Map<string, number>();
  const conv = (s: readonly string[]): Int32Array => {
    const out = new Int32Array(s.length);
    for (let i = 0; i < s.length; i++) {
      let id = ids.get(s[i]);
      if (id === undefined) {
        id = ids.size;
        ids.set(s[i], id);
      }
      out[i] = id;
    }
    return out;
  };
  return [conv(a), conv(b)];
}

/** Within each run of changes, lists every removal before every addition (keeps the order inside each kind). */
function groupRuns(script: string[]): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < script.length) {
    if (script[i] === '=') {
      out.push('=');
      i++;
      continue;
    }
    let minus = 0;
    let plus = 0;
    while (i < script.length && script[i] !== '=') {
      if (script[i] === '-') minus++;
      else plus++;
      i++;
    }
    for (let j = 0; j < minus; j++) out.push('-');
    for (let j = 0; j < plus; j++) out.push('+');
  }
  return out;
}

/** Diffs two token lists: trims the common head and tail, runs Myers on the middle. */
function diffTokens(a: readonly string[], b: readonly string[], maxEdits: number): { script: string[]; approximate: boolean } {
  let head = 0;
  const limit = Math.min(a.length, b.length);
  while (head < limit && a[head] === b[head]) head++;
  let tail = 0;
  while (tail < limit - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  const midA = a.slice(head, a.length - tail);
  const midB = b.slice(head, b.length - tail);
  const [ia, ib] = intern(midA, midB);
  let approximate = false;
  let mid = myers(ia, ib, maxEdits);
  if (!mid) {
    approximate = true;
    mid = [...new Array<string>(midA.length).fill('-'), ...new Array<string>(midB.length).fill('+')];
  }
  return {
    script: [...new Array<string>(head).fill('='), ...groupRuns(mid), ...new Array<string>(tail).fill('=')],
    approximate,
  };
}

/**
 * Line diff of two texts (a string, or an array of lines). Returns the edit script in order: lines present in both
 * (`equal`), only in `a` (`remove`), only in `b` (`add`). Within a changed region every removal comes before every addition.
 */
export function tngDiffLinesDetailed(
  a: string | readonly string[],
  b: string | readonly string[],
  options: TngDiffOptions = {},
): TngDiffResult {
  const la = toLines(a);
  const lb = toLines(b);
  const { script, approximate } = diffTokens(la, lb, options.maxEdits ?? DEFAULT_MAX_EDITS);
  const ops: TngDiffOp[] = [];
  let i = 0;
  let j = 0;
  for (const s of script) {
    if (s === '=') {
      ops.push({ type: 'equal', text: la[i], aIndex: i, bIndex: j });
      i++;
      j++;
    } else if (s === '-') {
      ops.push({ type: 'remove', text: la[i], aIndex: i, bIndex: -1 });
      i++;
    } else {
      ops.push({ type: 'add', text: lb[j], aIndex: -1, bIndex: j });
      j++;
    }
  }
  return { ops, approximate };
}

/** Line diff; see {@link tngDiffLinesDetailed}. */
export function tngDiffLines(
  a: string | readonly string[],
  b: string | readonly string[],
  options: TngDiffOptions = {},
): TngDiffOp[] {
  return tngDiffLinesDetailed(a, b, options).ops;
}

/** Splits text into words, runs of white space and single punctuation marks. */
export function tngTokenize(text: string): string[] {
  return text.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? [];
}

/**
 * Word level diff of two strings: the tokens are words, white space runs and punctuation. Adjacent parts of the same
 * type are merged. Inputs with more than 4000 tokens are reported as one removal plus one addition.
 */
export function tngDiffWords(a: string, b: string): TngDiffWordPart[] {
  if (a === b) return a === '' ? [] : [{ type: 'equal', text: a }];
  const ta = tngTokenize(a);
  const tb = tngTokenize(b);
  if (ta.length > 4000 || tb.length > 4000) {
    return [
      ...(a ? [{ type: 'remove' as const, text: a }] : []),
      ...(b ? [{ type: 'add' as const, text: b }] : []),
    ];
  }
  const { script } = diffTokens(ta, tb, 4000);
  const parts: TngDiffWordPart[] = [];
  let i = 0;
  let j = 0;
  for (const s of script) {
    const type: TngDiffType = s === '=' ? 'equal' : s === '-' ? 'remove' : 'add';
    const text = s === '+' ? tb[j++] : ta[i++];
    if (s === '=') j++;
    const last = parts[parts.length - 1];
    if (last && last.type === type) last.text += text;
    else parts.push({ type, text });
  }
  return parts;
}

/** Counts of an edit script: added, removed and unchanged lines. */
export function tngDiffStats(ops: readonly TngDiffOp[]): { added: number; removed: number; unchanged: number } {
  let added = 0;
  let removed = 0;
  let unchanged = 0;
  for (const o of ops) {
    if (o.type === 'add') added++;
    else if (o.type === 'remove') removed++;
    else unchanged++;
  }
  return { added, removed, unchanged };
}
