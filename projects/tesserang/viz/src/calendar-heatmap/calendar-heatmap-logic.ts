// Pure helpers of the calendar heatmap: date ranges, the week grid, colour levels, keyboard moves and monthly totals.
// Dates are local calendar days; keys are `YYYY-MM-DD`. Nothing here touches the DOM.
import { tngDateKey, tngParseDate } from '../viz/viz-utils';

/** First day of the week: 0 is Sunday, 1 is Monday ... 6 is Saturday. */
export type TngCalHeatWeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** One day of the calendar. */
export interface TngCalHeatCell {
  /** `YYYY-MM-DD` of the day. */
  key: string;
  /** The day at local midnight. */
  date: Date;
  /** Week column, from 0. */
  col: number;
  /** Weekday row, 0 to 6, counted from the week start. */
  row: number;
  /** Position of the day in the range, from 0. */
  index: number;
}

/** The first day of a month, and the week column it sits in. */
export interface TngCalHeatMonthMark {
  /** Month, 0 to 11. */
  month: number;
  /** Full year. */
  year: number;
  /** Week column of the first day of the month (or of the range start). */
  col: number;
}

/** Result of {@link tngCalHeatGrid}. */
export interface TngCalHeatGrid {
  /** Every day from start to end. */
  cells: TngCalHeatCell[];
  /** Number of week columns. */
  weeks: number;
  /** One mark per month in the range. */
  months: TngCalHeatMonthMark[];
  /** First day of the range. */
  start: Date;
  /** Last day of the range. */
  end: Date;
  /** True when the range was longer than `maxDays` and its start was moved. */
  truncated: boolean;
}

/** Longest range the calendar draws, in days (ten years). */
export const TNG_CAL_HEAT_MAX_DAYS = 3660;

const MS_DAY = 86_400_000;

/** The day `n` days after `d` (negative for before), at local midnight; safe across daylight saving changes. */
export function tngCalHeatAddDays(d: Date, n: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Number of calendar days from `a` to `b` (negative when `b` is earlier). */
export function tngCalHeatDayDiff(a: Date, b: Date): number {
  return Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / MS_DAY);
}

/** Number of days in a month (month 0 to 11). */
export function tngCalHeatDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/** True for a leap year. */
export function tngCalHeatIsLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * The first day of the 12 months that end on `end`: the day after the same date one year earlier. For 29 February the
 * previous year has no such day, so it counts from 28 February.
 */
export function tngCalHeatYearBack(end: Date): Date {
  const y = end.getFullYear() - 1;
  const m = end.getMonth();
  return new Date(y, m, Math.min(end.getDate(), tngCalHeatDaysInMonth(y, m)) + 1);
}

/**
 * Chooses the days to draw: a whole calendar `year`, or `start` to `end`. Without them the range ends on `end`, else on `latest`
 * (the newest day with data), else on `today`, and starts a year earlier.
 */
export function tngCalHeatRange(opt: { start?: unknown; end?: unknown; year?: number | null; latest?: Date | null; today?: Date }): { start: Date; end: Date } {
  if (typeof opt.year === 'number' && Number.isFinite(opt.year)) {
    const y = Math.trunc(opt.year);
    return { start: new Date(y, 0, 1), end: new Date(y, 11, 31) };
  }
  const end = tngParseDate(opt.end as string | Date | number | null | undefined) ?? opt.latest ?? tngParseDate(opt.today ?? new Date())!;
  const start = tngParseDate(opt.start as string | Date | number | null | undefined) ?? tngCalHeatYearBack(end);
  return start <= end ? { start, end } : { start: end, end: start };
}

/**
 * Lays the days from `start` to `end` out as week columns and weekday rows. The first column may be partial. A range longer
 * than `maxDays` keeps its last `maxDays` days.
 */
export function tngCalHeatGrid(start: Date, end: Date, weekStart: TngCalHeatWeekStart = 0, maxDays = TNG_CAL_HEAT_MAX_DAYS): TngCalHeatGrid {
  let a = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const b = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  if (b < a) return tngCalHeatGrid(b, a, weekStart, maxDays);
  let truncated = false;
  if (tngCalHeatDayDiff(a, b) + 1 > maxDays) {
    a = tngCalHeatAddDays(b, -(maxDays - 1));
    truncated = true;
  }
  const total = tngCalHeatDayDiff(a, b) + 1;
  const firstRow = (a.getDay() - weekStart + 7) % 7;
  const cells: TngCalHeatCell[] = [];
  const months: TngCalHeatMonthMark[] = [];
  for (let i = 0; i < total; i++) {
    const d = tngCalHeatAddDays(a, i);
    const col = Math.floor((i + firstRow) / 7);
    cells.push({ key: tngDateKey(d), date: d, col, row: (i + firstRow) % 7, index: i });
    if (i === 0 || d.getDate() === 1) months.push({ month: d.getMonth(), year: d.getFullYear(), col });
  }
  return { cells, weeks: cells.length ? cells[cells.length - 1].col + 1 : 0, months, start: a, end: b, truncated };
}

