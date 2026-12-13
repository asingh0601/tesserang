import {
  createColorScale,
  formatDecimal,
  formatLatLng,
  isValidLat,
  isValidLatLng,
  isValidLng,
  nearestInDirection,
  parseCoordinate,
  ringArea,
  simplifyLine,
  simplifyRing,
  toDms,
  wrapLng,
} from './geo-utils';
import { createProjection, fitTransform, TNG_MERCATOR_MAX_LAT, TngProjectionName } from './projections';
import { TNG_US_TILE_MAP, TNG_WORLD_TILE_MAP, tileMapProblems } from './tile-maps';

describe('projections', () => {
  const near = (a: number, b: number, eps = 1e-9) => expect(Math.abs(a - b)).toBeLessThan(eps);

  it('equirectangular maps degrees to radians with y growing downwards', () => {
    const p = createProjection('equirectangular');
    const [x, y] = p.forward(90, 45);
    near(x, Math.PI / 2);
    near(y, -Math.PI / 4);
  });

  it('mercator stretches towards the poles and clamps the latitude', () => {
    const p = createProjection('mercator');
    const [, y45] = p.forward(0, 45);
    const [, y60] = p.forward(0, 60);
    expect(Math.abs(y60)).toBeGreaterThan(Math.abs(y45) * 1.3);
    near(p.forward(0, 89.9)[1], p.forward(0, TNG_MERCATOR_MAX_LAT)[1]);
    near(p.forward(0, -90)[1], p.forward(0, -TNG_MERCATOR_MAX_LAT)[1]);
    near(p.forward(0, 0)[1], 0);
  });

  it('albers puts its origin at (0, 0)', () => {
    const [x, y] = createProjection('albers').forward(-96, 37.5);
    near(x, 0);
    near(y, 0);
  });

  const cases: [TngProjectionName, [number, number][]][] = [
    ['equirectangular', [[0, 0], [12.5, -33.3], [-179, 89], [179.9, -89.9]]],
    ['mercator', [[0, 0], [12.5, -33.3], [-179, 80], [150, -80], [-74.006, 40.7128]]],
    ['albers', [[-96, 37.5], [-122.4, 37.8], [-74, 40.7], [-80.2, 25.8], [-100, 48]]],
  ];
  for (const [name, pts] of cases) {
    it(`${name}: inverse(forward(p)) returns p`, () => {
      const p = createProjection(name);
      for (const [lng, lat] of pts) {
        const [x, y] = p.forward(lng, lat);
        const [lng2, lat2] = p.inverse(x, y);
        near(lng2, lng, 1e-7);
        near(lat2, lat, 1e-7);
      }
    });
  }

  it('albers inverse refuses points outside the cone', () => {
    const [lng, lat] = createProjection('albers').inverse(1000, 1000);
    expect(Number.isNaN(lng) && Number.isNaN(lat)).toBe(true);
  });

  it('fitTransform centres and scales to the box', () => {
    const t = fitTransform({ minX: 0, minY: 0, maxX: 10, maxY: 5 }, 200, 200, 10);
    near(t.scale, 18);
    near(0 * t.scale + t.tx, 10);
    near(10 * t.scale + t.tx, 190);
    near((0 * t.scale + t.ty + 5 * t.scale + t.ty) / 2, 100);
  });
});

describe('tile maps', () => {
  it('US map has 51 tiles and no two on one cell or with one id', () => {
    expect(TNG_US_TILE_MAP.length).toBe(51);
    expect(tileMapProblems(TNG_US_TILE_MAP)).toEqual([]);
    expect(new Set(TNG_US_TILE_MAP.map((t) => t.id)).size).toBe(51);
  });

  it('world map has no two tiles on one cell or with one id', () => {
    expect(TNG_WORLD_TILE_MAP.length).toBeGreaterThanOrEqual(40);
    expect(tileMapProblems(TNG_WORLD_TILE_MAP)).toEqual([]);
  });

  it('the checker reports a shared cell and a repeated id', () => {
    const bad = [
      { id: 'A', name: 'A', col: 0, row: 0 },
      { id: 'B', name: 'B', col: 0, row: 0 },
      { id: 'A', name: 'A2', col: 1, row: 0 },
    ];
    expect(tileMapProblems(bad).length).toBe(2);
  });

  it('keeps neighbouring states next to each other', () => {
    const at = (id: string) => TNG_US_TILE_MAP.find((t) => t.id === id)!;
    const dist = (a: string, b: string) => Math.hypot(at(a).col - at(b).col, at(a).row - at(b).row);
    expect(dist('CA', 'OR')).toBeLessThanOrEqual(1.5);
    expect(dist('TX', 'OK')).toBeLessThanOrEqual(1.5);
    expect(dist('FL', 'GA')).toBeLessThanOrEqual(1.5);
  });
});

