// Pure CSV / TSV parsing and column mapping helpers for the import wizard. Nothing here touches the DOM and nothing
// ever evaluates a cell: every value stays plain text, so a cell such as `=HYPERLINK(...)` is just a string.

/** A problem found while parsing, with the 1-based record number it was found in. */
export interface TngCsvWarning {
  /** `unterminated-quote`: a quote was opened and never closed; `stray-quote`: a quote inside an unquoted field; `text-after-quote`: text between a closing quote and the next separator. */
  code: 'unterminated-quote' | 'stray-quote' | 'text-after-quote';
  /** 1-based number of the record (counting every record, header included). */
  row: number;
}

/** Options of {@link tngParseCsv}. */
export interface TngCsvOptions {
  /** One separator character, or `auto` (the default) to detect comma, semicolon, tab or pipe. */
  delimiter?: string;
  /** The quote character (default a double quote). */
  quote?: string;
  /** Stop after this many records (the header counts as one); the result is flagged `truncated`. Default no limit. */
  maxRows?: number;
  /** Drop records that are completely empty lines (default true). A record of only separators is kept. */
  skipEmptyLines?: boolean;
}

/** What {@link tngParseCsv} returns. */
export interface TngCsvResult {
  /** The records as rows of text fields (rows may have different lengths: see {@link tngImportNormalize}). */
  rows: string[][];
  /** The separator that was used. */
  delimiter: string;
  /** True when `maxRows` stopped the parse before the end of the text. */
  truncated: boolean;
  /** True when the text started with a byte order mark (U+FEFF), which is removed. */
  hadBom: boolean;
  /** Recoverable problems that were found; the parse never throws. */
  warnings: TngCsvWarning[];
}

/** Progress information passed to the async parser while it works. */
export interface TngCsvAsyncOptions extends TngCsvOptions {
  /** How many characters are parsed before the parser yields to the browser (default 200,000). */
  chunkSize?: number;
  /** Called after each chunk with a number from 0 to 1. */
  onProgress?: (fraction: number) => void;
  /** Set `cancelled` to true from outside to stop; the promise then resolves with what was read so far. */
  token?: { cancelled: boolean };
  /** Replaces the default yield (a `setTimeout` of 0), for example to use `scheduler.yield`. */
  yieldFn?: () => Promise<void>;
}

/** The delimiters tried by the automatic detection, in order of preference. */
export const TNG_IMPORT_DELIMITERS: readonly string[] = [',', ';', '\t', '|'];

interface CsvState {
  d: number;
  q: number;
  skipEmpty: boolean;
  maxRows: number;
  pos: number;
  /** 0 field start, 1 unquoted, 2 inside quotes, 3 a quote was seen inside quotes. */
  mode: number;
  field: string;
  row: string[];
  sawQuote: boolean;
  skipLf: boolean;
  rows: string[][];
  record: number;
  done: boolean;
  truncated: boolean;
  warnings: TngCsvWarning[];
  warned: Set<string>;
}

const CR = 13;
const LF = 10;

function newState(delimiter: string, opts: TngCsvOptions): CsvState {
  return {
    d: delimiter.charCodeAt(0),
    q: (opts.quote || '"').charCodeAt(0),
    skipEmpty: opts.skipEmptyLines !== false,
    maxRows: opts.maxRows && opts.maxRows > 0 ? Math.floor(opts.maxRows) : Infinity,
    pos: 0,
    mode: 0,
    field: '',
    row: [],
    sawQuote: false,
    skipLf: false,
    rows: [],
    record: 1,
    done: false,
    truncated: false,
    warnings: [],
    warned: new Set(),
  };
}

function warn(s: CsvState, code: TngCsvWarning['code']): void {
  const key = code + s.record;
  if (s.warned.has(key) || s.warnings.length >= 200) return;
  s.warned.add(key);
  s.warnings.push({ code, row: s.record });
}

function endRecord(s: CsvState, text: string, next: number): void {
  s.row.push(s.field);
  const empty = s.row.length === 1 && s.row[0] === '' && !s.sawQuote;
  if (!(empty && s.skipEmpty)) {
    s.rows.push(s.row);
    if (s.rows.length >= s.maxRows) {
      s.done = true;
      s.truncated = /\S/.test(text.slice(next));
    }
  }
  s.row = [];
  s.field = '';
  s.mode = 0;
  s.sawQuote = false;
  s.record++;
}

