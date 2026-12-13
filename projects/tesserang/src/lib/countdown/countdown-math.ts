/** A unit shown by the countdown. */
export type CountdownUnit = 'days' | 'hours' | 'minutes' | 'seconds';

/** Plural forms of a unit label, keyed by `Intl.PluralRules` category (`other` is the fallback). */
export type CountdownUnitLabel = Partial<Record<Intl.LDMLPluralRule, string>>;

/** Labels for every unit. */
export type CountdownLabels = Record<CountdownUnit, CountdownUnitLabel>;

/** The remaining (or elapsed) time split into units. */
export interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** True when the target is in the past (the parts then hold the elapsed time). */
  negative: boolean;
  /** Absolute difference in milliseconds. */
  totalMs: number;
}

export const COUNTDOWN_UNITS: CountdownUnit[] = ['days', 'hours', 'minutes', 'seconds'];

export const DEFAULT_COUNTDOWN_LABELS: CountdownLabels = {
  days: { one: 'day', other: 'days' },
  hours: { one: 'hour', other: 'hours' },
  minutes: { one: 'minute', other: 'minutes' },
  seconds: { one: 'second', other: 'seconds' },
};

const SIZE: Record<CountdownUnit, number> = { days: 86_400_000, hours: 3_600_000, minutes: 60_000, seconds: 1000 };

/** Turns a Date, ISO string or epoch number into epoch milliseconds, or null when it is not a valid moment. */
export function parseTarget(v: Date | string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === '') return null;
  const ms = v instanceof Date ? v.getTime() : typeof v === 'number' ? v : new Date(v).getTime();
  return Number.isFinite(ms) ? ms : null;
}

/** Adds whole calendar days in local time (a day across a daylight-saving change is not always 24 hours). */
export function addCalendarDays(ms: number, n: number): number {
  const d = new Date(ms);
  d.setDate(d.getDate() + n);
  return d.getTime();
}

/** Number of whole calendar days that fit between two moments (`from` <= `to`), in local time. */
export function calendarDaysBetween(fromMs: number, toMs: number): number {
  if (toMs <= fromMs) return 0;
  let d = Math.floor((toMs - fromMs) / SIZE.days);
  while (addCalendarDays(fromMs, d + 1) <= toMs) d++;
  while (d > 0 && addCalendarDays(fromMs, d) > toMs) d--;
  return d;
}

/**
 * Splits the span between two moments into the given units. The largest shown unit absorbs the rest
 * (hidden days become extra hours). With `calendar`, days are local calendar days, so a span across a
 * daylight-saving change still reads "2 days 0 hours" rather than "1 day 23 hours".
 */
export function splitRemaining(
  fromMs: number,
  toMs: number,
  units: readonly CountdownUnit[] = COUNTDOWN_UNITS,
  calendar = true,
): CountdownParts {
  const negative = toMs < fromMs;
  const a = Math.min(fromMs, toMs);
  const b = Math.max(fromMs, toMs);
  const diff = b - a;
  const has = new Set(units);
  const out: CountdownParts = { days: 0, hours: 0, minutes: 0, seconds: 0, negative, totalMs: diff };
  let rem = diff;
  if (has.has('days')) {
    if (calendar) {
      out.days = calendarDaysBetween(a, b);
      rem = b - addCalendarDays(a, out.days);
    } else {
      out.days = Math.floor(diff / SIZE.days);
      rem = diff - out.days * SIZE.days;
    }
  }
  for (const u of ['hours', 'minutes', 'seconds'] as const) {
    if (!has.has(u)) continue;
    const v = Math.floor(rem / SIZE[u]);
    out[u] = v;
    rem -= v * SIZE[u];
  }
  return out;
}

/** Which units a format string uses (`{d}`, `{hh}`, `{m}`, `{ss}` ...). */
export function unitsInFormat(format: string): CountdownUnit[] {
  const found = new Set<CountdownUnit>();
  for (const m of format.matchAll(/\{(d|h|m|s)\1?\}/g)) {
    found.add(m[1] === 'd' ? 'days' : m[1] === 'h' ? 'hours' : m[1] === 'm' ? 'minutes' : 'seconds');
  }
  return COUNTDOWN_UNITS.filter((u) => found.has(u));
}

/** Replaces the tokens `{d} {dd} {h} {hh} {m} {mm} {s} {ss}` (double letter pads to two digits). */
export function formatRemaining(parts: CountdownParts, format: string): string {
  const val: Record<string, number> = { d: parts.days, h: parts.hours, m: parts.minutes, s: parts.seconds };
  return format.replace(/\{(d|h|m|s)(\1)?\}/g, (_m, k: string, dbl: string | undefined) =>
    dbl ? String(val[k]).padStart(2, '0') : String(val[k]),
  );
}

/** The label of a unit for a count, using the locale's plural rules (falls back to `other`, then English). */
export function pluralLabel(unit: CountdownUnit, n: number, labels: Partial<CountdownLabels> | null | undefined, locale?: string): string {
  let cat: Intl.LDMLPluralRule = n === 1 ? 'one' : 'other';
  try {
    cat = new Intl.PluralRules(locale || undefined).select(n);
  } catch {
    /* unknown locale: keep the English rule */
  }
  const l = labels?.[unit] ?? DEFAULT_COUNTDOWN_LABELS[unit];
  return l[cat] ?? l.other ?? DEFAULT_COUNTDOWN_LABELS[unit].other ?? unit;
}
