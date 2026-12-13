/** Pure helpers shared by the geo components: GeoJSON types, colour scale, simplification, coordinate parsing and formatting. */

import { TngProjection } from './projections';

/** A Polygon or MultiPolygon geometry (other GeoJSON geometry types are ignored). */
export interface TngGeoGeometry {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: number[][][] | number[][][][];
}

/** A GeoJSON feature with a polygon geometry. */
export interface TngGeoFeature {
  type: 'Feature';
  id?: string | number;
  properties?: Record<string, unknown> | null;
  geometry: TngGeoGeometry | null;
}

/** A GeoJSON feature collection. */
export interface TngGeoFeatureCollection {
  type: 'FeatureCollection';
  features: TngGeoFeature[];
}

/** A point on the Earth in degrees. */
export interface TngLatLng {
  lat: number;
  lng: number;
}

/** One ring of projected points. */
export type TngRing = [number, number][];

/** The rings (outer rings and holes) of a feature as `[lng, lat]` points, all polygons flattened into one list. */
export function featureRings(f: TngGeoFeature): [number, number][][] {
  const g = f.geometry;
  if (!g || !Array.isArray(g.coordinates)) return [];
  const polys = (g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []) as number[][][][];
  const out: [number, number][][] = [];
  for (const poly of polys) {
    for (const ring of poly) {
      const pts = ring.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => [p[0], p[1]] as [number, number]);
      if (pts.length >= 3) out.push(pts);
    }
  }
  return out;
}

/** The id of a feature: `feature.id` first, then `properties[idProperty]`; empty string when neither exists. */
export function featureId(f: TngGeoFeature, idProperty = 'id'): string {
  if (f.id !== undefined && f.id !== null) return String(f.id);
  const v = f.properties?.[idProperty];
  return v === undefined || v === null ? '' : String(v);
}

/* ---------------------------------------------------------------- colour scale */

/** Options of {@link createColorScale}. */
export interface TngColorScaleOptions {
  /** Lowest and highest value of the scale; defaults to the minimum and maximum of the data. */
  domain?: [number, number] | null;
  /** Number of equal steps when no colours are given. */
  steps?: number;
  /** Colours from lowest to highest; their count sets the step count. */
  colors?: readonly string[] | null;
}

/** One legend entry: a colour and the value range it covers. */
export interface TngLegendStep {
  color: string;
  from: number;
  to: number;
}

/** A sequential, equal-interval colour scale. */
export interface TngColorScale {
  /** The domain after defaults are applied. */
  readonly domain: [number, number];
  /** The colours, lowest to highest. */
  readonly colors: readonly string[];
  /** Legend entries from lowest to highest. */
  readonly legend: readonly TngLegendStep[];
  /** Index of the step a value falls into (values outside the domain are clamped); -1 for a missing or non-finite value. */
  indexOf(v: number | null | undefined): number;
  /** Colour of a value, or `null` when there is no data. */
  colorOf(v: number | null | undefined): string | null;
}

/** The default sequential colours: the theme colour mixed from light to strong, so they follow light and dark mode. */
export function defaultSteps(steps: number): string[] {
  const n = Math.max(1, Math.round(steps));
  return Array.from({ length: n }, (_, i) => {
    const pct = n === 1 ? 60 : Math.round(14 + (i * 80) / (n - 1));
    return `color-mix(in srgb, var(--tng-primary) ${pct}%, var(--tng-surface))`;
  });
}