function feed(s: CsvState, text: string, end: number): void {
  let i = s.pos;
  const { d, q } = s;
  while (i < end && !s.done) {
    const c = text.charCodeAt(i);
    if (s.skipLf) {
      s.skipLf = false;
      if (c === LF) {
        i++;
        continue;
      }
    }
    if (s.mode === 2) {
      let j = i;
      while (j < end && text.charCodeAt(j) !== q) j++;
      s.field += text.slice(i, j);
      if (j < end) {
        s.mode = 3;
        j++;
      }
      i = j;
    } else if (s.mode === 3) {
      if (c === q) {
        s.field += text[i];
        s.mode = 2;
        i++;
      } else if (c === d) {
        s.row.push(s.field);
        s.field = '';
        s.mode = 0;
        s.sawQuote = true;
        i++;
      } else if (c === CR || c === LF) {
        i++;
        s.skipLf = c === CR;
        endRecord(s, text, i + (c === CR && text.charCodeAt(i) === LF ? 1 : 0));
      } else {
        warn(s, 'text-after-quote');
        s.mode = 1;
      }
    } else if (s.mode === 0) {
      if (c === q) {
        s.mode = 2;
        s.sawQuote = true;
        i++;
      } else if (c === d) {
        s.row.push('');
        i++;
      } else if (c === CR || c === LF) {
        i++;
        s.skipLf = c === CR;
        endRecord(s, text, i + (c === CR && text.charCodeAt(i) === LF ? 1 : 0));
      } else {
        s.mode = 1;
      }
    } else {
      let j = i;
      let ch = c;
      let stray = false;
      while (j < end) {
        ch = text.charCodeAt(j);
        if (ch === d || ch === CR || ch === LF) break;
        if (ch === q) stray = true;
        j++;
      }
      if (stray) warn(s, 'stray-quote');
      s.field += text.slice(i, j);
      i = j;
      if (j < end) {
        if (ch === d) {
          s.row.push(s.field);
          s.field = '';
          s.mode = 0;
          i++;
        } else {
          i++;
          s.skipLf = ch === CR;
          endRecord(s, text, i + (ch === CR && text.charCodeAt(i) === LF ? 1 : 0));
        }
      }
    }
  }
  s.pos = i;
}

function finish(s: CsvState): void {
  if (s.done) return;
  if (s.mode === 2) warn(s, 'unterminated-quote');
  if (s.mode !== 0 || s.row.length > 0 || s.sawQuote) {
    s.row.push(s.field);
    s.rows.push(s.row);
  }
  s.done = true;
}

function prepare(text: string, opts: TngCsvOptions): { text: string; hadBom: boolean; delimiter: string } {
  const hadBom = text.charCodeAt(0) === 0xfeff;
  const body = hadBom ? text.slice(1) : text;
  const delimiter = !opts.delimiter || opts.delimiter === 'auto' ? tngDetectDelimiter(body, opts.quote) : opts.delimiter.charAt(0);
  return { text: body, hadBom, delimiter };
}

function result(s: CsvState, delimiter: string, hadBom: boolean): TngCsvResult {
  return { rows: s.rows, delimiter, truncated: s.truncated, hadBom, warnings: s.warnings };
}

/**
 * Parses CSV or TSV text following RFC 4180: quoted fields may hold separators, line breaks and doubled quotes; `\r\n`, `\n`
 * and `\r` end a record; a leading byte order mark is dropped; a quote inside an unquoted field is kept as text; an unterminated
 * quote reads to the end and adds a warning. It never throws and never evaluates anything.
 * @example
 * ```ts
 * tngParseCsv('a,b\r\n"x, y",2').rows; // [['a','b'],['x, y','2']]
 * ```
 */
export function tngParseCsv(text: string, opts: TngCsvOptions = {}): TngCsvResult {
  const p = prepare(text ?? '', opts);
  const s = newState(p.delimiter, opts);
  feed(s, p.text, p.text.length);
  finish(s);
  return result(s, p.delimiter, p.hadBom);
}

/**
 * Same result as {@link tngParseCsv} but reads the text in chunks and gives the browser a turn between them, so 100,000 rows do
 * not freeze the page. Reports progress and can be cancelled.
 * @example
 * ```ts
 * const r = await tngParseCsvAsync(bigText, { onProgress: f => bar.set(f) });
 * ```
 */
export async function tngParseCsvAsync(text: string, opts: TngCsvAsyncOptions = {}): Promise<TngCsvResult> {
  const p = prepare(text ?? '', opts);
  const s = newState(p.delimiter, opts);
  const chunk = Math.max(1000, opts.chunkSize ?? 200000);
  const yieldNow = opts.yieldFn ?? (() => new Promise<void>(r => setTimeout(r, 0)));
  const n = p.text.length;
  while (s.pos < n && !s.done) {
    if (opts.token?.cancelled) return result(s, p.delimiter, p.hadBom);
    feed(s, p.text, Math.min(n, s.pos + chunk));
    opts.onProgress?.(n ? s.pos / n : 1);
    if (s.pos < n && !s.done) await yieldNow();
  }
  finish(s);
  opts.onProgress?.(1);
  return result(s, p.delimiter, p.hadBom);
}

