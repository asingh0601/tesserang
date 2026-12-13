import { TngSheetResult, TngSheetValue, tngIsSheetError, tngShiftFormula } from './spreadsheet-formula';

// ---------------------------------------------------------------------------------------------
// Text <-> TSV
// ---------------------------------------------------------------------------------------------

/**
 * Parses tab separated text (what Excel and Google Sheets put on the clipboard) into rows of fields.
 * Quoted fields may hold tabs, line breaks and doubled quotes; a stray quote is kept as text; `\r\n`, `\n` and `\r`
 * all end a row, and one trailing line break does not create an extra row.
 */
export function tngParseTsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  const n = text.length;
  let i = 0;
  let atFieldStart = true;
  const closingQuote = (from: number): number => {
    for (let j = from; j < n; j++) {
      if (text[j] === '"') {
        if (text[j + 1] === '"') j++;
        else return j;
      }
    }
    return -1;
  };
  while (i < n) {
    const ch = text[i];
    if (ch === '"' && atFieldStart) {
      const close = closingQuote(i + 1);
      if (close >= 0) {
        field += text.slice(i + 1, close).replace(/""/g, '"');
        i = close + 1;
        atFieldStart = false;
        continue;
      }
    }
    if (ch === '\t') {
      row.push(field);
      field = '';
      atFieldStart = true;
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      atFieldStart = true;
      i += ch === '\r' && text[i + 1] === '\n' ? 2 : 1;
    } else {
      field += ch;
      atFieldStart = false;
      i++;
    }
  }
  if (field !== '' || row.length > 0 || !atFieldStart) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function fieldText(v: TngSheetResult | undefined): string {
  if (v === null || v === undefined) return '';
  if (tngIsSheetError(v)) return v.code;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return String(v);
}

/** Writes rows of values as tab separated text; fields that hold tabs, line breaks or quotes are quoted. */
export function tngToTsv(rows: readonly (readonly (TngSheetResult | undefined)[])[]): string {
  return rows
    .map((row) =>
      row
        .map((v) => {
          const s = fieldText(v);
          return /[\t\n\r"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        })
        .join('\t'),
    )
    .join('\n');
}

/** Turns what a user typed into a raw cell value: numbers, percentages and TRUE/FALSE become typed values, `=` text stays a formula. */
export function tngParseSheetInput(text: string): TngSheetValue {
  if (text === '') return null;
  if (text.charCodeAt(0) === 61) return text;
  const t = text.trim();
  if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t) && !/^[+-]?0\d/.test(t) && t.replace(/[^0-9]/g, '').length <= 15) return Number(t);
  if (/^[+-]?(\d+\.?\d*|\.\d+)%$/.test(t)) return Number(t.slice(0, -1)) / 100;
  const up = t.toUpperCase();
  if (up === 'TRUE') return true;
  if (up === 'FALSE') return false;
  return text;
}

/** The text a raw value is edited as: formulas and text as written, numbers as digits, booleans as TRUE or FALSE. */
export function tngRawToText(v: TngSheetValue): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return String(v);
}

// ---------------------------------------------------------------------------------------------
// Positions and ranges
// ---------------------------------------------------------------------------------------------

/** A cell position, zero based. */
export interface TngSheetPos {
  row: number;
  col: number;
}

