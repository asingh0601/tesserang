/** How a KPI value is formatted. */
export type TngKpiValueStyle = 'number' | 'currency' | 'percent';

/** Whether a rise or a fall of a KPI is good news; `neutral` never colours the change. */
export type TngKpiGoodWhen = 'up' | 'down' | 'neutral';

/** Colour meaning of a KPI card. */
export type TngKpiTone = 'default' | 'success' | 'warning' | 'danger' | 'info';

/** One KPI card of {@link TngKpiGrid}. */
export interface TngKpiItem {
  /** Stable unique id; used by the `order` model. Falls back to the title (duplicates get a suffix). */
  id?: string;
  /** Caption of the metric. */
  title: string;
  /** The value: a number is formatted with `Intl`, a string is shown as it is, null shows a dash. */
  value: number | string | null;
  /** How a numeric value is formatted (default `number`). */
  format?: TngKpiValueStyle;
  /** ISO currency code for the `currency` format (default USD). */
  currency?: string;
  /** Exact number of fraction digits shown (for example 2 prints `$1,200.00`); by default up to 2, none forced. */
  fractionDigits?: number;
  /** Unit written after the value in a smaller size, for example `ms` or `users`. */
  unit?: string;
  /** Change since the last period; shown with its sign, arrow and good/bad colour. */
  delta?: number | null;
  /** Unit written after the change (default `%`). */
  deltaUnit?: string;
  /** Text after the change, for example `vs last month`. */
  deltaLabel?: string;
  /** Whether a rise is good (`up`, default), a fall is good (`down`) or neither (`neutral`). */
  goodWhen?: TngKpiGoodWhen;
  /** Values of the small trend chart. */
  spark?: readonly (number | null)[];
  /** Makes the title a link to this address. */
  link?: string;
  /** Shows a skeleton instead of the figures. */
  loading?: boolean;
  /** Shows this message (and a retry button) instead of the figures. */
  error?: string;
  /** Colour meaning of the card: default, success, warning, danger or info; it tints the left edge and the value. */
  tone?: TngKpiTone;
  /** A small line of text under the figures, for example `Updated 5 minutes ago`. */
  note?: string;
  /** Any CSS colour for the left edge and the value; it wins over `tone`. */
  accent?: string;
}

/** Result of {@link tngKpiDelta}. */
export interface TngKpiDelta {
  /** Direction of the change. */
  direction: 'up' | 'down' | 'flat';
  /** Whether the change is good, bad or neither for this metric. */
  tone: 'good' | 'bad' | 'neutral';
  /** Display text with sign, for example `+4.2%`. */
  text: string;
}

/** Options of {@link tngKpiFormat}. */
export interface TngKpiFormatOptions {
  /** BCP 47 locale (default the browser's, or en-US). */
  locale?: string;
  /** Number, currency or percent (a percent value of 0.25 prints 25%). */
  style?: TngKpiValueStyle;
  /** ISO currency code for the currency style. */
  currency?: string;
  /** Short notation such as 1.2K or 3.4M. */
  compact?: boolean;
  /** Most fraction digits (default 2, or 1 when compact). */
  maximumFractionDigits?: number;
  /** Fewest fraction digits (default 0; use 2 to print `$1,200.00`). It never exceeds the most digits. */
  minimumFractionDigits?: number;
}

/** Texts spoken by the live region; `{title}`, `{position}` and `{total}` are replaced. */
export interface TngKpiMessages {
  /** Said when a card is picked up. */
  pickedUp: string;
  /** Said after each step while a card is picked up. */
  moved: string;
  /** Said when the card is dropped. */
  dropped: string;
  /** Said when the move is cancelled. */
  cancelled: string;
}

/** English defaults of {@link TngKpiMessages}. */
export const TNG_KPI_MESSAGES: Readonly<TngKpiMessages> = {
  pickedUp: 'Picked up {title}, position {position} of {total}. Use the arrow keys to move it, Space to drop, Escape to cancel.',
  moved: '{title}, position {position} of {total}.',
  dropped: 'Dropped {title} at position {position} of {total}.',
  cancelled: 'Move cancelled. {title} is back at position {position} of {total}.',
};