/**
 * Guesses the separator by parsing the first records with each of comma, semicolon, tab and pipe and choosing the one that gives
 * the most consistent number of fields (at least two). Falls back to a comma.
 * @example
 * ```ts
 * tngDetectDelimiter('a;b;c\n1;2;3'); // ';'
 * ```
 */
export function tngDetectDelimiter(text: string, quote = '"', candidates: readonly string[] = TNG_IMPORT_DELIMITERS): string {
  const sample = text.slice(0, 120000);
  let best = candidates[0] ?? ',';
  let bestScore = 0;
  for (const cand of candidates) {
    const s = newState(cand, { quote, maxRows: 30 });
    feed(s, sample, sample.length);
    finish(s);
    const rows = s.rows;
    if (!rows.length) continue;
    const counts = new Map<number, number>();
    for (const r of rows) counts.set(r.length, (counts.get(r.length) ?? 0) + 1);
    let mode = 0;
    let modeN = 0;
    for (const [len, n] of counts) {
      if (n > modeN || (n === modeN && len > mode)) {
        mode = len;
        modeN = n;
      }
    }
    if (mode < 2) continue;
    const score = (modeN / rows.length) * mode;
    if (score > bestScore) {
      bestScore = score;
      best = cand;
    }
  }
  return best;
}

/** Result of {@link tngImportDecode}. */
export interface TngImportDecoded {
  /** The decoded text. */
  text: string;
  /** The encoding that was used. */
  encoding: 'utf-8' | 'utf-16le' | 'utf-16be' | 'windows-1252';
  /** True when the bytes were not valid UTF-8 and were read as Windows-1252 instead (accents may be wrong). */
  fallback: boolean;
}

/**
 * Decodes file bytes: honours a UTF-8 or UTF-16 byte order mark, tries strict UTF-8, and falls back to Windows-1252 when the bytes are
 * not valid UTF-8 (typical for old Excel exports).
 * @example
 * ```ts
 * const { text, encoding } = tngImportDecode(await file.arrayBuffer());
 * ```
 */
export function tngImportDecode(data: ArrayBuffer | Uint8Array): TngImportDecoded {
  const b = data instanceof Uint8Array ? data : new Uint8Array(data);
  if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) return { text: new TextDecoder('utf-16le').decode(b), encoding: 'utf-16le', fallback: false };
  if (b.length >= 2 && b[0] === 0xfe && b[1] === 0xff) return { text: new TextDecoder('utf-16be').decode(b), encoding: 'utf-16be', fallback: false };
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(b), encoding: 'utf-8', fallback: false };
  } catch {
    return { text: new TextDecoder('windows-1252').decode(b), encoding: 'windows-1252', fallback: true };
  }
}

/** Result of {@link tngImportNormalize}. */
export interface TngImportNormalized {
  /** Every row padded with empty strings to the width. */
  rows: string[][];
  /** How many rows were shorter than the width. */
  short: number;
  /** How many rows were longer than the width (extra cells are kept only when `keepExtra` is true). */
  long: number;
}

/**
 * Makes ragged rows rectangular: short rows are padded with empty text, long rows are cut to the width (or kept with `keepExtra`).
 * @example
 * ```ts
 * tngImportNormalize([['a','b'],['1']], 2).rows; // [['a','b'],['1','']]
 * ```
 */
export function tngImportNormalize(rows: readonly string[][], width: number, keepExtra = false): TngImportNormalized {
  let short = 0;
  let long = 0;
  const out = rows.map(r => {
    if (r.length < width) {
      short++;
      return r.concat(new Array<string>(width - r.length).fill(''));
    }
    if (r.length > width) {
      long++;
      return keepExtra ? r : r.slice(0, width);
    }
    return r;
  });
  return { rows: out, short, long };
}

/** A target field of the import: what the finished rows contain. */
export interface TngImportField {
  /** Key of the field in the output rows. */
  key: string;
  /** Name shown in the mapping step. */
  label: string;
  /** The field must be mapped and each cell must be filled. */
  required?: boolean;
  /** Other header names that should be matched to this field automatically. */
  synonyms?: string[];
  /** Checks run on every cell; return an error message or null. */
  validators?: TngImportValidator[];
  /** Turns the (validated) text into the value placed in the output row, for example a number. */
  transform?: (value: string) => unknown;
}

