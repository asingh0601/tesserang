/**
 * Pure layout engine of the dashboard grid. Nothing here touches the DOM or Angular, every function returns new
 * objects and never changes its input, and the same input always gives the same output.
 *
 * A layout is a list of widgets on an integer grid of `cols` columns. Rows are unbounded downwards. Overlaps are
 * always resolved by pushing the lower widget down; with `compact` on, widgets also float up into any free space.
 */

/** One widget on the dashboard grid: a rectangle of cells plus optional size limits. */
export interface TngDashboardItem {
  /** Unique id; it also selects the widget template. */
  id: string | number;
  /** Left column, from 0. */
  x: number;
  /** Top row, from 0. */
  y: number;
  /** Width in columns (at least 1). */
  w: number;
  /** Height in rows (at least 1). */
  h: number;
  /** Smallest width in columns. */
  minW?: number;
  /** Smallest height in rows. */
  minH?: number;
  /** Largest width in columns. */
  maxW?: number;
  /** Largest height in rows. */
  maxH?: number;
  /** A locked widget cannot be dragged or resized, and others cannot be moved onto it. */
  locked?: boolean;
  /** Optional name used in labels and announcements. */
  title?: string;
}

/** A new size (and optionally position) for {@link tngGridResize}. */
export interface TngDashboardRect {
  /** New width in columns. */
  w: number;
  /** New height in rows. */
  h: number;
  /** New left column, when resizing from the left edge. */
  x?: number;
  /** New top row, when resizing from the top edge. */
  y?: number;
}

/** Highest row a widget may start on. */
export const TNG_GRID_MAX_Y = 10000;
/** Highest height a widget may have when it sets no `maxH`. */
export const TNG_GRID_MAX_H = 1000;

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

function toInt(v: unknown, fallback: number): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function toCols(cols: unknown): number {
  return clamp(toInt(cols, 12), 1, 1000);
}

function validId(id: unknown): id is string | number {
  return (typeof id === 'string' && id !== '') || (typeof id === 'number' && Number.isFinite(id));
}

/** Normalises one widget: integers, size within its limits and the grid, position inside the grid. */
function fix(raw: TngDashboardItem, cols: number): TngDashboardItem {
  const minW = clamp(toInt(raw.minW, 1), 1, cols);
  const maxW = clamp(toInt(raw.maxW, cols), minW, cols);
  const minH = clamp(toInt(raw.minH, 1), 1, TNG_GRID_MAX_H);
  const maxH = clamp(toInt(raw.maxH, TNG_GRID_MAX_H), minH, TNG_GRID_MAX_H);
  const w = clamp(toInt(raw.w, minW), minW, maxW);
  const h = clamp(toInt(raw.h, minH), minH, maxH);
  const out: TngDashboardItem = {
    id: raw.id,
    x: clamp(toInt(raw.x, 0), 0, cols - w),
    y: clamp(toInt(raw.y, 0), 0, TNG_GRID_MAX_Y),
    w,
    h,
  };
  if (raw.minW !== undefined) out.minW = minW;
  if (raw.maxW !== undefined) out.maxW = maxW;
  if (raw.minH !== undefined) out.minH = minH;
  if (raw.maxH !== undefined) out.maxH = maxH;
  if (raw.locked) out.locked = true;
  if (typeof raw.title === 'string') out.title = raw.title;
  return out;
}

/** Whether two widgets share at least one cell. */
export function tngGridCollides(a: TngDashboardItem, b: TngDashboardItem): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** Number of rows the layout occupies (the lowest bottom edge). */
export function tngGridRows(items: readonly TngDashboardItem[]): number {
  let rows = 0;
  for (const i of items) rows = Math.max(rows, i.y + i.h);
  return rows;
}

/** Whether two layouts are identical in ids, positions and sizes (order matters). */
export function tngGridEqual(a: readonly TngDashboardItem[], b: readonly TngDashboardItem[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    const p = a[i];
    const q = b[i];
    if (p.id !== q.id || p.x !== q.x || p.y !== q.y || p.w !== q.w || p.h !== q.h) return false;
  }
  return true;
}

/** Occupancy map, one byte row per grid row, created when first needed. */
class Occupancy {
  private readonly rows: Uint8Array[] = [];
  constructor(private readonly cols: number) {}

