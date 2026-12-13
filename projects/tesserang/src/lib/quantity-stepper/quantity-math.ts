/*
 * Pure helpers of the quantity stepper: clamping, stepping without floating point noise and reading typed text.
 */

/** Limits and step of a quantity. `null` means unbounded. */
export interface TngQuantityLimits {
  /** Smallest allowed quantity, or `null` for none. */
  min?: number | null;
  /** Largest allowed quantity, or `null` for none. */
  max?: number | null;
  /** Distance between two neighbouring quantities. */
  step?: number;
}

/** Number of decimal places a number is written with (`0.25` is 2, `5` is 0, `1e-7` is 7). */
export function tngQuantityDecimals(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const s = String(Math.abs(n)).toLowerCase();
  const [mant, ex] = s.split('e');
  const frac = (mant.split('.')[1] ?? '').length;
  return Math.max(0, frac - (ex ? Number(ex) : 0));
}

/** Rounds to the given number of decimals without the noise of binary floating point (`0.1 + 0.2` becomes `0.3`). */
export function tngRoundQuantity(n: number, decimals: number): number {
  if (!Number.isFinite(n)) return n;
  if (Math.abs(n) >= 1e15) return n;
  return Number(n.toFixed(Math.min(20, Math.max(0, decimals))));
}

/**
 * Forces a quantity into `min` and `max`. `NaN` and infinities become the lower limit, or 0 when there is none.
 *
 * @example
 * `tngClampQuantity(12, { min: 1, max: 10 })` is `10`.
 */
export function tngClampQuantity(value: number, limits: TngQuantityLimits = {}): number {
  const lo = limits.min ?? null;
  const hi = limits.max ?? null;
  let v = Number.isFinite(value) ? value : (lo ?? 0);
  if (lo !== null && v < lo) v = lo;
  if (hi !== null && v > hi) v = hi;
  return v;
}

/**
 * Moves a quantity by a number of steps (negative to go down), clamped to the limits. An empty quantity counts as the
 * lower limit (or 0) when stepping up and as 0 when stepping down.
 *
 * @example
 * `tngStepQuantity(0.1, 2, { step: 0.1 })` is `0.3`, not `0.30000000000000004`.
 */
export function tngStepQuantity(value: number | null | undefined, steps: number, limits: TngQuantityLimits = {}): number {
  const step = limits.step && limits.step > 0 ? limits.step : 1;
  const base = value === null || value === undefined || !Number.isFinite(value) ? 0 : value;
  const places = Math.max(tngQuantityDecimals(base), tngQuantityDecimals(step), tngQuantityDecimals(limits.min ?? 0));
  return tngClampQuantity(tngRoundQuantity(base + steps * step, places), limits);
}

/**
 * Reads typed text as a quantity. Accepts a comma as the decimal mark, ignores spaces and returns `null` for empty or
 * unreadable text. A lone minus sign or a trailing point is a half typed number and gives `null` too.
 *
 * @example
 * `tngParseQuantity('1,5')` is `1.5`.
 */
export function tngParseQuantity(text: string): number | null {
  let s = text.replace(/[\s ]/g, '');
  if (s === '' || s === '-' || s === '+') return null;
  if (!s.includes('.') && s.split(',').length === 2) s = s.replace(',', '.');
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) || s.endsWith('.')) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Text for a quantity: the plain decimal number without exponent and without grouping. `null` is an empty text. */
export function tngFormatQuantity(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  const places = tngQuantityDecimals(value);
  if (Math.abs(value) < 1e21) return places > 0 ? value.toFixed(Math.min(20, places)) : value.toFixed(0);
  return String(value);
}
