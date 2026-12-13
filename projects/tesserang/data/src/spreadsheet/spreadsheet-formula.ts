/**
 * Formula language of the spreadsheet: a tokenizer, a recursive descent parser and a tree-walking evaluator.
 * Nothing here uses eval or Function; a formula is only ever data that is walked.
 */

/** A raw cell value: text (a leading `=` makes it a formula), a number, a boolean or empty. */
export type TngSheetValue = string | number | boolean | null;

/** The error values a formula can produce. */
export type TngSheetErrorCode = '#DIV/0!' | '#REF!' | '#NAME?' | '#VALUE!' | '#CYCLE!' | '#N/A' | '#NUM!' | '#ERROR!';

/** An error value as the result of a formula (not text: use `instanceof` or `tngIsSheetError`). */
export class TngSheetError {
  constructor(readonly code: TngSheetErrorCode) {}
  toString(): string {
    return this.code;
  }
}

/** The evaluated value of a cell: a raw value or an error. */
export type TngSheetResult = TngSheetValue | TngSheetError;

const ERRORS = new Map<string, TngSheetError>();
/** Returns the shared error value for a code. */
export function tngSheetError(code: TngSheetErrorCode): TngSheetError {
  let e = ERRORS.get(code);
  if (!e) {
    e = new TngSheetError(code);
    ERRORS.set(code, e);
  }
  return e;
}

/** True when the value is a formula error. */
export function tngIsSheetError(v: unknown): v is TngSheetError {
  return v instanceof TngSheetError;
}

const E_DIV0 = tngSheetError('#DIV/0!');
const E_REF = tngSheetError('#REF!');
const E_NAME = tngSheetError('#NAME?');
const E_VALUE = tngSheetError('#VALUE!');
const E_CYCLE = tngSheetError('#CYCLE!');
const E_NA = tngSheetError('#N/A');
const E_NUM = tngSheetError('#NUM!');
const E_ERROR = tngSheetError('#ERROR!');
export { E_CYCLE as TNG_SHEET_CYCLE };

const ERROR_CODES: readonly TngSheetErrorCode[] = ['#DIV/0!', '#REF!', '#NAME?', '#VALUE!', '#CYCLE!', '#N/A', '#NUM!', '#ERROR!'];

/** Largest column index (XFD) and row index a reference may have. */
export const TNG_SHEET_MAX_COL = 16383;
export const TNG_SHEET_MAX_ROW = 1048575;

// ---------------------------------------------------------------------------------------------
// Addresses
// ---------------------------------------------------------------------------------------------

