// Pure helpers shared by the waterfall, candlestick, bullet and radar charts: scales, ticks, running totals,
// candle decimation, radar geometry and summary texts. No DOM, so they run during SSR and are easy to test.

import type { TngI18n } from 'tesserang';

/**
 * Looks a built-in summary text up in the translation layer (`i18n.tr`) and falls back to the English; `{name}` placeholders are filled.
 * Without `i18n` the English is used, so the summaries are the same as before for callers that pass nothing.
 */
function tx(i18n: TngI18n | undefined, key: string, fallback: string, params?: Record<string, string | number>): string {
  if (i18n) return i18n.tr(key, fallback, params);
  return params ? fallback.replace(/\{(\w+)\}/g, (m, name: string) => (Object.hasOwn(params, name) ? String(params[name]) : m)) : fallback;
}

/** A date as a Date, an ISO string or a timestamp in milliseconds. */
export type TngTimeInput = string | number | Date;

/** Converts a date input to milliseconds since the epoch; NaN when it cannot be read. */
export function tngToMs(v: TngTimeInput | null | undefined): number {
  if (v === null || v === undefined) return NaN;
  if (typeof v === 'number') return v;
  if (v instanceof Date) return v.getTime();
  return new Date(v).getTime();
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Result of {@link tngNiceScale}. */
export interface TngNiceScale {
  /** Lowest tick, at or below the data minimum. */
  min: number;
  /** Highest tick, at or above the data maximum. */
  max: number;
  /** Distance between ticks. */
  step: number;
  /** All tick values from `min` to `max`. */
  ticks: number[];
}

/** Rounds a range to a "nice" number (1, 2, 5 times a power of ten). */
function niceNum(range: number, round: boolean): number {
  const exp = Math.floor(Math.log10(range));
  const f = range / Math.pow(10, exp);
  let nf: number;
  if (round) nf = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
  else nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return nf * Math.pow(10, exp);
}

/**
 * Builds an axis from a data range: a nice step (1, 2 or 5 times a power of ten) and ticks that cover the range.
 * A flat range (min equal to max) is widened so the axis is never empty.
 */
export function tngNiceScale(min: number, max: number, count = 5): TngNiceScale {
  if (!isNum(min) || !isNum(max)) return { min: 0, max: 1, step: 0.2, ticks: [0, 0.2, 0.4, 0.6, 0.8, 1] };
  if (min > max) [min, max] = [max, min];
  if (min === max) {
    const pad = min === 0 ? 1 : Math.abs(min) * 0.1;
    min -= pad;
    max += pad;
  }
  const c = Math.max(2, Math.floor(count));
  const range = niceNum(max - min, false);
  const step = niceNum(range / (c - 1), true);
  const lo = Math.floor(min / step + 1e-9) * step;
  const hi = Math.ceil(max / step - 1e-9) * step;
  const dec = Math.max(0, -Math.floor(Math.log10(step)) + 1);
  const ticks: number[] = [];
  for (let v = lo, i = 0; v <= hi + step / 2 && i < 200; v += step, i++) ticks.push(Number(v.toFixed(dec)));
  return { min: ticks[0], max: ticks[ticks.length - 1], step, ticks };
}

/** Returns a function mapping the domain `[d0, d1]` to the range `[r0, r1]`; a zero-width domain maps to the middle. */
export function tngLinear(d0: number, d1: number, r0: number, r1: number): (v: number) => number {
  return (v) => (d1 === d0 ? (r0 + r1) / 2 : r0 + ((v - d0) / (d1 - d0)) * (r1 - r0));
}

/** Clamps a value into `[lo, hi]`. */
export function tngClamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

// ---------- waterfall ----------

/** Kinds of waterfall step: a change, a stated total, or the running total so far. */
export type TngWaterfallStepType = 'delta' | 'total' | 'subtotal';

/** One step of a waterfall chart. */
export interface TngWaterfallStep {
  /** Name of the step. */
  label: string;
  /** Amount of a `delta`, or the stated value of a `total`. A `subtotal` (and a `total` without value) uses the running total. */
  value?: number;
  /** `delta` adds to the running total (default); `total` and `subtotal` draw a bar from zero. */
  type?: TngWaterfallStepType;
}

/** A step with its computed position. */
export interface TngWaterfallRow {
  /** Index of the step. */
  index: number;
  /** Name of the step. */
  label: string;
  /** Type of the step. */
  type: TngWaterfallStepType;
  /** `increase` or `decrease` for a delta, `total` for totals and subtotals. */
  kind: 'increase' | 'decrease' | 'total';
  /** Shown amount: the change for a delta, the total for totals. */
  value: number;
  /** Level where the bar starts. */
  start: number;
  /** Level where the bar ends. */
  end: number;
  /** Running total after this step. */
  running: number;
}

/** Turns steps into bars with a running total. Invalid values count as zero; totals restart the running total. */
export function tngWaterfallRows(input: readonly TngWaterfallStep[]): TngWaterfallRow[] {
  const steps = (Array.isArray(input) ? input : []).filter((s) => !!s && typeof s === 'object');
  const rows: TngWaterfallRow[] = [];
  let run = 0;
  steps.forEach((s, index) => {
    const type: TngWaterfallStepType = s.type === 'total' || s.type === 'subtotal' ? s.type : 'delta';
    const label = s.label ?? '';
    if (type === 'delta') {
      const v = isNum(s.value) ? s.value : 0;
      const start = run;
      run = start + v;
      rows.push({ index, label, type, kind: v < 0 ? 'decrease' : 'increase', value: v, start, end: run, running: run });
    } else {
      const v = type === 'total' && isNum(s.value) ? s.value : run;
      run = v;
      rows.push({ index, label, type, kind: 'total', value: v, start: 0, end: v, running: v });
    }
  });
  return rows;
}

/** Lowest and highest level a waterfall reaches, always including zero. */
export function tngWaterfallExtent(rows: readonly TngWaterfallRow[]): [number, number] {
  let lo = 0;
  let hi = 0;
  for (const r of rows) {
    lo = Math.min(lo, r.start, r.end);
    hi = Math.max(hi, r.start, r.end);
  }
  return [lo, hi];
}

/** Default text of a waterfall for assistive technology. */
export function tngWaterfallSummary(rows: readonly TngWaterfallRow[], format: (v: number) => string, i18n?: TngI18n): string {
  if (!rows.length) return tx(i18n, 'tng.chartSummary.waterfallEmpty', 'Waterfall chart without data');
  const last = rows[rows.length - 1];
  let up: TngWaterfallRow | null = null;
  let down: TngWaterfallRow | null = null;
  for (const r of rows) {
    if (r.kind === 'increase' && r.value > 0 && (!up || r.value > up.value)) up = r;
    if (r.kind === 'decrease' && (!down || r.value < down.value)) down = r;
  }
  const parts = [tx(i18n, 'tng.chartSummary.waterfall', 'Waterfall chart of {count} steps, ending at {end}', { count: rows.length, end: format(last.running) })];
  if (up) parts.push(tx(i18n, 'tng.chartSummary.waterfallIncrease', 'largest increase {label}, {value}', { label: up.label, value: format(up.value) }));
  if (down) parts.push(tx(i18n, 'tng.chartSummary.waterfallDecrease', 'largest decrease {label}, {value}', { label: down.label, value: format(down.value) }));
  return parts.join('; ');
}

// ---------- candlestick ----------

/** One candle of a price chart. */
export interface TngCandle {
  /** Start of the period: a Date, an ISO string or a timestamp in milliseconds. */
  time: TngTimeInput;
  /** Price at the start of the period. */
  open: number;
  /** Highest price. */
  high: number;
  /** Lowest price. */
  low: number;
  /** Price at the end of the period. */
  close: number;
  /** Traded volume, shown in the sub-chart. */
  volume?: number;
}

/** A candle with its time in milliseconds and, when aggregated, the range of source candles it covers. */
export interface TngCandleBar {
  /** Time in milliseconds (UTC). */
  t: number;
  /** Opening price. */
  open: number;
  /** Highest price. */
  high: number;
  /** Lowest price. */
  low: number;
  /** Closing price. */
  close: number;
  /** Volume, or null when the source has none. */
  volume: number | null;
  /** Index of the first source candle covered. */
  from: number;
  /** Index after the last source candle covered. */
  to: number;
}

/** Reads candles: drops entries without finite prices or a readable time, repairs high and low, and sorts by time. */
export function tngNormalizeCandles(data: readonly TngCandle[]): TngCandleBar[] {
  const out: TngCandleBar[] = [];
  for (const c of data ?? []) {
    const t = tngToMs(c?.time);
    if (!c || !Number.isFinite(t) || !isNum(c.open) || !isNum(c.high) || !isNum(c.low) || !isNum(c.close)) continue;
    out.push({
      t,
      open: c.open,
      close: c.close,
      high: Math.max(c.high, c.low, c.open, c.close),
      low: Math.min(c.high, c.low, c.open, c.close),
      volume: isNum(c.volume) ? c.volume : null,
      from: 0,
      to: 0,
    });
  }
  let sorted = true;
  for (let i = 1; i < out.length; i++)
    if (out[i].t < out[i - 1].t) {
      sorted = false;
      break;
    }
  if (!sorted) out.sort((a, b) => a.t - b.t);
  out.forEach((b, i) => {
    b.from = i;
    b.to = i + 1;
  });
  return out;
}

/**
 * Aggregates candles into at most `max` bars: the open of the first, the close of the last, the highest high, the
 * lowest low and the summed volume of each group of neighbours. Returns the input unchanged when it already fits.
 * Pass `groupSize` to use fixed groups (so bars do not change shape while panning) instead of deriving it from `max`.
 */
export function tngDecimateCandles(bars: readonly TngCandleBar[], max: number, groupSize?: number): TngCandleBar[] {
  const m = Math.max(1, Math.floor(max));
  const size = groupSize && groupSize > 0 ? Math.floor(groupSize) : Math.ceil(bars.length / m);
  if (size <= 1 || (!groupSize && bars.length <= m)) return bars as TngCandleBar[];
  const out: TngCandleBar[] = [];
  for (let i = 0; i < bars.length; i += size) {
    const end = Math.min(bars.length, i + size);
    let high = -Infinity;
    let low = Infinity;
    let vol = 0;
    let hasVol = false;
    for (let j = i; j < end; j++) {
      const b = bars[j];
      high = Math.max(high, b.high);
      low = Math.min(low, b.low);
      if (b.volume !== null) {
        vol += b.volume;
        hasVol = true;
      }
    }
    out.push({ t: bars[i].t, open: bars[i].open, close: bars[end - 1].close, high, low, volume: hasVol ? vol : null, from: bars[i].from, to: bars[end - 1].to });
  }
  return out;
}

/** Simple moving average of `values` over `period` entries; the first `period - 1` entries are null. */
export function tngMovingAverage(values: readonly number[], period: number): (number | null)[] {
  const p = Math.max(1, Math.floor(period));
  const out: (number | null)[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= p) sum -= values[i - p];
    out.push(i >= p - 1 ? sum / p : null);
  }
  return out;
}

