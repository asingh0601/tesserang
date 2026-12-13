import {
  TngDashboardItem,
  tngGridCollides,
  tngGridCompact,
  tngGridEqual,
  tngGridMove,
  tngGridPlace,
  tngGridRestore,
  tngGridResize,
  tngGridRows,
  tngGridSanitize,
  tngGridSerialize,
} from './dashboard-grid-engine';

const w = (id: string, x: number, y: number, ww: number, h: number, extra: Partial<TngDashboardItem> = {}): TngDashboardItem => ({ id, x, y, w: ww, h, ...extra });
const noOverlap = (l: TngDashboardItem[]) => l.every((a, i) => l.every((b, j) => i === j || !tngGridCollides(a, b)));
const inside = (l: TngDashboardItem[], cols: number) => l.every((a) => a.x >= 0 && a.y >= 0 && a.w >= 1 && a.h >= 1 && a.x + a.w <= cols);
const at = (l: TngDashboardItem[], id: string) => l.find((i) => i.id === id)!;

/** Small deterministic generator so fuzz runs are repeatable. */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function randomLayout(n: number, cols: number, seed: number): TngDashboardItem[] {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) =>
    w('w' + i, Math.floor(r() * cols), Math.floor(r() * 30), 1 + Math.floor(r() * 5), 1 + Math.floor(r() * 4), r() < 0.05 ? { locked: true } : {}),
  );
}

describe('tngGridCollides and helpers', () => {
  it('detects overlap, but not touching edges', () => {
    expect(tngGridCollides(w('a', 0, 0, 2, 2), w('b', 1, 1, 2, 2))).toBe(true);
    expect(tngGridCollides(w('a', 0, 0, 2, 2), w('b', 2, 0, 2, 2))).toBe(false);
    expect(tngGridCollides(w('a', 0, 0, 2, 2), w('b', 0, 2, 2, 2))).toBe(false);
  });
  it('counts rows and compares layouts', () => {
    expect(tngGridRows([])).toBe(0);
    expect(tngGridRows([w('a', 0, 3, 1, 2), w('b', 0, 0, 1, 1)])).toBe(5);
    expect(tngGridEqual([w('a', 0, 0, 1, 1)], [w('a', 0, 0, 1, 1)])).toBe(true);
    expect(tngGridEqual([w('a', 0, 0, 1, 1)], [w('a', 1, 0, 1, 1)])).toBe(false);
    expect(tngGridEqual([w('a', 0, 0, 1, 1)], [])).toBe(false);
  });
});

describe('tngGridSanitize', () => {
  it('repairs numbers, zero sizes and positions out of range', () => {
    const [a] = tngGridSanitize([{ id: 'a', x: -4, y: 2.7, w: 0, h: 'x' }], 12);
    expect(a).toEqual({ id: 'a', x: 0, y: 2, w: 1, h: 1 });
  });
  it('clamps width to the grid and keeps the widget inside', () => {
    const [a] = tngGridSanitize([{ id: 'a', x: 11, y: 0, w: 99, h: 2 }], 12);
    expect(a.w).toBe(12);
    expect(a.x).toBe(0);
    const [b] = tngGridSanitize([{ id: 'b', x: 99, y: 0, w: 3, h: 2 }], 12);
    expect(b.x).toBe(9);
  });
  it('respects min and max limits, even contradictory ones', () => {
    const [a] = tngGridSanitize([{ id: 'a', x: 0, y: 0, w: 1, h: 1, minW: 3, minH: 2 }], 12);
    expect([a.w, a.h]).toEqual([3, 2]);
    const [b] = tngGridSanitize([{ id: 'b', x: 0, y: 0, w: 9, h: 9, maxW: 4, maxH: 5 }], 12);
    expect([b.w, b.h]).toEqual([4, 5]);
    const [c] = tngGridSanitize([{ id: 'c', x: 0, y: 0, w: 5, h: 5, minW: 6, maxW: 2 }], 12);
    expect(c.w).toBe(6);
  });
  it('drops junk entries and duplicate ids and survives non-arrays', () => {
    const out = tngGridSanitize([null, 4, 'x', {}, { id: '' }, { id: NaN }, { id: 'a', x: 0, y: 0, w: 1, h: 1 }, { id: 'a', x: 5, y: 5, w: 2, h: 2 }, { id: 7, x: 1, y: 1, w: 1, h: 1 }], 12);
    expect(out.map((i) => i.id)).toEqual(['a', 7]);
    expect(out[0].x).toBe(0);
    for (const bad of [undefined, null, 5, 'text', {}, true]) expect(tngGridSanitize(bad, 12)).toEqual([]);
  });
  it('caps absurd values so the engine stays fast', () => {
    const [a] = tngGridSanitize([{ id: 'a', x: 0, y: 1e12, w: 1, h: 1e12 }], 12);
    expect(a.y).toBeLessThanOrEqual(10000);
    expect(a.h).toBeLessThanOrEqual(1000);
    const [b] = tngGridSanitize([{ id: 'b', x: Infinity, y: -Infinity, w: NaN, h: undefined }], 12);
    expect(b).toEqual({ id: 'b', x: 0, y: 0, w: 1, h: 1 });
  });
  it('treats an invalid column count as the default and never mutates its input', () => {
    const input = [{ id: 'a', x: 40, y: 0, w: 99, h: 1 }];
    const copy = JSON.stringify(input);
    expect(tngGridSanitize(input, NaN)[0].w).toBe(12);
    expect(tngGridSanitize(input, 0)[0].w).toBe(1);
    expect(JSON.stringify(input)).toBe(copy);
  });
});

