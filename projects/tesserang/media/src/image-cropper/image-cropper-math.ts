/** A point in stage pixels. */
export interface TngPoint {
  x: number;
  y: number;
}

/** A rectangle in stage pixels. */
export interface TngCropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One of the eight resize handles of the crop box. */
export type TngCropHandle = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';

/** Limits for the size of the cropped picture, in pixels; 0 or missing means no limit. */
export interface TngOutputLimits {
  /** The smallest width; smaller crops are scaled up. */
  minWidth?: number;
  /** The smallest height; smaller crops are scaled up. */
  minHeight?: number;
  /** The largest width; larger crops are scaled down. */
  maxWidth?: number;
  /** The largest height; larger crops are scaled down. */
  maxHeight?: number;
  /** A hard cap for both sides (default 8192); browsers cannot make canvases much larger. */
  cap?: number;
}

const RAD = Math.PI / 180;

/** The unit vectors of the image's own x and y axes as drawn on the stage, for a rotation in degrees. */
function axes(deg: number): { u: TngPoint; v: TngPoint } {
  const a = deg * RAD;
  return { u: { x: Math.cos(a), y: Math.sin(a) }, v: { x: -Math.sin(a), y: Math.cos(a) } };
}

/** The size of the box that surrounds a rotated image. */
export function tngRotatedBounds(iw: number, ih: number, deg: number): { w: number; h: number } {
  const a = deg * RAD;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  return { w: iw * c + ih * s, h: iw * s + ih * c };
}

/** The scale (stage pixels per image pixel) at which the whole rotated image just fits the stage. */
export function tngFitScale(stageW: number, stageH: number, iw: number, ih: number, deg: number): number {
  const b = tngRotatedBounds(iw, ih, deg);
  if (!(b.w > 0) || !(b.h > 0) || !(stageW > 0) || !(stageH > 0)) return 1;
  return Math.min(stageW / b.w, stageH / b.h);
}

/** The four corners of a rectangle, clockwise from the top left. */
export function tngRectCorners(r: TngCropRect): TngPoint[] {
  return [
    { x: r.x, y: r.y },
    { x: r.x + r.w, y: r.y },
    { x: r.x + r.w, y: r.y + r.h },
    { x: r.x, y: r.y + r.h },
  ];
}

/** The extent of a rectangle along the image's two axes, which are rotated by `deg` on the stage. */
export function tngRectExtents(r: TngCropRect, deg: number): { uMin: number; uMax: number; vMin: number; vMax: number } {
  const { u, v } = axes(deg);
  let uMin = Infinity;
  let uMax = -Infinity;
  let vMin = Infinity;
  let vMax = -Infinity;
  for (const c of tngRectCorners(r)) {
    const pu = c.x * u.x + c.y * u.y;
    const pv = c.x * v.x + c.y * v.y;
    uMin = Math.min(uMin, pu);
    uMax = Math.max(uMax, pu);
    vMin = Math.min(vMin, pv);
    vMax = Math.max(vMax, pv);
  }
  return { uMin, uMax, vMin, vMax };
}

/** The smallest scale at which the rotated image can still contain the box, wherever the image is moved. */
export function tngMinScale(box: TngCropRect, deg: number, iw: number, ih: number): number {
  const e = tngRectExtents(box, deg);
  return Math.max((e.uMax - e.uMin) / iw, (e.vMax - e.vMin) / ih);
}

/**
 * Moves the image centre the least needed so that the box lies inside the rotated image.
 * Exact: the two axes of the image are independent. When the scale is too small for the box the centre is placed in the middle.
 */