describe('colour scale', () => {
  it('splits the domain into equal steps', () => {
    const s = createColorScale([0, 50, 100], { steps: 5 });
    expect(s.domain).toEqual([0, 100]);
    expect(s.colors.length).toBe(5);
    expect(s.indexOf(0)).toBe(0);
    expect(s.indexOf(19.99)).toBe(0);
    expect(s.indexOf(20)).toBe(1);
    expect(s.indexOf(100)).toBe(4);
    expect(s.legend[0]).toEqual({ color: s.colors[0], from: 0, to: 20 });
    expect(s.legend[4].to).toBe(100);
  });

  it('uses given colours and their count', () => {
    const s = createColorScale([1, 9], { colors: ['#fff', '#888', '#000'] });
    expect(s.colorOf(1)).toBe('#fff');
    expect(s.colorOf(5)).toBe('#888');
    expect(s.colorOf(9)).toBe('#000');
  });

  it('respects an explicit domain and clamps outside values', () => {
    const s = createColorScale([5], { domain: [0, 10], steps: 2 });
    expect(s.indexOf(-5)).toBe(0);
    expect(s.indexOf(50)).toBe(1);
    expect(s.indexOf(5)).toBe(1);
  });

  it('gives no colour to missing values and survives a flat domain', () => {
    const s = createColorScale([3, 3, null, undefined, NaN], { steps: 4 });
    expect(s.indexOf(null)).toBe(-1);
    expect(s.indexOf(NaN)).toBe(-1);
    expect(s.colorOf(undefined)).toBeNull();
    expect(s.indexOf(3)).toBe(0);
  });
});

describe('simplification', () => {
  it('drops collinear points but keeps the ends', () => {
    const line: [number, number][] = [[0, 0], [1, 0.001], [2, 0], [3, -0.001], [4, 0]];
    expect(simplifyLine(line, 0.1)).toEqual([[0, 0], [4, 0]]);
  });

  it('keeps a spike larger than the tolerance', () => {
    const line: [number, number][] = [[0, 0], [5, 3], [10, 0]];
    expect(simplifyLine(line, 1).length).toBe(3);
    expect(simplifyLine(line, 4).length).toBe(2);
  });

  it('does nothing for tolerance 0 and handles very long lines without recursion errors', () => {
    const long: [number, number][] = Array.from({ length: 200000 }, (_, i) => [i, Math.sin(i / 50)]);
    expect(simplifyLine(long, 0).length).toBe(200000);
    const out = simplifyLine(long, 0.05);
    expect(out.length).toBeLessThan(200000);
    expect(out[0]).toEqual(long[0]);
    expect(out[out.length - 1]).toEqual(long[long.length - 1]);
  });

  it('simplifies a noisy square ring to its corners and drops a speck', () => {
    const ring: [number, number][] = [];
    for (let i = 0; i <= 10; i++) ring.push([i * 10, 0.01 * (i % 2)]);
    for (let i = 1; i <= 10; i++) ring.push([100, i * 10]);
    for (let i = 9; i >= 0; i--) ring.push([i * 10, 100]);
    for (let i = 9; i >= 1; i--) ring.push([0, i * 10]);
    ring.push(ring[0]);
    const s = simplifyRing(ring, 0.5);
    expect(s.length).toBe(4);
    expect(Math.abs(ringArea(s))).toBeCloseTo(10000, 0);
    expect(simplifyRing([[0, 0], [0.01, 0], [0.01, 0.01], [0, 0.01], [0, 0]], 1)).toEqual([]);
  });
});

describe('keyboard direction', () => {
  const pts: [number, number][] = [[0, 0], [10, 0], [20, 0], [10, 10], [10, -10], [30, 3]];
  it('picks the nearest region in the arrow direction', () => {
    expect(nearestInDirection(pts, 1, 1, 0)).toBe(2);
    expect(nearestInDirection(pts, 1, -1, 0)).toBe(0);
    expect(nearestInDirection(pts, 1, 0, 1)).toBe(3);
    expect(nearestInDirection(pts, 1, 0, -1)).toBe(4);
  });
  it('returns -1 when nothing lies that way', () => {
    expect(nearestInDirection(pts, 5, 1, 0)).toBe(-1);
  });
});

