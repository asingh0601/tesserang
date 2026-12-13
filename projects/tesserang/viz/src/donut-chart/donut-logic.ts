/** One slice of {@link TngDonutChart}. */
export interface TngDonutSlice {
  /** Name of the slice. Duplicate names are allowed. */
  label: string;
  /** Size of the slice; must be zero or more. NaN and infinite values count as zero. */
  value: number;
  /** CSS colour; defaults to the categorical palette. */
  color?: string;
  /** Smaller slices that make up this one; the user can drill into them. */
  children?: TngDonutSlice[];
}

/** One angular segment returned by {@link tngDonutArcs}. Angles are degrees clockwise from 12 o'clock. */
export interface TngDonutArc {
  /** Index of the value in the input list. */
  index: number;
  /** The value used (0 for invalid input). */
  value: number;
  /** Share of the total, 0 to 1. */
  fraction: number;
  /** Start angle. */
  start: number;
  /** End angle; the last non-empty arc ends exactly at `start + sweep`. */
  end: number;
  /** Size of the arc in degrees (rounded to a thousandth). */
  angle: number;
  /** Middle angle. */
  mid: number;
}

/** Options of {@link tngDonutArcs}. */
export interface TngDonutArcOptions {
  /** Angle of the first arc's start (default 0, the top). */
  startAngle?: number;
  /** Total angle covered (default 360). */
  sweep?: number;
}

const clean = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

/**
 * Splits a circle into arcs proportional to `values`. Angles are rounded to a thousandth of a degree with the largest
 * remainder method, so they always add up to exactly the sweep (360 by default). Zero, negative, NaN and infinite values
 * get an empty arc; when nothing is positive every arc is empty.
 */
export function tngDonutArcs(values: readonly number[], options: TngDonutArcOptions = {}): TngDonutArc[] {
  const start0 = options.startAngle ?? 0;
  const sweep = options.sweep ?? 360;
  const vals = values.map(clean);
  const total = vals.reduce((a, b) => a + b, 0);
  const units = Math.round(sweep * 1000);
  const raw = vals.map((v) => (total > 0 ? (v / total) * units : 0));
  const base = raw.map(Math.floor);
  let left = total > 0 ? units - base.reduce((a, b) => a + b, 0) : 0;
  const order = raw
    .map((r, i) => ({ i, f: r - Math.floor(r), pos: vals[i] > 0 }))
    .filter((o) => o.pos)
    .sort((a, b) => b.f - a.f || a.i - b.i);
  for (let k = 0; left > 0 && order.length; k = (k + 1) % order.length) {
    base[order[k].i]++;
    left--;
  }
  const out: TngDonutArc[] = [];
  let acc = 0;
  vals.forEach((v, i) => {
    const s = start0 + acc / 1000;
    acc += base[i];
    const e = start0 + acc / 1000;
    out.push({ index: i, value: v, fraction: total > 0 ? v / total : 0, start: s, end: e, angle: base[i] / 1000, mid: (s + e) / 2 });
  });
  return out;
}

/**
 * Chooses which positive values are too small to draw on their own: those whose share of the total is under
 * `minAngle` degrees. Returns the indexes to group; fewer than two never group (one small slice stays itself).
 */
export function tngDonutGroup(values: readonly number[], minAngle: number): number[] {
  const vals = values.map(clean);
  const total = vals.reduce((a, b) => a + b, 0);
  if (total <= 0 || !(minAngle > 0)) return [];
  const small: number[] = [];
  vals.forEach((v, i) => {
    if (v > 0 && (v / total) * 360 < minAngle) small.push(i);
  });
  return small.length >= 2 ? small : [];
}

const f2 = (n: number): number => Math.round(n * 100) / 100;

/** Point on a circle; angle in degrees clockwise from the top. */
export function tngDonutPoint(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
  const a = (deg * Math.PI) / 180;
  return { x: f2(cx + r * Math.sin(a)), y: f2(cy - r * Math.cos(a)) };
}

/**
 * SVG path of a ring segment between two angles. `gap` degrees are cut off the ends (never more than 40% of the arc).
 * A full circle is drawn as a closed ring (use `fill-rule: evenodd`). An empty arc gives an empty string.
 */
export function tngDonutPath(cx: number, cy: number, outer: number, inner: number, start: number, end: number, gap = 0): string {
  const span = end - start;
  if (!(span > 0) || !(outer > 0)) return '';
  const ri = Math.max(0, Math.min(inner, outer));
  if (span >= 359.99) {
    const o = (r: number, sweepFlag: number): string => `M${f2(cx)} ${f2(cy - r)}A${r} ${r} 0 1 ${sweepFlag} ${f2(cx)} ${f2(cy + r)}A${r} ${r} 0 1 ${sweepFlag} ${f2(cx)} ${f2(cy - r)}Z`;
    return ri > 0 ? o(outer, 1) + o(ri, 0) : o(outer, 1);
  }
  const g = Math.max(0, Math.min(gap, span * 0.4));
  const s = start + g / 2;
  const e = end - g / 2;
  const large = e - s > 180 ? 1 : 0;
  const a = tngDonutPoint(cx, cy, outer, s);
  const b = tngDonutPoint(cx, cy, outer, e);
  if (ri <= 0) return `M${cx} ${cy}L${a.x} ${a.y}A${outer} ${outer} 0 ${large} 1 ${b.x} ${b.y}Z`;
  const c = tngDonutPoint(cx, cy, ri, e);
  const d = tngDonutPoint(cx, cy, ri, s);
  return `M${a.x} ${a.y}A${outer} ${outer} 0 ${large} 1 ${b.x} ${b.y}L${c.x} ${c.y}A${ri} ${ri} 0 ${large} 0 ${d.x} ${d.y}Z`;
}