export function tngClampCenter(box: TngCropRect, center: TngPoint, scale: number, deg: number, iw: number, ih: number): TngPoint {
  const { u, v } = axes(deg);
  const e = tngRectExtents(box, deg);
  const hu = (scale * iw) / 2;
  const hv = (scale * ih) / 2;
  const clamp = (value: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, value)));
  const cu = clamp(center.x * u.x + center.y * u.y, e.uMax - hu, e.uMin + hu);
  const cv = clamp(center.x * v.x + center.y * v.y, e.vMax - hv, e.vMin + hv);
  return { x: cu * u.x + cv * v.x, y: cu * u.y + cv * v.y };
}

/** True when every corner of the box lies inside the image (drawn at `center`, `scale`, rotated by `deg`). */
export function tngRectInsideImage(box: TngCropRect, center: TngPoint, scale: number, deg: number, iw: number, ih: number, eps = 0.01): boolean {
  const { u, v } = axes(deg);
  const hu = (scale * iw) / 2 + eps;
  const hv = (scale * ih) / 2 + eps;
  for (const c of tngRectCorners(box)) {
    const dx = c.x - center.x;
    const dy = c.y - center.y;
    if (Math.abs(dx * u.x + dy * u.y) > hu || Math.abs(dx * v.x + dy * v.y) > hv) return false;
  }
  return true;
}

/** A rectangle moved by (dx, dy). */
export function tngMoveRect(r: TngCropRect, dx: number, dy: number): TngCropRect {
  return { x: r.x + dx, y: r.y + dy, w: r.w, h: r.h };
}

/** True when the rectangle lies inside 0..width, 0..height. */
export function tngRectInStage(r: TngCropRect, width: number, height: number, eps = 0.01): boolean {
  return r.x >= -eps && r.y >= -eps && r.x + r.w <= width + eps && r.y + r.h <= height + eps;
}

function lerpRect(a: TngCropRect, b: TngCropRect, t: number): TngCropRect {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t };
}

/**
 * Walks from a valid rectangle `prev` towards `next` and returns the furthest rectangle the test still accepts (bisection).
 * Interpolating keeps an aspect ratio that both rectangles share.
 */
export function tngConstrainRect(prev: TngCropRect, next: TngCropRect, ok: (r: TngCropRect) => boolean): TngCropRect {
  if (ok(next)) return next;
  if (!ok(prev)) return prev;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    if (ok(lerpRect(prev, next, mid))) lo = mid;
    else hi = mid;
  }
  return lerpRect(prev, next, lo);
}

/** Moves a rectangle by (dx, dy), sliding along a wall when the full move is not allowed. */
export function tngSlideRect(prev: TngCropRect, dx: number, dy: number, ok: (r: TngCropRect) => boolean): TngCropRect {
  const full = tngMoveRect(prev, dx, dy);
  if (ok(full)) return full;
  const afterX = tngConstrainRect(prev, tngMoveRect(prev, dx, 0), ok);
  return tngConstrainRect(afterX, tngMoveRect(afterX, 0, dy), ok);
}

/**
 * Resizes `start` by dragging `handle` by (dx, dy). The side opposite the handle stays put (an edge handle keeps the box centred
 * on the other axis). With an `aspect` (width / height) the ratio is locked; `minW` and `minH` are the smallest sizes.
 * Bounds are not applied here; use `tngConstrainRect` afterwards.
 */
export function tngResizeRect(start: TngCropRect, handle: TngCropHandle, dx: number, dy: number, aspect: number | null, minW = 8, minH = 8): TngCropRect {
  const hasW = handle.includes('w');
  const hasE = handle.includes('e');
  const hasN = handle.includes('n');
  const hasS = handle.includes('s');
  let left = start.x;
  let right = start.x + start.w;
  let top = start.y;
  let bottom = start.y + start.h;
  if (hasW) left += dx;
  if (hasE) right += dx;
  if (hasN) top += dy;
  if (hasS) bottom += dy;
  let w = Math.max(minW, right - left);
  let h = Math.max(minH, bottom - top);
  if (aspect && aspect > 0) {
    const corner = (hasW || hasE) && (hasN || hasS);
    if (corner) {
      w = Math.max(w, h * aspect);
      h = w / aspect;
    } else if (hasW || hasE) {
      h = w / aspect;
    } else {
      w = h * aspect;
    }
    if (w < minW) {
      w = minW;
      h = w / aspect;
    }
    if (h < minH) {
      h = minH;
      w = h * aspect;
    }
  }
  const x = hasW ? start.x + start.w - w : hasE ? start.x : start.x + (start.w - w) / 2;
  const y = hasN ? start.y + start.h - h : hasS ? start.y : start.y + (start.h - h) / 2;
  return { x, y, w, h };
}

