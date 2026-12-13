/** Pure helpers behind `tng-recurrence-editor`: read, write, describe and expand a useful subset of RFC 5545 RRULE. No Angular, no DOM. */

/** How often the rule repeats. */
export type TngRruleFreq = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';
/** Two-letter weekday codes of RFC 5545. */
export type TngRruleDay = 'MO' | 'TU' | 'WE' | 'TH' | 'FR' | 'SA' | 'SU';

/** When the rule stops. `until` is a calendar date `YYYY-MM-DD`, inclusive. */
export type TngRruleEnd = { type: 'never' } | { type: 'count'; count: number } | { type: 'until'; until: string };

/** The supported subset of a recurrence rule. */
export interface TngRrule {
  freq: TngRruleFreq;
  /** Repeat every n-th period, 1 to 999. */
  interval: number;
  /** Weekdays of a weekly rule. Empty means the weekday of the start date. */
  byDay: TngRruleDay[];
  /** Day of the month (1 to 31, or -1 for the last day) of a monthly or yearly rule. `null` means the day of the start date. */
  monthDay: number | null;
  /** "The n-th weekday" of a monthly or yearly rule: n is 1 to 4, or -1 for the last. */
  nth: { n: number; day: TngRruleDay } | null;
  /** Month (1 to 12) of a yearly rule. `null` means the month of the start date. */
  month: number | null;
  end: TngRruleEnd;
}

/** Result of {@link tngRruleParse}. */
export type TngRruleParseResult = { ok: true; rule: TngRrule } | { ok: false; error: string };

/** The weekday codes, Monday first. */
export const TNG_RRULE_DAYS: TngRruleDay[] = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];

const FREQS: TngRruleFreq[] = ['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'];
const UNSUPPORTED = ['BYSETPOS', 'BYHOUR', 'BYMINUTE', 'BYSECOND', 'BYYEARDAY', 'BYWEEKNO', 'RSCALE', 'SKIP'];
const MAX_LENGTH = 500;

/** A new rule with defaults: every week. */
export function tngRruleDefault(): TngRrule {
  return { freq: 'WEEKLY', interval: 1, byDay: [], monthDay: null, nth: null, month: null, end: { type: 'never' } };
}

function isoDate(y: number, m: number, d: number): string | null {
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d || y < 1 || y > 9999) return null;
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * Reads an RRULE string such as `FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE;UNTIL=20261231` (an `RRULE:` prefix is accepted).
 * Supports DAILY, WEEKLY, MONTHLY and YEARLY with INTERVAL, COUNT or UNTIL, BYDAY, one BYMONTHDAY and one BYMONTH.
 * Anything else (hourly rules, BYSETPOS, lists of month days, DTSTART lines ...) is refused with a message, never thrown.
 */