  /** Highest blocked row inside the rectangle, or -1 when it is free. */
  blockedRow(x: number, y: number, w: number, h: number): number {
    for (let r = y + h - 1; r >= y; r--) {
      const row = this.rows[r];
      if (!row) continue;
      for (let c = x; c < x + w; c++) if (row[c]) return r;
    }
    return -1;
  }

  mark(x: number, y: number, w: number, h: number): void {
    for (let r = y; r < y + h; r++) {
      const row = (this.rows[r] ??= new Uint8Array(this.cols));
      row.fill(1, x, x + w);
    }
  }
}

function byPosition(a: { it: TngDashboardItem; n: number }, b: { it: TngDashboardItem; n: number }): number {
  return a.it.y - b.it.y || a.it.x - b.it.x || a.n - b.n;
}

/**
 * Places every widget: the priority widget first at exactly where it is, then locked ones, then the rest in reading
 * order, each pushed down until it fits (and, with `compact`, started from the top row so it floats up).
 */
function resolve(items: readonly TngDashboardItem[], cols: number, compact: boolean, priority?: string | number): TngDashboardItem[] {
  const fixed = items.map((i) => fix(i, cols));
  const entries = fixed.map((it, n) => ({ it, n }));
  const rank = (e: { it: TngDashboardItem }): number => (priority !== undefined && e.it.id === priority ? 0 : e.it.locked ? 1 : 2);
  entries.sort((a, b) => rank(a) - rank(b) || byPosition(a, b));
  const occ = new Occupancy(cols);
  const result = new Array<TngDashboardItem>(fixed.length);
  for (const { it, n } of entries) {
    const floats = compact && rank({ it }) === 2;
    let y = floats ? 0 : it.y;
    for (let blocked = occ.blockedRow(it.x, y, it.w, it.h); blocked >= 0; blocked = occ.blockedRow(it.x, y, it.w, it.h)) y = blocked + 1;
    occ.mark(it.x, y, it.w, it.h);
    result[n] = y === it.y ? it : { ...it, y };
  }
  return result;
}

/**
 * Cleans a layout: drops entries without a usable id and duplicate ids, forces integers, sizes of at least 1 within
 * the limits and positions inside the grid. Overlaps are not resolved (use {@link tngGridCompact} for that).
 *
 * @example
 * ```ts
 * tngGridSanitize([{ id: 'a', x: -4, y: 2.7, w: 0, h: 'x' }], 12); // [{ id: 'a', x: 0, y: 2, w: 1, h: 1 }]
 * ```
 */
export function tngGridSanitize(items: unknown, cols = 12): TngDashboardItem[] {
  if (!Array.isArray(items)) return [];
  const c = toCols(cols);
  const seen = new Set<string | number>();
  const out: TngDashboardItem[] = [];
  for (const raw of items) {
    if (!raw || typeof raw !== 'object' || !validId((raw as TngDashboardItem).id)) continue;
    const id = (raw as TngDashboardItem).id;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push(fix(raw as TngDashboardItem, c));
  }
  return out;
}

/**
 * Removes every overlap by pushing widgets down and, with `compact` (the default), lets widgets float up into free
 * space. The result keeps the order of the input and is stable: compacting a compacted layout changes nothing.
 *
 * @example
 * ```ts
 * tngGridCompact([{ id: 'a', x: 0, y: 5, w: 4, h: 2 }], 12); // a moves to y 0
 * ```
 */
export function tngGridCompact(items: readonly TngDashboardItem[], cols = 12, compact = true): TngDashboardItem[] {
  return resolve(tngGridSanitize(items, cols), toCols(cols), compact);
}

/**
 * Adds a widget. Without `x` and `y` it goes to the first free spot in reading order; with them it goes there and
 * widgets in the way are pushed down. An id that already exists leaves the layout unchanged.
 *
 * @example
 * ```ts
 * const next = tngGridPlace(layout, { id: 'weather', w: 4, h: 3 }, 12);
 * ```
 */
