// Pure writers for the export dialog: CSV, TSV, JSON and a printable HTML table. No DOM access except the two small
// browser helpers at the end (download and print), which are SSR-safe no-ops on the server.

/** One exported column. */
export interface TngExportColumn {
  /** Property of the row object to read. */
  key: string;
  /** Header text (defaults to the key). */
  label?: string;
  /** Turns the raw value into the exported value, for example formats a date. */
  format?: (value: unknown, row: any) => unknown;
}

/** Options of {@link tngToCsv}. */
export interface TngCsvWriteOptions {
  /** Field separator, one character (default a comma). */
  delimiter?: string;
  /** Write a header line with the column labels (default true). */
  header?: boolean;
  /** Line ending (default CRLF, as RFC 4180 says). */
  newline?: string;
  /** Put a UTF-8 byte order mark first so Excel opens accents correctly (default false). */
  bom?: boolean;
  /** Protect against CSV injection: text starting with `=`, `+`, `-`, `@`, tab or CR gets a leading apostrophe (default true). Numbers and plain numeric strings are left alone. */
  guardFormulas?: boolean;
  /** Quote every field, not only those that need it (default false). */
  quoteAll?: boolean;
}

/** Options of {@link tngToJson}. */
export interface TngJsonWriteOptions {
  /** Indent the output (default true). */
  pretty?: boolean;
  /** Use the column labels as property names instead of the keys (default false). */
  useLabels?: boolean;
  /** Write an array of arrays (with the header first when `header` is set) instead of an array of objects. */
  asArrays?: boolean;
  /** For `asArrays`: include the header row (default true). */
  header?: boolean;
}

const FORMULA_START = /^[=+\-@\t\r]/;
const PLAIN_NUMBER = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i;

/**
 * Protects one text value against CSV injection: when a spreadsheet would read it as a formula (it starts with `=`, `+`, `-`, `@`,
 * a tab or a carriage return) a single quote is put in front, which Excel and Sheets show as plain text. Plain numbers like `-5`
 * are not touched.
 * @example
 * ```ts
 * tngExportGuardFormula('=HYPERLINK("http://x")'); // "'=HYPERLINK(...)"
 * ```
 */
export function tngExportGuardFormula(value: string): string {
  return FORMULA_START.test(value) && !PLAIN_NUMBER.test(value.trim()) ? "'" + value : value;
}

/** Turns any cell value into text: null becomes empty, dates ISO strings, objects JSON, everything else `String()`. Never throws. */
export function tngExportCellText(v: unknown): string {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : '';
  if (typeof v === 'bigint' || typeof v === 'boolean') return String(v);
  if (v instanceof Date) return isNaN(v.getTime()) ? '' : v.toISOString();
  try {
    return JSON.stringify(v) ?? '';
  } catch {
    return String(v);
  }
}

/** Derives the columns from the keys of the rows (in order of first appearance) when none were given. */
export function tngExportColumnsFrom(rows: readonly any[], columns?: readonly TngExportColumn[]): TngExportColumn[] {
  if (columns && columns.length) return [...columns];
  const seen = new Set<string>();
  const out: TngExportColumn[] = [];
  for (const r of rows) {
    if (r && typeof r === 'object') {
      for (const k of Object.keys(r)) {
        if (!seen.has(k)) {
          seen.add(k);
          out.push({ key: k });
        }
      }
    }
  }
  return out;
}

function cellValue(row: any, col: TngExportColumn): unknown {
  const raw = row == null ? undefined : row[col.key];
  if (!col.format) return raw;
  try {
    return col.format(raw, row);
  } catch {
    return raw;
  }
}

