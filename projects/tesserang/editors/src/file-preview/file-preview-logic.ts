/** The kinds of file the previewer can show. */
export type TngPreviewKind = 'image' | 'pdf' | 'text' | 'code' | 'json' | 'csv' | 'audio' | 'video' | 'unsupported';

/** The texts of the file previewer; every one can be replaced to translate it. `{size}`, `{max}` and `{n}` are filled in. */
export interface TngFilePreviewLabels {
  /** Accessible name of the preview region when the file has no name. */
  region: string;
  /** Shown while the file is read. */
  loading: string;
  /** Shown when there is nothing to preview. */
  empty: string;
  /** Shown for a file of 0 bytes. */
  emptyFile: string;
  /** Shown when the file is over the size limit. */
  tooLarge: string;
  /** Shown for a type that has no preview. */
  unsupported: string;
  /** Shown when the file cannot be read or loaded. */
  error: string;
  /** Shown when the address is not allowed. */
  invalidUrl: string;
  /** Shown when the file looks like binary data instead of text. */
  binary: string;
  /** Download button and link. */
  download: string;
  /** Note under text that was cut at the size limit. */
  truncated: string;
  /** Note under a table that was cut at the row limit. */
  rowsTruncated: string;
  /** Note over JSON that could not be parsed and is shown as plain text. */
  jsonInvalid: string;
  /** Shown inside the PDF frame when the browser cannot display PDFs. */
  pdfFallback: string;
  /** Accessible name of the scrolling text area. */
  textArea: string;
  /** Name of the format menu above JSON and code. */
  format: string;
  /** Format menu: show the text as it is in the file. */
  formatAsIs: string;
  /** Format menu: indent with two spaces. */
  formatSpaces2: string;
  /** Format menu: indent with four spaces. */
  formatSpaces4: string;
  /** Format menu: indent with tabs. */
  formatTabs: string;
  /** Format menu: JSON on a single line. */
  formatMinified: string;
  /** Checkbox that sorts the keys of JSON objects. */
  sortKeys: string;
}

/** The English texts used when the app does not translate the previewer. */
export const tngPreviewDefaultLabels: TngFilePreviewLabels = {
  region: 'File preview',
  loading: 'Loading preview',
  empty: 'Nothing to preview.',
  emptyFile: 'This file is empty.',
  tooLarge: 'This file is too large to preview ({size}, the limit is {max}).',
  unsupported: 'No preview is available for this type of file.',
  error: 'The file could not be loaded.',
  invalidUrl: 'This address cannot be previewed.',
  binary: 'This looks like a binary file, so it is not shown as text.',
  download: 'Download',
  truncated: 'Showing only the first {size}.',
  rowsTruncated: 'Showing only the first {n} rows.',
  jsonInvalid: 'This is not valid JSON, so it is shown as plain text.',
  pdfFallback: 'Your browser cannot show this PDF here.',
  textArea: 'File contents',
  format: 'Format',
  formatAsIs: 'As is',
  formatSpaces2: '2 spaces',
  formatSpaces4: '4 spaces',
  formatTabs: 'Tabs',
  formatMinified: 'Minified',
  sortKeys: 'Sort keys',
};

const EXT: Record<string, TngPreviewKind> = {
  png: 'image', jpg: 'image', jpeg: 'image', jfif: 'image', gif: 'image', webp: 'image', avif: 'image', bmp: 'image', svg: 'image', ico: 'image', apng: 'image',
  pdf: 'pdf',
  mp3: 'audio', wav: 'audio', ogg: 'audio', oga: 'audio', m4a: 'audio', aac: 'audio', flac: 'audio', opus: 'audio',
  mp4: 'video', m4v: 'video', webm: 'video', ogv: 'video', mov: 'video',
  json: 'json', jsonc: 'json', geojson: 'json', webmanifest: 'json',
  csv: 'csv', tsv: 'csv',
  txt: 'text', log: 'text', text: 'text', md: 'text', markdown: 'text', rtf: 'text', ini: 'text', cfg: 'text', conf: 'text', env: 'text',
  js: 'code', mjs: 'code', cjs: 'code', ts: 'code', tsx: 'code', jsx: 'code', css: 'code', scss: 'code', less: 'code', html: 'code', htm: 'code', xml: 'code',
  yml: 'code', yaml: 'code', toml: 'code', sql: 'code', sh: 'code', bash: 'code', ps1: 'code', bat: 'code', py: 'code', rb: 'code', php: 'code', java: 'code',
  cs: 'code', c: 'code', h: 'code', cpp: 'code', hpp: 'code', go: 'code', rs: 'code', swift: 'code', kt: 'code', vue: 'code', svelte: 'code', diff: 'code', patch: 'code',
};

const MIME_EXACT: Record<string, TngPreviewKind> = {
  'application/pdf': 'pdf',
  'application/json': 'json',
  'text/json': 'json',
  'text/csv': 'csv',
  'application/csv': 'csv',
  'text/tab-separated-values': 'csv',
  'text/plain': 'text',
  'application/javascript': 'code',
  'application/x-javascript': 'code',
  'application/typescript': 'code',
  'application/xml': 'code',
  'application/x-sh': 'code',
  'application/x-yaml': 'code',
  'application/yaml': 'code',
  'application/sql': 'code',
  'application/x-httpd-php': 'code',
  'application/toml': 'code',
};

/** The part of a MIME type before any parameters, lower-cased: `Text/Plain; charset=utf-8` gives `text/plain`. */
export function tngPreviewBaseMime(mime: string | null | undefined): string {
  return (mime ?? '').split(';')[0].trim().toLowerCase();
}