/** A tick of a time axis: where it sits (index of a candle) and its text. */
export interface TngTimeTick {
  /** Index of the candle the tick sits under. */
  index: number;
  /** Text of the tick. */
  label: string;
}

const MIN = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;

type Unit = { id: string; bucket: (t: number) => number };
const utcParts = (t: number): { y: number; m: number } => {
  const d = new Date(t);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() };
};
const fixed = (id: string, ms: number): Unit => ({ id, bucket: (t) => Math.floor(t / ms) });
const UNITS: Unit[] = [
  fixed('m1', MIN),
  fixed('m5', 5 * MIN),
  fixed('m15', 15 * MIN),
  fixed('m30', 30 * MIN),
  fixed('h1', HOUR),
  fixed('h3', 3 * HOUR),
  fixed('h6', 6 * HOUR),
  fixed('h12', 12 * HOUR),
  fixed('d1', DAY),
  { id: 'w1', bucket: (t) => Math.floor((t - 4 * DAY) / (7 * DAY)) },
  { id: 'mo1', bucket: (t) => { const p = utcParts(t); return p.y * 12 + p.m; } },
  { id: 'mo3', bucket: (t) => { const p = utcParts(t); return p.y * 4 + Math.floor(p.m / 3); } },
  { id: 'mo6', bucket: (t) => { const p = utcParts(t); return p.y * 2 + Math.floor(p.m / 6); } },
  { id: 'y1', bucket: (t) => utcParts(t).y },
  { id: 'y2', bucket: (t) => Math.floor(utcParts(t).y / 2) },
  { id: 'y5', bucket: (t) => Math.floor(utcParts(t).y / 5) },
  { id: 'y10', bucket: (t) => Math.floor(utcParts(t).y / 10) },
  { id: 'y25', bucket: (t) => Math.floor(utcParts(t).y / 25) },
];

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function dtf(locale: string, key: string, opt: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const k = locale + '|' + key;
  let f = fmtCache.get(k);
  if (!f) {
    try {
      f = new Intl.DateTimeFormat(locale, { ...opt, timeZone: 'UTC' });
    } catch {
      f = new Intl.DateTimeFormat('en-US', { ...opt, timeZone: 'UTC' });
    }
    fmtCache.set(k, f);
  }
  return f;
}
const two = (n: number): string => (n < 10 ? '0' + n : String(n));