/** Builds a colour scale from the values (or an explicit domain). Equal intervals: step `i` covers `[min + i*w, min + (i+1)*w)`. */
export function createColorScale(values: ReadonlyArray<number | null | undefined>, opts: TngColorScaleOptions = {}): TngColorScale {
  const finite = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  let lo = opts.domain ? opts.domain[0] : finite.length ? Math.min(...finite) : 0;
  let hi = opts.domain ? opts.domain[1] : finite.length ? Math.max(...finite) : 1;
  if (lo > hi) [lo, hi] = [hi, lo];
  const colors = opts.colors && opts.colors.length ? [...opts.colors] : defaultSteps(opts.steps ?? 5);
  const n = colors.length;
  const width = (hi - lo) / n;
  const indexOf = (v: number | null | undefined): number => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return -1;
    if (width <= 0) return n - 1 > 0 && v > lo ? n - 1 : 0;
    return Math.max(0, Math.min(n - 1, Math.floor((v - lo) / width)));
  };
  const legend = colors.map((color, i) => ({ color, from: lo + i * width, to: i === n - 1 ? hi : lo + (i + 1) * width }));
  return {
    domain: [lo, hi],
    colors,
    legend,
    indexOf,
    colorOf: (v) => {
      const i = indexOf(v);
      return i < 0 ? null : colors[i];
    },
  };
}

/* ---------------------------------------------------------------- simplification */

/**
 * Douglas-Peucker simplification of a polyline (iterative, so very long lines do not overflow the stack).
 * End points are always kept; `tolerance` is the largest allowed distance in the units of the points.
 */
export function simplifyLine(points: ReadonlyArray<readonly [number, number]>, tolerance: number): [number, number][] {
  const n = points.length;
  if (n <= 2 || tolerance <= 0) return points.map((p) => [p[0], p[1]] as [number, number]);
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;
  const t2 = tolerance * tolerance;
  const stack: number[] = [0, n - 1];
  while (stack.length) {
    const last = stack.pop() as number;
    const first = stack.pop() as number;
    let maxD = 0;
    let idx = -1;
    const [ax, ay] = points[first];
    const [bx, by] = points[last];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    for (let i = first + 1; i < last; i++) {
      const [px, py] = points[i];
      let d2: number;
      if (len2 === 0) {
        d2 = (px - ax) ** 2 + (py - ay) ** 2;
      } else {
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
        d2 = (px - (ax + t * dx)) ** 2 + (py - (ay + t * dy)) ** 2;
      }
      if (d2 > maxD) {
        maxD = d2;
        idx = i;
      }
    }
    if (idx >= 0 && maxD > t2) {
      keep[idx] = 1;
      stack.push(first, idx, idx, last);
    }
  }
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push([points[i][0], points[i][1]]);
  return out;
}

/** Simplifies a closed ring; returns an empty ring when fewer than 3 distinct points survive (a speck below the tolerance). */
export function simplifyRing(ring: ReadonlyArray<readonly [number, number]>, tolerance: number): [number, number][] {
  if (ring.length < 4 || tolerance <= 0) return ring.map((p) => [p[0], p[1]] as [number, number]);
  const closed = ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1];
  const open = closed ? ring.slice(0, -1) : ring;
  // Split at the point furthest from the start so a closed ring is not collapsed to its anchor.
  let far = 0;
  let farD = -1;
  for (let i = 1; i < open.length; i++) {
    const d = (open[i][0] - open[0][0]) ** 2 + (open[i][1] - open[0][1]) ** 2;
    if (d > farD) {
      farD = d;
      far = i;
    }
  }
  if (far === 0) return [];
  const a = simplifyLine(open.slice(0, far + 1), tolerance);
  const b = simplifyLine([...open.slice(far), open[0]], tolerance);
  const res = [...a.slice(0, -1), ...b.slice(0, -1)];
  return res.length >= 3 ? res : [];
}

/** Turns rings into an SVG path string (one closed sub-path per ring). Coordinates are rounded to 2 decimals. */
export function ringsToPath(rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>): string {
  let d = '';
  for (const ring of rings) {
    if (ring.length < 3) continue;
    d += 'M' + ring.map((p) => `${Math.round(p[0] * 100) / 100} ${Math.round(p[1] * 100) / 100}`).join('L') + 'Z';
  }
  return d;
}

/** Projects the rings of a feature with a projection and an affine pixel transform. */
export function projectRings(
  rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>,
  proj: TngProjection,
  scale = 1,
  tx = 0,
  ty = 0,
): TngRing[] {
  return rings.map((r) =>
    r.map((p) => {
      const [x, y] = proj.forward(p[0], p[1]);
      return [x * scale + tx, y * scale + ty] as [number, number];
    }),
  );
}