export function tngRruleParse(text: string): TngRruleParseResult {
  if (typeof text !== 'string') return { ok: false, error: 'The rule is not text' };
  let s = text.trim();
  if (s === '') return { ok: false, error: 'The rule is empty' };
  if (s.length > MAX_LENGTH) return { ok: false, error: `The rule is longer than ${MAX_LENGTH} characters` };
  if (/[\r\n]/.test(s)) return { ok: false, error: 'Only a single RRULE line is supported (no DTSTART or other lines)' };
  if (/^rrule:/i.test(s)) s = s.slice(6);
  const rule = tngRruleDefault();
  const seen = new Set<string>();
  let hasFreq = false;
  let byDayRaw = '';
  let monthDayRaw = '';
  let monthRaw = '';
  for (const part of s.split(';')) {
    if (part === '') continue;
    const eq = part.indexOf('=');
    if (eq < 1) return { ok: false, error: `"${part.slice(0, 30)}" is not a NAME=VALUE pair` };
    const key = part.slice(0, eq).toUpperCase();
    const value = part.slice(eq + 1).toUpperCase();
    if (seen.has(key)) return { ok: false, error: `${key} appears twice` };
    seen.add(key);
    if (UNSUPPORTED.includes(key) || key.startsWith('X-')) return { ok: false, error: `${key.slice(0, 30)} is not supported` };
    switch (key) {
      case 'FREQ':
        if (!FREQS.includes(value as TngRruleFreq)) return { ok: false, error: `FREQ=${value.slice(0, 20)} is not supported (use DAILY, WEEKLY, MONTHLY or YEARLY)` };
        rule.freq = value as TngRruleFreq;
        hasFreq = true;
        break;
      case 'INTERVAL': {
        if (!/^\d{1,4}$/.test(value) || Number(value) < 1 || Number(value) > 999) return { ok: false, error: 'INTERVAL must be a whole number from 1 to 999' };
        rule.interval = Number(value);
        break;
      }
      case 'COUNT': {
        if (!/^\d{1,5}$/.test(value) || Number(value) < 1 || Number(value) > 9999) return { ok: false, error: 'COUNT must be a whole number from 1 to 9999' };
        rule.end = { type: 'count', count: Number(value) };
        break;
      }
      case 'UNTIL': {
        const m = /^(\d{4})(\d{2})(\d{2})(?:T\d{6}Z?)?$/.exec(value);
        const iso = m ? isoDate(Number(m[1]), Number(m[2]), Number(m[3])) : null;
        if (!iso) return { ok: false, error: 'UNTIL must be a date such as 20261231' };
        rule.end = { type: 'until', until: iso };
        break;
      }
      case 'BYDAY':
        byDayRaw = value;
        break;
      case 'BYMONTHDAY':
        monthDayRaw = value;
        break;
      case 'BYMONTH':
        monthRaw = value;
        break;
      case 'WKST':
        if (value !== 'MO') return { ok: false, error: 'Only WKST=MO is supported' };
        break;
      default:
        return { ok: false, error: `${key.slice(0, 30)} is not supported` };
    }
  }
  if (!hasFreq) return { ok: false, error: 'FREQ is required' };
  if (seen.has('COUNT') && seen.has('UNTIL')) return { ok: false, error: 'COUNT and UNTIL cannot be used together' };

  if (byDayRaw) {
    const items = byDayRaw.split(',');
    if (rule.freq === 'WEEKLY') {
      const days: TngRruleDay[] = [];
      for (const it of items) {
        if (!TNG_RRULE_DAYS.includes(it as TngRruleDay)) return { ok: false, error: `BYDAY "${it.slice(0, 12)}" is not a weekday (use MO, TU, WE, TH, FR, SA, SU)` };
        if (!days.includes(it as TngRruleDay)) days.push(it as TngRruleDay);
      }
      rule.byDay = TNG_RRULE_DAYS.filter((d) => days.includes(d));
    } else if (rule.freq === 'MONTHLY' || rule.freq === 'YEARLY') {
      if (items.length !== 1) return { ok: false, error: 'Only one BYDAY value such as 2MO or -1FR is supported' };
      const m = /^(-?\d)(MO|TU|WE|TH|FR|SA|SU)$/.exec(items[0]);
      if (!m) return { ok: false, error: 'BYDAY needs a position such as 2MO or -1FR for monthly and yearly rules' };
      const n = Number(m[1]);
      if (!((n >= 1 && n <= 4) || n === -1)) return { ok: false, error: 'BYDAY position must be 1 to 4 or -1 (last)' };
      rule.nth = { n, day: m[2] as TngRruleDay };
    } else {
      return { ok: false, error: 'BYDAY is not supported with DAILY' };
    }
  }
  if (monthDayRaw) {
    if (rule.freq !== 'MONTHLY' && rule.freq !== 'YEARLY') return { ok: false, error: 'BYMONTHDAY needs FREQ=MONTHLY or FREQ=YEARLY' };
    if (!/^-?\d{1,2}$/.test(monthDayRaw)) return { ok: false, error: 'Only a single BYMONTHDAY value is supported' };
    const n = Number(monthDayRaw);
    if (!((n >= 1 && n <= 31) || n === -1)) return { ok: false, error: 'BYMONTHDAY must be 1 to 31 or -1 (last day)' };
    if (rule.nth) return { ok: false, error: 'BYDAY and BYMONTHDAY cannot be combined' };
    rule.monthDay = n;
  }
  if (monthRaw) {
    if (rule.freq !== 'YEARLY') return { ok: false, error: 'BYMONTH needs FREQ=YEARLY' };
    if (!/^\d{1,2}$/.test(monthRaw) || Number(monthRaw) < 1 || Number(monthRaw) > 12) return { ok: false, error: 'Only a single BYMONTH from 1 to 12 is supported' };
    rule.month = Number(monthRaw);
  }
  return { ok: true, rule };
}

/** Writes a rule as an RRULE string without the `RRULE:` prefix, in the canonical order. UNTIL is written as a date (`20261231`). */
export function tngRruleWrite(rule: TngRrule): string {
  const parts = [`FREQ=${rule.freq}`];
  if (rule.interval > 1) parts.push(`INTERVAL=${Math.floor(rule.interval)}`);
  if (rule.freq === 'YEARLY' && rule.month) parts.push(`BYMONTH=${rule.month}`);
  if ((rule.freq === 'MONTHLY' || rule.freq === 'YEARLY') && rule.monthDay !== null && !rule.nth) parts.push(`BYMONTHDAY=${rule.monthDay}`);
  if (rule.freq === 'WEEKLY' && rule.byDay.length) parts.push(`BYDAY=${TNG_RRULE_DAYS.filter((d) => rule.byDay.includes(d)).join(',')}`);
  if ((rule.freq === 'MONTHLY' || rule.freq === 'YEARLY') && rule.nth) parts.push(`BYDAY=${rule.nth.n}${rule.nth.day}`);
  if (rule.end.type === 'count') parts.push(`COUNT=${Math.floor(rule.end.count)}`);
  if (rule.end.type === 'until') parts.push(`UNTIL=${rule.end.until.replace(/-/g, '')}`);
  return parts.join(';');
}

