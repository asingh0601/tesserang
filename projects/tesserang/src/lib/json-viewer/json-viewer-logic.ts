/** Pure helpers behind `tng-json-viewer`. No Angular, no DOM: everything here is unit tested. */

/** The kinds of value the viewer colours differently. */
export type TngJsonType = 'string' | 'number' | 'boolean' | 'null' | 'object' | 'array' | 'other';

/** A location in a document: object keys and array indexes from the root. */
export type TngJsonPath = (string | number)[];

/** One line of the flattened tree. */
export interface TngJsonRow {
  /** Stable identifier of the node (the JSON encoding of its path). */
  id: string;
  /** Path from the root. */
  path: TngJsonPath;
  depth: number;
  /** Object key or array index, `null` for the root. */
  key: string | number | null;
  type: TngJsonType;
  /** Display text of a scalar (strings with quotes), or a summary of a container. */
  text: string;
  /** Number of children of a container. */
  count: number;
  /** True for a container that may be opened. */
  expandable: boolean;
  open: boolean;
  /** Index in the row list of the parent row, `-1` for the root. */
  parentIndex: number;
  /** 1-based position among the siblings. */
  pos: number;
  /** Number of siblings. */
  size: number;
  /** `node` is a value, `add` is the inline "new entry" line, `more` marks a container beyond the depth limit. */
  kind: 'node' | 'add';
}

/** Result of {@link tngJsonParse}. */
export type TngJsonParseResult = { ok: true; value: unknown } | { ok: false; error: string; position?: number };

const MAX_TEXT = 400;

/** Returns the {@link TngJsonType} of any JavaScript value. Never throws. */
export function tngJsonType(v: unknown): TngJsonType {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  switch (typeof v) {
    case 'string':
      return 'string';
    case 'number':
    case 'bigint':
      return 'number';
    case 'boolean':
      return 'boolean';
    case 'object':
      try {
        return Object.prototype.toString.call(v) === '[object Object]' ? 'object' : 'other';
      } catch {
        return 'other';
      }
    default:
      return 'other';
  }
}

/** Parses JSON text without throwing: returns the value or a readable error with a position when the engine reports one. */
export function tngJsonParse(text: string): TngJsonParseResult {
  if (typeof text !== 'string') return { ok: false, error: 'Input is not text' };
  if (text.trim() === '') return { ok: false, error: 'Empty input' };
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    const m = /position (\d+)/.exec(message);
    return { ok: false, error: message, position: m ? Number(m[1]) : undefined };
  }
}

const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

/** Writes a path in JSONPath style: `$.users[0].name`, `$["odd key"]`. */
export function tngJsonPath(path: TngJsonPath): string {
  let out = '$';
  for (const seg of path) {
    if (typeof seg === 'number') out += `[${seg}]`;
    else if (IDENT.test(seg)) out += `.${seg}`;
    else out += `[${JSON.stringify(seg)}]`;
  }
  return out;
}

/** Stable string identity of a path. */
export function tngJsonPathId(path: TngJsonPath): string {
  return JSON.stringify(path);
}

/** Text shown for a scalar (strings in quotes, long ones cut). */
export function tngJsonDisplay(v: unknown): string {
  const t = tngJsonType(v);
  let s: string;
  try {
    s = t === 'string' ? JSON.stringify(v) : t === 'null' ? 'null' : String(v);
  } catch {
    s = '[unprintable]';
  }
  return s.length > MAX_TEXT ? s.slice(0, MAX_TEXT) + '…' : s;
}

/** Text copied for a node: the JSON of the value (pretty printed for containers), or the plain string for strings. */
export function tngJsonCopyText(v: unknown): string {
  const t = tngJsonType(v);
  if (t === 'string') return v as string;
  if (t === 'object' || t === 'array') {
    try {
      return JSON.stringify(v, null, 2);
    } catch {
      return '[unprintable]';
    }
  }
  try {
    return String(v);
  } catch {
    return '[unprintable]';
  }
}

/** Reads the value at a path, or `undefined` when the path does not exist. */
export function tngJsonGet(root: unknown, path: TngJsonPath): unknown {
  let cur: any = root;
  for (const seg of path) {
    if (cur === null || typeof cur !== 'object' || !Object.prototype.hasOwnProperty.call(cur, seg)) return undefined;
    cur = cur[seg];
  }
  return cur;
}

function put(target: any, key: string | number, value: unknown): void {
  Object.defineProperty(target, key, { value, enumerable: true, writable: true, configurable: true });
}

function cloneContainer(v: any): any {
  return Array.isArray(v) ? v.slice() : Object.assign({}, v);
}

/** Returns a new root with the value at `path` replaced (parents are copied, the rest is shared). The input is returned unchanged when the path does not exist. */
export function tngJsonSet(root: unknown, path: TngJsonPath, value: unknown): unknown {
  if (path.length === 0) return value;
  const [head, ...rest] = path;
  if (root === null || typeof root !== 'object' || !Object.prototype.hasOwnProperty.call(root, head)) return root;
  const child = (root as any)[head];
  const next = tngJsonSet(child, rest, value);
  if (next === child) return root;
  const copy = cloneContainer(root);
  put(copy, head, next);
  return copy;
}