/** A rectangle of cells, zero based, inclusive, with r1 <= r2 and c1 <= c2. */
export interface TngSheetRange {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

/** The rectangle between two corner cells, in any order. */
export function tngNormalizeRange(a: TngSheetPos, b: TngSheetPos): TngSheetRange {
  return { r1: Math.min(a.row, b.row), c1: Math.min(a.col, b.col), r2: Math.max(a.row, b.row), c2: Math.max(a.col, b.col) };
}

/** True when the range holds the cell. */
export function tngRangeContains(r: TngSheetRange, row: number, col: number): boolean {
  return row >= r.r1 && row <= r.r2 && col >= r.c1 && col <= r.c2;
}

/** True when any of the ranges holds the cell. */
export function tngRangesContain(ranges: readonly TngSheetRange[], row: number, col: number): boolean {
  for (const r of ranges) if (tngRangeContains(r, row, col)) return true;
  return false;
}

/** Number of rows and columns of a range. */
export function tngRangeSize(r: TngSheetRange): { rows: number; cols: number } {
  return { rows: r.r2 - r.r1 + 1, cols: r.c2 - r.c1 + 1 };
}

/** Moves a position into the grid. */
export function tngClampPos(p: TngSheetPos, rows: number, cols: number): TngSheetPos {
  return { row: Math.max(0, Math.min(rows - 1, p.row)), col: Math.max(0, Math.min(cols - 1, p.col)) };
}

/**
 * Where Ctrl+Arrow goes: from inside a block of filled cells to its last cell, otherwise to the next filled cell,
 * otherwise to the edge of the sheet.
 */
export function tngJumpEdge(pos: TngSheetPos, dRow: number, dCol: number, rows: number, cols: number, isEmpty: (row: number, col: number) => boolean): TngSheetPos {
  const inside = (r: number, c: number): boolean => r >= 0 && c >= 0 && r < rows && c < cols;
  let r = pos.row + dRow;
  let c = pos.col + dCol;
  if (!inside(r, c)) return pos;
  if (!isEmpty(pos.row, pos.col) && !isEmpty(r, c)) {
    while (inside(r + dRow, c + dCol) && !isEmpty(r + dRow, c + dCol)) {
      r += dRow;
      c += dCol;
    }
    return { row: r, col: c };
  }
  while (inside(r, c) && isEmpty(r, c)) {
    r += dRow;
    c += dCol;
  }
  return inside(r, c) ? { row: r, col: c } : { row: r - dRow, col: c - dCol };
}

/**
 * The cell Tab or Enter moves to inside a multi-cell selection: along the row (Tab) or down the column (Enter),
 * wrapping at the edge of the range. Returns null for a single cell.
 */
export function tngNextInRange(range: TngSheetRange, from: TngSheetPos, step: 1 | -1, along: 'row' | 'column'): TngSheetPos | null {
  const { rows, cols } = tngRangeSize(range);
  if (rows * cols <= 1) return null;
  const rel = { row: from.row - range.r1, col: from.col - range.c1 };
  let idx = along === 'row' ? rel.row * cols + rel.col : rel.col * rows + rel.row;
  const total = rows * cols;
  idx = (((idx + step) % total) + total) % total;
  return along === 'row' ? { row: range.r1 + Math.floor(idx / cols), col: range.c1 + (idx % cols) } : { row: range.r1 + (idx % rows), col: range.c1 + Math.floor(idx / rows) };
}

/** The A1 text of a range: `B2` for one cell, `B2:D5` otherwise. */
export function tngRangeAddress(r: TngSheetRange, label: (col: number) => string): string {
  const a = label(r.c1) + (r.r1 + 1);
  return r.r1 === r.r2 && r.c1 === r.c2 ? a : a + ':' + label(r.c2) + (r.r2 + 1);
}

// ---------------------------------------------------------------------------------------------
// Fill
// ---------------------------------------------------------------------------------------------

/** Where a fill drag from a source range ends up. */
export interface TngSheetFillTarget {
  /** The new cells only (not the source). */
  range: TngSheetRange;
  vertical: boolean;
  /** True when filling upwards or to the left. */
  backwards: boolean;
}

/** Works out which cells a fill drag covers; the axis with the larger overshoot wins. Null when the pointer is inside the source. */
export function tngFillTarget(src: TngSheetRange, to: TngSheetPos): TngSheetFillTarget | null {
  const dRow = to.row > src.r2 ? to.row - src.r2 : to.row < src.r1 ? to.row - src.r1 : 0;
  const dCol = to.col > src.c2 ? to.col - src.c2 : to.col < src.c1 ? to.col - src.c1 : 0;
  if (dRow === 0 && dCol === 0) return null;
  if (Math.abs(dRow) >= Math.abs(dCol)) {
    return dRow > 0
      ? { vertical: true, backwards: false, range: { r1: src.r2 + 1, r2: to.row, c1: src.c1, c2: src.c2 } }
      : { vertical: true, backwards: true, range: { r1: to.row, r2: src.r1 - 1, c1: src.c1, c2: src.c2 } };
  }
  return dCol > 0
    ? { vertical: false, backwards: false, range: { r1: src.r1, r2: src.r2, c1: src.c2 + 1, c2: to.col } }
    : { vertical: false, backwards: true, range: { r1: src.r1, r2: src.r2, c1: to.col, c2: src.c1 - 1 } };
}

function cleanNumber(n: number): number {
  return Number(n.toPrecision(15));
}

/**
 * The value at position `p` of a lane that continues `source`: p = source.length is the first cell after it, -1 the
 * first cell before it. Numbers (two or more) continue as a series, text ending in a number counts up, formulas
 * move their relative references, anything else repeats.
 */
export function tngFillValue(source: readonly TngSheetValue[], p: number): TngSheetValue {
  const n = source.length;
  const idx = ((p % n) + n) % n;
  const v = source[idx];
  if (n >= 2 && source.every((x) => typeof x === 'number')) {
    const nums = source as readonly number[];
    return cleanNumber(nums[0] + ((nums[n - 1] - nums[0]) / (n - 1)) * p);
  }
  if (typeof v === 'string' && v.charCodeAt(0) !== 61) {
    const parts = source.map((x) => (typeof x === 'string' ? /^(.*?)(\d+)$/.exec(x) : null));
    if (parts.every((m) => m && m[1] === parts[0]![1])) {
      const first = Number(parts[0]![2]);
      const step = n >= 2 ? (Number(parts[n - 1]![2]) - first) / (n - 1) : 1;
      const num = first + step * p;
      if (num >= 0 && Number.isInteger(num)) {
        const width = parts[0]![2].length;
        const digits = parts[0]![2].startsWith('0') ? String(num).padStart(width, '0') : String(num);
        return parts[0]![1] + digits;
      }
    }
  }
  return v;
}

/**
 * The raw values a fill drag writes: for every lane of the source (column when filling down, row when filling
 * sideways) the series continues into the target; formulas shift by how far they moved.
 */
export function tngFillEdits(src: TngSheetRange, target: TngSheetFillTarget, raw: (row: number, col: number) => TngSheetValue): { row: number; col: number; value: TngSheetValue }[] {
  const edits: { row: number; col: number; value: TngSheetValue }[] = [];
  const t = target.range;
  const laneStart = target.vertical ? src.c1 : src.r1;
  const laneEnd = target.vertical ? src.c2 : src.r2;
  for (let lane = laneStart; lane <= laneEnd; lane++) {
    const source: TngSheetValue[] = [];
    if (target.vertical) for (let r = src.r1; r <= src.r2; r++) source.push(raw(r, lane));
    else for (let c = src.c1; c <= src.c2; c++) source.push(raw(lane, c));
    const n = source.length;
    const from = target.vertical ? t.r1 : t.c1;
    const to = target.vertical ? t.r2 : t.c2;
    const origin = target.vertical ? src.r1 : src.c1;
    for (let pos = from; pos <= to; pos++) {
      const p = pos - origin;
      let value = tngFillValue(source, p);
      const srcIdx = ((p % n) + n) % n;
      const sv = source[srcIdx];
      if (typeof sv === 'string' && sv.charCodeAt(0) === 61 && value === sv) {
        const steps = p - srcIdx;
        value = tngShiftFormula(sv, target.vertical ? steps : 0, target.vertical ? 0 : steps);
      }
      edits.push(target.vertical ? { row: pos, col: lane, value } : { row: lane, col: pos, value });
    }
  }
  return edits;
}

// ---------------------------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------------------------

/** The number format of a cell. */
export type TngSheetFormat = 'general' | 'number' | 'percent' | 'currency' | 'date' | 'text';

/** How a cell looks. Everything is optional. */
export interface TngSheetStyle {
  bold?: boolean;
  italic?: boolean;
  align?: 'left' | 'center' | 'right';
  /** Text colour (hex, rgb(), hsl() or a colour name). */
  color?: string;
  /** Background colour (hex, rgb(), hsl() or a colour name). */
  background?: string;
  /** How a number is shown; text and general keep the value as it is. */
  format?: TngSheetFormat;
  /** Digits after the decimal point for number, percent and currency (defaults: 2, 0 and 2). */
  decimals?: number;
}

const COLOR_RE = /^(#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,20}|(rgb|hsl)a?\([0-9\s.,%/-]{3,40}\))$/;

/** Returns the colour when it is a plain CSS colour and null otherwise, so a style map can never inject CSS. */
export function tngSafeColor(value: string | undefined | null): string | null {
  return value && COLOR_RE.test(value.trim()) ? value.trim() : null;
}

const formatters = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();

function formatter<T extends Intl.NumberFormat | Intl.DateTimeFormat>(key: string, make: () => T): T {
  let f = formatters.get(key) as T | undefined;
  if (!f) {
    f = make();
    formatters.set(key, f);
  }
  return f;
}

/** The text of an evaluated value under a style and locale. */
export function tngFormatSheetValue(v: TngSheetResult, style: TngSheetStyle | undefined, locale: string, currency: string): string {
  if (v === null) return '';
  if (tngIsSheetError(v)) return v.code;
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  if (typeof v === 'string') return v;
  const fmt = style?.format ?? 'general';
  const d = style?.decimals;
  try {
    switch (fmt) {
      case 'number': {
        const digits = clampDigits(d ?? 2);
        return formatter(`n|${locale}|${digits}`, () => new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits })).format(v);
      }
      case 'percent': {
        const digits = clampDigits(d ?? 0);
        return formatter(`p|${locale}|${digits}`, () => new Intl.NumberFormat(locale, { style: 'percent', minimumFractionDigits: digits, maximumFractionDigits: digits })).format(v);
      }
      case 'currency': {
        const digits = clampDigits(d ?? 2);
        return formatter(`c|${locale}|${currency}|${digits}`, () => new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits })).format(v);
      }
      case 'date': {
        const date = new Date(Math.round((v - 25569) * 86400000));
        if (Number.isNaN(date.getTime())) return String(v);
        return formatter(`d|${locale}`, () => new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: '2-digit', timeZone: 'UTC' })).format(date);
      }
      case 'text':
        return String(Number(v.toPrecision(15)));
    }
  } catch {
    // an invalid locale or currency falls back to the plain number
  }
  if (typeof d === 'number') return v.toFixed(clampDigits(d));
  return String(Number(v.toPrecision(12)));
}

function clampDigits(n: number): number {
  return Math.max(0, Math.min(10, Math.round(n)));
}
