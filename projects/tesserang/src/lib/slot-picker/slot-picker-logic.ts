/**
 * Pure helpers of the time slot picker. Everything works on instants (epoch milliseconds) and IANA time zone names,
 * and uses only `Intl`, so there is no date library and the maths is safe across daylight saving changes.
 */

/** A bookable time slot as the app supplies it. `start` and `end` are ISO strings (with offset or Z), Dates or epoch milliseconds. */
export interface TngSlot {
  /** Start instant. */
  start: string | number | Date;
  /** End instant. */
  end: string | number | Date;
  /** False marks the slot as taken or unavailable (default true). */
  available?: boolean;
  /** Places left; 0 counts as full and the slot cannot be picked. */
  capacity?: number;
  /** Why the slot cannot be picked, shown as its tooltip and read by screen readers. */
  reason?: string;
}

/** A normalised slot with epoch milliseconds. */
export interface TngSlotItem {
  /** Start in epoch milliseconds. */
  startMs: number;
  /** End in epoch milliseconds. */
  endMs: number;
  /** True when the slot can be picked. */
  available: boolean;
  /** Places left, when known. */
  capacity?: number;
  /** Why the slot is unavailable. */
  reason?: string;
}

/** A daily window in wall-clock time, for example 09:00 to 17:00, on some weekdays (0 = Sunday ... 6 = Saturday). */
export interface TngSlotHours {
  /** Window start as `HH:mm`. */
  from: string;
  /** Window end as `HH:mm` (`24:00` is allowed). */
  to: string;
  /** Weekdays the window applies to; defaults to Monday to Friday. */
  days?: number[];
}

/** An absolute time range that is not bookable. */
export interface TngSlotExclusion {
  /** Range start. */
  start: string | number | Date;
  /** Range end. */
  end: string | number | Date;
  /** Shown as the reason; without it the overlapped slots are removed instead of disabled. */
  reason?: string;
}

/** Configuration that makes the picker generate its own slots. */
export interface TngSlotGenerator {
  /** First day as `yyyy-mm-dd` in the generator time zone. */
  from: string;
  /** Number of days to generate (default 14). */
  days?: number;
  /** Working windows; several windows allow a lunch gap or split shifts. */
  workingHours: TngSlotHours[];
  /** Length of one slot in minutes (default 30). */
  durationMin?: number;
  /** Free time kept after a slot in minutes (default 0); it may not overlap a break or exclusion. */
  bufferMin?: number;
  /** Minutes between slot starts (default duration plus buffer). */
  stepMin?: number;
  /** Daily wall-clock breaks; slots touching a break are removed. */
  breaks?: TngSlotHours[];
  /** Absolute ranges; overlapped slots are shown disabled with the reason (or removed when no reason is given). */
  exclusions?: TngSlotExclusion[];
  /** Places per slot, copied to every generated slot. */
  capacity?: number;
  /** Time zone the working hours are written in; defaults to the displayed zone. */
  timeZone?: string;
}

const MIN_MS = 60_000;
const DAY_MS = 86_400_000;
const MAX_SLOTS = 20_000;

const formatters = new Map<string, Intl.DateTimeFormat>();

function partsFormatter(tz: string): Intl.DateTimeFormat {
  let f = formatters.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    formatters.set(tz, f);
  }
  return f;
}

/** True when `tz` is an IANA time zone name this browser understands. */
export function tngSlotIsValidZone(tz: string | null | undefined): boolean {
  if (!tz) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** The time zone of the browser, or UTC when it cannot be read. */
export function tngSlotLocalZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

/** Offset of `tz` from UTC at the instant `ms`, in milliseconds (positive east of Greenwich). */
export function tngSlotZoneOffsetMs(ms: number, tz: string): number {
  const p: Record<string, number> = {};
  for (const part of partsFormatter(tz).formatToParts(new Date(ms))) {
    if (part.type !== 'literal') p[part.type] = Number(part.value);
  }
  const asUtc = Date.UTC(p['year'], p['month'] - 1, p['day'], p['hour'] % 24, p['minute'], p['second']);
  return asUtc - Math.floor(ms / 1000) * 1000;
}

/**
 * Converts a wall-clock time in `tz` to an instant. A time that does not exist (spring forward gap) moves forward by the
 * length of the gap; a time that happens twice (fall back) resolves to its first occurrence.
 * `minuteOfDay` may be 1440 or more to reach into the next day.
 */
export function tngSlotZonedToInstant(year: number, month: number, day: number, minuteOfDay: number, tz: string): number {
  const guess = Date.UTC(year, month - 1, day, 0, minuteOfDay);
  const before = tngSlotZoneOffsetMs(guess - DAY_MS, tz);
  const after = tngSlotZoneOffsetMs(guess + DAY_MS, tz);
  const offsets = before === after ? [before] : [before, after];
  const valid = offsets.map((o) => guess - o).filter((t) => tngSlotZoneOffsetMs(t, tz) === guess - t);
  return valid.length ? Math.min(...valid) : guess - before;
}

/** The calendar day (`yyyy-mm-dd`) of an instant as seen in `tz`. */
export function tngSlotDayKey(ms: number, tz: string): string {
  const p: Record<string, number> = {};
  for (const part of partsFormatter(tz).formatToParts(new Date(ms))) {
    if (part.type !== 'literal') p[part.type] = Number(part.value);
  }
  return `${p['year']}-${String(p['month']).padStart(2, '0')}-${String(p['day']).padStart(2, '0')}`;
}

/** Splits `yyyy-mm-dd`; null when it is not a valid calendar day. */
export function tngSlotParseKey(key: string): { y: number; m: number; d: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key ?? '');
  if (!m) return null;
  const y = +m[1];
  const mo = +m[2];
  const d = +m[3];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? { y, m: mo, d } : null;
}