/** Returns a new root without the entry at `path`. Removing the root or a missing path returns the input unchanged. */
export function tngJsonRemove(root: unknown, path: TngJsonPath): unknown {
  if (path.length === 0) return root;
  const parentPath = path.slice(0, -1);
  const last = path[path.length - 1];
  const parent = tngJsonGet(root, parentPath);
  if (parent === null || typeof parent !== 'object' || !Object.prototype.hasOwnProperty.call(parent, last)) return root;
  let copy: any;
  if (Array.isArray(parent)) {
    copy = parent.slice();
    copy.splice(Number(last), 1);
  } else {
    copy = Object.assign({}, parent);
    delete copy[last];
  }
  return tngJsonSet(root, parentPath, copy);
}

/** Result of {@link tngJsonAdd}. */
export type TngJsonAddResult = { ok: true; root: unknown; path: TngJsonPath } | { ok: false; error: 'duplicate' | 'badKey' | 'notContainer' };

/** Adds an entry to the object or array at `path`. For arrays `key` is ignored and the value is appended. */
export function tngJsonAdd(root: unknown, path: TngJsonPath, key: string, value: unknown): TngJsonAddResult {
  const target = tngJsonGet(root, path);
  if (target === null || typeof target !== 'object') return { ok: false, error: 'notContainer' };
  if (Array.isArray(target)) {
    const copy = [...target, value];
    return { ok: true, root: tngJsonSet(root, path, copy), path: [...path, copy.length - 1] };
  }
  if (key === '__proto__') return { ok: false, error: 'badKey' };
  if (Object.prototype.hasOwnProperty.call(target, key)) return { ok: false, error: 'duplicate' };
  const copy = Object.assign({}, target);
  put(copy, key, value);
  return { ok: true, root: tngJsonSet(root, path, copy), path: [...path, key] };
}

/** Parses the text typed into an edit box as one JSON value. */
export function tngJsonParseLiteral(text: string): TngJsonParseResult {
  return tngJsonParse(text);
}

function childrenOf(v: unknown, type: TngJsonType): [string | number, unknown][] {
  if (type === 'array') {
    const a = v as unknown[];
    const out: [number, unknown][] = new Array(a.length);
    for (let i = 0; i < a.length; i++) out[i] = [i, a[i]];
    return out;
  }
  const o = v as Record<string, unknown>;
  const keys = Object.keys(o);
  const out: [string, unknown][] = new Array(keys.length);
  for (let i = 0; i < keys.length; i++) out[i] = [keys[i], o[keys[i]]];
  return out;
}

/** Options of {@link tngJsonRows}. */
export interface TngJsonRowsOptions {
  /** Ids of the open containers. */
  open: ReadonlySet<string>;
  /** Containers deeper than this cannot be opened. */
  maxDepth: number;
  /** Id of the container that shows the inline "add" line, or `null`. */
  adding?: string | null;
  /** Summary of a container, e.g. `{3 keys}`. */
  summary: (type: 'object' | 'array', count: number) => string;
}

/** Flattens the open part of the tree into rows. Closed containers are not visited, so the cost follows what is shown, not the document size. */
export function tngJsonRows(root: unknown, options: TngJsonRowsOptions): TngJsonRow[] {
  const rows: TngJsonRow[] = [];
  interface Frame {
    v: unknown;
    key: string | number | null;
    path: TngJsonPath;
    depth: number;
    parent: number;
    pos: number;
    size: number;
    add?: boolean;
  }
  const stack: Frame[] = [{ v: root, key: null, path: [], depth: 0, parent: -1, pos: 1, size: 1 }];
  while (stack.length) {
    const f = stack.pop()!;
    if (f.add) {
      rows.push({
        id: tngJsonPathId(f.path) + '+',
        path: f.path,
        depth: f.depth,
        key: null,
        type: 'other',
        text: '',
        count: 0,
        expandable: false,
        open: false,
        parentIndex: f.parent,
        pos: f.pos,
        size: f.size,
        kind: 'add',
      });
      continue;
    }
    const type = tngJsonType(f.v);
    const container = type === 'object' || type === 'array';
    const id = tngJsonPathId(f.path);
    const kids = container ? childrenOf(f.v, type) : [];
    const expandable = container && kids.length > 0 && f.depth < options.maxDepth;
    const open = expandable && options.open.has(id);
    const index = rows.length;
    rows.push({
      id,
      path: f.path,
      depth: f.depth,
      key: f.key,
      type,
      text: container ? options.summary(type as 'object' | 'array', kids.length) : tngJsonDisplay(f.v),
      count: kids.length,
      expandable,
      open,
      parentIndex: f.parent,
      pos: f.pos,
      size: f.size,
      kind: 'node',
    });
    if (container && (open || (options.adding === id && kids.length === 0))) {
      if (options.adding === id) stack.push({ v: null, key: null, path: f.path, depth: f.depth + 1, parent: index, pos: kids.length + 1, size: kids.length + 1, add: true });
      for (let i = kids.length - 1; i >= 0; i--) {
        stack.push({ v: kids[i][1], key: kids[i][0], path: [...f.path, kids[i][0]], depth: f.depth + 1, parent: index, pos: i + 1, size: kids.length });
      }
    }
  }
  return rows;
}