export function tngGridPlace(
  items: readonly TngDashboardItem[],
  item: Partial<TngDashboardItem> & { id: string | number },
  cols = 12,
  compact = true,
): TngDashboardItem[] {
  const c = toCols(cols);
  const base = resolve(tngGridSanitize(items, c), c, compact);
  if (!validId(item?.id) || base.some((i) => i.id === item.id)) return base;
  const explicit = Number.isFinite(item.x) && Number.isFinite(item.y);
  const draft = fix({ ...item, x: item.x ?? 0, y: item.y ?? 0, w: item.w ?? 2, h: item.h ?? 2 } as TngDashboardItem, c);
  if (explicit && !base.some((i) => i.locked && tngGridCollides(i, draft))) {
    const placed = resolve([...base, draft], c, compact, draft.id);
    return compact ? resolve(placed, c, true) : placed;
  }
  const occ = new Occupancy(c);
  for (const i of base) occ.mark(i.x, i.y, i.w, i.h);
  const bottom = tngGridRows(base);
  for (let y = 0; y <= bottom; y++) {
    for (let x = 0; x <= c - draft.w; x++) {
      if (occ.blockedRow(x, y, draft.w, draft.h) < 0) return [...base, { ...draft, x, y }];
    }
  }
  return [...base, { ...draft, x: 0, y: bottom }];
}

/**
 * Moves a widget to a cell, clamped to the grid. Widgets in the way are pushed down. A locked widget, an unknown
 * id, or a target that overlaps a locked widget returns the input array itself, unchanged.
 *
 * @example
 * ```ts
 * const next = tngGridMove(layout, 'sales', 6, 0, 12);
 * ```
 */
export function tngGridMove(items: readonly TngDashboardItem[], id: string | number, x: number, y: number, cols = 12, compact = true): TngDashboardItem[] {
  const c = toCols(cols);
  const list = items as TngDashboardItem[];
  const idx = list.findIndex((i) => i.id === id);
  if (idx < 0 || list[idx].locked) return list;
  const moved = fix({ ...list[idx], x: toInt(x, list[idx].x), y: toInt(y, list[idx].y) }, c);
  if (list.some((i, n) => n !== idx && i.locked && tngGridCollides(i, moved))) return list;
  const next = list.map((i, n) => (n === idx ? moved : i));
  const resolved = resolve(next, c, compact, id);
  return compact ? resolve(resolved, c, true) : resolved;
}

/**
 * Resizes a widget within its own limits and the grid. Pass `x` or `y` as well to resize from the left or top edge.
 * A locked widget, an unknown id, or a result that overlaps a locked widget returns the input array unchanged.
 *
 * @example
 * ```ts
 * const next = tngGridResize(layout, 'sales', { w: 6, h: 4 }, 12);
 * ```
 */
export function tngGridResize(items: readonly TngDashboardItem[], id: string | number, rect: TngDashboardRect, cols = 12, compact = true): TngDashboardItem[] {
  const c = toCols(cols);
  const list = items as TngDashboardItem[];
  const idx = list.findIndex((i) => i.id === id);
  if (idx < 0 || list[idx].locked) return list;
  const cur = list[idx];
  const resized = fix({ ...cur, x: toInt(rect.x, cur.x), y: toInt(rect.y, cur.y), w: toInt(rect.w, cur.w), h: toInt(rect.h, cur.h) }, c);
  if (list.some((i, n) => n !== idx && i.locked && tngGridCollides(i, resized))) return list;
  const next = list.map((i, n) => (n === idx ? resized : i));
  const resolved = resolve(next, c, compact, id);
  return compact ? resolve(resolved, c, true) : resolved;
}

/** Turns a layout into a JSON string for storage. */
export function tngGridSerialize(items: readonly TngDashboardItem[]): string {
  return JSON.stringify(items);
}

/**
 * Reads a saved layout (a JSON string or an already parsed value) and makes it safe: bad JSON gives an empty list,
 * bad entries are dropped or repaired, and overlaps are resolved.
 *
 * @example
 * ```ts
 * const layout = tngGridRestore(localStorage.getItem('dash'), 12);
 * ```
 */
export function tngGridRestore(data: unknown, cols = 12, compact = true): TngDashboardItem[] {
  let value = data;
  if (typeof data === 'string') {
    try {
      value = JSON.parse(data);
    } catch {
      return [];
    }
  }
  return tngGridCompact(tngGridSanitize(value, cols), cols, compact);
}
