/** One goal of {@link TngProgressRings}. */
export interface TngRingGoal {
  /** Name of the goal. Duplicate names are allowed. */
  label: string;
  /** Progress so far; must be zero or more. */
  value: number;
  /** The amount that counts as 100%; must be more than zero. */
  target: number;
  /** CSS colour of the ring; defaults to the categorical palette. */
  color?: string;
  /** Unit written after the figures, for example `kcal` or `min`. */
  unit?: string;
}

/** Radius and stroke of one ring, from {@link tngRingsGeometry}. */
export interface TngRingGeometry {
  /** Radius of the ring's centre line. */
  radius: number;
  /** Width of the ring. */
  stroke: number;
  /** Length of the circle (`2 * PI * radius`). */
  circumference: number;
}

/** Options of {@link tngRingsGeometry}. */
export interface TngRingsGeometryOptions {
  /** Widest ring (default 16). */
  maxStroke?: number;
  /** Thinnest ring (default 3). */
  minStroke?: number;
  /** Space between rings (default 4). */
  gap?: number;
  /** Share of the radius kept free in the middle (default 0.3). */
  hole?: number;
}

/**
 * Sizes concentric rings inside a square of side `size`. Ring 0 is the outermost. The stroke shrinks as rings are
 * added (between `minStroke` and `maxStroke`) so the middle keeps `hole` of the radius free.
 */
export function tngRingsGeometry(count: number, size: number, options: TngRingsGeometryOptions = {}): TngRingGeometry[] {
  const n = Math.max(0, Math.floor(count));
  if (n === 0 || !(size > 0) || !Number.isFinite(size)) return [];
  // NaN or Infinity from a bad input would turn every radius into NaN; use the default instead
  const fin = (v: number | undefined, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? v : d);
  const gap = Math.max(0, fin(options.gap, 4));
  const minS = Math.max(0.5, fin(options.minStroke, 3));
  const maxS = Math.max(minS, fin(options.maxStroke, 16));
  const hole = Math.max(0, Math.min(0.9, fin(options.hole, 0.3)));
  const half = size / 2 - 1;
  const room = half * (1 - hole);
  const stroke = Math.max(minS, Math.min(maxS, room / n - gap));
  const out: TngRingGeometry[] = [];
  for (let i = 0; i < n; i++) {
    const radius = Math.max(0.5, half - stroke / 2 - i * (stroke + gap));
    out.push({ radius: round2(radius), stroke: round2(stroke), circumference: round2(2 * Math.PI * radius) });
  }
  return out;
}

/** Progress of one goal, from {@link tngRingsProgress}. */
export interface TngRingProgress {
  /** False when the value or target is unusable (negative, NaN, infinite, or a target of 0 or less). */
  valid: boolean;
  /** `value / target` (0 when invalid, capped at 10000). */
  fraction: number;
  /** Whole percent (`fraction * 100`, rounded). */
  percent: number;
  /** Share of the first lap to draw, 0 to 1. */
  first: number;
  /** Share of the second lap to draw, 0 to 1, when the goal is beaten. */
  second: number;
  /** True when the value is above the target. */
  over: boolean;
  /** Number of laps needed: 1 up to the target, 2 up to double and so on. */
  laps: number;
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

/** Computes the fraction, laps and drawn shares of one goal. Invalid input never throws and draws nothing. */
export function tngRingsProgress(value: number, target: number): TngRingProgress {
  const ok = typeof value === 'number' && typeof target === 'number' && Number.isFinite(value) && Number.isFinite(target) && value >= 0 && target > 0;
  if (!ok) return { valid: false, fraction: 0, percent: 0, first: 0, second: 0, over: false, laps: 0 };
  const f = Math.min(10000, value / target);
  return {
    valid: true,
    fraction: f,
    percent: Math.round(f * 100),
    first: Math.min(1, f),
    second: f > 1 ? Math.min(1, f - 1) : 0,
    over: f > 1,
    laps: f <= 1 ? 1 : Math.ceil(f),
  };
}

/** Dash pattern that draws `share` (0 to 1) of a circle: `"<length> <circumference>"`. Returns `0 <circumference>` for nothing. */
export function tngRingsDash(share: number, circumference: number): string {
  const s = Number.isFinite(share) ? Math.max(0, Math.min(1, share)) : 0;
  return `${round2(s * circumference)} ${round2(circumference)}`;
}

/** Average completion of the valid goals, each capped at 100%, as a whole percent (0 for no valid goal). */
export function tngRingsOverall(goals: readonly { value: number; target: number }[]): number {
  const ps = goals.map((g) => tngRingsProgress(g.value, g.target)).filter((p) => p.valid);
  if (!ps.length) return 0;
  return Math.round((ps.reduce((a, p) => a + p.first, 0) / ps.length) * 100);
}

/** Text of a percentage that stays readable for huge values: `75%`, `250%`, `>9999%`. */
export function tngRingsPercentText(p: TngRingProgress): string {
  if (!p.valid) return '—';
  return p.percent > 9999 ? '>9999%' : `${p.percent}%`;
}
