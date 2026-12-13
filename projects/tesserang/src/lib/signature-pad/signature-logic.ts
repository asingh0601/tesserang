/** A point of a stroke: position in CSS pixels of the pad and the ink width at that point. */
export interface TngSignaturePoint {
  x: number;
  y: number;
  w: number;
}

/** One pen-down to pen-up line. A `null` colour follows the theme text colour. */
export interface TngSignatureStroke {
  points: TngSignaturePoint[];
  color: string | null;
}

/** A drawable piece of a stroke: a line, or a quadratic curve when `cx` is set. */
export interface TngSignatureSegment {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  cx?: number;
  cy?: number;
  w: number;
}

const mid = (a: number, b: number) => (a + b) / 2;

/**
 * Segment `i` (0 to `points.length - 1`) of the smoothed line through `points`: a half line from the first point to the
 * midpoint of the first pair, quadratic curves between successive midpoints with the point between them as control, and a half
 * line from the last midpoint to the last point. Segments `0..n-2` are final as soon as point `n-1` exists.
 */
export function segmentAt(p: TngSignaturePoint[], i: number): TngSignatureSegment {
  const n = p.length;
  if (i <= 0) {
    return { x0: p[0].x, y0: p[0].y, x1: mid(p[0].x, p[1].x), y1: mid(p[0].y, p[1].y), w: mid(p[0].w, p[1].w) };
  }
  if (i >= n - 1) {
    const a = p[n - 2];
    const b = p[n - 1];
    return { x0: mid(a.x, b.x), y0: mid(a.y, b.y), x1: b.x, y1: b.y, w: mid(a.w, b.w) };
  }
  const prev = p[i - 1];
  const cur = p[i];
  const next = p[i + 1];
  return { x0: mid(prev.x, cur.x), y0: mid(prev.y, cur.y), cx: cur.x, cy: cur.y, x1: mid(cur.x, next.x), y1: mid(cur.y, next.y), w: cur.w };
}

/** Ink width at a pointer: constant for mouse and touch, following the pressure for a pen (smoothed with the previous width). */
export function inkWidth(base: number, pointerType: string, pressure: number, previous?: number): number {
  let w = base;
  if (pointerType === 'pen') {
    const p = pressure > 0 ? pressure : 0.5;
    w = base * (0.35 + 1.3 * p);
  }
  return previous === undefined ? w : previous * 0.5 + w * 0.5;
}

const n2 = (v: number) => String(Math.round(v * 100) / 100);

/** Escapes text for use inside an XML attribute. */
export function xmlAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** SVG elements for one stroke; a stroke of one width becomes a single path. */
export function strokeToSvg(stroke: TngSignatureStroke, color: string): string {
  const p = stroke.points;
  const c = xmlAttr(color);
  if (p.length === 0) return '';
  if (p.length === 1) return `<circle cx="${n2(p[0].x)}" cy="${n2(p[0].y)}" r="${n2(p[0].w / 2)}" fill="${c}"/>`;
  const segs = p.map((_, i) => segmentAt(p, i));
  const seg = (s: TngSignatureSegment) => (s.cx === undefined ? `L${n2(s.x1)} ${n2(s.y1)}` : `Q${n2(s.cx)} ${n2(s.cy!)} ${n2(s.x1)} ${n2(s.y1)}`);
  if (segs.every((s) => s.w === segs[0].w)) {
    const d = `M${n2(segs[0].x0)} ${n2(segs[0].y0)}` + segs.map(seg).join('');
    return `<path d="${d}" stroke="${c}" stroke-width="${n2(segs[0].w)}"/>`;
  }
  return segs.map((s) => `<path d="M${n2(s.x0)} ${n2(s.y0)}${seg(s)}" stroke="${c}" stroke-width="${n2(s.w)}"/>`).join('');
}
