/** Paper sizes the report knows. */
export type PrintPageSize = 'A3' | 'A4' | 'A5' | 'Letter' | 'Legal';
export type PrintOrientation = 'portrait' | 'landscape';

const SIZES_MM: Record<PrintPageSize, [number, number]> = {
  A3: [297, 420],
  A4: [210, 297],
  A5: [148, 210],
  Letter: [215.9, 279.4],
  Legal: [215.9, 355.6],
};

/** CSS pixels per millimetre (96 dpi). */
export const PX_PER_MM = 96 / 25.4;

/** Width and height of a page in millimetres for a size and orientation. */
export function pageSizeMm(size: PrintPageSize, orientation: PrintOrientation): { width: number; height: number } {
  const [w, h] = SIZES_MM[size] ?? SIZES_MM.A4;
  return orientation === 'landscape' ? { width: h, height: w } : { width: w, height: h };
}

/** Reads a margin such as `15` (mm), `15mm`, `0.5in` or `1cm` into millimetres (bad values become 0). */
export function marginToMm(v: number | string | null | undefined): number {
  if (v === null || v === undefined || v === '') return 0;
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : 0;
  const m = /^\s*(\d+(?:\.\d+)?)\s*(mm|cm|in|pt|px)?\s*$/i.exec(v);
  if (!m) return 0;
  const n = parseFloat(m[1]);
  switch ((m[2] ?? 'mm').toLowerCase()) {
    case 'cm':
      return n * 10;
    case 'in':
      return n * 25.4;
    case 'pt':
      return (n * 25.4) / 72;
    case 'px':
      return n / PX_PER_MM;
    default:
      return n;
  }
}

/** Which breaks a `tngPageBreak` value asks for. */
export interface PageBreakKinds {
  before: boolean;
  after: boolean;
  avoid: boolean;
}

/** Parses `'before'`, `'after'`, `'avoid-inside'` (or `'avoid'`), or several separated by spaces; an empty value means `before`. */
export function parsePageBreak(v: string | null | undefined): PageBreakKinds {
  const tokens = (v ?? '').toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (!tokens.length) return { before: true, after: false, avoid: false };
  return {
    before: tokens.includes('before'),
    after: tokens.includes('after'),
    avoid: tokens.includes('avoid') || tokens.includes('avoid-inside'),
  };
}

/** Most pages the estimate counts, so an absurdly tall block cannot freeze the page. */
export const MAX_PAGES = 2000;

/** A measured block of the content, in pixels from the top of the content. */
export interface PageBlock {
  top: number;
  height: number;
  before?: boolean;
  after?: boolean;
  avoid?: boolean;
}

/**
 * Estimates where each page starts (pixels from the top of the content) for blocks laid out one after another.
 * A forced break starts a page at that block; an `avoid` block that would straddle a page and fits on one page
 * moves whole to the next; other blocks flow over the page edge. The first entry is always 0.
 */
export function paginate(blocks: readonly PageBlock[], pageHeight: number): number[] {
  const starts = [0];
  if (!(pageHeight > 0)) return starts;
  let pageStart = 0;
  let force = false;
  const sorted = [...blocks].filter((b) => b.height >= 0).sort((a, b) => a.top - b.top);
  for (const b of sorted) {
    const bottom = b.top + b.height;
    if ((b.before || force) && b.top > pageStart + 0.5) {
      pageStart = b.top;
      starts.push(pageStart);
    }
    force = false;
    if (b.avoid && b.height <= pageHeight && bottom > pageStart + pageHeight + 0.5 && b.top > pageStart + 0.5) {
      pageStart = b.top;
      starts.push(pageStart);
    }
    while (bottom > pageStart + pageHeight + 0.5 && starts.length < MAX_PAGES) {
      pageStart += pageHeight;
      starts.push(pageStart);
    }
    if (b.after) force = true;
  }
  return starts;
}

/** Plain text for a page-number template: `Page {page} of {pages}`. */
export function formatPageText(template: string, page: number, pages: number): string {
  return template.replace(/\{page\}/g, String(page)).replace(/\{pages\}/g, String(pages));
}

/** A CSS `content` value that prints the template with the browser's page counters: `"Page " counter(page) " of " counter(pages)`. */
export function pageCounterContent(template: string): string {
  const out: string[] = [];
  for (const part of template.split(/(\{pages?\})/)) {
    if (part === '{page}') out.push('counter(page)');
    else if (part === '{pages}') out.push('counter(pages)');
    else if (part) out.push('"' + part.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ') + '"');
  }
  return out.length ? out.join(' ') : '""';
}