/** Validates one cell; returns an error message, or null/undefined when the value is fine. The row holds the other values by field key. */
export type TngImportValidator = (value: string, row: Record<string, string>) => string | null | undefined;

/** Lower-cases a header and removes accents, spaces and punctuation so `E-mail Address` and `email_address` compare equal. */
export function tngImportNormalizeHeader(h: string): string {
  return (h ?? '')
    .normalize('NFKD')
    .replace(new RegExp('[\\u0300-\\u036f]', 'g'), '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

/**
 * Matches file headers to target fields by name: first the key, label or a synonym compared without case, accents and punctuation,
 * then a header that contains (or is contained in) one of those names when the match is unambiguous. Each column is used once.
 * Returns, per field, the column index or -1.
 * @example
 * ```ts
 * tngImportAutoMap(['E-mail', 'Name'], [{ key: 'email', label: 'Email' }, { key: 'name', label: 'Name' }]); // [0, 1]
 * ```
 */
export function tngImportAutoMap(headers: readonly string[], fields: readonly TngImportField[]): number[] {
  const norm = headers.map(tngImportNormalizeHeader);
  const used = new Set<number>();
  const out = fields.map(() => -1);
  const names = fields.map(f => [f.key, f.label, ...(f.synonyms ?? [])].map(tngImportNormalizeHeader).filter(Boolean));
  fields.forEach((_, fi) => {
    const idx = norm.findIndex((h, ci) => !used.has(ci) && h !== '' && names[fi].includes(h));
    if (idx >= 0) {
      out[fi] = idx;
      used.add(idx);
    }
  });
  fields.forEach((_, fi) => {
    if (out[fi] >= 0) return;
    const hits: number[] = [];
    norm.forEach((h, ci) => {
      if (used.has(ci) || h.length < 4) return;
      if (names[fi].some(n => n.length >= 4 && (h.includes(n) || n.includes(h)))) hits.push(ci);
    });
    if (hits.length === 1) {
      out[fi] = hits[0];
      used.add(hits[0]);
    }
  });
  return out;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Validator: the value must not be empty. */
export function tngImportRequired(message = 'This value is required'): TngImportValidator {
  return v => (v.trim() === '' ? message : null);
}

/** Validator: empty or a plausible e-mail address. */
export function tngImportEmail(message = 'Enter a valid e-mail address'): TngImportValidator {
  return v => (v.trim() === '' || EMAIL_RE.test(v.trim()) ? null : message);
}

/** Validator: empty or a finite number (a dot as decimal separator, no thousands separators). */
export function tngImportNumber(message = 'Enter a number', range: { min?: number; max?: number } = {}): TngImportValidator {
  return v => {
    const t = v.trim();
    if (t === '') return null;
    if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return message;
    const n = Number(t);
    if (!Number.isFinite(n)) return message;
    if (range.min !== undefined && n < range.min) return `${message} (at least ${range.min})`;
    if (range.max !== undefined && n > range.max) return `${message} (at most ${range.max})`;
    return null;
  };
}

/** Validator: empty or a calendar date written `YYYY-MM-DD`. */
export function tngImportIsoDate(message = 'Use the format YYYY-MM-DD'): TngImportValidator {
  return v => {
    const t = v.trim();
    if (t === '') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    if (!m) return message;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? null : message;
  };
}

/** Validator: empty or matching a regular expression. */
export function tngImportPattern(re: RegExp, message = 'Value has the wrong format'): TngImportValidator {
  return v => (v.trim() === '' || new RegExp(re.source, re.flags.replace('g', '')).test(v) ? null : message);
}

/** Validator: empty or one of the allowed values (compared without case). */
export function tngImportOneOf(allowed: readonly string[], message = 'Not an allowed value'): TngImportValidator {
  const set = new Set(allowed.map(a => a.toLowerCase()));
  return v => (v.trim() === '' || set.has(v.trim().toLowerCase()) ? null : message);
}

/** Validator: at most this many characters. */
export function tngImportMaxLength(max: number, message = `At most ${max} characters`): TngImportValidator {
  return v => (v.length <= max ? null : message);
}

/** Validator: rejects text that a spreadsheet would run as a formula (starts with `=`, `+`, `-` followed by a non-number, or `@`). */
export function tngImportNoFormula(message = 'Values cannot start with = + - or @'): TngImportValidator {
  return v => (/^[=@]/.test(v) || /^[+-](?!\d+([.,]\d+)?$)/.test(v.trimEnd()) ? message : null);
}