describe('tngGridCompact', () => {
  it('floats widgets up when compacting and keeps them when not', () => {
    expect(at(tngGridCompact([w('a', 0, 5, 4, 2)], 12), 'a').y).toBe(0);
    expect(at(tngGridCompact([w('a', 0, 5, 4, 2)], 12, false), 'a').y).toBe(5);
  });
  it('resolves overlaps by pushing the lower or later widget down', () => {
    const out = tngGridCompact([w('a', 0, 0, 4, 2), w('b', 2, 0, 4, 2)], 12, false);
    expect(at(out, 'a').y).toBe(0);
    expect(at(out, 'b').y).toBe(2);
    expect(noOverlap(out)).toBe(true);
  });
  it('keeps the order and ids of the input', () => {
    const out = tngGridCompact([w('z', 0, 9, 2, 2), w('a', 0, 0, 2, 2)], 12);
    expect(out.map((i) => i.id)).toEqual(['z', 'a']);
  });
  it('treats locked widgets as fixed obstacles that others flow around', () => {
    const out = tngGridCompact([w('lock', 0, 4, 12, 1, { locked: true }), w('a', 0, 0, 3, 3), w('b', 0, 9, 3, 3)], 12);
    expect(at(out, 'lock').y).toBe(4);
    expect(at(out, 'a').y).toBe(0);
    expect(at(out, 'b').y).toBe(5);
    expect(noOverlap(out)).toBe(true);
  });
  it('handles an empty layout and a single widget', () => {
    expect(tngGridCompact([], 12)).toEqual([]);
    expect(tngGridCompact([w('a', 3, 3, 2, 2)], 12)).toEqual([w('a', 3, 0, 2, 2)]);
  });
  it('works on a one-column grid', () => {
    const out = tngGridCompact([w('a', 3, 0, 5, 2), w('b', 0, 0, 1, 1)], 1);
    expect(inside(out, 1)).toBe(true);
    expect(noOverlap(out)).toBe(true);
  });
  it('never mutates its input', () => {
    const input = [w('a', 0, 5, 4, 2), w('b', 0, 5, 4, 2)];
    const copy = JSON.stringify(input);
    tngGridCompact(input, 12);
    expect(JSON.stringify(input)).toBe(copy);
  });
  it('is idempotent and deterministic on random layouts', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const l = randomLayout(40, 12, seed);
      for (const compact of [true, false]) {
        const once = tngGridCompact(l, 12, compact);
        expect(noOverlap(once)).toBe(true);
        expect(inside(once, 12)).toBe(true);
        expect(tngGridCompact(once, 12, compact)).toEqual(once);
        expect(tngGridCompact(l, 12, compact)).toEqual(once);
      }
    }
  });
  it('handles 500 widgets quickly and correctly', () => {
    const l = randomLayout(500, 12, 99);
    const t = performance.now();
    const out = tngGridCompact(l, 12);
    const ms = performance.now() - t;
    expect(out.length).toBe(500);
    expect(noOverlap(out)).toBe(true);
    expect(tngGridCompact(out, 12)).toEqual(out);
    expect(ms).toBeLessThan(2000);
  });
  it('handles 500 widgets that all claim the same cell', () => {
    const l = Array.from({ length: 500 }, (_, i) => w('s' + i, 0, 0, 3, 2));
    const out = tngGridCompact(l, 12);
    expect(noOverlap(out)).toBe(true);
    expect(tngGridRows(out)).toBe(1000);
  });
});