/** Area-weighted centroid of the largest ring (falls back to the bounding-box centre); used for tooltips and keyboard navigation. */
export function ringsCentroid(rings: ReadonlyArray<ReadonlyArray<readonly [number, number]>>): [number, number] {
  let best: ReadonlyArray<readonly [number, number]> | null = null;
  let bestArea = -1;
  for (const r of rings) {
    const a = Math.abs(ringArea(r));
    if (a > bestArea) {
      bestArea = a;
      best = r;
    }
  }
  if (!best || !best.length) return [0, 0];
  let a2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = best.length - 1; i < best.length; j = i++) {
    const f = best[j][0] * best[i][1] - best[i][0] * best[j][1];
    a2 += f;
    cx += (best[j][0] + best[i][0]) * f;
    cy += (best[j][1] + best[i][1]) * f;
  }
  if (Math.abs(a2) < 1e-9) {
    let sx = 0;
    let sy = 0;
    for (const p of best) {
      sx += p[0];
      sy += p[1];
    }
    return [sx / best.length, sy / best.length];
  }
  return [cx / (3 * a2), cy / (3 * a2)];
}

/** Signed area of a ring (shoelace). */
export function ringArea(ring: ReadonlyArray<readonly [number, number]>): number {
  let s = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) s += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return s / 2;
}

/* ---------------------------------------------------------------- keyboard navigation */

/**
 * The index of the region to move to from `from` when an arrow key points to `(dx, dy)` (screen directions, y grows downwards).
 * Prefers regions inside a 90 degree cone around the direction, nearest first (distance plus a penalty for being off-axis);
 * falls back to any region in the half plane. Returns -1 when nothing lies in that direction.
 */
export function nearestInDirection(points: ReadonlyArray<readonly [number, number]>, from: number, dx: number, dy: number): number {
  const o = points[from];
  if (!o) return -1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  let best = -1;
  let bestScore = Infinity;
  let fb = -1;
  let fbScore = Infinity;
  for (let i = 0; i < points.length; i++) {
    if (i === from) continue;
    const vx = points[i][0] - o[0];
    const vy = points[i][1] - o[1];
    const along = vx * ux + vy * uy;
    if (along <= 1e-9) continue;
    const across = Math.abs(vx * uy - vy * ux);
    const dist = Math.hypot(vx, vy);
    if (across <= along) {
      const score = dist + across;
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    } else if (dist < fbScore) {
      fbScore = dist;
      fb = i;
    }
  }
  return best >= 0 ? best : fb;
}

/* ---------------------------------------------------------------- coordinates */

/** Largest absolute latitude. */
export const TNG_MAX_LAT = 90;
/** Largest absolute longitude. */
export const TNG_MAX_LNG = 180;

/** Whether a latitude is a finite number from -90 to 90. */
export function isValidLat(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= -TNG_MAX_LAT && n <= TNG_MAX_LAT;
}

/** Whether a longitude is a finite number from -180 to 180. */
export function isValidLng(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n) && n >= -TNG_MAX_LNG && n <= TNG_MAX_LNG;
}

/** Whether a value is `{ lat, lng }` with both in range. */
export function isValidLatLng(v: unknown): v is TngLatLng {
  return !!v && typeof v === 'object' && isValidLat((v as TngLatLng).lat) && isValidLng((v as TngLatLng).lng);
}

/** Why a coordinate text was refused. */
export type TngCoordinateError = 'empty' | 'format' | 'range';

/** Result of {@link parseCoordinate}. */
export interface TngCoordinateParse {
  value: number | null;
  error: TngCoordinateError | null;
}

/**
 * Parses a coordinate typed by a person: decimal degrees (`40.7128`, `-74,006`) or degrees-minutes-seconds
 * (`40°26'46"N`, `74 0 21.6 W`). `kind` sets the allowed range (latitude -90..90, longitude -180..180) and the hemisphere letters.
 */