/** Words and phrases of {@link tngRruleDescribe}. Placeholders in braces are replaced. */
export interface TngRruleTexts {
  and: string;
  dayNames: Record<TngRruleDay, string>;
  monthNames: string[];
  ordinals: Record<string, string>;
  everyDay: string;
  everyNDays: string;
  everyWeek: string;
  everyNWeeks: string;
  everyMonth: string;
  everyNMonths: string;
  everyYear: string;
  everyNYears: string;
  onDays: string;
  onDayOfMonth: string;
  onLastDayOfMonth: string;
  onNth: string;
  inMonth: string;
  onMonthDay: string;
  times: string;
  until: string;
  join: string;
}

/** English wording used by {@link tngRruleDescribe}. */
export const TNG_RRULE_TEXTS: TngRruleTexts = {
  and: 'and',
  dayNames: { MO: 'Monday', TU: 'Tuesday', WE: 'Wednesday', TH: 'Thursday', FR: 'Friday', SA: 'Saturday', SU: 'Sunday' },
  monthNames: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ordinals: { '1': 'first', '2': 'second', '3': 'third', '4': 'fourth', '-1': 'last' },
  everyDay: 'Every day',
  everyNDays: 'Every {n} days',
  everyWeek: 'Every week',
  everyNWeeks: 'Every {n} weeks',
  everyMonth: 'Every month',
  everyNMonths: 'Every {n} months',
  everyYear: 'Every year',
  everyNYears: 'Every {n} years',
  onDays: 'on {list}',
  onDayOfMonth: 'on day {day}',
  onLastDayOfMonth: 'on the last day',
  onNth: 'on the {nth} {weekday}',
  inMonth: 'in {month}',
  onMonthDay: 'on {month} {day}',
  times: '{n} times',
  until: 'until {date}',
  join: ', ',
};

const rep = (t: string, p: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(p[k] ?? ''));
const list = (items: string[], and: string) => (items.length <= 1 ? items.join('') : items.slice(0, -1).join(', ') + ' ' + and + ' ' + items[items.length - 1]);

/**
 * Writes a rule in plain English, for example "Every 2 weeks on Monday and Wednesday, until 2026-12-31".
 * `options.formatDate` formats the until date (default: as given); `options.texts` replaces the wording.
 */
export function tngRruleDescribe(rule: TngRrule, options: { texts?: Partial<TngRruleTexts>; formatDate?: (iso: string) => string; start?: string } = {}): string {
  const t = { ...TNG_RRULE_TEXTS, ...options.texts };
  const n = rule.interval;
  const parts: string[] = [];
  const pick = (one: string, many: string) => (n > 1 ? rep(many, { n }) : one);
  switch (rule.freq) {
    case 'DAILY':
      parts.push(pick(t.everyDay, t.everyNDays));
      break;
    case 'WEEKLY':
      parts.push(pick(t.everyWeek, t.everyNWeeks));
      if (rule.byDay.length) parts.push(rep(t.onDays, { list: list(TNG_RRULE_DAYS.filter((d) => rule.byDay.includes(d)).map((d) => t.dayNames[d]), t.and) }));
      break;
    case 'MONTHLY':
    case 'YEARLY': {
      const yearly = rule.freq === 'YEARLY';
      parts.push(yearly ? pick(t.everyYear, t.everyNYears) : pick(t.everyMonth, t.everyNMonths));
      const monthName = rule.month ? t.monthNames[rule.month - 1] : '';
      if (rule.nth) {
        parts.push(rep(t.onNth, { nth: t.ordinals[String(rule.nth.n)] ?? String(rule.nth.n), weekday: t.dayNames[rule.nth.day] }));
        if (yearly && monthName) parts.push(rep(t.inMonth, { month: monthName }));
      } else if (yearly && monthName && rule.monthDay !== null && rule.monthDay > 0) {
        parts.push(rep(t.onMonthDay, { month: monthName, day: rule.monthDay }));
      } else {
        if (rule.monthDay === -1) parts.push(t.onLastDayOfMonth);
        else if (rule.monthDay !== null) parts.push(rep(t.onDayOfMonth, { day: rule.monthDay }));
        if (yearly && monthName) parts.push(rep(t.inMonth, { month: monthName }));
      }
      break;
    }
  }
  if (rule.end.type === 'count') parts.push(rep(t.times, { n: rule.end.count }));
  if (rule.end.type === 'until') parts.push(rep(t.until, { date: (options.formatDate ?? ((x) => x))(rule.end.until) }));
  return parts.join(t.join);
}

