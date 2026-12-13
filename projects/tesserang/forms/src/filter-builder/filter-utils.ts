/** What kind of value a filter field holds; it decides the operators and the value editor. */
export type TngFilterFieldType = 'text' | 'number' | 'boolean' | 'date' | 'select';

/** How the rules of a group combine. */
export type TngFilterCombinator = 'and' | 'or';

/** A comparison a rule can make. */
export type TngFilterOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'before'
  | 'after'
  | 'between'
  | 'in'
  | 'notIn'
  | 'isEmpty'
  | 'isNotEmpty';

/** One choice of a `select` field. */
export interface TngFilterOption {
  /** Text shown to the user. */
  label: string;
  /** Value stored in the rule and compared with the row. */
  value: string | number | boolean;
}

/** A property of the rows that a rule can test. */
export interface TngFilterField {
  /** Property name in the row; a dotted path such as `address.city` is allowed. */
  name: string;
  /** Text shown in the field list; defaults to the name. */
  label?: string;
  /** Kind of value; defaults to `text`. */
  type?: TngFilterFieldType;
  /** Choices for a `select` field, as plain values or `{ label, value }`. */
  options?: readonly (TngFilterOption | string | number)[];
}

/** One comparison of a row property with a value. */
export interface TngFilterRule {
  /** Name of the field the rule tests. */
  field: string;
  /** The comparison. */
  operator: TngFilterOperator;
  /**
   * The value to compare with: a scalar, a `[from, to]` pair for `between`, an array for `in` / `notIn`, nothing for
   * `isEmpty` / `isNotEmpty`. Dates are `YYYY-MM-DD` strings.
   */
  value?: unknown;
}

/** A group of rules and nested groups, joined by `and` or `or`. */
export interface TngFilterGroup {
  /** How the children combine. */
  combinator: TngFilterCombinator;
  /** Negates the result of the group. */
  not?: boolean;
  /** The rules and nested groups. */
  rules: (TngFilterRule | TngFilterGroup)[];
}

/** A rule or a group. */
export type TngFilterNode = TngFilterRule | TngFilterGroup;

/** Options of `tngEvaluateFilter`. */
export interface TngFilterEvalOptions {
  /** Field definitions; they give each rule its type. Without them the type is guessed from the row value. */
  fields?: readonly TngFilterField[];
  /** Compare text with case; the default ignores case. */
  caseSensitive?: boolean;
  /** Skip rules whose value is not filled in yet instead of testing them (default true). */
  ignoreIncomplete?: boolean;
}

/** Options of `tngFilterToString`. */
export interface TngFilterStringOptions {
  /** Field definitions; they give the labels and option texts. */
  fields?: readonly TngFilterField[];
  /** Replacement texts for operators. */
  operatorLabels?: Partial<Record<TngFilterOperator, string>>;
  /** Word joining rules with and (default `AND`). */
  andLabel?: string;
  /** Word joining rules with or (default `OR`). */
  orLabel?: string;
  /** Word for a negated group (default `NOT`). */
  notLabel?: string;
  /** Text for a true value (default `true`). */
  trueLabel?: string;
  /** Text for a false value (default `false`). */
  falseLabel?: string;
}

/** English labels of the operators. */
export const TNG_FILTER_OPERATOR_LABELS: Readonly<Record<TngFilterOperator, string>> = {
  equals: 'equals',
  notEquals: 'does not equal',
  contains: 'contains',
  notContains: 'does not contain',
  startsWith: 'starts with',
  endsWith: 'ends with',
  gt: 'is greater than',
  gte: 'is at least',
  lt: 'is less than',
  lte: 'is at most',
  before: 'is before',
  after: 'is after',
  between: 'is between',
  in: 'is any of',
  notIn: 'is none of',
  isEmpty: 'is empty',
  isNotEmpty: 'is not empty',
};

/** The operators offered for each field type unless the app passes its own lists. */
export const TNG_FILTER_DEFAULT_OPERATORS: Readonly<Record<TngFilterFieldType, readonly TngFilterOperator[]>> = {
  text: ['contains', 'notContains', 'equals', 'notEquals', 'startsWith', 'endsWith', 'in', 'isEmpty', 'isNotEmpty'],
  number: ['equals', 'notEquals', 'gt', 'gte', 'lt', 'lte', 'between', 'in', 'isEmpty', 'isNotEmpty'],
  boolean: ['equals', 'notEquals'],
  date: ['equals', 'notEquals', 'before', 'after', 'between', 'isEmpty', 'isNotEmpty'],
  select: ['equals', 'notEquals', 'in', 'notIn', 'isEmpty', 'isNotEmpty'],
};