/** Formats a time for an axis label; `unit` is the id of the tick step (`h1`, `d1`, `mo1`, `y1` ...). */
function tickLabel(t: number, unit: string, locale: string, prevT: number | null): string {
  const d = new Date(t);
  if (unit.startsWith('m') && unit[1] !== 'o') {
    const newDay = prevT === null || new Date(prevT).getUTCDate() !== d.getUTCDate();
    return newDay ? dtf(locale, 'md', { month: 'short', day: 'numeric' }).format(d) : `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
  }
  if (unit.startsWith('h')) {
    const newDay = prevT === null || new Date(prevT).getUTCDate() !== d.getUTCDate();
    return newDay ? dtf(locale, 'md', { month: 'short', day: 'numeric' }).format(d) : `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
  }
  if (unit === 'd1' || unit === 'w1') return dtf(locale, 'md', { month: 'short', day: 'numeric' }).format(d);
  if (unit.startsWith('mo')) return d.getUTCMonth() === 0 ? String(d.getUTCFullYear()) : dtf(locale, 'mo', { month: 'short' }).format(d);
  return String(d.getUTCFullYear());
}

/**
 * Picks sensible ticks for a time axis over candles at the given times (ascending): the finest calendar step (minutes,
 * hours, days, weeks, months, quarters, years ...) that gives at most `maxTicks` ticks, each at the first candle of a
 * new period. When no calendar step fits well, ticks are spread evenly over the candles.
 */