export function parseCoordinate(text: string, kind: 'lat' | 'lng'): TngCoordinateParse {
  const t = (text ?? '').trim();
  if (!t) return { value: null, error: 'empty' };
  const max = kind === 'lat' ? TNG_MAX_LAT : TNG_MAX_LNG;
  let value: number | null = null;
  const dec = /^([+-]?)(\d+(?:[.,]\d+)?|[.,]\d+)\s*°?\s*([NSEW])?$/i.exec(t);
  if (dec) {
    value = parseFloat(dec[2].replace(',', '.'));
    if (dec[1] === '-') value = -value;
    value = applyHemisphere(value, dec[3], kind, dec[1] === '-');
    if (value === null) return { value: null, error: 'format' };
  } else {
    const dms = /^([+-]?)\s*(\d+(?:[.,]\d+)?)\s*(?:°|d|\s)\s*(?:(\d+(?:[.,]\d+)?)\s*(?:['′’m]|\s)\s*)?(?:(\d+(?:[.,]\d+)?)\s*(?:["″”s]|'')?\s*)?([NSEW])?$/i.exec(t);
    if (!dms) return { value: null, error: 'format' };
    const d = parseFloat(dms[2].replace(',', '.'));
    const m = dms[3] ? parseFloat(dms[3].replace(',', '.')) : 0;
    const s = dms[4] ? parseFloat(dms[4].replace(',', '.')) : 0;
    if (m >= 60 || s >= 60) return { value: null, error: 'range' };
    let v = d + m / 60 + s / 3600;
    if (dms[1] === '-') v = -v;
    const h = applyHemisphere(v, dms[5], kind, dms[1] === '-');
    if (h === null) return { value: null, error: 'format' };
    value = h;
  }
  if (!Number.isFinite(value) || Math.abs(value) > max) return { value: null, error: 'range' };
  return { value: value === 0 ? 0 : value, error: null };
}

function applyHemisphere(v: number, letter: string | undefined, kind: 'lat' | 'lng', negative: boolean): number | null {
  if (!letter) return v;
  const l = letter.toUpperCase();
  const ok = kind === 'lat' ? l === 'N' || l === 'S' : l === 'E' || l === 'W';
  if (!ok) return null;
  const neg = l === 'S' || l === 'W';
  if (neg && negative) return null;
  return neg ? -Math.abs(v) : Math.abs(v);
}

/** Decimal text of a coordinate (default 5 decimals, trailing zeros trimmed). */
export function formatDecimal(n: number, digits = 5): string {
  const s = n.toFixed(digits).replace(/\.?0+$/, '');
  return s === '-0' ? '0' : s;
}

/** Degrees-minutes-seconds text such as `40°26′46.0″ N`; seconds carry into minutes and degrees when rounding reaches 60. */
export function toDms(value: number, kind: 'lat' | 'lng', secondDigits = 1): string {
  const abs = Math.abs(value);
  const f = 10 ** secondDigits;
  const total = Math.round(abs * 3600 * f) / f;
  const deg = Math.floor(total / 3600);
  const min = Math.floor((total - deg * 3600) / 60);
  const sec = total - deg * 3600 - min * 60;
  const hemi = kind === 'lat' ? (value < 0 ? 'S' : 'N') : value < 0 ? 'W' : 'E';
  const sign = total === 0 ? (kind === 'lat' ? 'N' : 'E') : hemi;
  return `${deg}°${min}′${sec.toFixed(secondDigits)}″ ${sign}`;
}

/** Text of a point, either `40.7128, -74.006` or `40°42′46.1″ N, 74°0′21.6″ W`. */
export function formatLatLng(v: TngLatLng, format: 'decimal' | 'dms' = 'decimal'): string {
  return format === 'dms' ? `${toDms(v.lat, 'lat')}, ${toDms(v.lng, 'lng')}` : `${formatDecimal(v.lat)}, ${formatDecimal(v.lng)}`;
}

/** Wraps a longitude into -180..180. */
export function wrapLng(lng: number): number {
  if (!Number.isFinite(lng)) return lng;
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}