/** Adds calendar days to a `yyyy-mm-dd` key (no time zone involved, so no daylight saving effects). */
export function tngSlotAddDays(key: string, n: number): string {
  const p = tngSlotParseKey(key);
  if (!p) return key;
  return new Date(Date.UTC(p.y, p.m - 1, p.d + n)).toISOString().slice(0, 10);
}

/** Adds calendar months to a key and clamps the day to the target month. */
export function tngSlotAddMonths(key: string, n: number): string {
  const p = tngSlotParseKey(key);
  if (!p) return key;
  const first = new Date(Date.UTC(p.y, p.m - 1 + n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(p.d, last))).toISOString().slice(0, 10);
}

/** Weekday of a key, 0 = Sunday. */
export function tngSlotWeekday(key: string): number {
  const p = tngSlotParseKey(key);
  return p ? new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay() : 0;
}

/** The seven day keys of the week containing `key`. */
export function tngSlotWeekDays(key: string, weekStart: number): string[] {
  const start = tngSlotAddDays(key, -((tngSlotWeekday(key) - weekStart + 7) % 7));
  return Array.from({ length: 7 }, (_, i) => tngSlotAddDays(start, i));
}

/** The 42 day keys (six weeks) of the month grid that contains `key`. */
export function tngSlotMonthGrid(key: string, weekStart: number): string[] {
  const first = key.slice(0, 8) + '01';
  const start = tngSlotAddDays(first, -((tngSlotWeekday(first) - weekStart + 7) % 7));
  return Array.from({ length: 42 }, (_, i) => tngSlotAddDays(start, i));
}

/** Parses `HH:mm` (or `24:00`) to minutes after midnight; null when invalid. */
export function tngSlotParseMinutes(text: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec((text ?? '').trim());
  if (!m) return null;
  const mins = +m[1] * 60 + +m[2];
  return +m[2] < 60 && mins <= 1440 ? mins : null;
}

/** Converts a Date, ISO string or number to epoch milliseconds; NaN when invalid. */
export function tngSlotToMs(v: string | number | Date | null | undefined): number {
  if (v == null) return NaN;
  return v instanceof Date ? v.getTime() : typeof v === 'number' ? v : new Date(v).getTime();
}

/** Normalises slots: drops invalid or non-positive ones, sorts by start, and folds `capacity: 0` into `available: false`. */
export function tngSlotNormalize(slots: readonly TngSlot[]): TngSlotItem[] {
  const out: TngSlotItem[] = [];
  for (const s of slots ?? []) {
    const startMs = tngSlotToMs(s.start);
    const endMs = tngSlotToMs(s.end);
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) continue;
    const full = s.capacity != null && s.capacity <= 0;
    out.push({ startMs, endMs, available: s.available !== false && !full, capacity: s.capacity, reason: s.reason });
  }
  return out.sort((a, b) => a.startMs - b.startMs);
}