function quoteField(text: string, d: string, all: boolean): string {
  if (all || text.includes(d) || text.includes('"') || text.includes('\n') || text.includes('\r') || /^\s|\s$/.test(text)) {
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return text;
}

/**
 * Writes rows as CSV: fields that hold the separator, a quote, a line break or edge spaces are quoted and quotes doubled; by default
 * text that a spreadsheet would run as a formula gets a leading apostrophe. An empty list gives just the header (or an empty string).
 * @example
 * ```ts
 * tngToCsv([{ n: 'Ann', q: 'say "hi"' }], [{ key: 'n', label: 'Name' }, { key: 'q' }]);
 * // 'Name,q\r\nAnn,"say ""hi"""'
 * ```
 */
export function tngToCsv(rows: readonly any[], columns?: readonly TngExportColumn[], opts: TngCsvWriteOptions = {}): string {
  const cols = tngExportColumnsFrom(rows, columns);
  const d = (opts.delimiter || ',').charAt(0);
  const nl = opts.newline ?? '\r\n';
  const guard = opts.guardFormulas !== false;
  const all = !!opts.quoteAll;
  const field = (v: unknown, isHeader: boolean): string => {
    let t = tngExportCellText(v);
    if (guard && (isHeader || typeof v !== 'number')) t = tngExportGuardFormula(t);
    return quoteField(t, d, all);
  };
  const lines: string[] = [];
  if (opts.header !== false && cols.length) lines.push(cols.map(c => field(c.label ?? c.key, true)).join(d));
  for (const r of rows) lines.push(cols.map(c => field(cellValue(r, c), false)).join(d));
  return (opts.bom ? String.fromCharCode(0xfeff) : '') + lines.join(nl);
}

/** Writes rows as tab separated text (see {@link tngToCsv}; the separator is a tab). */
export function tngExportToTsv(rows: readonly any[], columns?: readonly TngExportColumn[], opts: TngCsvWriteOptions = {}): string {
  return tngToCsv(rows, columns, { ...opts, delimiter: '\t' });
}

function jsonSafe(v: unknown): unknown {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v.toISOString();
  if (typeof v === 'bigint') return v.toString();
  if (typeof v === 'number' && !Number.isFinite(v)) return null;
  return v === undefined ? null : v;
}

/**
 * Writes rows as JSON (an array of objects holding only the chosen columns). Dates become ISO strings, `undefined` and non-finite
 * numbers become null, big integers become strings, and values that cannot be serialised (cycles) are written as text.
 * @example
 * ```ts
 * tngToJson([{ id: 1, name: 'Ann', secret: 'x' }], [{ key: 'id' }, { key: 'name' }], { pretty: false });
 * // '[{"id":1,"name":"Ann"}]'
 * ```
 */
export function tngToJson(rows: readonly any[], columns?: readonly TngExportColumn[], opts: TngJsonWriteOptions = {}): string {
  const cols = tngExportColumnsFrom(rows, columns);
  const seen = new WeakSet<object>();
  const replacer = (_: string, v: unknown) => {
    if (v && typeof v === 'object') {
      if (seen.has(v as object)) return '[Circular]';
      seen.add(v as object);
    }
    return typeof v === 'bigint' ? v.toString() : v;
  };
  let data: unknown;
  if (opts.asArrays) {
    const body = rows.map(r => cols.map(c => jsonSafe(cellValue(r, c))));
    data = opts.header !== false ? [cols.map(c => c.label ?? c.key), ...body] : body;
  } else {
    data = rows.map(r => {
      const o: Record<string, unknown> = {};
      for (const c of cols) o[opts.useLabels ? (c.label ?? c.key) : c.key] = jsonSafe(cellValue(r, c));
      return o;
    });
  }
  try {
    return JSON.stringify(data, replacer, opts.pretty === false ? undefined : 2);
  } catch {
    return '[]';
  }
}

/** Escapes text for use inside HTML. */
export function tngExportEscapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Options of {@link tngToHtmlTable}. */
export interface TngHtmlWriteOptions {
  /** Include the header row (default true). */
  header?: boolean;
  /** Title shown above the table and used as the document title. */
  title?: string;
  /** Language attribute of the document (default `en`). */
  lang?: string;
}

/**
 * Writes a complete, self-contained HTML document with the rows as a table, ready to print. All text is escaped and the document
 * holds no script.
 * @example
 * ```ts
 * tngToHtmlTable([{ a: '<b>' }], undefined, { title: 'Report' }); // contains '&lt;b&gt;'
 * ```
 */
export function tngToHtmlTable(rows: readonly any[], columns?: readonly TngExportColumn[], opts: TngHtmlWriteOptions = {}): string {
  const cols = tngExportColumnsFrom(rows, columns);
  const e = tngExportEscapeHtml;
  const head = opts.header !== false ? `<thead><tr>${cols.map(c => `<th scope="col">${e(c.label ?? c.key)}</th>`).join('')}</tr></thead>` : '';
  const body = rows.map(r => `<tr>${cols.map(c => `<td>${e(tngExportCellText(cellValue(r, c)))}</td>`).join('')}</tr>`).join('');
  const title = opts.title ? `<h1>${e(opts.title)}</h1>` : '';
  const css =
    'body{font:12px/1.4 system-ui,Segoe UI,sans-serif;color:#111;margin:1.5rem}h1{font-size:1.2rem;margin:0 0 1rem}' +
    'table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:.3rem .5rem;text-align:left;vertical-align:top}' +
    'th{background:#eee}thead{display:table-header-group}tr{break-inside:avoid}';
  return (
    `<!doctype html><html lang="${e(opts.lang ?? 'en')}"><head><meta charset="utf-8"><title>${e(opts.title ?? 'Export')}</title>` +
    `<style>${css}</style></head><body>${title}<table>${head}<tbody>${body}</tbody></table></body></html>`
  );
}

/** The export formats the dialog knows. */
export type TngExportFormat = 'csv' | 'tsv' | 'json' | 'html';

/** Everything {@link tngExportBuild} needs to turn rows into a file body. */
export interface TngExportSettings {
  /** Output format. */
  format: TngExportFormat;
  /** Include a header line (CSV, TSV, HTML) or a header row (JSON arrays). */
  header: boolean;
  /** CSV separator (ignored for TSV, JSON and HTML). */
  delimiter: string;
  /** Protect text from being read as a formula in CSV and TSV. */
  guardFormulas: boolean;
  /** Add a UTF-8 byte order mark to CSV and TSV. */
  bom: boolean;
  /** Title for the printable HTML. */
  title?: string;
}

/** The file body that {@link tngExportBuild} makes. */
export interface TngExportBuilt {
  /** The text of the file. */
  text: string;
  /** MIME type including charset. */
  mime: string;
  /** File extension without the dot. */
  extension: string;
}

/**
 * Builds the file text for the chosen format: the single entry point the export dialog uses, handy when you want to export without
 * the dialog.
 * @example
 * ```ts
 * const { text, mime, extension } = tngExportBuild(rows, cols, { format: 'csv', header: true, delimiter: ';', guardFormulas: true, bom: true });
 * ```
 */
export function tngExportBuild(rows: readonly any[], columns: readonly TngExportColumn[], s: TngExportSettings): TngExportBuilt {
  switch (s.format) {
    case 'json':
      return { text: tngToJson(rows, columns, { header: s.header }), mime: 'application/json;charset=utf-8', extension: 'json' };
    case 'tsv':
      return { text: tngExportToTsv(rows, columns, { header: s.header, guardFormulas: s.guardFormulas, bom: s.bom }), mime: 'text/tab-separated-values;charset=utf-8', extension: 'tsv' };
    case 'html':
      return { text: tngToHtmlTable(rows, columns, { header: s.header, title: s.title }), mime: 'text/html;charset=utf-8', extension: 'html' };
    default:
      return {
        text: tngToCsv(rows, columns, { header: s.header, delimiter: s.delimiter, guardFormulas: s.guardFormulas, bom: s.bom }),
        mime: 'text/csv;charset=utf-8',
        extension: 'csv',
      };
  }
}

/**
 * Makes a safe file name: removes path separators, control and reserved characters, trailing dots and spaces, avoids Windows device
 * names, limits the length and adds the extension. An empty name becomes `export`.
 * @example
 * ```ts
 * tngExportFilename('../my:report?', 'csv'); // '_my_report_.csv'
 * ```
 */
export function tngExportFilename(name: string, extension: string): string {
  let base = (name ?? '').replace(new RegExp('[\\u0000-\\u001f\\u007f]', 'g'), '').replace(/[\\/:*?"<>|]+/g, '_').trim();
  base = base.replace(/^\.+/, '').replace(/[. ]+$/, '');
  const ext = '.' + extension.toLowerCase();
  if (base.toLowerCase().endsWith(ext)) base = base.slice(0, -ext.length);
  if (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(base)) base = '_' + base;
  if (!base) base = 'export';
  return base.slice(0, 120) + ext;
}

/** Starts a browser download of a blob under a file name via a temporary anchor. Does nothing outside a browser. */
export function tngExportDownload(blob: Blob, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Prints an HTML document through the browser's print dialog using a hidden frame that is removed afterwards. Does nothing outside a browser. */
export function tngExportPrintHtml(html: string): void {
  if (typeof document === 'undefined') return;
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.setAttribute('sandbox', 'allow-modals allow-same-origin');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden';
  const cleanup = () => setTimeout(() => frame.remove(), 1000);
  frame.onload = () => {
    const w = frame.contentWindow;
    if (!w) {
      cleanup();
      return;
    }
    w.addEventListener('afterprint', cleanup);
    try {
      w.focus();
      w.print();
    } catch {
      cleanup();
    }
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
  setTimeout(() => frame.remove(), 120000);
}