/** Ids of every container up to `maxDepth`, stopping after `maxNodes` visited nodes (so a huge or self-referencing value cannot hang the page). */
export function tngJsonContainerIds(root: unknown, maxDepth: number, maxNodes = 300000): { ids: Set<string>; truncated: boolean } {
  const ids = new Set<string>();
  let visited = 0;
  let truncated = false;
  const stack: { v: unknown; path: TngJsonPath; depth: number }[] = [{ v: root, path: [], depth: 0 }];
  while (stack.length) {
    const f = stack.pop()!;
    if (++visited > maxNodes) {
      truncated = true;
      break;
    }
    const type = tngJsonType(f.v);
    if ((type !== 'object' && type !== 'array') || f.depth >= maxDepth) continue;
    const kids = childrenOf(f.v, type);
    if (kids.length === 0) continue;
    ids.add(tngJsonPathId(f.path));
    for (const [k, c] of kids) stack.push({ v: c, path: [...f.path, k], depth: f.depth + 1 });
  }
  return { ids, truncated };
}

/** Result of {@link tngJsonSearch}. */
export interface TngJsonSearchResult {
  /** Matching nodes in document order. */
  paths: TngJsonPath[];
  ids: string[];
  /** True when the match or node limit stopped the search. */
  truncated: boolean;
}

/** Finds nodes whose key or scalar value contains `query` (case-insensitive unless asked). Visits at most `maxNodes` nodes. */
export function tngJsonSearch(
  root: unknown,
  query: string,
  options: { caseSensitive?: boolean; maxDepth?: number; maxMatches?: number; maxNodes?: number } = {},
): TngJsonSearchResult {
  const out: TngJsonSearchResult = { paths: [], ids: [], truncated: false };
  if (!query) return out;
  const cs = !!options.caseSensitive;
  const needle = cs ? query : query.toLowerCase();
  const maxDepth = options.maxDepth ?? 1000;
  const maxMatches = options.maxMatches ?? 5000;
  const maxNodes = options.maxNodes ?? 1000000;
  const norm = (s: string) => (cs ? s : s.toLowerCase());
  let visited = 0;
  const stack: { v: unknown; key: string | number | null; path: TngJsonPath; depth: number }[] = [{ v: root, key: null, path: [], depth: 0 }];
  while (stack.length) {
    const f = stack.pop()!;
    if (++visited > maxNodes) {
      out.truncated = true;
      break;
    }
    const type = tngJsonType(f.v);
    const container = type === 'object' || type === 'array';
    let hit = f.key !== null && norm(String(f.key)).includes(needle);
    if (!hit && !container) {
      let raw: string;
      try {
        raw = type === 'string' ? (f.v as string) : String(f.v);
      } catch {
        raw = '';
      }
      hit = norm(raw).includes(needle);
    }
    if (hit) {
      if (out.paths.length >= maxMatches) {
        out.truncated = true;
        break;
      }
      out.paths.push(f.path);
      out.ids.push(tngJsonPathId(f.path));
    }
    if (container && f.depth < maxDepth) {
      const kids = childrenOf(f.v, type);
      for (let i = kids.length - 1; i >= 0; i--) stack.push({ v: kids[i][1], key: kids[i][0], path: [...f.path, kids[i][0]], depth: f.depth + 1 });
    }
  }
  return out;
}

/** Ids of every ancestor container of the given paths (so a match is visible once they are open). */
export function tngJsonAncestorIds(paths: TngJsonPath[]): Set<string> {
  const ids = new Set<string>();
  for (const p of paths) for (let i = 0; i < p.length; i++) ids.add(tngJsonPathId(p.slice(0, i)));
  return ids;
}

/** Splits `text` into pieces, marking the ones equal to `query`, for highlighting without `innerHTML`. */
export function tngJsonSplit(text: string, query: string, caseSensitive = false): { t: string; hit: boolean }[] {
  if (!query || !text) return [{ t: text, hit: false }];
  const hay = caseSensitive ? text : text.toLowerCase();
  const needle = caseSensitive ? query : query.toLowerCase();
  const out: { t: string; hit: boolean }[] = [];
  let from = 0;
  for (let guard = 0; guard < 200; guard++) {
    const i = hay.indexOf(needle, from);
    if (i < 0) break;
    if (i > from) out.push({ t: text.slice(from, i), hit: false });
    out.push({ t: text.slice(i, i + needle.length), hit: true });
    from = i + needle.length;
  }
  if (from < text.length) out.push({ t: text.slice(from), hit: false });
  return out;
}