/** The label of a zero-based column index: 0 gives A, 25 gives Z, 26 gives AA. */
export function tngColumnLabel(index: number): string {
  let n = Math.floor(index) + 1;
  if (!(n >= 1)) return '';
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** The zero-based index of a column label (A is 0), or -1 when the label is not letters. */
export function tngColumnIndex(label: string): number {
  const up = label.toUpperCase();
  if (!/^[A-Z]+$/.test(up)) return -1;
  let n = 0;
  for (let i = 0; i < up.length; i++) n = n * 26 + (up.charCodeAt(i) - 64);
  return n - 1;
}

/** The A1 address of a zero-based row and column. */
export function tngCellAddress(row: number, col: number): string {
  return tngColumnLabel(col) + (row + 1);
}

/** Parses `B3` or `$B$3` into zero-based row and column, or null. */
export function tngParseAddress(text: string): { row: number; col: number } | null {
  const m = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(text.trim());
  if (!m) return null;
  const col = tngColumnIndex(m[1]);
  const row = Number(m[2]) - 1;
  if (col < 0 || col > TNG_SHEET_MAX_COL || row < 0 || row > TNG_SHEET_MAX_ROW) return null;
  return { row, col };
}

// ---------------------------------------------------------------------------------------------
// Tokenizer
// ---------------------------------------------------------------------------------------------

interface RefInfo {
  row: number;
  col: number;
  absRow: boolean;
  absCol: boolean;
}

interface Tok {
  k: 'num' | 'str' | 'ref' | 'id' | 'op' | 'err' | 'end';
  text: string;
  num?: number;
  /** For a ref token: the parsed reference, or null when it is out of range (a #REF!). */
  ref?: RefInfo | null;
  start: number;
  end: number;
}

class SyntaxProblem extends Error {}

const MAX_LENGTH = 8192;
const MAX_DEPTH = 120;
const REF_RE = /^(\$?)([A-Za-z]{1,3})(\$?)(\d+)/;
const NUM_RE = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/;
const ID_RE = /^[A-Za-z_][A-Za-z0-9_.]*/;
const ERR_RE = /^#(DIV\/0!|REF!|NAME\?|VALUE!|CYCLE!|N\/A|NUM!|ERROR!)/;

function tokenize(src: string, offset = 0): Tok[] {
  if (src.length > MAX_LENGTH) throw new SyntaxProblem('Formula too long');
  const out: Tok[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const ch = src[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }
    const rest = src.slice(i, i + 400);
    const start = i + offset;
    if ((ch >= '0' && ch <= '9') || (ch === '.' && src[i + 1] >= '0' && src[i + 1] <= '9')) {
      const m = NUM_RE.exec(rest)!;
      out.push({ k: 'num', text: m[0], num: Number(m[0]), start, end: start + m[0].length });
      i += m[0].length;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      let s = '';
      let closed = false;
      while (j < n) {
        if (src[j] === '"') {
          if (src[j + 1] === '"') {
            s += '"';
            j += 2;
            continue;
          }
          closed = true;
          j++;
          break;
        }
        s += src[j++];
      }
      if (!closed) throw new SyntaxProblem('Unterminated string');
      out.push({ k: 'str', text: s, start, end: j + offset });
      i = j;
      continue;
    }
    if (ch === '#') {
      const m = ERR_RE.exec(rest);
      if (!m) throw new SyntaxProblem('Unknown error literal');
      out.push({ k: 'err', text: m[0], start, end: start + m[0].length });
      i += m[0].length;
      continue;
    }
    if (ch === '$' || /[A-Za-z_]/.test(ch)) {
      const rm = REF_RE.exec(rest);
      if (rm) {
        const after = src[i + rm[0].length];
        if (after !== '(' && !(after !== undefined && /[A-Za-z0-9_.]/.test(after))) {
          const col = tngColumnIndex(rm[2]);
          const row = Number(rm[4]) - 1;
          const ok = col >= 0 && col <= TNG_SHEET_MAX_COL && row >= 0 && row <= TNG_SHEET_MAX_ROW;
          out.push({
            k: 'ref',
            text: rm[0],
            ref: ok ? { row, col, absCol: rm[1] === '$', absRow: rm[3] === '$' } : null,
            start,
            end: start + rm[0].length,
          });
          i += rm[0].length;
          continue;
        }
      }
      const im = ID_RE.exec(rest);
      if (!im) throw new SyntaxProblem('Unexpected character ' + ch);
      out.push({ k: 'id', text: im[0], start, end: start + im[0].length });
      i += im[0].length;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === '<=' || two === '>=' || two === '<>') {
      out.push({ k: 'op', text: two, start, end: start + 2 });
      i += 2;
      continue;
    }
    if ('+-*/^&=<>(),:%;'.includes(ch)) {
      out.push({ k: 'op', text: ch === ';' ? ',' : ch, start, end: start + 1 });
      i++;
      continue;
    }
    throw new SyntaxProblem('Unexpected character ' + ch);
  }
  out.push({ k: 'end', text: '', start: n + offset, end: n + offset });
  return out;
}

// ---------------------------------------------------------------------------------------------
// Parser
// ---------------------------------------------------------------------------------------------

/** A reference to one cell inside a formula. */
export interface TngFormulaRef {
  type: 'ref';
  row: number;
  col: number;
  absRow: boolean;
  absCol: boolean;
}

/** A node of a parsed formula. */
export type TngFormulaNode =
  | { type: 'num'; value: number }
  | { type: 'str'; value: string }
  | { type: 'bool'; value: boolean }
  | { type: 'err'; code: TngSheetErrorCode }
  | TngFormulaRef
  | { type: 'range'; from: TngFormulaRef; to: TngFormulaRef }
  | { type: 'name'; name: string }
  | { type: 'unary'; op: '-' | '+'; operand: TngFormulaNode }
  | { type: 'percent'; operand: TngFormulaNode }
  | { type: 'binary'; op: string; left: TngFormulaNode; right: TngFormulaNode }
  | { type: 'call'; name: string; args: TngFormulaNode[] };

/** The cells and rectangles a formula reads. */
export interface TngFormulaRange {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

/** The result of parsing a formula. */
export interface TngParsedFormula {
  /** The syntax tree, or null when the text is not a valid formula. */
  ast: TngFormulaNode | null;
  /** A short message when the text could not be parsed. */
  error: string | null;
  /** Single cells the formula reads. */
  cells: { row: number; col: number }[];
  /** Rectangles the formula reads (normalised, inclusive). */
  ranges: TngFormulaRange[];
}

class Parser {
  private i = 0;
  private depth = 0;
  constructor(private readonly t: Tok[]) {}

  parse(): TngFormulaNode {
    const node = this.comparison();
    if (this.peek().k !== 'end') throw new SyntaxProblem('Unexpected ' + (this.peek().text || 'end'));
    return node;
  }

  private peek(): Tok {
    return this.t[this.i];
  }
  private isOp(...ops: string[]): boolean {
    const t = this.peek();
    return t.k === 'op' && ops.includes(t.text);
  }
  private next(): Tok {
    return this.t[this.i++];
  }

  private enter(): void {
    if (++this.depth > MAX_DEPTH) throw new SyntaxProblem('Formula nested too deeply');
  }

  private comparison(): TngFormulaNode {
    this.enter();
    let left = this.concat();
    while (this.isOp('=', '<>', '<', '>', '<=', '>=')) {
      const op = this.next().text;
      left = { type: 'binary', op, left, right: this.concat() };
    }
    this.depth--;
    return left;
  }

  private concat(): TngFormulaNode {
    let left = this.additive();
    while (this.isOp('&')) {
      this.next();
      left = { type: 'binary', op: '&', left, right: this.additive() };
    }
    return left;
  }

  private additive(): TngFormulaNode {
    let left = this.multiplicative();
    while (this.isOp('+', '-')) {
      const op = this.next().text;
      left = { type: 'binary', op, left, right: this.multiplicative() };
    }
    return left;
  }

  private multiplicative(): TngFormulaNode {
    let left = this.power();
    while (this.isOp('*', '/')) {
      const op = this.next().text;
      left = { type: 'binary', op, left, right: this.power() };
    }
    return left;
  }

  private power(): TngFormulaNode {
    let left = this.unary();
    while (this.isOp('^')) {
      this.next();
      left = { type: 'binary', op: '^', left, right: this.unary() };
    }
    return left;
  }

  private unary(): TngFormulaNode {
    if (this.isOp('-', '+')) {
      const op = this.next().text as '-' | '+';
      this.enter();
      const operand = this.unary();
      this.depth--;
      return { type: 'unary', op, operand };
    }
    let e = this.primary();
    while (this.isOp('%')) {
      this.next();
      e = { type: 'percent', operand: e };
    }
    return e;
  }

  private refNode(tok: Tok): TngFormulaRef | null {
    if (!tok.ref) return null;
    return { type: 'ref', ...tok.ref };
  }

  private primary(): TngFormulaNode {
    const t = this.next();
    switch (t.k) {
      case 'num':
        return { type: 'num', value: t.num! };
      case 'str':
        return { type: 'str', value: t.text };
      case 'err':
        return { type: 'err', code: t.text as TngSheetErrorCode };
      case 'ref': {
        const from = this.refNode(t);
        if (this.isOp(':')) {
          this.next();
          const t2 = this.next();
          if (t2.k !== 'ref') throw new SyntaxProblem('A range needs a cell after the colon');
          const to = this.refNode(t2);
          if (!from || !to) return { type: 'err', code: '#REF!' };
          return { type: 'range', from, to };
        }
        return from ?? { type: 'err', code: '#REF!' };
      }
      case 'id': {
        if (this.isOp('(')) {
          this.next();
          const args: TngFormulaNode[] = [];
          if (!this.isOp(')')) {
            for (;;) {
              args.push(this.comparison());
              if (this.isOp(',')) {
                this.next();
                continue;
              }
              break;
            }
          }
          if (!this.isOp(')')) throw new SyntaxProblem('Missing closing parenthesis');
          this.next();
          return { type: 'call', name: t.text.toUpperCase(), args };
        }
        const up = t.text.toUpperCase();
        if (up === 'TRUE') return { type: 'bool', value: true };
        if (up === 'FALSE') return { type: 'bool', value: false };
        return { type: 'name', name: t.text };
      }
      case 'op':
        if (t.text === '(') {
          const inner = this.comparison();
          if (!this.isOp(')')) throw new SyntaxProblem('Missing closing parenthesis');
          this.next();
          return inner;
        }
        throw new SyntaxProblem('Unexpected ' + t.text);
      default:
        throw new SyntaxProblem('Unexpected end of formula');
    }
  }
}

function collect(node: TngFormulaNode, cells: { row: number; col: number }[], ranges: TngFormulaRange[]): void {
  switch (node.type) {
    case 'ref':
      cells.push({ row: node.row, col: node.col });
      break;
    case 'range':
      ranges.push({
        r1: Math.min(node.from.row, node.to.row),
        c1: Math.min(node.from.col, node.to.col),
        r2: Math.max(node.from.row, node.to.row),
        c2: Math.max(node.from.col, node.to.col),
      });
      break;
    case 'unary':
    case 'percent':
      collect(node.operand, cells, ranges);
      break;
    case 'binary':
      collect(node.left, cells, ranges);
      collect(node.right, cells, ranges);
      break;
    case 'call':
      for (const a of node.args) collect(a, cells, ranges);
      break;
  }
}

/** Parses a formula (with or without the leading `=`) into a syntax tree and the cells it reads. Never throws. */
export function tngParseFormula(source: string): TngParsedFormula {
  const text = source.startsWith('=') ? source.slice(1) : source;
  try {
    const ast = new Parser(tokenize(text)).parse();
    const cells: { row: number; col: number }[] = [];
    const ranges: TngFormulaRange[] = [];
    collect(ast, cells, ranges);
    return { ast, error: null, cells, ranges };
  } catch (e) {
    return { ast: null, error: e instanceof SyntaxProblem ? e.message : 'Invalid formula', cells: [], ranges: [] };
  }
}

/**
 * Moves the relative references of a formula by a number of rows and columns, the way copy and fill do
 * (`$A$1` stays, `A1` moves). A reference that would leave the sheet becomes `#REF!`. Text that is not a formula is returned unchanged.
 */
export function tngShiftFormula(formula: string, dRow: number, dCol: number): string {
  if (!formula.startsWith('=') || (dRow === 0 && dCol === 0)) return formula;
  let toks: Tok[];
  try {
    toks = tokenize(formula.slice(1), 1);
  } catch {
    return formula;
  }
  let out = '';
  let pos = 0;
  for (const t of toks) {
    if (t.k !== 'ref' || !t.ref) continue;
    const row = t.ref.absRow ? t.ref.row : t.ref.row + dRow;
    const col = t.ref.absCol ? t.ref.col : t.ref.col + dCol;
    out += formula.slice(pos, t.start);
    if (row < 0 || row > TNG_SHEET_MAX_ROW || col < 0 || col > TNG_SHEET_MAX_COL) out += '#REF!';
    else out += (t.ref.absCol ? '$' : '') + tngColumnLabel(col) + (t.ref.absRow ? '$' : '') + (row + 1);
    pos = t.end;
  }
  return out + formula.slice(pos);
}

// ---------------------------------------------------------------------------------------------
// Evaluator
// ---------------------------------------------------------------------------------------------

/** What the evaluator needs from the sheet. */
export interface TngSheetContext {
  /** The evaluated value of a cell. */
  cell(row: number, col: number): TngSheetResult;
  /** Number of rows and columns of the sheet; a reference beyond them is #REF! (Infinity when unbounded). */
  readonly rows: number;
  readonly cols: number;
  /** Last row and column that can hold content; ranges are only walked up to here. */
  readonly lastRow: number;
  readonly lastCol: number;
  /** Current time in milliseconds since the epoch (for TODAY and NOW). */
  now(): number;
}

class RangeVal {
  constructor(
    readonly r1: number,
    readonly c1: number,
    readonly r2: number,
    readonly c2: number,
  ) {}
}
type Val = TngSheetResult | RangeVal;

const NUMBER_TEXT = /^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/;

function numToText(n: number): string {
  return String(Number(n.toPrecision(15)));
}

function toText(v: TngSheetResult): string | TngSheetError {
  if (v instanceof TngSheetError) return v;
  if (v === null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return numToText(v);
}

function toNum(v: TngSheetResult): number | TngSheetError {
  if (v instanceof TngSheetError) return v;
  if (v === null) return 0;
  if (typeof v === 'number') return Number.isFinite(v) ? v : E_NUM;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const s = v.trim();
  if (NUMBER_TEXT.test(s)) return Number(s);
  if (/^[+-]?(\d+\.?\d*|\.\d+)%$/.test(s)) return Number(s.slice(0, -1)) / 100;
  return E_VALUE;
}

function toBool(v: TngSheetResult): boolean | TngSheetError {
  if (v instanceof TngSheetError) return v;
  if (v === null) return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  const up = v.trim().toUpperCase();
  if (up === 'TRUE') return true;
  if (up === 'FALSE') return false;
  return E_VALUE;
}

function rank(v: string | number | boolean): number {
  return typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2;
}

/** Orders two values like a spreadsheet: numbers before text before booleans, text without case. */
function compare(a: Exclude<TngSheetResult, TngSheetError>, b: Exclude<TngSheetResult, TngSheetError>): number {
  if (a === null && b === null) return 0;
  if (a === null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
  if (b === null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
  const ra = rank(a);
  const rb = rank(b);
  if (ra !== rb) return ra < rb ? -1 : 1;
  if (typeof a === 'string') {
    const x = a.toLowerCase();
    const y = (b as string).toLowerCase();
    return x < y ? -1 : x > y ? 1 : 0;
  }
  return a < (b as number | boolean) ? -1 : a > (b as number | boolean) ? 1 : 0;
}

function finite(n: number): number | TngSheetError {
  return Number.isFinite(n) ? n : E_NUM;
}

function roundHalfAway(x: number, digits: number): number {
  const f = Math.pow(10, digits);
  const scaled = Number((Math.abs(x) * f).toPrecision(15));
  return (Math.sign(x) * Math.round(scaled)) / f;
}

function serialDay(ms: number, withTime: boolean): number {
  const d = new Date(ms);
  const local = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), withTime ? d.getHours() : 0, withTime ? d.getMinutes() : 0, withTime ? d.getSeconds() : 0);
  return local / 86400000 + 25569;
}

type Fn = (args: TngFormulaNode[], ctx: TngSheetContext) => Val;

function scalar(v: Val, ctx: TngSheetContext): TngSheetResult {
  if (v instanceof RangeVal) {
    if (v.r1 === v.r2 && v.c1 === v.c2) return ctx.cell(v.r1, v.c1);
    return E_VALUE;
  }
  return v;
}

function ev(n: TngFormulaNode, ctx: TngSheetContext): TngSheetResult {
  return scalar(evalNode(n, ctx), ctx);
}

/** Calls fn for every cell of a range that can hold content; stops when fn returns an error. */
function eachCell(r: RangeVal, ctx: TngSheetContext, fn: (v: TngSheetResult) => TngSheetError | void): TngSheetError | void {
  const r2 = Math.min(r.r2, ctx.lastRow);
  const c2 = Math.min(r.c2, ctx.lastCol);
  for (let row = r.r1; row <= r2; row++) {
    for (let col = r.c1; col <= c2; col++) {
      const e = fn(ctx.cell(row, col));
      if (e) return e;
    }
  }
}

function numbersOf(args: TngFormulaNode[], ctx: TngSheetContext): number[] | TngSheetError {
  const out: number[] = [];
  for (const a of args) {
    const v = evalNode(a, ctx);
    if (v instanceof RangeVal) {
      const e = eachCell(v, ctx, (x) => {
        if (x instanceof TngSheetError) return x;
        if (typeof x === 'number') out.push(x);
        return undefined;
      });
      if (e) return e;
    } else if (a.type === 'ref') {
      if (v instanceof TngSheetError) return v;
      if (typeof v === 'number') out.push(v);
    } else {
      const n = toNum(v);
      if (n instanceof TngSheetError) return n;
      out.push(n);
    }
  }
  return out;
}

function flatten(args: TngFormulaNode[], ctx: TngSheetContext): TngSheetResult[] {
  const out: TngSheetResult[] = [];
  for (const a of args) {
    const v = evalNode(a, ctx);
    if (v instanceof RangeVal) eachCell(v, ctx, (x) => void out.push(x));
    else out.push(v);
  }
  return out;
}

function bools(args: TngFormulaNode[], ctx: TngSheetContext): boolean[] | TngSheetError {
  const out: boolean[] = [];
  for (const a of args) {
    const v = evalNode(a, ctx);
    if (v instanceof RangeVal) {
      const e = eachCell(v, ctx, (x) => {
        if (x instanceof TngSheetError) return x;
        if (typeof x === 'boolean') out.push(x);
        else if (typeof x === 'number') out.push(x !== 0);
        return undefined;
      });
      if (e) return e;
    } else {
      const b = toBool(v);
      if (b instanceof TngSheetError) return b;
      out.push(b);
    }
  }
  return out.length ? out : E_VALUE;
}

function unary1(args: TngFormulaNode[], ctx: TngSheetContext, f: (n: number) => number | TngSheetError): Val {
  const n = toNum(ev(args[0], ctx));
  if (n instanceof TngSheetError) return n;
  return f(n);
}

function text1(args: TngFormulaNode[], ctx: TngSheetContext, f: (s: string) => TngSheetResult): Val {
  const s = toText(ev(args[0], ctx));
  if (s instanceof TngSheetError) return s;
  return f(s);
}

const FUNCTIONS: Record<string, { min: number; max: number; fn: Fn }> = {
  SUM: { min: 1, max: 255, fn: (a, c) => { const n = numbersOf(a, c); return n instanceof TngSheetError ? n : finite(n.reduce((s, x) => s + x, 0)); } },
  AVERAGE: { min: 1, max: 255, fn: (a, c) => { const n = numbersOf(a, c); if (n instanceof TngSheetError) return n; return n.length ? finite(n.reduce((s, x) => s + x, 0) / n.length) : E_DIV0; } },
  MIN: { min: 1, max: 255, fn: (a, c) => { const n = numbersOf(a, c); if (n instanceof TngSheetError) return n; let m = Infinity; for (const x of n) if (x < m) m = x; return n.length ? m : 0; } },
  MAX: { min: 1, max: 255, fn: (a, c) => { const n = numbersOf(a, c); if (n instanceof TngSheetError) return n; let m = -Infinity; for (const x of n) if (x > m) m = x; return n.length ? m : 0; } },
  COUNT: {
    min: 1,
    max: 255,
    fn: (a, c) => {
      let k = 0;
      for (const node of a) {
        const v = evalNode(node, c);
        if (v instanceof RangeVal) eachCell(v, c, (x) => void (typeof x === 'number' && k++));
        else if (node.type === 'ref') {
          if (typeof v === 'number') k++;
        } else if (!(toNum(v) instanceof TngSheetError) && v !== null) k++;
      }
      return k;
    },
  },
  COUNTA: { min: 1, max: 255, fn: (a, c) => flatten(a, c).filter((x) => x !== null).length },
  ROUND: {
    min: 1,
    max: 2,
    fn: (a, c) => {
      const x = toNum(ev(a[0], c));
      if (x instanceof TngSheetError) return x;
      const d = a[1] ? toNum(ev(a[1], c)) : 0;
      if (d instanceof TngSheetError) return d;
      return finite(roundHalfAway(x, Math.trunc(d)));
    },
  },
  ABS: { min: 1, max: 1, fn: (a, c) => unary1(a, c, Math.abs) },
  SQRT: { min: 1, max: 1, fn: (a, c) => unary1(a, c, (n) => (n < 0 ? E_NUM : Math.sqrt(n))) },
  POWER: { min: 2, max: 2, fn: (a, c) => power(ev(a[0], c), ev(a[1], c)) },
  IF: {
    min: 2,
    max: 3,
    fn: (a, c) => {
      const cond = toBool(ev(a[0], c));
      if (cond instanceof TngSheetError) return cond;
      if (cond) return evalNode(a[1], c);
      return a[2] ? evalNode(a[2], c) : false;
    },
  },
  IFERROR: {
    min: 2,
    max: 2,
    fn: (a, c) => {
      const v = evalNode(a[0], c);
      const s = v instanceof RangeVal ? scalar(v, c) : v;
      return s instanceof TngSheetError ? evalNode(a[1], c) : s;
    },
  },
  AND: { min: 1, max: 255, fn: (a, c) => { const b = bools(a, c); return b instanceof TngSheetError ? b : b.every(Boolean); } },
  OR: { min: 1, max: 255, fn: (a, c) => { const b = bools(a, c); return b instanceof TngSheetError ? b : b.some(Boolean); } },
  NOT: { min: 1, max: 1, fn: (a, c) => { const b = toBool(ev(a[0], c)); return b instanceof TngSheetError ? b : !b; } },
  CONCAT: { min: 1, max: 255, fn: (a, c) => concatAll(a, c) },
  CONCATENATE: { min: 1, max: 255, fn: (a, c) => concatAll(a, c) },
  LEN: { min: 1, max: 1, fn: (a, c) => text1(a, c, (s) => s.length) },
  UPPER: { min: 1, max: 1, fn: (a, c) => text1(a, c, (s) => s.toUpperCase()) },
  LOWER: { min: 1, max: 1, fn: (a, c) => text1(a, c, (s) => s.toLowerCase()) },
  TODAY: { min: 0, max: 0, fn: (_a, c) => Math.floor(serialDay(c.now(), false)) },
  NOW: { min: 0, max: 0, fn: (_a, c) => serialDay(c.now(), true) },
  VLOOKUP: { min: 3, max: 4, fn: vlookup },
};

function concatAll(a: TngFormulaNode[], c: TngSheetContext): Val {
  let s = '';
  for (const v of flatten(a, c)) {
    const t = toText(v);
    if (t instanceof TngSheetError) return t;
    s += t;
  }
  return s;
}

function vlookup(a: TngFormulaNode[], c: TngSheetContext): Val {
  const key = ev(a[0], c);
  if (key instanceof TngSheetError) return key;
  const table = evalNode(a[1], c);
  if (!(table instanceof RangeVal)) return E_VALUE;
  const idx = toNum(ev(a[2], c));
  if (idx instanceof TngSheetError) return idx;
  const col = Math.trunc(idx);
  if (col < 1) return E_VALUE;
  if (table.c1 + col - 1 > table.c2) return E_REF;
  let exact = false;
  if (a[3]) {
    const approx = toBool(ev(a[3], c));
    if (approx instanceof TngSheetError) return approx;
    exact = !approx;
  }
  const last = Math.min(table.r2, c.lastRow);
  let found = -1;
  for (let r = table.r1; r <= last; r++) {
    const v = c.cell(r, table.c1);
    if (v instanceof TngSheetError) continue;
    if (exact) {
      if (v !== null && key !== null && rank(v) === rank(key) && compare(v, key) === 0) {
        found = r;
        break;
      }
    } else {
      if (v === null || key === null || rank(v) !== rank(key)) continue;
      if (compare(v, key) <= 0) found = r;
      else break;
    }
  }
  if (found < 0) return E_NA;
  const out = c.cell(found, table.c1 + col - 1);
  return out === null ? 0 : out;
}

function power(a: TngSheetResult, b: TngSheetResult): TngSheetResult {
  const x = toNum(a);
  if (x instanceof TngSheetError) return x;
  const y = toNum(b);
  if (y instanceof TngSheetError) return y;
  if (x === 0 && y < 0) return E_DIV0;
  if (x === 0 && y === 0) return E_NUM;
  const r = Math.pow(x, y);
  return Number.isFinite(r) ? r : E_NUM;
}

function evalNode(n: TngFormulaNode, ctx: TngSheetContext): Val {
  switch (n.type) {
    case 'num':
    case 'str':
    case 'bool':
      return n.value;
    case 'err':
      return tngSheetError(n.code);
    case 'name':
      return E_NAME;
    case 'ref':
      if (n.row >= ctx.rows || n.col >= ctx.cols) return E_REF;
      return ctx.cell(n.row, n.col);
    case 'range': {
      const r1 = Math.min(n.from.row, n.to.row);
      const r2 = Math.max(n.from.row, n.to.row);
      const c1 = Math.min(n.from.col, n.to.col);
      const c2 = Math.max(n.from.col, n.to.col);
      if (r2 >= ctx.rows || c2 >= ctx.cols) return E_REF;
      return new RangeVal(r1, c1, r2, c2);
    }
    case 'unary': {
      const v = toNum(ev(n.operand, ctx));
      if (v instanceof TngSheetError) return v;
      return n.op === '-' ? 0 - v : v;
    }
    case 'percent': {
      const v = toNum(ev(n.operand, ctx));
      return v instanceof TngSheetError ? v : v / 100;
    }
    case 'binary':
      return binary(n.op, ev(n.left, ctx), ev(n.right, ctx));
    case 'call': {
      const f = FUNCTIONS[n.name];
      if (!f) return E_NAME;
      if (n.args.length < f.min || n.args.length > f.max) return E_VALUE;
      return f.fn(n.args, ctx);
    }
  }
}

function binary(op: string, a: TngSheetResult, b: TngSheetResult): TngSheetResult {
  if (a instanceof TngSheetError) return a;
  if (b instanceof TngSheetError) return b;
  switch (op) {
    case '&': {
      const x = toText(a);
      const y = toText(b);
      return x instanceof TngSheetError ? x : y instanceof TngSheetError ? y : x + y;
    }
    case '=':
      return compare(a, b) === 0;
    case '<>':
      return compare(a, b) !== 0;
    case '<':
      return compare(a, b) < 0;
    case '>':
      return compare(a, b) > 0;
    case '<=':
      return compare(a, b) <= 0;
    case '>=':
      return compare(a, b) >= 0;
    case '^':
      return power(a, b);
  }
  const x = toNum(a);
  if (x instanceof TngSheetError) return x;
  const y = toNum(b);
  if (y instanceof TngSheetError) return y;
  switch (op) {
    case '+':
      return finite(x + y);
    case '-':
      return finite(x - y);
    case '*':
      return finite(x * y);
    case '/':
      return y === 0 ? E_DIV0 : finite(x / y);
  }
  return E_ERROR;
}

/** Evaluates a parsed formula against a sheet. Never throws; problems come back as error values. */
export function tngEvaluateFormula(ast: TngFormulaNode | null, ctx: TngSheetContext): TngSheetResult {
  if (!ast) return E_ERROR;
  try {
    const v = scalar(evalNode(ast, ctx), ctx);
    return v === null ? 0 : v;
  } catch {
    return E_ERROR;
  }
}

/** The error codes that exist, for tests and documentation. */
export const TNG_SHEET_ERROR_CODES = ERROR_CODES;