/** The lower-case extension of a file name or address (without query or fragment), or an empty string. */
export function tngPreviewExtension(name: string | null | undefined): string {
  const path = (name ?? '').split(/[?#]/)[0];
  const base = path.slice(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1);
  const dot = base.lastIndexOf('.');
  return dot > 0 || (dot === 0 && base.length > 1) ? base.slice(dot + 1).toLowerCase() : '';
}

/** The kind a MIME type stands for, or null when the type says nothing useful (empty, `application/octet-stream`, unknown). */
export function tngPreviewKindFromMime(mime: string | null | undefined): TngPreviewKind | null {
  const m = tngPreviewBaseMime(mime);
  if (!m || m === 'application/octet-stream' || m === 'binary/octet-stream') return null;
  if (m.startsWith('image/')) return 'image';
  if (m.startsWith('audio/')) return 'audio';
  if (m.startsWith('video/')) return 'video';
  if (MIME_EXACT[m]) return MIME_EXACT[m];
  if (m.endsWith('+json')) return 'json';
  if (m.endsWith('+xml')) return 'code';
  if (m.startsWith('text/')) return m === 'text/plain' ? 'text' : 'code';
  return null;
}

/** The kind a file name or address stands for by its extension, or null when it is not known. */
export function tngPreviewKindFromName(name: string | null | undefined): TngPreviewKind | null {
  const ext = tngPreviewExtension(name);
  return ext && Object.prototype.hasOwnProperty.call(EXT, ext) ? EXT[ext] : null;
}

/** Decides what to show: the MIME type first, then the extension, otherwise `unsupported`. */
export function tngPreviewDetect(mime: string | null | undefined, name: string | null | undefined): TngPreviewKind {
  return tngPreviewKindFromMime(mime) ?? tngPreviewKindFromName(name) ?? 'unsupported';
}

/** Whether a kind is shown as decoded text (and so needs the file contents). */
export function tngPreviewIsTextKind(kind: TngPreviewKind): boolean {
  return kind === 'text' || kind === 'code' || kind === 'json' || kind === 'csv';
}

/** Formats a byte count: `0 B`, `1.5 KB`, `3.2 MB`. */
export function tngPreviewFormatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = bytes / 1024;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  return `${v >= 100 ? Math.round(v) : Math.round(v * 10) / 10} ${units[u]}`;
}

/** Fills the `{size}`, `{max}` and `{n}` placeholders of a text. */
export function tngPreviewFormat(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m));
}

/**
 * Checks an address before it is used for a picture, a frame or a download: web addresses (`http`, `https`), `blob:` and relative addresses
 * pass; `data:` passes only when `allowData` is set; `javascript:` and every other scheme (also when hidden by tabs or line breaks) return null.
 */
export function tngPreviewSafeUrl(url: string | null | undefined, allowData = false): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  const squeezed = trimmed.replace(/[\x00-\x20]/g, '');
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(squeezed);
  if (!scheme) return trimmed;
  const s = scheme[1].toLowerCase();
  if (s === 'http' || s === 'https' || s === 'blob') return trimmed;
  if (s === 'data' && allowData) return trimmed;
  return null;
}

/** Text without the last path segment's query string or fragment, decoded when possible: the file name of an address. */
export function tngPreviewNameFromUrl(url: string): string {
  const path = url.split(/[?#]/)[0];
  const last = path.slice(path.lastIndexOf('/') + 1);
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

/** Whether bytes look like binary data: a NUL byte in the first `probe` bytes. */
export function tngPreviewLooksBinary(bytes: Uint8Array, probe = 8192): boolean {
  const n = Math.min(bytes.length, probe);
  for (let i = 0; i < n; i++) if (bytes[i] === 0) return true;
  return false;
}

/** Decodes bytes as UTF-8 without throwing on bad input (it becomes the replacement character), keeping a cut multi-byte ending out. */
export function tngPreviewDecode(bytes: Uint8Array, truncated = false): string {
  const dec = new TextDecoder('utf-8', { fatal: false });
  return dec.decode(bytes, { stream: truncated });
}

/** Parses CSV (RFC 4180: quoted fields, doubled quotes, CRLF or LF, newlines inside quotes) into rows of text; stops after `maxRows`. */
export function tngPreviewParseCsv(text: string, delimiter?: string, maxRows = Infinity): { rows: string[][]; truncated: boolean } {
  const d = delimiter ?? tngPreviewGuessDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let started = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
      continue;
    }
    if (c === '"' && field === '') {
      quoted = true;
      started = true;
    } else if (c === d) {
      row.push(field);
      field = '';
      started = true;
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      started = false;
      if (rows.length >= maxRows) return { rows, truncated: i < text.length - 1 && /\S/.test(text.slice(i + 1)) };
    } else {
      field += c;
      started = true;
    }
  }
  if (started || field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return { rows, truncated: false };
}

/** Picks the delimiter of a CSV text from its first line: tab, semicolon or comma (the most frequent outside quotes). */
export function tngPreviewGuessDelimiter(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const count = (ch: string) => {
    let n = 0;
    let q = false;
    for (const c of firstLine) {
      if (c === '"') q = !q;
      else if (!q && c === ch) n++;
    }
    return n;
  };
  const best = ['\t', ';', ','].map((ch) => ({ ch, n: count(ch) })).sort((a, b) => b.n - a.n)[0];
  return best.n > 0 ? best.ch : ',';
}

/** Pretty-prints JSON text with two spaces, or returns null when it does not parse. */
export function tngPreviewPrettyJson(text: string): string | null {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return null;
  }
}