describe('latitude and longitude', () => {
  it('validates ranges', () => {
    expect(isValidLat(90) && isValidLat(-90) && isValidLat(0)).toBe(true);
    expect(isValidLat(90.0001)).toBe(false);
    expect(isValidLng(180) && isValidLng(-180)).toBe(true);
    expect(isValidLng(180.5)).toBe(false);
    expect(isValidLat(NaN) || isValidLng(Infinity) || isValidLat('5')).toBe(false);
    expect(isValidLatLng({ lat: 10, lng: 20 })).toBe(true);
    expect(isValidLatLng({ lat: 100, lng: 20 })).toBe(false);
    expect(isValidLatLng(null)).toBe(false);
  });

  it('parses decimal text', () => {
    expect(parseCoordinate('40.7128', 'lat')).toEqual({ value: 40.7128, error: null });
    expect(parseCoordinate(' -74,006 ', 'lng')).toEqual({ value: -74.006, error: null });
    expect(parseCoordinate('+12', 'lat').value).toBe(12);
    expect(parseCoordinate('12.5 S', 'lat').value).toBe(-12.5);
    expect(parseCoordinate('74 W', 'lng').value).toBe(-74);
  });

  it('parses degrees, minutes and seconds', () => {
    expect(parseCoordinate('40°26′46″N', 'lat').value).toBeCloseTo(40.446111, 5);
    expect(parseCoordinate(`74°0'21.6" W`, 'lng').value).toBeCloseTo(-74.006, 5);
    expect(parseCoordinate('12 30 S', 'lat').value).toBeCloseTo(-12.5, 9);
    expect(parseCoordinate('-33 51 54', 'lat').value).toBeCloseTo(-33.865, 4);
  });

  it('reports empty, format and range problems', () => {
    expect(parseCoordinate('', 'lat')).toEqual({ value: null, error: 'empty' });
    expect(parseCoordinate('abc', 'lat').error).toBe('format');
    expect(parseCoordinate('91', 'lat').error).toBe('range');
    expect(parseCoordinate('-181', 'lng').error).toBe('range');
    expect(parseCoordinate('40 75 10', 'lat').error).toBe('range');
    expect(parseCoordinate('40 E', 'lat').error).toBe('format');
    expect(parseCoordinate('-40 S', 'lat').error).toBe('format');
  });

  it('formats decimal text without trailing zeros', () => {
    expect(formatDecimal(40.7)).toBe('40.7');
    expect(formatDecimal(-74.006)).toBe('-74.006');
    expect(formatDecimal(10)).toBe('10');
    expect(formatDecimal(-0.000001, 5)).toBe('0');
  });

  it('formats degrees, minutes and seconds', () => {
    expect(toDms(40.446, 'lat')).toBe('40°26′45.6″ N');
    expect(toDms(-74.006, 'lng')).toBe('74°0′21.6″ W');
    expect(toDms(-33.865, 'lat')).toBe('33°51′54.0″ S');
    expect(toDms(10.99999999, 'lat')).toBe('11°0′0.0″ N');
    expect(toDms(0, 'lng')).toBe('0°0′0.0″ E');
    expect(formatLatLng({ lat: 40.7128, lng: -74.006 }, 'decimal')).toBe('40.7128, -74.006');
    expect(formatLatLng({ lat: 40.7128, lng: -74.006 }, 'dms')).toBe('40°42′46.1″ N, 74°0′21.6″ W');
  });

  it('wraps longitudes', () => {
    expect(wrapLng(190)).toBe(-170);
    expect(wrapLng(-190)).toBe(170);
    expect(wrapLng(45)).toBe(45);
  });
});

describe('full world tile map', () => {
  it('has no overlapping tiles or repeated ids', async () => {
    const { TNG_WORLD_TILE_MAP_FULL } = await import('./tile-maps-world');
    const { tileMapProblems } = await import('./tile-maps');
    expect(tileMapProblems(TNG_WORLD_TILE_MAP_FULL)).toEqual([]);
  });

  it('covers every country of the compact map and at least 190 in all', async () => {
    const { TNG_WORLD_TILE_MAP_FULL } = await import('./tile-maps-world');
    const { TNG_WORLD_TILE_MAP } = await import('./tile-maps');
    const ids = new Set(TNG_WORLD_TILE_MAP_FULL.map((t) => t.id));
    expect(TNG_WORLD_TILE_MAP.filter((t) => !ids.has(t.id)).map((t) => t.id)).toEqual([]);
    expect(ids.size).toBeGreaterThanOrEqual(190);
  });

  it('keeps big countries near their real position', async () => {
    const { TNG_WORLD_TILE_MAP_FULL: m } = await import('./tile-maps-world');
    const at = (id: string) => m.find((t) => t.id === id)!;
    expect(at('US').col).toBeLessThan(at('GB').col);
    expect(at('GB').col).toBeLessThan(at('JP').col);
    expect(at('CA').row).toBeLessThan(at('BR').row);
    expect(at('BR').row).toBeLessThan(at('AU').row + 1);
  });
});