/** How many values an operator takes: none, one, two (a range) or a list. */
export type TngFilterArity = 'none' | 'one' | 'two' | 'list';

/** The number of values an operator needs. */
export function tngFilterArity(op: TngFilterOperator): TngFilterArity {
  if (op === 'isEmpty' || op === 'isNotEmpty') return 'none';
  if (op === 'between') return 'two';
  if (op === 'in' || op === 'notIn') return 'list';
  return 'one';
}

/** True for a group, false for a rule. */
export function tngIsFilterGroup(n: TngFilterNode | null | undefined): n is TngFilterGroup {
  return !!n && typeof n === 'object' && Array.isArray((n as TngFilterGroup).rules);
}

/** A new empty group. */
export function tngCreateFilterGroup(combinator: TngFilterCombinator = 'and'): TngFilterGroup {
  return { combinator, rules: [] };
}

/** The value a new rule of this type and operator starts with. */
export function tngFilterDefaultValue(type: TngFilterFieldType, op: TngFilterOperator): unknown {
  const arity = tngFilterArity(op);
  if (arity === 'none') return undefined;
  if (arity === 'two') return [null, null];
  if (arity === 'list') return [];
  return type === 'boolean' ? true : null;
}

/** A new rule on a field (the first operator of its type unless one is given). */
export function tngCreateFilterRule(field: TngFilterField | null | undefined, operator?: TngFilterOperator): TngFilterRule {
  const type = field?.type ?? 'text';
  const op = operator ?? TNG_FILTER_DEFAULT_OPERATORS[type][0];
  const rule: TngFilterRule = { field: field?.name ?? '', operator: op };
  const value = tngFilterDefaultValue(type, op);
  if (value !== undefined) rule.value = value;
  return rule;
}

/** Turns anything into a well-formed group (an empty `and` group for junk). */
export function tngNormalizeFilter(v: unknown): TngFilterGroup {
  if (!tngIsFilterGroup(v as TngFilterNode)) return tngCreateFilterGroup();
  const g = v as TngFilterGroup;
  const out: TngFilterGroup = {
    combinator: g.combinator === 'or' ? 'or' : 'and',
    rules: g.rules
      .filter((r) => !!r && typeof r === 'object')
      .map((r) => (tngIsFilterGroup(r) ? tngNormalizeFilter(r) : { ...(r as TngFilterRule) })),
  };
  if (g.not) out.not = true;
  return out;
}

// ---- values ----

