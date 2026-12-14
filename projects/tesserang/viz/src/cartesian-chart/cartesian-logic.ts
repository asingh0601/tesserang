import { TngI18n, tngText } from 'tesserang';
import { tngNiceScale } from '../charts-extra/chart-math';

/** How a series of {@link TngCartesianChart} is drawn. */
export type TngCartesianType = 'bar' | 'line' | 'area';

/** Named colour of a series, from the theme tokens. Any CSS colour string is accepted as well. */
export type TngCartesianTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/** One series (a set of values, one per category) of {@link TngCartesianChart}. */
export interface TngCartesianSeries {
  /** Stable identifier, used for hiding a series from the legend and in events. */
  key: string;
  /** Name shown in the legend, the tooltip and the data table. */
  label: string;
  /** One value per category; `null` leaves a gap. */
  data: readonly (number | null)[];
  /** Drawing style of this series; defaults to the chart `type`. */
  type?: TngCartesianType;
  /** Series with the same `stack` name (and the same type) are stacked on top of each other; the chart `stacked` input uses one shared stack. */
  stack?: string;
  /** A tone name or any CSS colour. Defaults to the categorical viz palette. */
  color?: TngCartesianTone | string;
}

/** A value of a series after stacking: it spans `y0` to `y1` on the value axis. */
export interface TngStackedPoint {
  /** The raw value. */
  value: number;
  /** Where the segment starts (the stack base, 0 when not stacked). */
  y0: number;
  /** Where the segment ends. */
  y1: number;
}

/** A series prepared for layout. */
export interface TngCartesianInput {
  type: TngCartesianType;
  /** Stack name, or null for a series that is not stacked. */
  stack: string | null;
  data: readonly (number | null)[];
}

