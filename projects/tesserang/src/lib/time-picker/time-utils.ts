/** A time of day on a 24 hour clock. */
export interface TngTimeParts {
  /** Hour, 0 to 23. */
  h: number;
  /** Minute, 0 to 59. */
  m: number;
  /** Second, 0 to 59. */
  s: number;
}

/** How a time picker reads and writes its value: a `Date` (only the time is used) or a 24 hour string `'HH:mm'` / `'HH:mm:ss'`. */
export type TngTimeValueType = 'date' | 'string';

const pad = (n: number) => String(n).padStart(2, '0');

/** Seconds since midnight. */
export function tngTimeToSeconds(p: TngTimeParts): number {
  return p.h * 3600 + p.m * 60 + p.s;
}

/** The time of day for a number of seconds since midnight (clamped to the day). */
export function tngSecondsToTime(total: number): TngTimeParts {
  const t = Math.max(0, Math.min(86399, Math.round(total)));
  return { h: Math.floor(t / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

/** Time parts of a `Date` (local time), or null for an invalid date. */
export function tngTimeFromDate(d: Date): TngTimeParts | null {
  return isNaN(d.getTime()) ? null : { h: d.getHours(), m: d.getMinutes(), s: d.getSeconds() };
}

/**
 * Parses a time leniently: `'14:05'`, `'14:05:30'`, `'9:30 pm'`, `'9.30pm'`, `'930pm'`, `'0930'`, `'9 pm'`, `'12am'`.
 * Returns null when the text is not a valid time. A bare number is read as hours.
 */
export function tngParseTime(text: string): TngTimeParts | null {
  const m = /^(\d{1,2})(?:[:.h\s])?(\d{2})?(?:[:.])?(\d{2})?\s*([ap])?\.?(?:m)?\.?$/i.exec(text.trim());
  if (!m) return null;
  let h = +m[1];
  const min = m[2] === undefined ? 0 : +m[2];
  const sec = m[3] === undefined ? 0 : +m[3];
  const mer = m[4]?.toLowerCase();
  if (min > 59 || sec > 59) return null;
  if (mer) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (mer === 'p' ? 12 : 0);
  } else if (h > 23) {
    return null;
  }
  return { h, m: min, s: sec };
}

/** Formats a time as `'HH:mm'` or `'HH:mm:ss'` (24 hour). */
export function tngFormatTime24(p: TngTimeParts, seconds = false): string {
  return `${pad(p.h)}:${pad(p.m)}${seconds ? ':' + pad(p.s) : ''}`;
}

/** Formats a time for display, 12 hour (`'9:30 PM'`) or 24 hour (`'21:30'`). */
export function tngFormatTime(p: TngTimeParts, hourFormat: 12 | 24, seconds = false, am = 'AM', pm = 'PM'): string {
  if (hourFormat === 24) return tngFormatTime24(p, seconds);
  const h12 = p.h % 12 === 0 ? 12 : p.h % 12;
  return `${h12}:${pad(p.m)}${seconds ? ':' + pad(p.s) : ''} ${p.h >= 12 ? pm : am}`;
}
