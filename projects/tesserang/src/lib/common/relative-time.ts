/** A point in time as a Date, an epoch in milliseconds or a date string. */
export type TngTimeValue = Date | string | number;

/** Converts a time value to epoch milliseconds, or NaN when it cannot be read. */
export function tngTimeMs(v: TngTimeValue | null | undefined): number {
  if (v === null || v === undefined) return NaN;
  return v instanceof Date ? v.getTime() : new Date(v).getTime();
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 86400],
  ['month', 30 * 86400],
  ['week', 7 * 86400],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];

/** "5 minutes ago", "yesterday", "in 2 hours" with Intl.RelativeTimeFormat; falls back to the ISO date when unreadable. */
export function tngRelativeTime(value: TngTimeValue, now: number, locale?: string): string {
  const t = tngTimeMs(value);
  if (Number.isNaN(t)) return '';
  const seconds = Math.round((t - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  const abs = Math.abs(seconds);
  for (const [unit, size] of UNITS) {
    if (abs >= size) return rtf.format(Math.trunc(seconds / size), unit);
  }
  return rtf.format(seconds, 'second');
}

/** The full local date and time for a title attribute. */
export function tngFullDate(value: TngTimeValue, locale?: string): string {
  const t = tngTimeMs(value);
  if (Number.isNaN(t)) return '';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeStyle: 'short' }).format(t);
}

/** Local midnight of the given moment, in epoch milliseconds. */
export function tngStartOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** 0 for today, 1 for yesterday, larger for older, negative for the future. */
export function tngDayDiff(value: TngTimeValue, now: number): number {
  const t = tngTimeMs(value);
  if (Number.isNaN(t)) return Number.MAX_SAFE_INTEGER;
  const a = new Date(tngStartOfDay(now));
  const b = new Date(tngStartOfDay(t));
  return Math.round((a.getTime() - b.getTime() - (a.getTimezoneOffset() - b.getTimezoneOffset()) * 60000) / 86400000);
}
