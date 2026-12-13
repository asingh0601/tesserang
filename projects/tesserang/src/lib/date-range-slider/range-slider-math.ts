/** What the slider counts in. */
export type RangeSliderType = 'number' | 'date' | 'time';

/** A value as the app sees it: a number, a Date or ISO date string (`date`), or `HH:mm` / minutes (`time`). */
export type RangeSliderValue = number | Date | string;

const DAY = 86_400_000;

/** Whole days since 1970-01-01 of a Date's local calendar date (so daylight-saving changes cannot shift it). */
export function toDayNumber(d: Date): number {
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
}

/** The local-midnight Date for a day number. */
export function fromDayNumber(n: number): Date {
  const u = new Date(n * DAY);
  const d = new Date(2000, 0, 1);
  d.setFullYear(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate());
  return d;
}

/** Day number of a Date, `YYYY-MM-DD` / ISO string or epoch milliseconds; null when invalid. */
export function parseDateValue(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'string') {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
    if (m) {
      const d = new Date(2000, 0, 1);
      d.setFullYear(+m[1], +m[2] - 1, +m[3]);
      return toDayNumber(d);
    }
  }
  const d = v instanceof Date ? v : new Date(v as string | number);
  return Number.isFinite(d.getTime()) ? toDayNumber(d) : null;
}

/** Minutes since midnight of `HH:mm`, a Date (local time) or a number of minutes; null when invalid. */
export function parseTimeValue(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (v instanceof Date) return Number.isFinite(v.getTime()) ? v.getHours() * 60 + v.getMinutes() : null;
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(v).trim());
  return m ? +m[1] * 60 + +m[2] : null;
}

/** `HH:mm` for minutes since midnight. */
export function formatTimeValue(min: number): string {
  const t = Math.max(0, Math.round(min));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

/** Reads any accepted value into the slider's internal number. */
export function parseValue(type: RangeSliderType, v: unknown): number | null {
  if (type === 'date') return parseDateValue(v);
  if (type === 'time') return parseTimeValue(v);
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/** Turns an internal number back into the value type the app gets. */
export function toExternal(type: RangeSliderType, n: number): RangeSliderValue {
  return type === 'date' ? fromDayNumber(n) : type === 'time' ? formatTimeValue(n) : n;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function decimals(n: number): number {
  const s = String(n);
  return s.includes('.') ? s.split('.')[1].length : 0;
}

/** Rounds to the nearest step counted from `min` (days for dates, minutes for time) and clamps. `dir` rounds up or down instead. */
export function snapValue(v: number, min: number, max: number, step: number, dir: 'nearest' | 'up' | 'down' = 'nearest'): number {
  const s = step > 0 ? step : 1;
  const q = (v - min) / s;
  const k = dir === 'up' ? Math.ceil(q - 1e-9) : dir === 'down' ? Math.floor(q + 1e-9) : Math.round(q);
  const snapped = Number((min + k * s).toFixed(Math.max(decimals(s), decimals(min))));
  // The last step may not land on max: allow max itself when the value is closer to it than half a step.
  if (v >= max) return max;
  return clamp(snapped, min, max);
}

/** Cleans a `[from, to]` pair: invalid ends fall back to the bounds, order is fixed, both are clamped. */
export function clampRange(from: number | null, to: number | null, min: number, max: number): [number, number] {
  let lo = from === null ? min : clamp(from, min, max);
  let hi = to === null ? max : clamp(to, min, max);
  if (lo > hi) [lo, hi] = [hi, lo];
  return [lo, hi];
}

export interface MoveOptions {
  min: number;
  max: number;
  step: number;
  /** Smallest allowed distance between the two handles. */
  minGap: number;
  /** A handle that meets the other pushes it along instead of stopping. */
  pushable: boolean;
}

/** Moves one handle to a value, snapping, clamping and keeping `minGap` (pushing the other handle if `pushable`). */
export function moveHandle(range: readonly [number, number], index: 0 | 1, value: number, o: MoveOptions): [number, number] {
  const gap = Math.max(0, o.minGap);
  let [lo, hi] = range;
  if (index === 0) {
    const v = snapValue(value, o.min, o.max, o.step);
    if (v <= hi - gap) lo = v;
    else if (o.pushable) {
      hi = Math.min(o.max, snapValue(v + gap, o.min, o.max, o.step, 'up'));
      lo = Math.min(v, Math.max(o.min, hi - gap));
    } else lo = Math.max(o.min, snapValue(hi - gap, o.min, o.max, o.step, 'down'));
  } else {
    const v = snapValue(value, o.min, o.max, o.step);
    if (v >= lo + gap) hi = v;
    else if (o.pushable) {
      lo = Math.max(o.min, snapValue(v - gap, o.min, o.max, o.step, 'down'));
      hi = Math.max(v, Math.min(o.max, lo + gap));
    } else hi = Math.min(o.max, snapValue(lo + gap, o.min, o.max, o.step, 'up'));
  }
  return [lo, hi];
}

/** Bar heights from 0 to 1 for a histogram; bad values count as 0. */
export function histogramHeights(values: readonly unknown[] | null | undefined): number[] {
  if (!values?.length) return [];
  const clean = values.map((v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? n : 0;
  });
  let top = 0;
  for (const n of clean) if (n > top) top = n; // a loop, because Math.max(...list) overflows the stack on very long lists
  return clean.map((n) => (top > 0 ? n / top : 0));
}

/** Most histogram bars drawn; a longer list is merged into this many buckets (each keeps its tallest value). */
export const MAX_BARS = 400;

/** Bar heights from 0 to 1, merged into at most `MAX_BARS` buckets so a huge list cannot flood the page. */
export function histogramBars(values: readonly unknown[] | null | undefined): number[] {
  const h = histogramHeights(values);
  if (h.length <= MAX_BARS) return h;
  const out = new Array<number>(MAX_BARS).fill(0);
  for (let i = 0; i < h.length; i++) {
    const b = Math.floor((i * MAX_BARS) / h.length);
    if (h[i] > out[b]) out[b] = h[i];
  }
  return out;
}
