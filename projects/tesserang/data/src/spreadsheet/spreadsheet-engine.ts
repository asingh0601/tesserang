import {
  TNG_SHEET_CYCLE,
  TngFormulaNode,
  TngFormulaRange,
  TngSheetContext,
  TngSheetResult,
  TngSheetValue,
  tngEvaluateFormula,
  tngParseFormula,
  tngSheetError,
} from './spreadsheet-formula';

const STRIDE = 65536;
const E_ERROR = tngSheetError('#ERROR!');

/** A raw edit of one cell. */
export interface TngSheetEdit {
  row: number;
  col: number;
  value: TngSheetValue;
}

/** A change that was applied, with the value it replaced (used for undo). */
export interface TngSheetChange {
  row: number;
  col: number;
  before: TngSheetValue;
  after: TngSheetValue;
}

interface Entry {
  ast: TngFormulaNode | null;
  cells: number[];
  ranges: TngFormulaRange[];
}

function isFormula(v: unknown): v is string {
  return typeof v === 'string' && v.charCodeAt(0) === 61;
}

function lowerBound(a: number[], x: number): number {
  let lo = 0;
  let hi = a.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (a[mid] < x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * The calculation core of the spreadsheet: it keeps the parsed formulas, the values they produced and a dependency
 * index, and recalculates only the formulas that depend on a change, in topological order. Formulas in a cycle
 * (including a cell that reads itself) get `#CYCLE!`.
 */
export class TngSheetEngine {
  /** The raw data the engine works on (replaced, never mutated, by `apply`). */
  data: TngSheetValue[][] = [];
  /** Sheet size for `#REF!` checks. */
  bounds = { rows: Infinity, cols: Infinity };
  /** Clock used by TODAY and NOW. */
  clock: () => number = () => Date.now();

  private readonly formulas = new Map<number, Entry>();
  private readonly values = new Map<number, TngSheetResult>();
  private readonly singleDeps = new Map<number, Set<number>>();
  private readonly rangeFormulas = new Set<number>();
  private widest = -1;

  private readonly ctx: TngSheetContext;

  constructor() {
    const engine = this;
    this.ctx = {
      cell: (r, c) => engine.value(r, c),
      get rows() {
        return engine.bounds.rows;
      },
      get cols() {
        return engine.bounds.cols;
      },
      get lastRow() {
        return engine.data.length - 1;
      },
      get lastCol() {
        return engine.widest;
      },
      now: () => engine.clock(),
    };
  }

  /** Replaces all data, parses every formula and calculates the whole sheet. */
  load(data: TngSheetValue[][], bounds?: { rows: number; cols: number }): void {
    this.data = data;
    if (bounds) this.bounds = bounds;
    this.formulas.clear();
    this.values.clear();
    this.singleDeps.clear();
    this.rangeFormulas.clear();
    this.widest = -1;
    const byCol = new Map<number, number[]>();
    for (let r = 0; r < data.length; r++) {
      const row = data[r];
      if (!row) continue;
      if (row.length - 1 > this.widest) this.widest = row.length - 1;
      for (let c = 0; c < row.length; c++) {
        const v = row[c];
        if (isFormula(v)) {
          this.register(r * STRIDE + c, v);
          let list = byCol.get(c);
          if (!list) byCol.set(c, (list = []));
          list.push(r);
        }
      }
    }
    // Edges between formulas: source (a formula that is read) -> reader.
    const indeg = new Map<number, number>();
    const out = new Map<number, number[]>();
    for (const f of this.formulas.keys()) indeg.set(f, 0);
    for (const [f, e] of this.formulas) {
      const sources = new Set<number>();
      for (const k of e.cells) if (this.formulas.has(k)) sources.add(k);
      for (const rg of e.ranges) {
        const last = Math.min(rg.c2, this.widest);
        for (let c = rg.c1; c <= last; c++) {
          const rows = byCol.get(c);
          if (!rows) continue;
          for (let i = lowerBound(rows, rg.r1); i < rows.length && rows[i] <= rg.r2; i++) sources.add(rows[i] * STRIDE + c);
        }
      }
      for (const s of sources) {
        let list = out.get(s);
        if (!list) out.set(s, (list = []));
        list.push(f);
        indeg.set(f, (indeg.get(f) ?? 0) + 1);
      }
    }
    this.run(indeg, out);
  }

  /** The raw content of a cell (empty text counts as empty). */
  raw(row: number, col: number): TngSheetValue {
    const v = this.data[row]?.[col];
    return v === undefined || v === '' ? null : v;
  }

  /** True when the cell holds a formula. */
  isFormula(row: number, col: number): boolean {
    return isFormula(this.data[row]?.[col]);
  }

  /** The evaluated value of a cell. */
  value(row: number, col: number): TngSheetResult {
    const v = this.data[row]?.[col];
    if (v === undefined || v === '') return null;
    if (isFormula(v)) return this.values.get(row * STRIDE + col) ?? TNG_SHEET_CYCLE;
    return v;
  }

  /** Number of rows and the widest row of the data. */
  extent(): { rows: number; cols: number } {
    return { rows: this.data.length, cols: this.widest + 1 };
  }

  /**
   * Writes raw values, recalculates what depends on them and returns the new data array (rows that changed are
   * copied, the rest is shared) with the list of effective changes.
   */
  apply(edits: readonly TngSheetEdit[]): { data: TngSheetValue[][]; changes: TngSheetChange[] } {
    const rows = this.data.slice();
    const copied = new Set<number>();
    const changes: TngSheetChange[] = [];
    const keys: number[] = [];
    for (const e of edits) {
      if (e.row < 0 || e.col < 0 || e.row >= STRIDE * 16 || e.col >= STRIDE) continue;
      while (rows.length <= e.row) rows.push([]);
      if (!copied.has(e.row)) {
        rows[e.row] = (rows[e.row] ?? []).slice();
        copied.add(e.row);
      }
      const row = rows[e.row];
      while (row.length <= e.col) row.push(null);
      const before = row[e.col] === '' ? null : row[e.col];
      const after = e.value === '' || e.value === undefined ? null : e.value;
      if (Object.is(before, after)) continue;
      row[e.col] = after;
      changes.push({ row: e.row, col: e.col, before, after });
      keys.push(e.row * STRIDE + e.col);
      if (e.col > this.widest) this.widest = e.col;
    }
    this.data = rows;
    for (const k of keys) {
      this.unregister(k);
      const v = rows[Math.floor(k / STRIDE)][k % STRIDE];
      if (isFormula(v)) this.register(k, v);
    }
    if (keys.length) this.recalc(keys);
    return { data: rows, changes };
  }

  // -------------------------------------------------------------------------------------------

  private register(key: number, src: string): void {
    const p = tngParseFormula(src);
    const cells = p.cells.map((c) => c.row * STRIDE + c.col);
    this.formulas.set(key, { ast: p.ast, cells, ranges: p.ranges });
    for (const k of cells) {
      let s = this.singleDeps.get(k);
      if (!s) this.singleDeps.set(k, (s = new Set()));
      s.add(key);
    }
    if (p.ranges.length) this.rangeFormulas.add(key);
  }

  private unregister(key: number): void {
    const e = this.formulas.get(key);
    if (!e) return;
    for (const k of e.cells) {
      const s = this.singleDeps.get(k);
      if (s) {
        s.delete(key);
        if (!s.size) this.singleDeps.delete(k);
      }
    }
    this.rangeFormulas.delete(key);
    this.formulas.delete(key);
    this.values.delete(key);
  }

  /** Formulas that read the given cell, directly or through a range. */
  private dependentsOf(key: number): Set<number> {
    const out = new Set<number>(this.singleDeps.get(key));
    if (this.rangeFormulas.size) {
      const row = Math.floor(key / STRIDE);
      const col = key % STRIDE;
      for (const f of this.rangeFormulas) {
        for (const rg of this.formulas.get(f)!.ranges) {
          if (row >= rg.r1 && row <= rg.r2 && col >= rg.c1 && col <= rg.c2) {
            out.add(f);
            break;
          }
        }
      }
    }
    return out;
  }

  /** Recalculates the formulas that depend on the changed cells (and the changed formulas themselves). */
  private recalc(changed: number[]): void {
    const dirty = new Set<number>();
    const indeg = new Map<number, number>();
    const out = new Map<number, number[]>();
    const queue = [...new Set(changed)];
    for (const k of queue) {
      if (this.formulas.has(k)) {
        dirty.add(k);
        indeg.set(k, 0);
      }
    }
    for (let i = 0; i < queue.length; i++) {
      const g = queue[i];
      const gFormula = dirty.has(g);
      for (const f of this.dependentsOf(g)) {
        if (!dirty.has(f)) {
          dirty.add(f);
          indeg.set(f, 0);
          queue.push(f);
        }
        if (gFormula) {
          let list = out.get(g);
          if (!list) out.set(g, (list = []));
          list.push(f);
          indeg.set(f, (indeg.get(f) ?? 0) + 1);
        }
      }
    }
    this.run(indeg, out);
  }

  /** Kahn's algorithm: evaluates formulas whose inputs are ready; whatever is left is part of (or behind) a cycle. */
  private run(indeg: Map<number, number>, out: Map<number, number[]>): void {
    const ready: number[] = [];
    for (const [k, d] of indeg) if (d === 0) ready.push(k);
    let done = 0;
    for (let i = 0; i < ready.length; i++) {
      const k = ready[i];
      this.values.set(k, this.evaluate(k));
      done++;
      const next = out.get(k);
      if (!next) continue;
      for (const f of next) {
        const d = (indeg.get(f) ?? 1) - 1;
        indeg.set(f, d);
        if (d === 0) ready.push(f);
      }
    }
    if (done < indeg.size) {
      for (const [k, d] of indeg) if (d > 0) this.values.set(k, TNG_SHEET_CYCLE);
    }
  }

  private evaluate(key: number): TngSheetResult {
    const e = this.formulas.get(key);
    if (!e || !e.ast) return E_ERROR;
    return tngEvaluateFormula(e.ast, this.ctx);
  }
}

/** Options of `tngEvaluateSheet`. */
export interface TngEvaluateOptions {
  /** Number of rows and columns of the sheet; references beyond them give #REF!. */
  rows?: number;
  cols?: number;
  /** Clock for TODAY and NOW (milliseconds since the epoch). */
  now?: () => number;
}

/** Evaluates a whole sheet of raw values: every formula cell is replaced by its result (errors are `TngSheetError`). */
export function tngEvaluateSheet(data: readonly (readonly TngSheetValue[])[], options: TngEvaluateOptions = {}): TngSheetResult[][] {
  const engine = new TngSheetEngine();
  if (options.now) engine.clock = options.now;
  engine.load(
    data.map((r) => r.slice()),
    { rows: options.rows ?? Infinity, cols: options.cols ?? Infinity },
  );
  return data.map((row, r) => row.map((_, c) => engine.value(r, c)));
}