/** Generates slots from a configuration. `displayZone` is used when the configuration has no time zone of its own. */
export function tngSlotGenerate(cfg: TngSlotGenerator, displayZone: string): TngSlotItem[] {
  const tz = tngSlotIsValidZone(cfg.timeZone) ? cfg.timeZone! : displayZone;
  const duration = Math.max(1, cfg.durationMin ?? 30);
  const buffer = Math.max(0, cfg.bufferMin ?? 0);
  const step = Math.max(1, cfg.stepMin ?? duration + buffer);
  const days = Math.max(0, Math.min(cfg.days ?? 14, 400));
  const exclusions = (cfg.exclusions ?? [])
    .map((e) => ({ s: tngSlotToMs(e.start), e: tngSlotToMs(e.end), reason: e.reason }))
    .filter((e) => Number.isFinite(e.s) && Number.isFinite(e.e) && e.e > e.s);
  const out: TngSlotItem[] = [];
  const first = tngSlotParseKey(cfg.from);
  if (!first) return out;
  for (let i = 0; i < days && out.length < MAX_SLOTS; i++) {
    const key = tngSlotAddDays(cfg.from, i);
    const p = tngSlotParseKey(key)!;
    const wd = tngSlotWeekday(key);
    const at = (minutes: number) => tngSlotZonedToInstant(p.y, p.m, p.d, minutes, tz);
    const breaks: [number, number][] = [];
    for (const b of cfg.breaks ?? []) {
      const f = tngSlotParseMinutes(b.from);
      const t = tngSlotParseMinutes(b.to);
      if (f != null && t != null && t > f && (b.days ?? [1, 2, 3, 4, 5]).includes(wd)) breaks.push([at(f), at(t)]);
    }
    for (const w of cfg.workingHours ?? []) {
      if (!(w.days ?? [1, 2, 3, 4, 5]).includes(wd)) continue;
      const f = tngSlotParseMinutes(w.from);
      const t = tngSlotParseMinutes(w.to);
      if (f == null || t == null || t <= f) continue;
      const winStart = at(f);
      const winEnd = at(t);
      // Walk absolute time so a window that crosses a clock change keeps real durations.
      for (let s = winStart; s + duration * MIN_MS <= winEnd && out.length < MAX_SLOTS; s += step * MIN_MS) {
        const end = s + duration * MIN_MS;
        const occupied = end + buffer * MIN_MS;
        if (breaks.some(([bs, be]) => s < be && bs < occupied)) continue;
        const ex = exclusions.find((e) => s < e.e && e.s < occupied);
        if (ex && !ex.reason) continue;
        const full = cfg.capacity != null && cfg.capacity <= 0;
        out.push({ startMs: s, endMs: end, available: !ex && !full, capacity: cfg.capacity, reason: ex?.reason });
      }
    }
  }
  return out.sort((a, b) => a.startMs - b.startMs);
}

/** Groups slots by the calendar day (in `tz`) of their start. */
export function tngSlotGroupByDay(items: readonly TngSlotItem[], tz: string): Map<string, TngSlotItem[]> {
  const map = new Map<string, TngSlotItem[]>();
  for (const it of items) {
    const key = tngSlotDayKey(it.startMs, tz);
    const list = map.get(key);
    if (list) list.push(it);
    else map.set(key, [it]);
  }
  return map;
}

/** Formats an instant as a clock time in `tz`; `hour12` null follows the locale. */
export function tngSlotFormatTime(ms: number, tz: string, locale: string, hour12: boolean | null, withZone = false): string {
  try {
    const o: Intl.DateTimeFormatOptions = { timeZone: tz, hour: 'numeric', minute: '2-digit' };
    if (hour12 !== null) o.hour12 = hour12;
    if (withZone) o.timeZoneName = 'short';
    return new Intl.DateTimeFormat(locale, o).format(new Date(ms));
  } catch {
    return new Date(ms).toISOString().slice(11, 16);
  }
}

/** A short zone label for an instant such as `GMT-4`, which changes with daylight saving. */
export function tngSlotZoneLabel(ms: number, tz: string, locale: string): string {
  try {
    const part = new Intl.DateTimeFormat(locale, { timeZone: tz, timeZoneName: 'shortOffset' }).formatToParts(new Date(ms)).find((p) => p.type === 'timeZoneName');
    return part?.value ?? tz;
  } catch {
    return tz;
  }
}

/** Converts a value to the canonical ISO string (UTC) used by the picker model; null when invalid. */
export function tngSlotIso(v: string | number | Date | null | undefined): string | null {
  const ms = tngSlotToMs(v);
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

/**
 * Reads a wall-clock time with no time zone (`yyyy-mm-ddTHH:mm`, seconds and any offset after the minutes are ignored) and returns it
 * as if it were UTC, so it can be handled like any instant without a zone. A Date counts as its local clock time; a number is kept.
 */
export function tngSlotNaiveToMs(v: string | number | Date | null | undefined): number {
  if (v == null) return NaN;
  if (typeof v === 'number') return v;
  if (v instanceof Date) return Date.UTC(v.getFullYear(), v.getMonth(), v.getDate(), v.getHours(), v.getMinutes(), v.getSeconds());
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(String(v).trim());
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : NaN;
}

/** Writes a value from {@link tngSlotNaiveToMs} back as `yyyy-mm-ddTHH:mm` with no offset. */
export function tngSlotNaive(ms: number): string {
  return new Date(ms).toISOString().slice(0, 16);
}

/** Hour of the day (0 to 23) of an instant in `tz`. */
export function tngSlotHour(ms: number, tz: string): number {
  const part = partsFormatter(tz).formatToParts(new Date(ms)).find(p => p.type === 'hour');
  return part ? Number(part.value) % 24 : 0;
}
