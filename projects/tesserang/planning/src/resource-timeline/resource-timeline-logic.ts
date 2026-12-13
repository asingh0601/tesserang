/**
 * Pure helpers of the resource timeline: time scale, rows, overlap and conflict checks, lane layout, drag candidates and the
 * two level time header. The time axis is linear in real time, so a day with a clock change is 23 or 25 hours wide.
 */

/** A date as the timeline accepts it: Date, ISO string or epoch milliseconds. */
export type TngRtTime = string | number | Date;

/** A row of the timeline: a room, a person, a machine. */
export interface TngRtResource {
  /** Unique id; bookings refer to it with `resourceId`. */
  id: string | number;
  /** Name shown in the sticky resource column. */
  name: string;
  /** Group heading the resource is listed under; resources without one are listed first, without a heading. */
  group?: string;
  /** Disabled resources show their bookings but accept no drops or new bookings. */
  disabled?: boolean;
  /** Free data for your own templates. */
  data?: unknown;
}

/** A booking: a bar on one resource between two instants. */
export interface TngRtBooking {
  /** Unique id. */
  id: string | number;
  /** The resource the booking sits on. */
  resourceId: string | number;
  /** Start instant. */
  start: TngRtTime;
  /** End instant (not part of the booking). */
  end: TngRtTime;
  /** Text of the bar. */
  title?: string;
  /** Bar colour as any CSS colour. */
  color?: string;
  /** A locked booking cannot be moved, resized or deleted. */
  locked?: boolean;
  /** Free data for your own templates. */
  data?: unknown;
}

/** Zoom level of the time axis. */
export type TngRtZoom = 'hour' | 'day' | 'week';

/** Why a drop or a new booking is not allowed. */
export type TngRtInvalidReason = 'overlap' | 'range' | 'locked' | 'resource-disabled' | 'unknown-resource' | 'zero-length';

/** A booking position in the form the helpers work with. */
export interface TngRtSpan {
  /** Resource key (`String(resourceId)`). */
  resource: string;
  /** Start in epoch milliseconds. */
  start: number;
  /** End in epoch milliseconds. */
  end: number;
}

/** Result of a drop check. */
export interface TngRtValidation {
  /** True when the drop is allowed. */
  ok: boolean;
  /** Why it is not allowed. */
  reason?: TngRtInvalidReason;
  /** Keys (`String(id)`) of the bookings in the way. */
  conflicts: string[];
}

/** One row of the left column: a group heading or a resource. */
export interface TngRtRow {
  /** `group` for a heading, `resource` for a resource. */
  kind: 'group' | 'resource';
  /** Unique key of the row. */
  key: string;
  /** Group name (for headings and for resources in a group). */
  group?: string;
  /** The resource (resource rows only). */
  resource?: TngRtResource;
  /** Number of resources in the group (headings only). */
  count?: number;
  /** True when the group is collapsed (headings only). */
  collapsed?: boolean;
}

/** One cell of the time header. */
export interface TngRtHeaderCell {
  /** Start in epoch milliseconds (clipped to the range). */
  start: number;
  /** End in epoch milliseconds (clipped to the range). */
  end: number;
  /** Text of the cell. */
  label: string;
}

/** Default scale of a zoom level: the width of one unit and the length of that unit. */
export const TNG_RT_ZOOM: Record<TngRtZoom, { unitMs: number; unitPx: number; snapMs: number }> = {
  hour: { unitMs: 3_600_000, unitPx: 64, snapMs: 900_000 },
  day: { unitMs: 86_400_000, unitPx: 72, snapMs: 3_600_000 },
  week: { unitMs: 604_800_000, unitPx: 126, snapMs: 86_400_000 },
};

/** Converts a Date, ISO string or number to epoch milliseconds; NaN when invalid. */
export function tngRtMs(v: TngRtTime | null | undefined): number {
  if (v == null) return NaN;
  return v instanceof Date ? v.getTime() : typeof v === 'number' ? v : new Date(v).getTime();
}

/** Gives `ms` the same type the original value had (Date, ISO string or number). */
export function tngRtLike(original: TngRtTime, ms: number): TngRtTime {
  return original instanceof Date ? new Date(ms) : typeof original === 'number' ? ms : new Date(ms).toISOString();
}

/**
 * True when two half open spans [start, end) share time. Touching spans do not overlap. A zero length span counts as a point:
 * it overlaps a span that strictly contains it.
 */
export function tngRtOverlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/** Rounds `ms` to the nearest multiple of `stepMs` counted from `origin`. */
export function tngRtSnap(ms: number, origin: number, stepMs: number): number {
  return stepMs > 0 ? origin + Math.round((ms - origin) / stepMs) * stepMs : ms;
}

/** Rounds `ms` down to a multiple of `stepMs` counted from `origin`. */
export function tngRtFloor(ms: number, origin: number, stepMs: number): number {
  return stepMs > 0 ? origin + Math.floor((ms - origin) / stepMs) * stepMs : ms;
}