/** Result of {@link tngDonutValidate}. */
export interface TngDonutValidation {
  /** Message about the first negative value found (any depth), or null when the data is usable. */
  error: string | null;
  /** Number of NaN or infinite values that are treated as zero. */
  ignored: number;
}

/** Checks a slice tree: a negative value is an error (message from `template` with `{label}` and `{value}`); NaN and infinity are counted. */
export function tngDonutValidate(
  slices: readonly TngDonutSlice[] | null | undefined,
  template = 'The slice "{label}" has a negative value ({value}). Values must be zero or more.',
): TngDonutValidation {
  let error: string | null = null;
  let ignored = 0;
  const walk = (list: readonly TngDonutSlice[], depth: number): void => {
    for (const s of list) {
      if (typeof s?.value === 'number') {
        if (Number.isNaN(s.value) || !Number.isFinite(s.value)) {
          if (!(s.value < 0)) ignored++;
          else if (!error) error = template.replace('{label}', String(s.label)).replace('{value}', String(s.value));
        } else if (s.value < 0 && !error) {
          error = template.replace('{label}', String(s.label)).replace('{value}', String(s.value));
        }
      } else ignored++;
      if (s?.children && depth < 50) walk(s.children, depth + 1);
    }
  };
  walk(slices ?? [], 0);
  return { error, ignored };
}

/** One row of a donut level: a legend entry and, when it has a share, a drawn arc. */
export interface TngDonutRow {
  /** Stable key within the level: the index, or `other`. */
  key: string;
  /** Position in the source list, or -1 for the grouped "Other" row. */
  source: number;
  /** Name. */
  label: string;
  /** Value (for "Other" the sum of its members). */
  value: number;
  /** Custom colour of the slice, if any. */
  color: string | null;
  /** Slices to drill into (for "Other" its members), or null. */
  children: TngDonutSlice[] | null;
  /** True for the grouped row. */
  other: boolean;
  /** True when the user switched it off in the legend. */
  hidden: boolean;
  /** Share of the shown total, 0 to 100. */
  percent: number;
  /** The drawn arc, or null when hidden or empty. */
  arc: TngDonutArc | null;
}

/** A computed level of the chart. */
export interface TngDonutLevel {
  /** Legend rows in order. */
  rows: TngDonutRow[];
  /** Rows that have an arc. */
  drawn: TngDonutRow[];
  /** Sum of every row. */
  total: number;
  /** Sum of the rows that are not hidden. */
  shown: number;
}

/** Options of {@link tngDonutLevel}. */
export interface TngDonutLevelOptions {
  /** Smallest angle in degrees a slice may have before it is grouped into "Other" (0 turns grouping off). */
  minAngle?: number;
  /** Name of the grouped row. */
  otherLabel?: string;
  /** Keys of the rows to leave out. */
  hidden?: ReadonlySet<string>;
  /** Gap between slices is applied when drawing; the start angle of the first slice. */
  startAngle?: number;
}

/** Turns a list of slices into legend rows and arcs: small slices are grouped, hidden ones left out, angles sum to 360. */
export function tngDonutLevel(slices: readonly TngDonutSlice[], options: TngDonutLevelOptions = {}): TngDonutLevel {
  const hidden = options.hidden ?? new Set<string>();
  const values = slices.map((s) => clean(s.value));
  const grouped = new Set(tngDonutGroup(values, options.minAngle ?? 0));
  const rows: TngDonutRow[] = [];
  slices.forEach((s, i) => {
    if (grouped.has(i)) return;
    rows.push({
      key: String(i),
      source: i,
      label: String(s.label ?? ''),
      value: values[i],
      color: s.color ?? null,
      children: s.children?.length ? s.children : null,
      other: false,
      hidden: hidden.has(String(i)),
      percent: 0,
      arc: null,
    });
  });
  if (grouped.size) {
    const members = [...grouped].map((i) => slices[i]);
    rows.push({
      key: 'other',
      source: -1,
      label: options.otherLabel ?? 'Other',
      value: members.reduce((a, s) => a + clean(s.value), 0),
      color: null,
      children: members,
      other: true,
      hidden: hidden.has('other'),
      percent: 0,
      arc: null,
    });
  }
  const total = rows.reduce((a, r) => a + r.value, 0);
  const visible = rows.filter((r) => !r.hidden && r.value > 0);
  const shown = visible.reduce((a, r) => a + r.value, 0);
  const arcs = tngDonutArcs(visible.map((r) => r.value), { startAngle: options.startAngle });
  visible.forEach((r, k) => {
    r.arc = arcs[k];
    r.percent = shown > 0 ? (r.value / shown) * 100 : 0;
  });
  return { rows, drawn: visible, total, shown };
}

/** Short percent text: `42%`, `3.5%`, `<0.1%` (never rounds a non-zero share to 0%). */
export function tngDonutPercent(percent: number): string {
  if (!Number.isFinite(percent) || percent <= 0) return '0%';
  if (percent < 0.1) return '<0.1%';
  return `${Math.round(percent * 10) / 10}%`;
}

/** Next index for an arrow key among `count` slices (wraps around); null for other keys. Home and End jump to the ends. */
export function tngDonutNav(index: number, key: string, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (index + 1) % count;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (index - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