/**
 * Keeps the month labels that fit: `widths` are the label widths in pixels, `pitch` is the width of a week column. When the first
 * (partial) month would hide the second label, the first one is dropped instead.
 */
export function tngCalHeatLabels(months: readonly TngCalHeatMonthMark[], widths: readonly number[], pitch: number, space = 6): TngCalHeatMonthMark[] {
  const kept: { m: TngCalHeatMonthMark; end: number }[] = [];
  months.forEach((m, i) => {
    const x = m.col * pitch;
    const last = kept[kept.length - 1];
    if (!last || x >= last.end) kept.push({ m, end: x + (widths[i] ?? 0) + space });
    else if (kept.length === 1 && i === 1) kept[0] = { m, end: x + (widths[i] ?? 0) + space };
  });
  return kept.map((k) => k.m);
}

// ---------- values and colour levels ----------

/** One value of a day. */
export interface TngCalHeatItem {
  /** The day: a `YYYY-MM-DD` string, an ISO string, a Date or a timestamp. */
  date: string | Date | number;
  /** The value of the day, such as a number of commits. */
  value: number;
}

/**
 * Adds up the values per day (`sum`), or keeps the largest (`max`) or the last one given (`last`). Items with an unreadable date or a
 * value that is not a finite number are skipped. Also returns the newest and oldest day found.
 */
export function tngCalHeatAggregate(items: readonly TngCalHeatItem[] | null | undefined, mode: 'sum' | 'max' | 'last' = 'sum'): { values: Map<string, number>; latest: Date | null; earliest: Date | null } {
  const values = new Map<string, number>();
  let latest: Date | null = null;
  let earliest: Date | null = null;
  for (const it of items ?? []) {
    const d = tngParseDate(it?.date);
    if (!d || typeof it.value !== 'number' || !Number.isFinite(it.value)) continue;
    const k = tngDateKey(d);
    const old = values.get(k);
    values.set(k, old === undefined || mode === 'last' ? it.value : mode === 'max' ? Math.max(old, it.value) : old + it.value);
    if (!latest || d > latest) latest = d;
    if (!earliest || d < earliest) earliest = d;
  }
  return { values, latest, earliest };
}

/** How colour levels are chosen: `quantile` gives each level about the same number of days, `linear` splits the value range evenly, a list gives the lower bounds of levels 2 and up. */
export type TngCalHeatScale = 'quantile' | 'linear' | readonly number[];

/**
 * The lower bounds of the colour levels 2 and up. Level 0 is for values at or below zero and level 1 starts at the smallest positive
 * value. `levels` is the number of levels above zero you would like; duplicate bounds are merged, so the result can be shorter.
 * When every value is a whole number the bounds are whole numbers too.
 */
export function tngCalHeatThresholds(values: Iterable<number>, scale: TngCalHeatScale = 'quantile', levels = 4): number[] {
  if (typeof scale !== 'string') return [...new Set(scale.filter((n) => Number.isFinite(n)))].sort((a, b) => a - b);
  const pos = [...values].filter((v) => Number.isFinite(v) && v > 0).sort((a, b) => a - b);
  const n = Math.max(1, Math.min(12, Math.round(levels) || 1));
  if (!pos.length || n < 2) return [];
  const whole = pos.every((v) => Number.isInteger(v));
  const out: number[] = [];
  for (let i = 1; i < n; i++) {
    const last = out.length ? out[out.length - 1] : pos[0];
    let t: number;
    if (scale === 'quantile') {
      const idx = Math.min(pos.length - 1, Math.floor((i * pos.length) / n));
      t = pos[idx];
      // many equal values would give two levels the same bound: take the next larger value instead
      if (t <= last) {
        const next = pos.find((v, j) => j > idx && v > last);
        if (next === undefined) break;
        t = next;
      }
    } else {
      t = pos[0] + ((pos[pos.length - 1] - pos[0]) * i) / n;
      if (whole) t = Math.ceil(t);
    }
    if (t > last) out.push(t);
  }
  return out;
}

/** The colour level of a value: 0 for zero or less, otherwise 1 plus the number of bounds the value has reached. */
export function tngCalHeatLevel(value: number, thresholds: readonly number[]): number {
  if (!(value > 0)) return 0;
  let level = 1;
  for (const t of thresholds) if (value >= t) level++;
  return level;
}

