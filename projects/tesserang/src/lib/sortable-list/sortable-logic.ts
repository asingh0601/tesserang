/** What {@link TngSortableList} emits after the user dropped an item at a new position. */
export interface TngSortableReorder<T = any> {
  /** The item that moved. */
  item: T;
  /** Index it had. */
  from: number;
  /** Index it has now. */
  to: number;
  /** The whole list in its new order. */
  items: T[];
}

/** What a custom item template receives. */
export interface TngSortableItemContext<T = any> {
  /** The item. */
  $implicit: T;
  /** Position of the item in the list as it is shown now (the preview of a move in progress included). */
  index: number;
  /** Number of items. */
  count: number;
  /** True while the item is the one being moved. */
  dragging: boolean;
  /** True for the first item. */
  first: boolean;
  /** True for the last item. */
  last: boolean;
}

/** The texts spoken while an item is moved. Each gets the item label, its 1-based position and the number of items. */
export interface TngSortableMessages {
  /** Spoken when an item is picked up. */
  pickedUp: (label: string, position: number, total: number) => string;
  /** Spoken after each step of a keyboard move. */
  moved: (label: string, position: number, total: number) => string;
  /** Spoken when the item is dropped. */
  dropped: (label: string, position: number, total: number) => string;
  /** Spoken when the move is cancelled. */
  cancelled: (label: string, position: number, total: number) => string;
}

/** The English default texts of {@link TngSortableMessages}. */
export const TNG_SORTABLE_MESSAGES: TngSortableMessages = {
  pickedUp: (l, p, n) => `Picked up ${l}, position ${p} of ${n}. Use the arrow keys to move it, Space to drop, Escape to cancel.`,
  moved: (l, p, n) => `${l}, position ${p} of ${n}`,
  dropped: (l, p, n) => `Dropped ${l}, position ${p} of ${n}`,
  cancelled: (l, p, n) => `Move cancelled. ${l} is back at position ${p} of ${n}`,
};

/**
 * Returns a new array with the item at `from` moved to index `to` (the index it has in the result). Both indexes are clamped to the list; an
 * out-of-range `from` or an unchanged position returns a plain copy. The input is never changed.
 *
 * @example
 * ```ts
 * tngMoveItem(['a', 'b', 'c', 'd'], 0, 2); // ['b', 'c', 'a', 'd']
 * ```
 */
export function tngMoveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const out = items.slice();
  if (!Number.isInteger(from) || from < 0 || from >= out.length) return out;
  const target = Math.max(0, Math.min(Number.isFinite(to) ? Math.trunc(to) : from, out.length - 1));
  if (target === from) return out;
  const [item] = out.splice(from, 1);
  out.splice(target, 0, item);
  return out;
}

/**
 * The index a dragged item gets among the other items, found by a binary search over their centres so a 5,000 item list stays cheap
 * (only about 13 centres are measured). `centerAt(i)` returns the centre of the i-th other item along the drag axis; the centres must
 * grow with `i` (or shrink with it when `descending`, for a right-to-left row). The result is how many items lie before `position`.
 */
export function tngSortableIndex(count: number, centerAt: (index: number) => number, position: number, descending = false): number {
  let lo = 0;
  let hi = Math.max(0, count);
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const c = centerAt(mid);
    const before = descending ? c > position : c < position;
    if (before) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Pixels to scroll per frame when the pointer is `distance` from an edge (negative: past it); 0 when it is farther than `edge`. */
export function tngAutoScrollStep(distance: number, edge = 56, max = 18): number {
  if (distance >= edge) return 0;
  const k = Math.min(1, (edge - Math.max(0, distance)) / edge);
  return Math.max(2, Math.ceil(max * k));
}

/** Unique keys for a list: `keyOf` for each item, with `#2`, `#3` added to repeated keys so a list with duplicates still tracks cleanly. */
export function tngSortableKeys<T>(items: readonly T[], keyOf: (item: T, index: number) => string | number): string[] {
  const seen = new Map<string, number>();
  return items.map((item, i) => {
    const k = String(keyOf(item, i));
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    return n === 1 ? k : `${k}#${n}`;
  });
}

/** The default label of an item: its `title`, `name` or `label` property, or the item itself as text. */
export function tngSortableLabel(item: any): string {
  if (item == null) return '';
  if (typeof item === 'object') return String(item.title ?? item.name ?? item.label ?? item.id ?? '');
  return String(item);
}