/** Horizontal pixel of an instant on a scale that starts at `origin` with `msPerPx` milliseconds per pixel. */
export function tngRtX(ms: number, origin: number, msPerPx: number): number {
  return (ms - origin) / msPerPx;
}

/** Instant at a horizontal pixel; the inverse of `tngRtX`. */
export function tngRtMsAt(x: number, origin: number, msPerPx: number): number {
  return origin + x * msPerPx;
}

/**
 * Checks a candidate position. `siblings` are the other bookings (any resource is fine, only the candidate's resource is
 * compared); `ignore` is the key of the booking being moved.
 */
export function tngRtValidate(
  cand: TngRtSpan,
  ctx: {
    rangeStart: number;
    rangeEnd: number;
    resourceKnown: boolean;
    resourceDisabled?: boolean;
    siblings: readonly { key: string; resource: string; start: number; end: number }[];
    ignore?: string;
    allowOverlap?: boolean;
  },
): TngRtValidation {
  if (!ctx.resourceKnown) return { ok: false, reason: 'unknown-resource', conflicts: [] };
  if (ctx.resourceDisabled) return { ok: false, reason: 'resource-disabled', conflicts: [] };
  if (!(cand.end > cand.start)) return { ok: false, reason: 'zero-length', conflicts: [] };
  if (cand.start < ctx.rangeStart || cand.end > ctx.rangeEnd) return { ok: false, reason: 'range', conflicts: [] };
  if (!ctx.allowOverlap) {
    const conflicts = ctx.siblings.filter((s) => s.key !== ctx.ignore && s.resource === cand.resource && tngRtOverlaps(cand.start, cand.end, s.start, s.end)).map((s) => s.key);
    if (conflicts.length) return { ok: false, reason: 'overlap', conflicts };
  }
  return { ok: true, conflicts: [] };
}

/** The booking moved by `deltaMs` to a resource (the delta is snapped to `stepMs`). */
export function tngRtMoveCandidate(origin: TngRtSpan, deltaMs: number, stepMs: number, resource: string = origin.resource): TngRtSpan {
  const d = stepMs > 0 ? Math.round(deltaMs / stepMs) * stepMs : deltaMs;
  return { resource, start: origin.start + d, end: origin.end + d };
}

/** The booking with one edge moved by `deltaMs` (snapped); the booking never gets shorter than `minMs`. */
export function tngRtResizeCandidate(origin: TngRtSpan, edge: 'start' | 'end', deltaMs: number, stepMs: number, minMs: number): TngRtSpan {
  const d = stepMs > 0 ? Math.round(deltaMs / stepMs) * stepMs : deltaMs;
  const min = Math.max(1, minMs);
  return edge === 'start' ? { ...origin, start: Math.min(origin.start + d, origin.end - min) } : { ...origin, end: Math.max(origin.end + d, origin.start + min) };
}

/** The span covered by dragging on empty space from `fromMs` to `toMs`; it covers whole snap units, at least one. */
export function tngRtCreateCandidate(resource: string, fromMs: number, toMs: number, origin: number, stepMs: number): TngRtSpan {
  const a = tngRtFloor(fromMs, origin, stepMs);
  const b = tngRtFloor(toMs, origin, stepMs);
  return { resource, start: Math.min(a, b), end: Math.max(a, b) + stepMs };
}

/**
 * Stacks overlapping spans into lanes so they do not cover each other. Returns the lane of every item (by key) and the number
 * of lanes needed.
 */
export function tngRtLanes(items: readonly { key: string; start: number; end: number }[]): { lane: Map<string, number>; count: number } {
  const sorted = [...items].sort((a, b) => a.start - b.start || a.end - b.end);
  const laneEnds: number[] = [];
  const lane = new Map<string, number>();
  for (const it of sorted) {
    let i = laneEnds.findIndex((end) => end <= it.start);
    if (i < 0) {
      i = laneEnds.length;
      laneEnds.push(it.end);
    } else laneEnds[i] = it.end;
    // A zero length item still occupies its lane up to its own start.
    laneEnds[i] = Math.max(laneEnds[i], it.end);
    lane.set(it.key, i);
  }
  return { lane, count: Math.max(1, laneEnds.length) };
}

/**
 * Builds the rows of the left column. Resources without a group come first without a heading, then each group (in order of
 * first appearance) with a heading; a collapsed group lists only its heading.
 */
export function tngRtBuildRows(resources: readonly TngRtResource[], collapsed: ReadonlySet<string> = new Set()): TngRtRow[] {
  const groups = new Map<string, TngRtResource[]>();
  for (const r of resources ?? []) {
    const g = r.group ?? '';
    const list = groups.get(g);
    if (list) list.push(r);
    else groups.set(g, [r]);
  }
  const plain = groups.get('');
  const rows: TngRtRow[] = [];
  const push = (r: TngRtResource) => rows.push({ kind: 'resource', key: 'r:' + String(r.id), group: r.group, resource: r });
  plain?.forEach(push);
  for (const [name, list] of groups) {
    if (name === '') continue;
    const isCollapsed = collapsed.has(name);
    rows.push({ kind: 'group', key: 'g:' + name, group: name, count: list.length, collapsed: isCollapsed });
    if (!isCollapsed) list.forEach(push);
  }
  return rows;
}