export function tngTimeTicks(times: readonly number[], maxTicks: number, locale = 'en-US'): TngTimeTick[] {
  const n = times.length;
  const max = Math.max(2, Math.floor(maxTicks));
  if (!n) return [];
  if (n === 1) return [{ index: 0, label: dtf(locale, 'md', { month: 'short', day: 'numeric' }).format(new Date(times[0])) }];
  for (const u of UNITS) {
    const idx: number[] = [];
    let prev = u.bucket(times[0]);
    for (let i = 1; i < n; i++) {
      const b = u.bucket(times[i]);
      if (b !== prev) {
        idx.push(i);
        prev = b;
      }
      if (idx.length > max) break;
    }
    if (idx.length > max) continue;
    if (idx.length < 2) break;
    return idx.map((index, k) => ({ index, label: tickLabel(times[index], u.id, locale, k ? times[idx[k - 1]] : times[0]) }));
  }
  const span = times[n - 1] - times[0];
  const step = Math.max(1, Math.ceil(n / max));
  const out: TngTimeTick[] = [];
  for (let i = 0; i < n; i += step) {
    const d = new Date(times[i]);
    const label =
      span < 2 * DAY
        ? `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`
        : span < 700 * DAY
          ? dtf(locale, 'md', { month: 'short', day: 'numeric' }).format(d)
          : dtf(locale, 'my', { month: 'short', year: 'numeric' }).format(d);
    out.push({ index: i, label });
  }
  return out;
}

/** Formats a time for a readout: date, plus the hour and minute when the span of the data is shorter than a month or the time is not midnight. */
export function tngChartFormatTime(t: number, locale = 'en-US', withTime = false): string {
  const d = new Date(t);
  const date = dtf(locale, 'full', { year: 'numeric', month: 'short', day: 'numeric' }).format(d);
  return withTime ? `${date} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}` : date;
}

