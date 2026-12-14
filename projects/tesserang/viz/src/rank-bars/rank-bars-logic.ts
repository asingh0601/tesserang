/** One row of {@link TngRankBars}. */
export interface TngRankItem {
  /** Name printed on the left. */
  label: string;
  /** The amount; the bar length is its share of the largest value (or of `max`). */
  value: number;
  /** Text printed on the right instead of the formatted value, for example `$1,200 (38%)`. */
  valueText?: string;
  /** A tone name (`primary`, `success`, `warning`, `danger`, `info`, `neutral`) or any CSS colour. */
  color?: string;
  /** Any data you want back in the `itemClick` event. */
  data?: unknown;
}

/** A row prepared for drawing. */
export interface TngRankRow {
  item: TngRankItem;
  /** Position in the original list. */
  index: number;
  /** Bar length as a percentage, 0 to 100. */
  percent: number;
}

/** Sorts, limits and measures the rows: `percent` is the share of `max`, or of the largest value when `max` is 0 or not given. Negative and non-numeric values count as 0. */
export function tngRankRows(items: readonly TngRankItem[], sort: 'none' | 'desc' | 'asc' = 'none', limit = 0, max = 0): TngRankRow[] {
  const safe = (v: number): number => (Number.isFinite(v) && v > 0 ? v : 0);
  let rows = items.map((item, index) => ({ item, index, percent: 0 }));
  if (sort !== 'none') rows = [...rows].sort((a, b) => (sort === 'desc' ? safe(b.item.value) - safe(a.item.value) : safe(a.item.value) - safe(b.item.value)));
  if (limit > 0) rows = rows.slice(0, limit);
  const top = max > 0 ? max : rows.reduce((m, r) => Math.max(m, safe(r.item.value)), 0);
  return rows.map((r) => ({ ...r, percent: top > 0 ? Math.min(100, (safe(r.item.value) / top) * 100) : 0 }));
}