/** Colour of a level as a CSS colour built on the theme: level 0 is a faint neutral, higher levels mix in more of the primary colour (and so differ in lightness). */
export function tngCalHeatColor(level: number, levels: number): string {
  if (level <= 0) return 'color-mix(in srgb, var(--tng-text) 9%, var(--tng-surface))';
  const pct = levels <= 1 ? 100 : Math.round(30 + ((level - 1) / (levels - 1)) * 70);
  return `color-mix(in srgb, var(--tng-primary) ${pct}%, var(--tng-surface-raised))`;
}

/** Text of each level's range for the legend, for example `0`, `1 to 4`, `5 to 9`, `10 or more`; `lo` is the smallest positive value. */
export function tngCalHeatRanges(thresholds: readonly number[], lo: number, format: (v: number) => string, zeroText = '0'): string[] {
  const out = [zeroText];
  const lows = [lo, ...thresholds];
  lows.forEach((from, i) => {
    const next = lows[i + 1];
    if (next === undefined) out.push(`${format(from)}+`);
    else out.push(Number.isInteger(from) && Number.isInteger(next) ? (next - 1 === from ? format(from) : `${format(from)} to ${format(next - 1)}`) : `${format(from)} to <${format(next)}`);
  });
  return out;
}

/** Totals of one month. */
export interface TngCalHeatMonthSummary {
  /** Full year. */
  year: number;
  /** Month, 0 to 11. */
  month: number;
  /** Number of days of the month inside the range. */
  days: number;
  /** Days that have a value. */
  withData: number;
  /** Sum of the values. */
  total: number;
  /** The day with the highest value, or null without data. */
  peakKey: string | null;
  /** The highest value, or null without data. */
  peakValue: number | null;
}

/** Summarises every month of the grid: total, days with data and the busiest day. */
export function tngCalHeatSummary(cells: readonly TngCalHeatCell[], values: ReadonlyMap<string, number>): TngCalHeatMonthSummary[] {
  const out: TngCalHeatMonthSummary[] = [];
  for (const c of cells) {
    const y = c.date.getFullYear();
    const m = c.date.getMonth();
    let s = out[out.length - 1];
    if (!s || s.year !== y || s.month !== m) {
      s = { year: y, month: m, days: 0, withData: 0, total: 0, peakKey: null, peakValue: null };
      out.push(s);
    }
    s.days++;
    const v = values.get(c.key);
    if (v === undefined) continue;
    s.withData++;
    s.total += v;
    if (s.peakValue === null || v > s.peakValue) {
      s.peakValue = v;
      s.peakKey = c.key;
    }
  }
  return out;
}

// ---------- keyboard ----------

/**
 * The day a key moves to, kept inside `first` to `last`: Left and Right go a week back and forward (the same weekday), Up and Down a
 * day, Page Up and Page Down a month, Home and End the first and last day of the week column, Ctrl with Home or End the first and last
 * day of the range. Returns null for any other key.
 */
export function tngCalHeatNavigate(from: Date, key: string, ctrl: boolean, first: Date, last: Date, weekStart: TngCalHeatWeekStart = 0): Date | null {
  const row = (from.getDay() - weekStart + 7) % 7;
  let to: Date;
  switch (key) {
    case 'ArrowRight':
      to = tngCalHeatAddDays(from, 7);
      break;
    case 'ArrowLeft':
      to = tngCalHeatAddDays(from, -7);
      break;
    case 'ArrowDown':
      to = tngCalHeatAddDays(from, 1);
      break;
    case 'ArrowUp':
      to = tngCalHeatAddDays(from, -1);
      break;
    case 'PageDown':
    case 'PageUp': {
      const dir = key === 'PageDown' ? 1 : -1;
      const first1 = new Date(from.getFullYear(), from.getMonth() + dir, 1);
      to = new Date(first1.getFullYear(), first1.getMonth(), Math.min(from.getDate(), tngCalHeatDaysInMonth(first1.getFullYear(), first1.getMonth())));
      break;
    }
    case 'Home':
      to = ctrl ? first : tngCalHeatAddDays(from, -row);
      break;
    case 'End':
      to = ctrl ? last : tngCalHeatAddDays(from, 6 - row);
      break;
    default:
      return null;
  }
  return to < first ? first : to > last ? last : to;
}

/** The weekday number (0 Sunday to 6 Saturday) shown on row `row` when the week starts on `weekStart`. */
export function tngCalHeatWeekday(row: number, weekStart: TngCalHeatWeekStart): number {
  return (row + weekStart) % 7;
}

/** Replaces `{name}` in a text with the matching value. */
export function tngCalHeatFormat(text: string, vars: Record<string, string | number>): string {
  return text.replace(new RegExp('\\{(\\w+)\\}', 'g'), (m, k: string) => (k in vars ? String(vars[k]) : m));
}