/** Default text of a candlestick chart for assistive technology. */
export function tngCandleSummary(bars: readonly TngCandleBar[], format: (v: number) => string, locale = 'en-US', i18n?: TngI18n): string {
  if (!bars.length) return tx(i18n, 'tng.chartSummary.candleEmpty', 'Price chart without data');
  const first = bars[0];
  const last = bars[bars.length - 1];
  let hi = -Infinity;
  let lo = Infinity;
  for (const b of bars) {
    hi = Math.max(hi, b.high);
    lo = Math.min(lo, b.low);
  }
  const ch = first.open === 0 ? null : ((last.close - first.open) / Math.abs(first.open)) * 100;
  const dir = last.close > first.open ? 'up' : last.close < first.open ? 'down' : 'unchanged';
  const pct = ch === null || dir === 'unchanged' ? '' : ` ${Math.abs(Math.round(ch * 10) / 10)}%`;
  const dirText = tx(i18n, 'tng.chartSummary.candle.' + dir, dir);
  return (
    tx(i18n, 'tng.chartSummary.candleRange', 'Price chart of {count} candles from {from} to {to}: ', { count: bars.length, from: tngChartFormatTime(first.t, locale), to: tngChartFormatTime(last.t, locale) }) +
    tx(i18n, 'tng.chartSummary.candleFacts', 'opened {open}, closed {close}, {direction}{percent}; highest {high}, lowest {low}', {
      open: format(first.open),
      close: format(last.close),
      direction: dirText,
      percent: pct,
      high: format(hi),
      low: format(lo),
    })
  );
}

/** Short number text: 1.2K, 3.45M, 2.1B; small numbers keep up to two decimals. */
export function tngCompactNumber(v: number): string {
  if (!isNum(v)) return '';
  const a = Math.abs(v);
  const r = (x: number): string => String(Math.round(x * 100) / 100);
  if (a >= 1e9) return r(v / 1e9) + 'B';
  if (a >= 1e6) return r(v / 1e6) + 'M';
  if (a >= 1e3) return r(v / 1e3) + 'K';
  return r(v);
}

// ---------- bullet ----------

/** One band of a bullet chart. */
export interface TngBulletRange {
  /** Upper end of the band; the band starts where the previous one ends (the first one at `min`). */
  to: number;
  /** Name of the band, used in the text alternative; defaults to the `rangeLabels` input. */
  label?: string;
}

/** Facts about a bullet row, used for its text alternative. */
export interface TngBulletFacts {
  /** Row label. */
  label: string;
  /** Measured value. */
  actual: number;
  /** Target, or null. */
  target: number | null;
  /** Name of the band the value falls in, or an empty string. */
  band: string;
  /** Actual as a percentage of the target, or null. */
  percentOfTarget: number | null;
  /** Whether the target is met (respecting `higherIsBetter`), or null without a target. */
  met: boolean | null;
}

/** Index of the band that contains `v` (the last band for anything above), or -1 without bands. */
export function tngBulletBand(ranges: readonly { to: number }[], v: number): number {
  for (let i = 0; i < ranges.length; i++) if (v <= ranges[i].to) return i;
  return ranges.length - 1;
}

/** Default text of one bullet row. */
export function tngBulletText(f: TngBulletFacts, format: (v: number) => string, i18n?: TngI18n): string {
  let s = tx(i18n, 'tng.chartSummary.bulletActual', '{label}: {value}', { label: f.label, value: format(f.actual) });
  if (f.target !== null) s += tx(i18n, 'tng.chartSummary.bulletTarget', ' against a target of {target}', { target: format(f.target) });
  if (f.percentOfTarget !== null) s += tx(i18n, 'tng.chartSummary.bulletPercent', ', {percent}% of target', { percent: Math.round(f.percentOfTarget) });
  if (f.met !== null) s += f.met ? tx(i18n, 'tng.chartSummary.bulletMet', ', target met') : tx(i18n, 'tng.chartSummary.bulletNotMet', ', target not met');
  if (f.band) s += tx(i18n, 'tng.chartSummary.bulletBand', ', in the {band} range', { band: f.band.toLowerCase() });
  return s;
}

// ---------- radar ----------

/** Angle in radians of axis `i` of `n`; axis 0 points up and the others follow clockwise. */
export function tngRadarAngle(i: number, n: number): number {
  return -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, n);
}

/** Point of a value on axis `i` of `n`, for a radar of radius `r` centred on `(cx, cy)`; values outside `[min, max]` are clamped. */
export function tngRadarPoint(i: number, n: number, value: number, min: number, max: number, r: number, cx: number, cy: number): { x: number; y: number } {
  const f = max === min || !isNum(value) ? 0 : tngClamp((value - min) / (max - min), 0, 1);
  const a = tngRadarAngle(i, n);
  return { x: cx + Math.cos(a) * r * f, y: cy + Math.sin(a) * r * f };
}

