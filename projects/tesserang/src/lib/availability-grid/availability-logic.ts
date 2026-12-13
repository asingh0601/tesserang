/**
 * Pure helpers of the availability grid. The grid keeps a boolean per weekday and time step (`cells[day][slot]`, day 0 = Sunday)
 * and converts to and from ranges `{ day, from, to }` with `HH:mm` strings.
 */

/** One block of availability on a weekday. */
export interface TngAvailRange {
  /** Weekday, 0 = Sunday ... 6 = Saturday (independent of the displayed week start). */
  day: number;
  /** Start as `HH:mm`. */
  from: string;
  /** End as `HH:mm`; `24:00` means the end of the day. */
  to: string;
}

/** A rectangle of cells to paint, in the order days are displayed. */
export interface TngAvailRect {
  /** Weekday numbers covered (already ordered and de-duplicated by the caller). */
  days: number[];
  /** First time slot index (inclusive). */
  from: number;
  /** Last time slot index (inclusive). */
  to: number;
}

const DAY_MINUTES = 1440;

/** Returns `step` when it divides a day evenly, otherwise 30. */
export function tngAvailSafeStep(step: number): number {
  return Number.isInteger(step) && step >= 5 && step <= 1440 && DAY_MINUTES % step === 0 ? step : 30;
}

/** Number of slots in a day for a step. */
export function tngAvailSlotCount(step: number): number {
  return DAY_MINUTES / tngAvailSafeStep(step);
}

/** Parses `HH:mm` (and `24:00`) to minutes after midnight; null when invalid. */
export function tngAvailParseTime(text: string | null | undefined): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec((text ?? '').trim());
  if (!m) return null;
  const mins = +m[1] * 60 + +m[2];
  return +m[2] < 60 && mins <= DAY_MINUTES ? mins : null;
}