const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** `YYYY-MM-DD` of a date in local time. */
export function tngToIsoDay(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** A `Date` (local midnight) for a `YYYY-MM-DD` string, or null. */
export function tngFromIsoDay(s: unknown): Date | null {
  if (s instanceof Date) return isNaN(s.getTime()) ? null : s;
  if (typeof s !== 'string') return null;
  const m = ISO_DAY.exec(s);
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return isNaN(d.getTime()) ? null : d;
}

function dayOf(v: unknown): number {
  let d: Date | null = null;
  if (v instanceof Date) d = v;
  else if (typeof v === 'string') d = tngFromIsoDay(v) ?? new Date(v);
  else if (typeof v === 'number') d = new Date(v);
  if (!d || isNaN(d.getTime())) return NaN;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function blank(v: unknown): boolean {
  return v === null || v === undefined || v === '' || (typeof v === 'number' && isNaN(v)) || (Array.isArray(v) && v.length === 0);
}

/** Reads a property from a row; a dotted path walks into nested objects. */
export function tngResolveField(row: unknown, name: string): unknown {
  if (row === null || row === undefined) return undefined;
  const own = (o: unknown, k: string): unknown =>
    o === null || o === undefined || k === '__proto__' || k === 'constructor' || k === 'prototype' ? undefined : (o as Record<string, unknown>)[k];
  const direct = own(row, name);
  if (direct !== undefined || !name.includes('.')) return direct;
  let cur: unknown = row;
  for (const part of name.split('.')) {
    if (cur === null || cur === undefined) return undefined;
    cur = own(cur, part);
  }
  return cur;
}

function guessType(v: unknown): TngFilterFieldType {
  if (typeof v === 'number') return 'number';
  if (typeof v === 'boolean') return 'boolean';
  if (v instanceof Date) return 'date';
  return 'text';
}

function norm(v: unknown, type: TngFilterFieldType, cs: boolean): string | number | boolean {
  switch (type) {
    case 'number':
      return blank(v) ? NaN : Number(v);
    case 'date':
      return dayOf(v);
    case 'boolean':
      return v === true || v === 'true';
    case 'select':
      return blank(v) ? '' : String(v);
    default: {
      const s = blank(v) ? '' : String(v);
      return cs ? s : s.toLowerCase();
    }
  }
}

function ruleReady(rule: TngFilterRule): boolean {
  const arity = tngFilterArity(rule.operator);
  const v = rule.value;
  if (arity === 'none') return true;
  if (arity === 'one') return rule.value !== undefined && v !== null && v !== '' && !(typeof v === 'number' && isNaN(v));
  if (!Array.isArray(v)) return false;
  if (arity === 'list') return v.length > 0;
  return v.length >= 2 && !blank(v[0]) && !blank(v[1]);
}

function evalRule(row: unknown, rule: TngFilterRule, o: TngFilterEvalOptions): boolean | null {
  const ignore = o.ignoreIncomplete !== false;
  if (ignore && !ruleReady(rule)) return null;
  const raw = tngResolveField(row, rule.field);
  const def = o.fields?.find((f) => f.name === rule.field);
  const type = def?.type ?? guessType(raw);
  const cs = !!o.caseSensitive;
  const op = rule.operator;

  if (op === 'isEmpty') return blank(raw);
  if (op === 'isNotEmpty') return !blank(raw);

  const a = norm(raw, type, cs);
  const missing = (typeof a === 'number' && isNaN(a)) || (type === 'select' && a === '');
  const eq = (x: unknown): boolean => a === norm(x, type, cs);
  const list = Array.isArray(rule.value) ? rule.value : [rule.value];
  const b = norm(Array.isArray(rule.value) ? rule.value[0] : rule.value, type, cs);

  switch (op) {
    case 'equals':
      return eq(Array.isArray(rule.value) ? rule.value[0] : rule.value);
    case 'notEquals':
      return !eq(Array.isArray(rule.value) ? rule.value[0] : rule.value);
    case 'contains':
      return String(a).includes(String(b));
    case 'notContains':
      return !String(a).includes(String(b));
    case 'startsWith':
      return String(a).startsWith(String(b));
    case 'endsWith':
      return String(a).endsWith(String(b));
    case 'gt':
    case 'after':
      return !missing && (a as number) > (b as number);
    case 'gte':
      return !missing && (a as number) >= (b as number);
    case 'lt':
    case 'before':
      return !missing && (a as number) < (b as number);
    case 'lte':
      return !missing && (a as number) <= (b as number);
    case 'between': {
      if (missing) return false;
      let lo = norm(list[0], type, cs) as number;
      let hi = norm(list[1], type, cs) as number;
      if (lo > hi) [lo, hi] = [hi, lo];
      return (a as number) >= lo && (a as number) <= hi;
    }
    case 'in':
      return list.some(eq);
    case 'notIn':
      return !list.some(eq);
    default:
      return false;
  }
}

function evalNode(row: unknown, n: TngFilterNode, o: TngFilterEvalOptions): boolean | null {
  if (!tngIsFilterGroup(n)) return evalRule(row, n, o);
  const results: boolean[] = [];
  for (const child of n.rules) {
    const r = evalNode(row, child, o);
    if (r !== null) results.push(r);
  }
  if (!results.length) return null;
  const all = n.combinator === 'or' ? results.some(Boolean) : results.every(Boolean);
  return n.not ? !all : all;
}

/**
 * Tests a plain object against a filter query. A rule or group that has nothing to test yet (no value filled in,
 * no rules) is skipped, so an empty query matches every row. Text compares ignore case unless `caseSensitive`.
 */
export function tngEvaluateFilter(row: unknown, query: TngFilterNode | null | undefined, options: TngFilterEvalOptions = {}): boolean {
  if (!query) return true;
  const r = evalNode(row, query, options);
  return r === null ? true : r;
}

// ---- text summary ----

function optionText(field: TngFilterField | undefined, v: unknown): string | null {
  const opt = field?.options?.map((o) => (typeof o === 'object' ? o : { label: String(o), value: o })).find((o) => o.value === v || String(o.value) === String(v));
  return opt ? opt.label : null;
}

function valueText(rule: TngFilterRule, field: TngFilterField | undefined, o: TngFilterStringOptions): string {
  const one = (v: unknown): string => {
    const t = field?.type ?? (typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'text');
    if (typeof v === 'boolean') return v ? (o.trueLabel ?? 'true') : (o.falseLabel ?? 'false');
    if (v instanceof Date) return tngToIsoDay(v);
    if (t === 'select') return optionText(field, v) ?? String(v);
    if (t === 'number') return String(v);
    if (t === 'date') return String(v);
    return `"${String(v)}"`;
  };
  const arity = tngFilterArity(rule.operator);
  const v = rule.value;
  if (arity === 'two') {
    const p = Array.isArray(v) ? v : [];
    return `${one(p[0])} and ${one(p[1])}`;
  }
  if (arity === 'list') return `(${(Array.isArray(v) ? v : []).map(one).join(', ')})`;
  return one(v);
}

function nodeToString(n: TngFilterNode, o: TngFilterStringOptions, top: boolean): string {
  if (!tngIsFilterGroup(n)) {
    if (!ruleReady(n)) return '';
    const field = o.fields?.find((f) => f.name === n.field);
    const opLabel = o.operatorLabels?.[n.operator] ?? TNG_FILTER_OPERATOR_LABELS[n.operator] ?? n.operator;
    const text = tngFilterArity(n.operator) === 'none' ? '' : ' ' + valueText(n, field, o);
    return `${field?.label ?? n.field} ${opLabel}${text}`;
  }
  const parts = n.rules.map((c) => nodeToString(c, o, false)).filter(Boolean);
  if (!parts.length) return '';
  const word = n.combinator === 'or' ? (o.orLabel ?? 'OR') : (o.andLabel ?? 'AND');
  const body = parts.join(` ${word} `);
  if (n.not) return `${o.notLabel ?? 'NOT'} (${body})`;
  return top || parts.length === 1 ? body : `(${body})`;
}

/** A readable one-line summary of a query, such as `Name contains "ann" AND (Age is at least 30 OR City equals "Oslo")`. */
export function tngFilterToString(query: TngFilterNode | null | undefined, options: TngFilterStringOptions = {}): string {
  return query ? nodeToString(query, options, true) : '';
}

// ---- tree editing (immutable, by path of indexes) ----

/** The node at a path of child indexes (an empty path is the root). */
export function tngFilterNodeAt(root: TngFilterGroup, path: readonly number[]): TngFilterNode | null {
  let cur: TngFilterNode = root;
  for (const i of path) {
    if (!tngIsFilterGroup(cur) || !cur.rules[i]) return null;
    cur = cur.rules[i];
  }
  return cur;
}

/** A copy of the tree with the node at `path` replaced by `update(node)`. */
export function tngFilterUpdateAt(root: TngFilterGroup, path: readonly number[], update: (n: TngFilterNode) => TngFilterNode): TngFilterGroup {
  if (!path.length) return update(root) as TngFilterGroup;
  const [i, ...rest] = path;
  return { ...root, rules: root.rules.map((c, idx) => (idx === i ? (rest.length ? tngFilterUpdateAt(c as TngFilterGroup, rest, update) : update(c)) : c)) };
}

/** A copy of the tree with `node` added to the end of the group at `groupPath`. */
export function tngFilterAddTo(root: TngFilterGroup, groupPath: readonly number[], node: TngFilterNode): TngFilterGroup {
  return tngFilterUpdateAt(root, groupPath, (g) => ({ ...(g as TngFilterGroup), rules: [...(g as TngFilterGroup).rules, node] }));
}

/** A copy of the tree without the node at `path` (the root cannot be removed). */
export function tngFilterRemoveAt(root: TngFilterGroup, path: readonly number[]): TngFilterGroup {
  if (!path.length) return root;
  const idx = path[path.length - 1];
  return tngFilterUpdateAt(root, path.slice(0, -1), (g) => ({ ...(g as TngFilterGroup), rules: (g as TngFilterGroup).rules.filter((_, i) => i !== idx) }));
}

/** A copy of the tree with the node at `path` moved one place up (-1) or down (+1) among its siblings. */
export function tngFilterMoveAt(root: TngFilterGroup, path: readonly number[], delta: -1 | 1): TngFilterGroup {
  if (!path.length) return root;
  const idx = path[path.length - 1];
  return tngFilterUpdateAt(root, path.slice(0, -1), (g) => {
    const rules = [...(g as TngFilterGroup).rules];
    const to = idx + delta;
    if (to < 0 || to >= rules.length) return g;
    [rules[idx], rules[to]] = [rules[to], rules[idx]];
    return { ...(g as TngFilterGroup), rules };
  });
}