/** Result of {@link tngCartesianStack}. */
export interface TngCartesianStack {
  /** One array per input series, one entry per category (null for a gap). */
  points: (TngStackedPoint | null)[][];
  /** Lowest and highest value reached, baseline of bars and areas included. */
  extent: [number, number];
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/**
 * Stacks series per category. Series with the same type and the same `stack` name are stacked; positive values grow upward from zero and negative values
 * downward, so a signed series stays readable. Lines are never stacked.
 */
export function tngCartesianStack(series: readonly TngCartesianInput[], count: number): TngCartesianStack {
  const pos = new Map<string, number[]>();
  const neg = new Map<string, number[]>();
  let lo = Infinity;
  let hi = -Infinity;
  const points = series.map((s) => {
    const key = s.stack !== null && s.type !== 'line' ? s.type + ':' + s.stack : null;
    if (key && !pos.has(key)) {
      pos.set(key, new Array(count).fill(0));
      neg.set(key, new Array(count).fill(0));
    }
    const out: (TngStackedPoint | null)[] = [];
    for (let i = 0; i < count; i++) {
      const v = s.data[i];
      if (!isNum(v)) {
        out.push(null);
        continue;
      }
      let y0 = 0;
      let y1 = v;
      if (key) {
        const bag = v >= 0 ? pos.get(key)! : neg.get(key)!;
        y0 = bag[i];
        y1 = y0 + v;
        bag[i] = y1;
      }
      out.push({ value: v, y0, y1 });
      lo = Math.min(lo, y0, y1);
      hi = Math.max(hi, y0, y1);
    }
    return out;
  });
  return { points, extent: lo > hi ? [0, 0] : [lo, hi] };
}

/** Options of {@link tngCartesianScale}. */
export interface TngScaleOptions {
  /** Include zero in the axis (default true). */
  beginAtZero?: boolean;
  /** Fixed distance between ticks. */
  step?: number | null;
  /** Fixed lowest value of the axis. */
  min?: number | null;
  /** Fixed highest value of the axis. */
  max?: number | null;
  /** Wanted number of ticks when the step is not fixed. */
  count?: number;
}

/** Value axis of a chart. */
export interface TngCartesianScale {
  min: number;
  max: number;
  ticks: number[];
}

/** Builds the value axis: nice ticks over the extent, honouring a fixed step, minimum and maximum. */
export function tngCartesianScale(lo: number, hi: number, o: TngScaleOptions = {}): TngCartesianScale {
  let a = isNum(o.min) ? o.min : lo;
  let b = isNum(o.max) ? o.max : hi;
  if (o.beginAtZero !== false) {
    if (!isNum(o.min)) a = Math.min(a, 0);
    if (!isNum(o.max)) b = Math.max(b, 0);
  }
  if (a > b) [a, b] = [b, a];
  const step = isNum(o.step) && o.step > 0 ? o.step : 0;
  if (!step) {
    const s = tngNiceScale(a, b, o.count ?? 5);
    // a fixed min or max wins over the rounded ends
    const min = isNum(o.min) ? o.min : s.min;
    const max = isNum(o.max) ? o.max : s.max;
    const ticks = s.ticks.filter((t) => t >= min - 1e-9 && t <= max + 1e-9);
    return { min, max, ticks: ticks.length ? ticks : [min, max] };
  }
  const min = isNum(o.min) ? o.min : Math.floor(a / step + 1e-9) * step;
  const max = isNum(o.max) ? o.max : Math.ceil(b / step - 1e-9) * step;
  const ticks: number[] = [];
  const dec = Math.max(0, -Math.floor(Math.log10(step)) + 1);
  for (let v = min, i = 0; v <= max + step / 2 && i < 500; v += step, i++) ticks.push(Number(v.toFixed(dec)));
  return { min, max: max <= min ? min + step : max, ticks };
}

/** Where a series draws its bar within a category band. */
export interface TngBarSlot {
  /** Index of the bar position within the band. */
  slot: number;
  /** Number of bar positions in the band. */
  slots: number;
}

/** Gives every bar series a position in the band: stacked bars with the same stack name share one, other bars sit side by side. Non-bar series get `null`. */
export function tngBarSlots(series: readonly { type: TngCartesianType; stack: string | null }[]): (TngBarSlot | null)[] {
  const keys: string[] = [];
  const slotOf = series.map((s, i) => {
    if (s.type !== 'bar') return -1;
    const k = s.stack !== null ? 's:' + s.stack : 'i:' + i;
    let at = keys.indexOf(k);
    if (at < 0) at = keys.push(k) - 1;
    return at;
  });
  return slotOf.map((s) => (s < 0 ? null : { slot: s, slots: keys.length }));
}

/** A point of a line, null for a gap. */
export type TngXY = { x: number; y: number } | null;

const r2 = (n: number): number => Math.round(n * 100) / 100;

/** Splits a list of points into runs without gaps. */
export function tngRuns(points: readonly TngXY[]): { x: number; y: number }[][] {
  const runs: { x: number; y: number }[][] = [];
  let cur: { x: number; y: number }[] = [];
  for (const p of points) {
    if (p) cur.push(p);
    else if (cur.length) {
      runs.push(cur);
      cur = [];
    }
  }
  if (cur.length) runs.push(cur);
  return runs;
}

/** Path commands (without the first move) through the points; `tension` 0 is a straight line, up to 1 a smooth curve (Catmull-Rom). */
function through(p: readonly { x: number; y: number }[], tension: number): string {
  let d = '';
  for (let i = 1; i < p.length; i++) {
    if (tension <= 0 || p.length < 3) {
      d += `L${r2(p[i].x)} ${r2(p[i].y)}`;
      continue;
    }
    const p0 = p[i - 2] ?? p[i - 1];
    const p1 = p[i - 1];
    const p2 = p[i];
    const p3 = p[i + 1] ?? p[i];
    const k = tension / 6;
    d += `C${r2(p1.x + (p2.x - p0.x) * k)} ${r2(p1.y + (p2.y - p0.y) * k)} ${r2(p2.x - (p3.x - p1.x) * k)} ${r2(p2.y - (p3.y - p1.y) * k)} ${r2(p2.x)} ${r2(p2.y)}`;
  }
  return d;
}

/** SVG path of a line; gaps (nulls) break it into separate pieces. */
export function tngLinePath(points: readonly TngXY[], tension = 0): string {
  return tngRuns(points)
    .map((run) => `M${r2(run[0].x)} ${r2(run[0].y)}` + through(run, tension))
    .join('');
}

/** SVG path of the filled area between a top line and a base line (same x positions); gaps break it into separate pieces. */
export function tngAreaPath(top: readonly TngXY[], base: readonly TngXY[], tension = 0): string {
  const runs = tngRuns(top);
  let at = 0;
  let d = '';
  for (const run of runs) {
    // find the matching run of the base by skipping the gaps in the same way
    while (at < top.length && !top[at]) at++;
    const b = base.slice(at, at + run.length).filter((p): p is { x: number; y: number } => !!p);
    at += run.length;
    const rev = [...b].reverse();
    if (!rev.length) continue;
    d += `M${r2(run[0].x)} ${r2(run[0].y)}` + through(run, tension) + `L${r2(rev[0].x)} ${r2(rev[0].y)}` + through(rev, tension) + 'Z';
  }
  return d;
}

/** Text alternative of the whole chart: counts, then the range of every series. */
export function tngCartesianSummary(categories: readonly string[], series: readonly { label: string; data: readonly (number | null)[] }[], format: (v: number) => string, i18n?: TngI18n): string {
  const n = categories.length;
  if (!n || !series.length) return '';
  const head = i18n
    ? tngText(i18n, 'tng.cartesianChart.summary', null, '{series} series, {count} categories.', { series: series.length, count: n })
    : `${series.length} series, ${n} categories.`;
  const parts = series.map((s) => {
    let best = -1;
    let lo = Infinity;
    let hi = -Infinity;
    s.data.forEach((v, i) => {
      if (!isNum(v) || i >= n) return;
      lo = Math.min(lo, v);
      if (v > hi) {
        hi = v;
        best = i;
      }
    });
    if (best < 0) return s.label;
    const text = i18n
      ? tngText(i18n, 'tng.cartesianChart.seriesRange', null, '{label}: from {min} to {max}, highest at {category}', { label: s.label, min: format(lo), max: format(hi), category: categories[best] })
      : `${s.label}: from ${format(lo)} to ${format(hi)}, highest at ${categories[best]}`;
    return text;
  });
  return head + ' ' + parts.join('; ') + '.';
}

/** Moves a keyboard position: `cur` null means nothing is focused yet. Returns the new category index, or the same one for a key that is not a move. */
export function tngStepIndex(cur: number | null, key: string, count: number, reverse = false): number | null {
  if (count <= 0) return null;
  const next = reverse ? 'ArrowUp' : 'ArrowRight';
  const prev = reverse ? 'ArrowDown' : 'ArrowLeft';
  if (key === next) return cur === null ? 0 : Math.min(count - 1, cur + 1);
  if (key === prev) return cur === null ? count - 1 : Math.max(0, cur - 1);
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return cur;
}