/** The corners of a ring (a regular polygon) at fraction `f` of the radius, as an SVG `points` string. */
export function tngRadarRing(n: number, f: number, r: number, cx: number, cy: number): string {
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a = tngRadarAngle(i, n);
    pts.push(`${round1(cx + Math.cos(a) * r * f)},${round1(cy + Math.sin(a) * r * f)}`);
  }
  return pts.join(' ');
}

const round1 = (v: number): number => Math.round(v * 10) / 10;

/** Where one axis label goes. */
export interface TngRadarLabelPos {
  /** Text anchor x. */
  x: number;
  /** Baseline y. */
  y: number;
  /** SVG text-anchor. */
  anchor: 'start' | 'middle' | 'end';
}

/**
 * Places the axis labels around the radar just outside the outermost ring. Labels that would overlap (same side, close
 * together, as happens with many axes) are pushed outward, away from the middle, until they clear each other.
 */
export function tngRadarLabels(widths: readonly number[], cx: number, cy: number, r: number, lineHeight = 14, pad = 10): TngRadarLabelPos[] {
  const n = widths.length;
  const pos: (TngRadarLabelPos & { x0: number; x1: number; i: number })[] = [];
  for (let i = 0; i < n; i++) {
    const a = tngRadarAngle(i, n);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const anchor: TngRadarLabelPos['anchor'] = c > 0.25 ? 'start' : c < -0.25 ? 'end' : 'middle';
    const x = cx + c * (r + pad);
    const y = cy + s * (r + pad) + (s > 0.5 ? 10 : s < -0.5 ? 0 : 4);
    const w = widths[i];
    const x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    pos.push({ x, y, anchor, x0, x1: x0 + w, i });
  }
  const resolve = (group: typeof pos, dir: 1 | -1): void => {
    const placed: typeof pos = [];
    for (const p of [...group].sort((a, b) => Math.abs(a.y - cy) - Math.abs(b.y - cy))) {
      for (let guard = 0; guard < 40; guard++) {
        const hit = placed.find((q) => q.x0 < p.x1 + 2 && p.x0 < q.x1 + 2 && Math.abs(q.y - p.y) < lineHeight);
        if (!hit) break;
        p.y = hit.y + dir * lineHeight;
      }
      placed.push(p);
    }
  };
  resolve(pos.filter((p) => p.y < cy + 2), -1);
  resolve(pos.filter((p) => p.y >= cy + 2), 1);
  return pos.sort((a, b) => a.i - b.i).map((p) => ({ x: p.x, y: p.y, anchor: p.anchor }));
}

/** One data series of a radar chart. */
export interface TngRadarSeries {
  /** Name shown in the legend and the tooltip. */
  name: string;
  /** One value per axis, in the order of the axes. */
  values: number[];
  /** CSS colour; defaults to the categorical palette. */
  color?: string;
}

/** Default text of a radar chart for assistive technology. */
export function tngRadarSummary(axes: readonly string[], series: readonly TngRadarSeries[], format: (v: number) => string, i18n?: TngI18n): string {
  if (!axes.length || !series.length) return tx(i18n, 'tng.chartSummary.radarEmpty', 'Radar chart without data');
  const parts = series.map((s) => {
    let hi = -1;
    let lo = -1;
    s.values.forEach((v, i) => {
      if (!isNum(v) || i >= axes.length) return;
      if (hi < 0 || v > s.values[hi]) hi = i;
      if (lo < 0 || v < s.values[lo]) lo = i;
    });
    return hi < 0
      ? tx(i18n, 'tng.chartSummary.radarNoValues', '{name}: no values', { name: s.name })
      : tx(i18n, 'tng.chartSummary.radarSeries', '{name}: highest {highAxis} {high}, lowest {lowAxis} {low}', {
          name: s.name,
          highAxis: axes[hi],
          high: format(s.values[hi]),
          lowAxis: axes[lo],
          low: format(s.values[lo]),
        });
  });
  return tx(i18n, 'tng.chartSummary.radar', 'Radar chart of {series} series over {axes} axes. {parts}', { series: series.length, axes: axes.length, parts: parts.join('. ') });
}