describe('tngGridPlace', () => {
  it('puts a new widget in the first free spot', () => {
    const out = tngGridPlace([w('a', 0, 0, 6, 2)], { id: 'b', w: 6, h: 2 }, 12);
    expect(at(out, 'b')).toMatchObject({ x: 6, y: 0 });
    const next = tngGridPlace(out, { id: 'c', w: 8, h: 1 }, 12);
    expect(at(next, 'c')).toMatchObject({ x: 0, y: 2 });
  });
  it('fills a gap before opening a new row', () => {
    const out = tngGridPlace([w('a', 0, 0, 12, 1), w('b', 0, 1, 4, 3)], { id: 'c', w: 4, h: 1 }, 12);
    expect(at(out, 'c')).toMatchObject({ x: 4, y: 1 });
  });
  it('places at an explicit cell and pushes others down', () => {
    const out = tngGridPlace([w('a', 0, 0, 4, 2)], { id: 'b', x: 0, y: 0, w: 4, h: 2 }, 12);
    expect(at(out, 'b').y).toBe(0);
    expect(at(out, 'a').y).toBe(2);
    expect(noOverlap(out)).toBe(true);
  });
  it('falls back to a free spot when the explicit cell is locked', () => {
    const out = tngGridPlace([w('a', 0, 0, 4, 2, { locked: true })], { id: 'b', x: 0, y: 0, w: 4, h: 2 }, 12);
    expect(at(out, 'a')).toMatchObject({ x: 0, y: 0 });
    expect(noOverlap(out)).toBe(true);
  });
  it('ignores a duplicate or invalid id and clamps oversized widgets', () => {
    const base = [w('a', 0, 0, 2, 2)];
    expect(tngGridPlace(base, { id: 'a', w: 3, h: 3 }, 12)).toEqual(base);
    expect(tngGridPlace(base, { id: '' as string, w: 3, h: 3 }, 12)).toEqual(base);
    expect(at(tngGridPlace(base, { id: 'big', w: 50, h: 0 }, 12), 'big')).toMatchObject({ w: 12, h: 1 });
  });
  it('uses a default size and works on an empty layout', () => {
    expect(tngGridPlace([], { id: 'a' }, 12)).toEqual([w('a', 0, 0, 2, 2)]);
  });
});

describe('tngGridMove', () => {
  const base = [w('a', 0, 0, 4, 2), w('b', 4, 0, 4, 2), w('c', 0, 2, 4, 2)];
  it('moves a widget and pushes the one in the way down', () => {
    const out = tngGridMove(base, 'a', 4, 0, 12);
    expect(at(out, 'a')).toMatchObject({ x: 4, y: 0 });
    expect(at(out, 'b').y).toBe(2);
    expect(noOverlap(out)).toBe(true);
  });
  it('clamps to the grid on every side', () => {
    expect(at(tngGridMove(base, 'a', 99, 0, 12), 'a').x).toBe(8);
    expect(at(tngGridMove(base, 'a', -5, 0, 12), 'a').x).toBe(0);
    expect(at(tngGridMove(base, 'c', 0, -9, 12, false), 'c').y).toBe(0);
    expect(at(tngGridMove(base, 'a', 0, 1e9, 12, false), 'a').y).toBe(10000);
  });
  it('keeps a dropped widget where it was put without compaction and floats it with', () => {
    expect(at(tngGridMove([w('a', 0, 0, 2, 2)], 'a', 0, 6, 12, false), 'a').y).toBe(6);
    expect(at(tngGridMove([w('a', 0, 0, 2, 2)], 'a', 0, 6, 12, true), 'a').y).toBe(0);
  });
  it('returns the same array for an unknown id, a locked widget, or a locked target', () => {
    expect(tngGridMove(base, 'nope', 1, 1, 12)).toBe(base);
    const locked = [w('a', 0, 0, 4, 2, { locked: true }), w('b', 4, 0, 4, 2)];
    expect(tngGridMove(locked, 'a', 6, 0, 12)).toBe(locked);
    expect(tngGridMove(locked, 'b', 2, 0, 12)).toBe(locked);
  });
  it('treats bad coordinates as no change of that axis', () => {
    const out = tngGridMove(base, 'b', NaN, undefined as unknown as number, 12);
    expect(at(out, 'b')).toMatchObject({ x: 4, y: 0 });
  });
  it('stays valid across random moves and is deterministic', () => {
    const r = rng(7);
    let layout = tngGridCompact(randomLayout(60, 12, 5), 12);
    for (let i = 0; i < 200; i++) {
      const id = 'w' + Math.floor(r() * 60);
      const next = tngGridMove(layout, id, Math.floor(r() * 14) - 1, Math.floor(r() * 40) - 3, 12);
      expect(noOverlap(next)).toBe(true);
      expect(inside(next, 12)).toBe(true);
      expect(tngGridMove(layout, id, 3, 3, 12)).toEqual(tngGridMove(layout, id, 3, 3, 12));
      layout = next;
    }
  });
});

