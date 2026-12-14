/** A column of the board. */
export interface TngKanbanColumn<T = any> {
  /** Stable id of the column. */
  id: string | number;
  /** Heading of the column. */
  title: string;
  /** Cards in display order. */
  cards: T[];
  /** Work-in-progress limit; the column shows a warning when it holds more cards. */
  limit?: number;
  /** Accent colour (any CSS colour) drawn on top of the column. */
  color?: string;
  /** Locks the column: its cards cannot be picked up and nothing can be dropped in (default `false`). */
  disabled?: boolean;
  /** Shows a button in the header that hides and shows the cards (default `false`). */
  collapsible?: boolean;
  /** Starts the column collapsed; the user's toggling is then kept by the board (default `false`). */
  collapsed?: boolean;
}

/** Emitted when a card changed column or position. */
export interface TngKanbanMove<T = any> {
  /** The card that moved. */
  card: T;
  /** Id of the column it came from. */
  from: string | number;
  /** Id of the column it went to. */
  to: string | number;
  /** New index of the card in the destination column. */
  index: number;
  /** Previous index of the card in the source column. */
  fromIndex: number;
}

/** Template context of the `#card` slot. */
export interface TngKanbanCardContext<T = any> {
  /** The card. */
  $implicit: T;
  /** The column that holds the card. */
  column: TngKanbanColumn<T>;
  /** Position of the card in its column (0 based). */
  index: number;
}

/** Template context of the `#columnHeader` slot. */
export interface TngKanbanHeaderContext<T = any> {
  /** The column. */
  $implicit: TngKanbanColumn<T>;
  /** Number of cards in the column. */
  count: number;
}

/** Texts spoken by the live region; every entry can be replaced to translate them. */
export interface TngKanbanMessages {
  /** Spoken when a card is picked up with the keyboard. */
  pickedUp: (title: string, column: string, position: number, total: number) => string;
  /** Spoken after every keyboard or pointer move. */
  moved: (title: string, column: string, position: number, total: number) => string;
  /** Spoken when a card is dropped. */
  dropped: (title: string, column: string, position: number, total: number) => string;
  /** Spoken when a move is cancelled. */
  cancelled: (title: string, column: string, position: number, total: number) => string;
  /** Spoken when a column goes over its limit. */
  overLimit: (column: string, limit: number) => string;
}

export const DEFAULT_KANBAN_MESSAGES: TngKanbanMessages = {
  pickedUp: (t, c, p, n) => `Picked up ${t}, position ${p} of ${n} in ${c}. Use the arrow keys to move it, Space to drop, Escape to cancel.`,
  moved: (t, c, p, n) => `Moved ${t} to ${c}, position ${p} of ${n}`,
  dropped: (t, c, p, n) => `Dropped ${t} in ${c}, position ${p} of ${n}`,
  cancelled: (t, c, p, n) => `Move cancelled. ${t} is back in ${c}, position ${p} of ${n}`,
  overLimit: (c, l) => `${c} is over its limit of ${l}`,
};

/** Result of {@link relocate}. */
export interface RelocateResult<T> {
  columns: TngKanbanColumn<T>[];
  move: TngKanbanMove<T> | null;
}

/** Finds a card by key; returns its column index and card index, or null. */
export function findCard<T>(columns: TngKanbanColumn<T>[], idOf: (c: T) => unknown, key: string): { col: number; index: number } | null {
  for (let c = 0; c < columns.length; c++) {
    const i = columns[c].cards.findIndex((card) => String(idOf(card)) === key);
    if (i >= 0) return { col: c, index: i };
  }
  return null;
}

/**
 * Moves a card to `toIndex` of column `toKey` (the index it has in the destination once removed from the source).
 * Returns new column objects (the input is not changed) and the move, or a null move when nothing changed.
 */
export function relocate<T>(
  columns: TngKanbanColumn<T>[],
  idOf: (c: T) => unknown,
  key: string,
  toKey: string,
  toIndex: number,
): RelocateResult<T> {
  const at = findCard(columns, idOf, key);
  const toCol = columns.findIndex((c) => String(c.id) === toKey);
  if (!at || toCol < 0) return { columns, move: null };
  const card = columns[at.col].cards[at.index];
  const target = Math.max(0, Math.min(toIndex, columns[toCol].cards.length - (toCol === at.col ? 1 : 0)));
  if (toCol === at.col && target === at.index) return { columns, move: null };
  const next = columns.map((c) => ({ ...c, cards: c.cards.slice() }));
  next[at.col].cards.splice(at.index, 1);
  next[toCol].cards.splice(target, 0, card);
  return {
    columns: next,
    move: { card, from: columns[at.col].id, to: columns[toCol].id, index: target, fromIndex: at.index },
  };
}

/** Index a dragged card gets among cards whose vertical centres are `centers` when the pointer is at `y`. */
export function indexFromCenters(centers: number[], y: number): number {
  let n = 0;
  for (const c of centers) if (y > c) n++;
  return n;
}

/** Index of the rectangle nearest to a point (0 when it lies inside), or -1 for an empty list. */
export function nearestRect(rects: { left: number; right: number; top: number; bottom: number }[], x: number, y: number): number {
  let best = -1;
  let bestD = Infinity;
  rects.forEach((r, i) => {
    const dx = x < r.left ? r.left - x : x > r.right ? x - r.right : 0;
    const dy = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  });
  return best;
}

/** Display title of a card for announcements. */
export function defaultCardLabel(card: any): string {
  if (card == null) return '';
  if (typeof card !== 'object') return String(card);
  return String(card.title ?? card.name ?? card.label ?? card.id ?? '');
}