/** Formats minutes after midnight as `HH:mm` (1440 gives `24:00`). */
export function tngAvailFormatTime(minutes: number): string {
  const m = Math.max(0, Math.min(DAY_MINUTES, Math.round(minutes)));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** An empty cell matrix: 7 days by the slots of one day. */
export function tngAvailEmptyCells(step: number): boolean[][] {
  const n = tngAvailSlotCount(step);
  return Array.from({ length: 7 }, () => new Array<boolean>(n).fill(false));
}

/**
 * Turns ranges into cells. A cell is on when the range covers at least half of it, so a range that does not line up with the
 * step is rounded to the nearest step. Invalid, reversed or empty ranges are ignored.
 */
export function tngAvailRangesToCells(ranges: readonly TngAvailRange[] | null | undefined, step: number): boolean[][] {
  const s = tngAvailSafeStep(step);
  const cells = tngAvailEmptyCells(s);
  for (const r of ranges ?? []) {
    const f = tngAvailParseTime(r?.from);
    const t = tngAvailParseTime(r?.to);
    if (f == null || t == null || t <= f || !Number.isInteger(r.day) || r.day < 0 || r.day > 6) continue;
    for (let i = Math.floor(f / s); i < Math.ceil(t / s) && i < cells[r.day].length; i++) {
      const overlap = Math.min(t, (i + 1) * s) - Math.max(f, i * s);
      if (overlap * 2 >= s) cells[r.day][i] = true;
    }
  }
  return cells;
}

/** Turns cells into ranges, merging neighbouring cells, ordered by weekday and start. */
export function tngAvailCellsToRanges(cells: readonly (readonly boolean[])[], step: number): TngAvailRange[] {
  const s = tngAvailSafeStep(step);
  const out: TngAvailRange[] = [];
  for (let day = 0; day < Math.min(7, cells.length); day++) {
    const row = cells[day];
    let start = -1;
    for (let i = 0; i <= row.length; i++) {
      const on = i < row.length && row[i];
      if (on && start < 0) start = i;
      if (!on && start >= 0) {
        out.push({ day, from: tngAvailFormatTime(start * s), to: tngAvailFormatTime(i * s) });
        start = -1;
      }
    }
  }
  return out;
}

/** Sorts ranges, merges overlapping or touching ones per weekday and drops invalid or empty ones. */
export function tngAvailMergeRanges(ranges: readonly TngAvailRange[] | null | undefined): TngAvailRange[] {
  const byDay: { f: number; t: number }[][] = Array.from({ length: 7 }, () => []);
  for (const r of ranges ?? []) {
    const f = tngAvailParseTime(r?.from);
    const t = tngAvailParseTime(r?.to);
    if (f != null && t != null && t > f && Number.isInteger(r.day) && r.day >= 0 && r.day <= 6) byDay[r.day].push({ f, t });
  }
  const out: TngAvailRange[] = [];
  byDay.forEach((list, day) => {
    list.sort((a, b) => a.f - b.f);
    let cur: { f: number; t: number } | null = null;
    for (const x of list) {
      if (cur && x.f <= cur.t) cur.t = Math.max(cur.t, x.t);
      else {
        if (cur) out.push({ day, from: tngAvailFormatTime(cur.f), to: tngAvailFormatTime(cur.t) });
        cur = { ...x };
      }
    }
    if (cur) out.push({ day, from: tngAvailFormatTime(cur.f), to: tngAvailFormatTime(cur.t) });
  });
  return out;
}

/** Returns a copy of `cells` with the rectangle set to `on`; cells flagged in `locked` keep their value. */
export function tngAvailPaint(cells: readonly (readonly boolean[])[], rect: TngAvailRect, on: boolean, locked?: readonly (readonly boolean[])[]): boolean[][] {
  const next = cells.map((r) => r.slice());
  const lo = Math.min(rect.from, rect.to);
  const hi = Math.max(rect.from, rect.to);
  for (const d of rect.days) {
    if (!next[d]) continue;
    for (let i = Math.max(0, lo); i <= Math.min(hi, next[d].length - 1); i++) {
      if (!locked?.[d]?.[i]) next[d][i] = on;
    }
  }
  return next;
}

/** Copies the whole day `from` onto the days in `to`; locked cells of the targets keep their value. */
export function tngAvailCopyDay(cells: readonly (readonly boolean[])[], from: number, to: readonly number[], locked?: readonly (readonly boolean[])[]): boolean[][] {
  const next = cells.map((r) => r.slice());
  if (!next[from]) return next;
  for (const d of to) {
    if (d === from || !next[d]) continue;
    for (let i = 0; i < next[d].length; i++) {
      if (!locked?.[d]?.[i]) next[d][i] = next[from][i];
    }
  }
  return next;
}

/** Total available minutes in the ranges (after merging, so overlaps count once). */
export function tngAvailTotalMinutes(ranges: readonly TngAvailRange[]): number {
  return tngAvailMergeRanges(ranges).reduce((sum, r) => sum + (tngAvailParseTime(r.to)! - tngAvailParseTime(r.from)!), 0);
}

/**
 * Builds a one line description such as "Mon–Fri 09:00–17:00; Sat 10:00–12:00". Days with identical hours are grouped and runs of
 * three or more consecutive days are shortened. `order` is the weekday order shown (week start first).
 */
export function tngAvailSummary(
  ranges: readonly TngAvailRange[],
  dayNames: readonly string[],
  order: readonly number[],
  formatTime: (minutes: number) => string = tngAvailFormatTime,
): string {
  const merged = tngAvailMergeRanges(ranges);
  const sig = new Map<number, string>();
  for (const d of order) {
    const parts = merged.filter((r) => r.day === d).map((r) => `${formatTime(tngAvailParseTime(r.from)!)}–${formatTime(tngAvailParseTime(r.to)!)}`);
    if (parts.length) sig.set(d, parts.join(', '));
  }
  const groups = new Map<string, number[]>();
  for (const d of order) {
    const s = sig.get(d);
    if (s) groups.set(s, [...(groups.get(s) ?? []), d]);
  }
  const pieces: string[] = [];
  for (const [hours, days] of groups) {
    const names: string[] = [];
    let i = 0;
    while (i < days.length) {
      let j = i;
      while (j + 1 < days.length && order.indexOf(days[j + 1]) === order.indexOf(days[j]) + 1) j++;
      if (j - i >= 2) names.push(`${dayNames[days[i]]}–${dayNames[days[j]]}`);
      else for (let k = i; k <= j; k++) names.push(dayNames[days[k]]);
      i = j + 1;
    }
    pieces.push(`${names.join(', ')} ${hours}`);
  }
  return pieces.join('; ');
}