// ---------------------------------------------------------------- expansion

const DAY_MS = 86400000;

/** Parses `YYYY-MM-DD` (or a Date) into a UTC day number in milliseconds, or `null`. */
function toDayMs(d: string | Date): number | null {
  if (d instanceof Date) {
    const t = d.getTime();
    return Number.isFinite(t) ? Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) : null;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d ?? '');
  if (!m || !isoDate(Number(m[1]), Number(m[2]), Number(m[3]))) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const daysIn = (y: number, mo: number) => new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
const mondayIndex = (ms: number) => (new Date(ms).getUTCDay() + 6) % 7;

function nthWeekday(y: number, mo: number, n: number, day: TngRruleDay): number | null {
  const target = TNG_RRULE_DAYS.indexOf(day);
  if (n > 0) {
    const first = Date.UTC(y, mo, 1);
    const day1 = mondayIndex(first);
    const d = 1 + ((target - day1 + 7) % 7) + (n - 1) * 7;
    return d <= daysIn(y, mo) ? Date.UTC(y, mo, d) : null;
  }
  const last = daysIn(y, mo);
  const lastMs = Date.UTC(y, mo, last);
  return lastMs - ((mondayIndex(lastMs) - target + 7) % 7) * DAY_MS;
}

/**
 * The first `count` dates (`YYYY-MM-DD`) of a rule, counting from `start` (the first occurrence is the first date that fits the rule on or after it).
 * COUNT counts occurrences from `start`; UNTIL is inclusive. Months that lack the day (the 31st, February 29th) are skipped.
 * Returns an empty list for an invalid start. At most 1000 dates and 20,000 periods are examined.
 */
export function tngRruleNext(rule: TngRrule, start: string | Date, count = 5): string[] {
  const startMs = toDayMs(start);
  if (startMs === null) return [];
  const want = Math.max(0, Math.min(1000, Math.floor(count)));
  const out: string[] = [];
  if (want === 0) return out;
  const interval = Math.max(1, Math.min(999, Math.floor(rule.interval) || 1));
  const untilMs = rule.end.type === 'until' ? toDayMs(rule.end.until) : null;
  if (rule.end.type === 'until' && untilMs === null) return [];
  const maxCount = rule.end.type === 'count' ? Math.max(0, Math.floor(rule.end.count)) : Infinity;
  let produced = 0;
  let done = false;
  const emit = (ms: number | null): void => {
    if (ms === null || ms < startMs || done) return;
    if (untilMs !== null && ms > untilMs) {
      done = true;
      return;
    }
    if (produced >= maxCount) {
      done = true;
      return;
    }
    produced++;
    out.push(toIso(ms));
    if (out.length >= want) done = true;
  };
  const sd = new Date(startMs);
  const sy = sd.getUTCFullYear();
  const smo = sd.getUTCMonth();
  const sday = sd.getUTCDate();
  for (let k = 0; k < 20000 && !done; k++) {
    if (rule.freq === 'DAILY') {
      emit(startMs + k * interval * DAY_MS);
    } else if (rule.freq === 'WEEKLY') {
      const weekStart = startMs - mondayIndex(startMs) * DAY_MS + k * interval * 7 * DAY_MS;
      if (untilMs !== null && weekStart > untilMs) break;
      const days = rule.byDay.length ? TNG_RRULE_DAYS.filter((d) => rule.byDay.includes(d)).map((d) => TNG_RRULE_DAYS.indexOf(d)) : [mondayIndex(startMs)];
      for (const off of days) emit(weekStart + off * DAY_MS);
    } else {
      let y: number;
      let mo: number;
      if (rule.freq === 'MONTHLY') {
        const idx = sy * 12 + smo + k * interval;
        y = Math.floor(idx / 12);
        mo = idx % 12;
      } else {
        y = sy + k * interval;
        mo = rule.month ? rule.month - 1 : smo;
      }
      if (y > 9999) break;
      if (untilMs !== null && Date.UTC(y, mo, 1) > untilMs) break;
      if (rule.nth) emit(nthWeekday(y, mo, rule.nth.n, rule.nth.day));
      else {
        const dim = daysIn(y, mo);
        const md = rule.monthDay === null ? sday : rule.monthDay === -1 ? dim : rule.monthDay;
        emit(md <= dim ? Date.UTC(y, mo, md) : null);
      }
    }
  }
  return out;
}

/** Today as `YYYY-MM-DD` in the local calendar. */
export function tngRruleToday(): string {
  const d = new Date();
  return `${String(d.getFullYear()).padStart(4, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
