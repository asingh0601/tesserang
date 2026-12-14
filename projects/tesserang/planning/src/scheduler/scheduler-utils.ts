/** A calendar view of the scheduler. */
export type TngSchedulerView = 'month' | 'week' | 'day' | 'agenda';

/** An event shown by the scheduler. All dates are local time. */
export interface TngSchedulerEvent {
  /** Unique id of the event. */
  id: string | number;
  /** Text shown on the event. */
  title: string;
  /** Start of the event (local time). */
  start: Date;
  /** End of the event (local time). For an all-day event a midnight end is exclusive, like iCalendar. */
  end: Date;
  /** Shows the event in the all-day band and counts whole days. */
  allDay?: boolean;
  /** Any CSS colour for the event. */
  color?: string;
  /** Free resource key; with the `resourceColors` input it picks the colour; the `resources` input filters by it. */
  resource?: string;
  /** Extra CSS class or classes on the event chip, for state styling such as `is-overdue` or `needs-ack`. */
  className?: string;
  /** Draws the event faded (done, cancelled, missed). */
  muted?: boolean;
  /** Name of a `tng-icon` drawn before the title in the default chip content. */
  icon?: string;
  /** Overrides the scheduler's `editable` for this event: `false` pins it, `true` lets it move. */
  editable?: boolean;
  /** Anything your app needs to keep with the event; never rendered or changed. */
  data?: unknown;
}

/** What `eventPick` emits: the event and where its chip is on screen. */
export interface TngSchedulerEventPick {
  /** The event the user picked. */
  event: TngSchedulerEvent;
  /** The chip's rectangle in viewport coordinates (`getBoundingClientRect`), to anchor a popover. */
  anchor: DOMRect;
}

/** A range of time the user picked by clicking or dragging over empty cells. */
export interface TngSchedulerSlot {
  /** Start of the range. */
  start: Date;
  /** End of the range (exclusive). */
  end: Date;
  /** True when whole days were picked (month view or the all-day band). */
  allDay: boolean;
}

/** The new times of an event after a drag or keyboard edit. The input event object is not changed. */
export interface TngSchedulerEventChange {
  /** The original event, unchanged. */
  event: TngSchedulerEvent;
  /** New start. */
  start: Date;
  /** New end. */
  end: Date;
}

export const DAY_MS = 86_400_000;

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Adds calendar days and keeps the local time of day (safe across daylight saving changes). */
export function addDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());
}

/** Adds calendar months; the day of month is clamped to the length of the target month. */
export function addMonths(d: Date, n: number): Date {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1, d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds());
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(d.getDate(), last));
  return target;
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

/** First day of the week containing `d` (`firstDay` 0 = Sunday ... 6 = Saturday). */
export function startOfWeek(d: Date, firstDay: number): Date {
  const diff = (d.getDay() - firstDay + 7) % 7;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - diff);
}

/** Whole calendar days from `a` to `b` (negative when b is earlier). Ignores the time of day. */
export function dayDiff(a: Date, b: Date): number {
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / DAY_MS);
}

export function sameDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Minutes since local midnight. */
export function minutesOfDay(d: Date): number {
  return d.getHours() * 60 + d.getMinutes();
}

/** Local date at the given minute of the day of `day`. */
export function dayAt(day: Date, minutes: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, minutes);
}

export interface TngViewRange {
  /** First visible day (midnight). */
  start: Date;
  /** Number of visible days. */
  days: number;
}

/** The days a view shows for a focus date. Month shows whole weeks, agenda shows `agendaDays` days from the focus date. */
export function viewRange(view: TngSchedulerView, date: Date, firstDay: number, agendaDays = 30): TngViewRange {
  switch (view) {
    case 'month': {
      const first = startOfMonth(date);
      const start = startOfWeek(first, firstDay);
      const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
      const weeks = Math.ceil((dayDiff(start, last) + 1) / 7);
      return { start, days: weeks * 7 };
    }
    case 'week':
      return { start: startOfWeek(date, firstDay), days: 7 };
    case 'day':
      return { start: startOfDay(date), days: 1 };
    default:
      return { start: startOfDay(date), days: Math.max(1, agendaDays) };
  }
}

