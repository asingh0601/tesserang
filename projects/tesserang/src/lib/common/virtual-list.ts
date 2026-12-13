/** Rows rendered above and below the visible window, so fast scrolling and keyboard moves never show a gap. */
export const VIRTUAL_BUFFER = 6;

/** Turns a CSS length such as `14rem` or `220px` into pixels; anything else (calc, vh, percent) gives the fallback. */
export function cssLengthToPx(v: string | null | undefined, fallback = 224): number {
  const m = /^\s*([0-9]*\.?[0-9]+)\s*(px|rem|em)?\s*$/.exec(v ?? '');
  if (!m) return fallback;
  const n = parseFloat(m[1]);
  return m[2] === 'rem' || m[2] === 'em' ? n * 16 : n;
}

/** The index range `[start, end)` of fixed-height rows to render for a scroll position and viewport height. */
export function virtualRange(scrollTop: number, viewport: number, itemSize: number, total: number, buffer = VIRTUAL_BUFFER): { start: number; end: number } {
  if (!(total > 0) || !(itemSize > 0) || !Number.isFinite(itemSize)) return { start: 0, end: 0 };
  const first = Math.floor(Math.max(0, scrollTop) / itemSize);
  const visible = Math.ceil(viewport / itemSize) + 1;
  const end = Math.min(total, first + visible + buffer);
  return { start: Math.min(end, Math.max(0, first - buffer)), end };
}

/** The scroll position that brings row `index` fully into view, or null when it already is. */
export function virtualScrollTarget(index: number, scrollTop: number, viewport: number, itemSize: number): number | null {
  const top = index * itemSize;
  if (top < scrollTop) return top;
  if (top + itemSize > scrollTop + viewport) return top + itemSize - viewport;
  return null;
}