describe('tngGridResize', () => {
  const base = [w('a', 0, 0, 4, 2, { minW: 2, minH: 1, maxW: 8, maxH: 4 }), w('b', 0, 2, 4, 2)];
  it('resizes and pushes the widget below', () => {
    const out = tngGridResize(base, 'a', { w: 6, h: 3 }, 12);
    expect(at(out, 'a')).toMatchObject({ w: 6, h: 3 });
    expect(at(out, 'b').y).toBe(3);
    expect(noOverlap(out)).toBe(true);
  });
  it('respects min and max and the right edge of the grid', () => {
    expect(at(tngGridResize(base, 'a', { w: 99, h: 99 }, 12), 'a')).toMatchObject({ w: 8, h: 4 });
    expect(at(tngGridResize(base, 'a', { w: 0, h: 0 }, 12), 'a')).toMatchObject({ w: 2, h: 1 });
    const edge = [w('e', 9, 0, 3, 1)];
    expect(at(tngGridResize(edge, 'e', { w: 6, h: 1 }, 12), 'e').x + at(tngGridResize(edge, 'e', { w: 6, h: 1 }, 12), 'e').w).toBeLessThanOrEqual(12);
  });
  it('resizes from the left or top edge by moving x and y', () => {
    const out = tngGridResize([w('a', 4, 4, 4, 2)], 'a', { x: 2, y: 4, w: 6, h: 2 }, 12, false);
    expect(at(out, 'a')).toMatchObject({ x: 2, w: 6 });
  });
  it('returns the same array for unknown, locked, or locked-collision cases', () => {
    expect(tngGridResize(base, 'nope', { w: 2, h: 2 }, 12)).toBe(base);
    const l = [w('a', 0, 0, 4, 2, { locked: true }), w('b', 4, 0, 2, 2)];
    expect(tngGridResize(l, 'a', { w: 6, h: 2 }, 12)).toBe(l);
    expect(tngGridResize(l, 'b', { w: 2, h: 2, x: 2 }, 12)).toBe(l);
  });
  it('survives non-numeric sizes', () => {
    const out = tngGridResize(base, 'b', { w: NaN, h: 'x' as unknown as number }, 12);
    expect(at(out, 'b')).toMatchObject({ w: 4, h: 2 });
  });
});

describe('tngGridSerialize and tngGridRestore', () => {
  it('round-trips a layout', () => {
    const l = tngGridCompact([w('a', 0, 0, 4, 2, { minW: 2 }), w('b', 4, 0, 4, 2, { locked: true, title: 'B' })], 12);
    expect(tngGridRestore(tngGridSerialize(l), 12)).toEqual(l);
  });
  it('returns an empty layout for broken JSON or the wrong shape', () => {
    for (const bad of ['{', '', 'null', '{"a":1}', 42, null, undefined]) expect(tngGridRestore(bad as unknown, 12)).toEqual([]);
  });
  it('repairs a saved layout from a wider grid and removes overlaps', () => {
    const saved = JSON.stringify([{ id: 'a', x: 20, y: 0, w: 30, h: 0 }, { id: 'b', x: 0, y: 0, w: 12, h: 2 }, { id: 'a', x: 0, y: 0, w: 1, h: 1 }, 'junk']);
    const out = tngGridRestore(saved, 12);
    expect(out.map((i) => i.id).sort()).toEqual(['a', 'b']);
    expect(noOverlap(out)).toBe(true);
    expect(inside(out, 12)).toBe(true);
  });
  it('accepts an already parsed array', () => {
    expect(tngGridRestore([{ id: 'x', x: 0, y: 3, w: 2, h: 2 }], 12)).toEqual([w('x', 0, 0, 2, 2)]);
  });
});