/** Top offsets of the rows plus the total height as the last entry (length is rows + 1). */
export function tngRtRowOffsets(rows: readonly TngRtRow[], rowHeight: number, groupHeight: number): number[] {
  const out = new Array<number>(rows.length + 1);
  let y = 0;
  for (let i = 0; i < rows.length; i++) {
    out[i] = y;
    y += rows[i].kind === 'group' ? groupHeight : rowHeight;
  }
  out[rows.length] = y;
  return out;
}

/** Index of the row that contains the vertical offset `y` (clamped to the first or last row; -1 when there are no rows). */
export function tngRtFindRow(offsets: readonly number[], y: number): number {
  const n = offsets.length - 1;
  if (n <= 0) return -1;
  if (y <= 0) return 0;
  if (y >= offsets[n]) return n - 1;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (offsets[mid] <= y) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** The rows `[from, to)` that intersect the window `top` to `top + height`, widened by `overscan` rows on both sides. */
export function tngRtVisibleRows(offsets: readonly number[], top: number, height: number, overscan = 2): [number, number] {
  const n = offsets.length - 1;
  if (n <= 0) return [0, 0];
  const a = tngRtFindRow(offsets, top);
  const b = tngRtFindRow(offsets, top + height);
  return [Math.max(0, a - overscan), Math.min(n, b + 1 + overscan)];
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();

function fmt(locale: string, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = locale + JSON.stringify(opts);
  let f = fmtCache.get(key);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat(locale, opts);
    } catch {
      f = new Intl.DateTimeFormat('en', opts);
    }
    fmtCache.set(key, f);
  }
  return f;
}

function localDay(ms: number, addDays = 0): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + addDays).getTime();
}

/**
 * The two header rows for a zoom level, clipped to the range and, when `from` and `to` are given, to the visible window.
 * hour: days over hours. day: months over days. week: months over weeks (starting on `weekStart`).
 */
export function tngRtHeaderCells(
  zoom: TngRtZoom,
  rangeStart: number,
  rangeEnd: number,
  locale: string,
  weekStart = 1,
  hour12: boolean | null = null,
  from = rangeStart,
  to = rangeEnd,
): { top: TngRtHeaderCell[]; bottom: TngRtHeaderCell[] } {
  const lo = Math.max(rangeStart, from);
  const hi = Math.min(rangeEnd, to);
  const top: TngRtHeaderCell[] = [];
  const bottom: TngRtHeaderCell[] = [];
  if (!(hi > lo)) return { top, bottom };
  const clip = (s: number, e: number, label: string): TngRtHeaderCell => ({ start: Math.max(s, rangeStart), end: Math.min(e, rangeEnd), label });
  const monthStart = (ms: number) => {
    const d = new Date(ms);
    return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  };
  const nextMonth = (ms: number) => {
    const d = new Date(ms);
    return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
  };
  if (zoom === 'hour') {
    const dayF = fmt(locale, { weekday: 'short', month: 'short', day: 'numeric' });
    for (let s = localDay(lo); s < hi; s = localDay(s, 1)) top.push(clip(s, localDay(s, 1), dayF.format(new Date(s))));
    const hourOpts: Intl.DateTimeFormatOptions = hour12 === null ? { hour: 'numeric' } : { hour: hour12 ? 'numeric' : '2-digit', hour12 };
    const hf = fmt(locale, hourOpts);
    // Start at the local hour that contains `lo`, then step real hours so a repeated hour (clocks going back) is not skipped.
    const first = new Date(lo);
    let s = new Date(first.getFullYear(), first.getMonth(), first.getDate(), first.getHours()).getTime();
    for (; s < hi; s += 3_600_000) bottom.push(clip(s, s + 3_600_000, hf.format(new Date(s))));
  } else {
    const monthF = fmt(locale, { month: 'long', year: 'numeric' });
    for (let s = monthStart(lo); s < hi; s = nextMonth(s)) top.push(clip(s, nextMonth(s), monthF.format(new Date(s))));
    if (zoom === 'day') {
      const wf = fmt(locale, { weekday: 'narrow' });
      for (let s = localDay(lo); s < hi; s = localDay(s, 1)) bottom.push(clip(s, localDay(s, 1), `${wf.format(new Date(s))} ${new Date(s).getDate()}`));
    } else {
      const ws = ((weekStart % 7) + 7) % 7;
      let s = localDay(lo, -((new Date(lo).getDay() - ws + 7) % 7));
      for (; s < hi; s = localDay(s, 7)) bottom.push(clip(s, localDay(s, 7), String(new Date(s).getDate())));
    }
  }
  return { top, bottom };
}