/** Replaces `{name}` placeholders in a text; unknown names stay as they are. */
export function tngKpiFill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(o: TngKpiFormatOptions): Intl.NumberFormat {
  const key = JSON.stringify([o.locale, o.style, o.currency, o.compact, o.maximumFractionDigits, o.minimumFractionDigits]);
  let f = formatters.get(key);
  if (f) return f;
  const opts: Intl.NumberFormatOptions = {
    style: o.style === 'currency' ? 'currency' : o.style === 'percent' ? 'percent' : 'decimal',
    maximumFractionDigits: o.maximumFractionDigits ?? (o.compact ? 1 : 2),
  };
  if (o.style === 'currency') {
    opts.currency = o.currency || 'USD';
    opts.minimumFractionDigits = 0;
  }
  if (o.minimumFractionDigits !== undefined) {
    opts.minimumFractionDigits = o.minimumFractionDigits;
    if (opts.maximumFractionDigits! < o.minimumFractionDigits) opts.maximumFractionDigits = o.minimumFractionDigits;
  }
  if (o.compact) opts.notation = 'compact';
  try {
    f = new Intl.NumberFormat(o.locale, opts);
  } catch {
    try {
      f = new Intl.NumberFormat('en-US', { ...opts, currency: o.style === 'currency' ? 'USD' : undefined });
    } catch {
      f = new Intl.NumberFormat('en-US');
    }
  }
  if (formatters.size > 200) formatters.clear();
  formatters.set(key, f);
  return f;
}

/** Formats a KPI value; null, NaN and infinite numbers give an em dash, strings pass through. */
export function tngKpiFormat(value: number | string | null | undefined, options: TngKpiFormatOptions = {}): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'string') return value;
  if (!Number.isFinite(value)) return '—';
  return formatterFor(options).format(value);
}

/** Describes a change: direction, whether it is good or bad for the metric, and its signed text. Returns null for NaN, infinite or missing input. */
export function tngKpiDelta(
  delta: number | null | undefined,
  goodWhen: TngKpiGoodWhen = 'up',
  unit = '%',
  locale?: string,
): TngKpiDelta | null {
  if (delta === null || delta === undefined || !Number.isFinite(delta)) return null;
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const tone = direction === 'flat' || goodWhen === 'neutral' ? 'neutral' : direction === goodWhen ? 'good' : 'bad';
  const num = formatterFor({ locale, maximumFractionDigits: 2, compact: Math.abs(delta) >= 1e6 }).format(Math.abs(delta));
  const sign = direction === 'up' ? '+' : direction === 'down' ? '−' : '';
  return { direction, tone, text: `${sign}${num}${unit}` };
}

/** Number of columns that fit in `width` pixels for a minimum card width and a gap (at least 1, at most `max`). */
export function tngKpiColumns(width: number, minCard: number, gap: number, max = 12): number {
  if (!Number.isFinite(width) || width <= 0) return 1;
  const min = Math.max(1, minCard);
  return Math.max(1, Math.min(max, Math.floor((width + gap) / (min + gap))));
}

/** Makes ids unique by suffixing duplicates (`a`, `a#2`, `a#3`). */
export function tngKpiUniqueIds(ids: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return ids.map((id) => {
    const n = (seen.get(id) ?? 0) + 1;
    seen.set(id, n);
    return n === 1 ? id : `${id}#${n}`;
  });
}

/** Applies a saved order to the current ids: unknown ids are dropped, missing ones are appended in their own order, repeats are ignored. */
export function tngKpiNormalizeOrder(ids: readonly string[], order: readonly string[] | null | undefined): string[] {
  const known = new Set(ids);
  const out: string[] = [];
  const used = new Set<string>();
  for (const id of order ?? []) {
    if (known.has(id) && !used.has(id)) {
      used.add(id);
      out.push(id);
    }
  }
  for (const id of ids) if (!used.has(id)) out.push(id);
  return out;
}

/** Returns a new order with `id` moved to `toIndex` (clamped). Unknown ids leave the order unchanged. */
export function tngKpiMove(order: readonly string[], id: string, toIndex: number): string[] {
  const from = order.indexOf(id);
  if (from < 0) return order.slice();
  const next = order.slice();
  next.splice(from, 1);
  const to = Math.max(0, Math.min(Number.isFinite(toIndex) ? Math.trunc(toIndex) : from, next.length));
  next.splice(to, 0, id);
  return next;
}

/**
 * Index reached from `index` by an arrow key in a grid of `cols` columns and `count` cards, or null when the key does
 * not move (an edge) or is not a navigation key. Home and End jump to the ends.
 */
export function tngKpiStep(index: number, key: string, cols: number, count: number): number | null {
  if (count <= 0) return null;
  const c = Math.max(1, cols);
  let to = index;
  switch (key) {
    case 'ArrowLeft':
      to = index - 1;
      break;
    case 'ArrowRight':
      to = index + 1;
      break;
    case 'ArrowUp':
      to = index - c;
      break;
    case 'ArrowDown':
      to = index + c;
      break;
    case 'Home':
      to = 0;
      break;
    case 'End':
      to = count - 1;
      break;
    default:
      return null;
  }
  to = Math.max(0, Math.min(count - 1, to));
  return to === index ? null : to;
}
