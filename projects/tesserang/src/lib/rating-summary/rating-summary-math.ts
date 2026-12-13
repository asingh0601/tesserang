/** Counts of ratings per star: index 0 is one star. */
export interface RatingStats {
  /** Whole-number count for each star, one star first. */
  counts: number[];
  total: number;
  /** Average star value (0 when there are no ratings). */
  average: number;
  /** Share of each star in percent, unrounded (0 when there are no ratings). */
  percents: number[];
}

/** Largest count taken per star; keeps sums and percentages finite. */
const MAX_COUNT = 1e12;
/** Largest number of stars drawn. */
export const MAX_STARS = 50;

function cleanCount(v: unknown): number {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, MAX_COUNT) : 0;
}

/**
 * Builds the statistics from a `{1: n, 2: n ...}` object or from a list of ratings. Bad values (negative, NaN,
 * text, fractions) are cleaned: counts are floored and invalid ones count as 0; ratings are rounded and ignored
 * when outside 1 to `max`.
 */
export function computeRatingStats(
  counts: Record<string | number, unknown> | null | undefined,
  ratings: readonly unknown[] | null | undefined,
  max = 5,
): RatingStats {
  const m = Math.min(MAX_STARS, Math.max(1, Math.floor(max) || 5));
  const c = new Array<number>(m).fill(0);
  if (counts) {
    for (let s = 1; s <= m; s++) c[s - 1] = cleanCount(counts[s]);
  } else if (ratings) {
    for (const r of ratings) {
      const s = Math.round(Number(r));
      if (Number.isFinite(s) && s >= 1 && s <= m) c[s - 1]++;
    }
  }
  const total = c.reduce((a, b) => a + b, 0);
  const sum = c.reduce((a, n, i) => a + n * (i + 1), 0);
  return { counts: c, total, average: total ? sum / total : 0, percents: c.map((n) => (total ? (n / total) * 100 : 0)) };
}
