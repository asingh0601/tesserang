/** Map projections written for the geo components: pure functions, no data and no dependencies. */

/** Name of a built-in projection. */
export type TngProjectionName = 'equirectangular' | 'mercator' | 'albers';

/** Highest latitude (degrees) the Mercator projection accepts; larger values are clamped. */
export const TNG_MERCATOR_MAX_LAT = 85.0511287798;

/** A projection turns longitude and latitude (degrees) into planar x and y (y grows downwards) and back. */
export interface TngProjection {
  /** The projection name. */
  readonly name: TngProjectionName;
  /** Projects `[lng, lat]` in degrees to `[x, y]` in radians-scale plane units. */
  forward(lng: number, lat: number): [number, number];
  /** Turns `[x, y]` back into `[lng, lat]` in degrees, or `[NaN, NaN]` when the point is outside the projection. */
  inverse(x: number, y: number): [number, number];
}

/** Pixel transform produced by {@link fitTransform}: `pixel = plane * scale + translate`. */
export interface TngFitTransform {
  scale: number;
  tx: number;
  ty: number;
}

/** Axis aligned bounds in plane units. */
export interface TngBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

/** Clamps a number to a range. */
export function clampNumber(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Options of the Albers-like conic projection (defaults give a view of the contiguous United States). */
export interface TngAlbersOptions {
  /** Longitude of the central meridian in degrees. */
  centerLng?: number;
  /** Latitude of the origin in degrees. */
  centerLat?: number;
  /** The two standard parallels in degrees. */
  parallels?: [number, number];
}

/** Creates a projection by name. */
export function createProjection(name: TngProjectionName, albers?: TngAlbersOptions): TngProjection {
  switch (name) {
    case 'mercator':
      return {
        name,
        forward: (lng, lat) => {
          const phi = clampNumber(lat, -TNG_MERCATOR_MAX_LAT, TNG_MERCATOR_MAX_LAT) * RAD;
          return [lng * RAD, -Math.log(Math.tan(Math.PI / 4 + phi / 2))];
        },
        inverse: (x, y) => [x * DEG, (2 * Math.atan(Math.exp(-y)) - Math.PI / 2) * DEG],
      };
    case 'albers': {
      const lam0 = (albers?.centerLng ?? -96) * RAD;
      const phi0 = (albers?.centerLat ?? 37.5) * RAD;
      const [p1, p2] = (albers?.parallels ?? [29.5, 45.5]).map((p) => p * RAD);
      const n = (Math.sin(p1) + Math.sin(p2)) / 2 || 1e-9;
      const c = Math.cos(p1) ** 2 + 2 * n * Math.sin(p1);
      const rho = (phi: number) => Math.sqrt(Math.max(0, c - 2 * n * Math.sin(phi))) / n;
      const rho0 = rho(phi0);
      return {
        name,
        forward: (lng, lat) => {
          const r = rho(clampNumber(lat, -90, 90) * RAD);
          const theta = n * (lng * RAD - lam0);
          return [r * Math.sin(theta), -(rho0 - r * Math.cos(theta))];
        },
        inverse: (x, y) => {
          const up = -y;
          const dy = rho0 - up;
          const r = Math.sign(n) * Math.sqrt(x * x + dy * dy);
          const theta = Math.atan2(Math.sign(n) * x, Math.sign(n) * dy);
          const s = (c - (r * n) ** 2) / (2 * n);
          if (s < -1 || s > 1) return [NaN, NaN];
          return [(lam0 + theta / n) * DEG, Math.asin(s) * DEG];
        },
      };
    }
    default:
      return {
        name: 'equirectangular',
        forward: (lng, lat) => [lng * RAD, -lat * RAD],
        inverse: (x, y) => [x * DEG, -y * DEG],
      };
  }
}

/** Fits plane bounds into a `width` x `height` box with `padding` on every side, keeping the aspect ratio and centring the result. */
export function fitTransform(b: TngBounds, width: number, height: number, padding = 0): TngFitTransform {
  const bw = Math.max(b.maxX - b.minX, 1e-9);
  const bh = Math.max(b.maxY - b.minY, 1e-9);
  const scale = Math.min((width - 2 * padding) / bw, (height - 2 * padding) / bh);
  return {
    scale,
    tx: (width - bw * scale) / 2 - b.minX * scale,
    ty: (height - bh * scale) / 2 - b.minY * scale,
  };
}

/** Bounds of a list of plane points (`null` for an empty list). */
export function boundsOf(points: ReadonlyArray<readonly [number, number]>): TngBounds | null {
  if (!points.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of points) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return Number.isFinite(minX) ? { minX, minY, maxX, maxY } : null;
}

/** Bounds of a longitude and latitude box after projection, found by sampling its border and a coarse grid. */
export function projectedExtent(p: TngProjection, minLng: number, minLat: number, maxLng: number, maxLat: number): TngBounds {
  const pts: [number, number][] = [];
  const n = 24;
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n; j++) {
      pts.push(p.forward(minLng + ((maxLng - minLng) * i) / n, minLat + ((maxLat - minLat) * j) / n));
    }
  }
  return boundsOf(pts) ?? { minX: 0, minY: 0, maxX: 1, maxY: 1 };
}