/** The largest rectangle with the given aspect (width / height) that fits inside `r`, centred in it. */
export function tngFitAspect(r: TngCropRect, aspect: number): TngCropRect {
  if (!(aspect > 0)) return r;
  let w = r.w;
  let h = w / aspect;
  if (h > r.h) {
    h = r.h;
    w = h * aspect;
  }
  return { x: r.x + (r.w - w) / 2, y: r.y + (r.h - h) / 2, w, h };
}

/** The first crop box: `fill` of the available area (default 80 per cent), centred, with the aspect applied. */
export function tngInitialBox(avail: TngCropRect, aspect: number | null, fill = 0.8): TngCropRect {
  const inner: TngCropRect = { x: avail.x + (avail.w * (1 - fill)) / 2, y: avail.y + (avail.h * (1 - fill)) / 2, w: avail.w * fill, h: avail.h * fill };
  return aspect ? tngFitAspect(inner, aspect) : inner;
}

/** A tiny rectangle at the centre of `r` with the given aspect (a valid start for `tngConstrainRect`). */
export function tngSeedRect(center: TngPoint, aspect: number | null, size = 4): TngCropRect {
  const w = aspect ? (aspect >= 1 ? size : size * aspect) : size;
  const h = aspect ? w / aspect : size;
  return { x: center.x - w / 2, y: center.y - h / 2, w, h };
}

/**
 * The pixel size of the cropped picture from the crop box measured in image pixels: scaled up to the minimum, then scaled down to the
 * maximum (the maximum wins) and to the hard cap, always keeping the ratio.
 */
export function tngOutputSize(naturalW: number, naturalH: number, limits: TngOutputLimits = {}): { width: number; height: number } {
  let w = Math.max(1, naturalW);
  let h = Math.max(1, naturalH);
  // Only a positive, finite limit counts: zero, negative or NaN means "no limit" rather than a 1 px result.
  const lim = (n: number | undefined): number => (typeof n === 'number' && n > 0 && Number.isFinite(n) ? n : 0);
  const minK = Math.max(lim(limits.minWidth) ? lim(limits.minWidth) / w : 0, lim(limits.minHeight) ? lim(limits.minHeight) / h : 0);
  if (minK > 1) {
    w *= minK;
    h *= minK;
  }
  const cap = limits.cap ?? 8192;
  const maxK = Math.min(
    1,
    lim(limits.maxWidth) ? lim(limits.maxWidth) / w : 1,
    lim(limits.maxHeight) ? lim(limits.maxHeight) / h : 1,
    cap / w,
    cap / h,
  );
  if (maxK < 1) {
    w *= maxK;
    h *= maxK;
  }
  return { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) };
}

/** The largest scale at which a box of `boxW` x `boxH` stage pixels still covers at least `minW` x `minH` image pixels. */
export function tngMaxScaleForMin(boxW: number, boxH: number, minW: number, minH: number): number {
  const a = minW > 0 ? boxW / minW : Infinity;
  const b = minH > 0 ? boxH / minH : Infinity;
  return Math.min(a, b);
}

/** The size that a scaled-down copy must have so that neither side exceeds `max` (the same size when it already fits). */
export function tngLimitSide(w: number, h: number, max: number): { width: number; height: number; scale: number } {
  const k = Math.min(1, max / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)), scale: k };
}