/** The focus date one period earlier (`dir` -1) or later (+1) for a view. */
export function shiftDate(view: TngSchedulerView, date: Date, dir: number, agendaDays = 30): Date {
  switch (view) {
    case 'month':
      return addMonths(date, dir);
    case 'week':
      return addDays(date, 7 * dir);
    case 'day':
      return addDays(date, dir);
    default:
      return addDays(date, agendaDays * dir);
  }
}

/** An event reduced to numbers for layout. `s` and `e` are milliseconds. */
export interface TngSpanItem {
  s: number;
  e: number;
}

/** Last instant an event occupies: end minus 1 ms, or the start for an empty event (a midnight end is exclusive). */
export function lastMs(s: number, e: number): number {
  return e > s ? e - 1 : s;
}

export interface TngWeekSegment<T extends TngSpanItem> {
  item: T;
  /** First column (0-based) inside the row. */
  col: number;
  /** Number of columns covered. */
  span: number;
  /** Row lane, 0 at the top. */
  lane: number;
  /** True when the event started before the first column of the row. */
  before: boolean;
  /** True when the event goes on after the last column of the row. */
  after: boolean;
}

export interface TngWeekLayout<T extends TngSpanItem> {
  /** Segments that fit in `maxLanes` lanes. */
  segs: TngWeekSegment<T>[];
  /** Per day: number of events that do not fit. */
  hidden: number[];
  /** Per day: number of events on that day. */
  counts: number[];
  /** Number of lanes used by the visible segments. */
  lanes: number;
}

/**
 * Lays multi-day events out in horizontal lanes for a row of `days` columns that starts at `rowStart`.
 * Events are first-fit packed; the ones past `maxLanes` are counted per day in `hidden`.
 */
export function layoutWeek<T extends TngSpanItem>(items: T[], rowStart: Date, days: number, maxLanes = Infinity): TngWeekLayout<T> {
  const all: TngWeekSegment<T>[] = [];
  const counts = new Array<number>(days).fill(0);
  for (const item of items) {
    const sIdx = dayDiff(rowStart, new Date(item.s));
    const eIdx = dayDiff(rowStart, new Date(lastMs(item.s, item.e)));
    if (eIdx < 0 || sIdx >= days) continue;
    const col = Math.max(sIdx, 0);
    const end = Math.min(eIdx, days - 1);
    all.push({ item, col, span: end - col + 1, lane: 0, before: sIdx < 0, after: eIdx >= days });
    for (let c = col; c <= end; c++) counts[c]++;
  }
  all.sort((a, b) => a.col - b.col || b.span - a.span || a.item.s - b.item.s);
  const laneFree: number[] = [];
  const hidden = new Array<number>(days).fill(0);
  const segs: TngWeekSegment<T>[] = [];
  let lanes = 0;
  for (const seg of all) {
    let lane = 0;
    while (lane < laneFree.length && laneFree[lane] > seg.col) lane++;
    laneFree[lane] = seg.col + seg.span;
    seg.lane = lane;
    if (lane < maxLanes) {
      segs.push(seg);
      lanes = Math.max(lanes, lane + 1);
    } else {
      for (let c = seg.col; c < seg.col + seg.span; c++) hidden[c]++;
    }
  }
  return { segs, hidden, counts, lanes };
}

export interface TngColumnSlot {
  /** Column index inside its overlap group. */
  col: number;
  /** Number of columns of the overlap group. */
  cols: number;
}

/**
 * Splits events that overlap in time into side-by-side columns (like a day column of a time grid).
 * Events that touch only at an edge do not overlap. Returns one entry per input, in input order.
 */
export function layoutOverlaps(items: TngSpanItem[]): TngColumnSlot[] {
  const order = items.map((_, i) => i).sort((a, b) => items[a].s - items[b].s || items[b].e - items[a].e);
  const out = new Array<TngColumnSlot>(items.length);
  let group: number[] = [];
  let colEnds: number[] = [];
  let groupEnd = -Infinity;
  const close = () => {
    for (const i of group) out[i].cols = colEnds.length;
    group = [];
    colEnds = [];
  };
  for (const i of order) {
    const it = items[i];
    if (group.length && it.s >= groupEnd) {
      close();
      groupEnd = -Infinity;
    }
    let c = 0;
    while (c < colEnds.length && colEnds[c] > it.s) c++;
    colEnds[c] = it.e;
    out[i] = { col: c, cols: 1 };
    group.push(i);
    groupEnd = Math.max(groupEnd, it.e);
  }
  close();
  return out;
}
