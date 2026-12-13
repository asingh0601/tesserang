/** Pure geometry helpers of the floating window (drag, resize, keep inside the viewport). */

export type TngWindowHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export interface TngWindowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TngWindowLimits {
  minWidth: number;
  minHeight: number;
  maxWidth: number;
  maxHeight: number;
}

export interface TngViewport {
  width: number;
  height: number;
}

/** The eight resize handles, in the order they are rendered. */
export const TNG_WINDOW_HANDLES: readonly TngWindowHandle[] = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(Math.max(v, lo), Math.max(lo, hi));
}

/** Largest size a window may have: its own max limit, capped by the viewport. */
export function tngWindowFitSize(
  width: number,
  height: number,
  limits: TngWindowLimits,
  vp: TngViewport,
): { width: number; height: number } {
  const maxW = Math.min(limits.maxWidth, vp.width);
  const maxH = Math.min(limits.maxHeight, vp.height);
  return {
    width: clamp(width, Math.min(limits.minWidth, vp.width), maxW),
    height: clamp(height, Math.min(limits.minHeight, vp.height), maxH),
  };
}

/**
 * Keeps a rectangle inside the viewport. The whole window stays visible when it fits; a window larger than
 * the viewport is anchored at the top left.
 */
export function tngWindowClamp(rect: TngWindowRect, vp: TngViewport): TngWindowRect {
  return {
    width: rect.width,
    height: rect.height,
    x: clamp(rect.x, 0, vp.width - rect.width),
    y: clamp(rect.y, 0, vp.height - rect.height),
  };
}

/** Moves a rectangle by a pointer delta and keeps it inside the viewport. */
export function tngWindowMove(start: TngWindowRect, dx: number, dy: number, vp: TngViewport): TngWindowRect {
  return tngWindowClamp({ ...start, x: start.x + dx, y: start.y + dy }, vp);
}

/**
 * Resizes a rectangle from one handle by a pointer delta. The edge opposite the handle stays fixed, the size
 * stays between the limits, and the window never leaves the viewport.
 */
export function tngWindowResize(
  start: TngWindowRect,
  handle: TngWindowHandle,
  dx: number,
  dy: number,
  limits: TngWindowLimits,
  vp: TngViewport,
): TngWindowRect {
  let left = start.x;
  let top = start.y;
  let right = start.x + start.width;
  let bottom = start.y + start.height;
  const minW = Math.min(limits.minWidth, vp.width);
  const minH = Math.min(limits.minHeight, vp.height);
  const maxW = Math.min(limits.maxWidth, vp.width);
  const maxH = Math.min(limits.maxHeight, vp.height);

  if (handle.includes('e')) right = clamp(right + dx, Math.max(left + minW, 0), Math.min(left + maxW, vp.width));
  if (handle.includes('w')) left = clamp(left + dx, Math.max(right - maxW, 0), Math.min(right - minW, vp.width));
  if (handle.includes('s')) bottom = clamp(bottom + dy, Math.max(top + minH, 0), Math.min(top + maxH, vp.height));
  if (handle.includes('n')) top = clamp(top + dy, Math.max(bottom - maxH, 0), Math.min(bottom - minH, vp.height));

  return { x: left, y: top, width: right - left, height: bottom - top };
}

/** Applies a keyboard step: Alt+arrow moves, Alt+Shift+arrow resizes from the bottom right corner. */
export function tngWindowKeyboard(
  rect: TngWindowRect,
  key: string,
  resize: boolean,
  step: number,
  limits: TngWindowLimits,
  vp: TngViewport,
): TngWindowRect | null {
  const dir: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step],
  };
  const d = dir[key];
  if (!d) return null;
  return resize
    ? tngWindowResize(rect, 'se', d[0], d[1], limits, vp)
    : tngWindowMove(rect, d[0], d[1], vp);
}
