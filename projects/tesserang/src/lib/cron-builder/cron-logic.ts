/** Pure helpers behind `tng-cron-builder`: parse, validate, describe and schedule cron expressions. No Angular, no DOM. */

/** The names of the fields of an expression, in order. */
export type TngCronFieldName = 'second' | 'minute' | 'hour' | 'dayOfMonth' | 'month' | 'dayOfWeek';

/** One parsed field. */
export interface TngCronField {
  name: TngCronFieldName;
  /** The text as written (macros and names are kept). */
  raw: string;
  /** Allowed values, sorted, without duplicates. Day of week uses 0 to 6 (7 is read as 0). */
  values: number[];
  /** True when the field starts with `*` or is `?`: it does not restrict anything on its own. */
  wildcard: boolean;
  min: number;
  max: number;
}

/** A parsed cron expression. */
export interface TngCron {
  /** True for the 6-field form with a leading seconds field. */
  seconds: boolean;
  second: TngCronField;
  minute: TngCronField;
  hour: TngCronField;
  dayOfMonth: TngCronField;
  month: TngCronField;
  dayOfWeek: TngCronField;
  /** The expression with macros such as `@daily` expanded and spaces collapsed. */
  normalized: string;
}

/** Result of {@link tngCronParse}. */
export type TngCronParseResult = { ok: true; cron: TngCron } | { ok: false; error: string; field?: TngCronFieldName };

const FIELD_LABELS: Record<TngCronFieldName, string> = {
  second: 'Second',
  minute: 'Minute',
  hour: 'Hour',
  dayOfMonth: 'Day of month',
  month: 'Month',
  dayOfWeek: 'Day of week',
};

const SPEC: Record<TngCronFieldName, { min: number; max: number; names?: string[]; nameBase?: number }> = {
  second: { min: 0, max: 59 },
  minute: { min: 0, max: 59 },
  hour: { min: 0, max: 23 },
  dayOfMonth: { min: 1, max: 31 },
  month: { min: 1, max: 12, names: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], nameBase: 1 },
  dayOfWeek: { min: 0, max: 7, names: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'], nameBase: 0 },
};

const MACROS: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

const MAX_LENGTH = 256;
const MAX_ITEMS = 100;

/** The field names of a 5-field or 6-field expression, in order. */
export function tngCronFieldNames(seconds: boolean): TngCronFieldName[] {
  return seconds ? ['second', 'minute', 'hour', 'dayOfMonth', 'month', 'dayOfWeek'] : ['minute', 'hour', 'dayOfMonth', 'month', 'dayOfWeek'];
}

/** English label of a field (used in error messages). */
export function tngCronFieldLabel(name: TngCronFieldName): string {
  return FIELD_LABELS[name];
}

function parseValue(text: string, name: TngCronFieldName): number | string {
  if (/^\d{1,4}$/.test(text)) return Number(text);
  const spec = SPEC[name];
  if (spec.names) {
    const i = spec.names.indexOf(text.toUpperCase());
    if (i >= 0) return i + (spec.nameBase ?? 0);
  }
  return `"${text.length > 20 ? text.slice(0, 20) + '…' : text}" is not a valid ${FIELD_LABELS[name].toLowerCase()} value`;
}

function parseField(token: string, name: TngCronFieldName): TngCronField | string {
  const { min, max } = SPEC[name];
  const label = FIELD_LABELS[name];
  if (token === '') return `${label} is empty`;
  const set = new Set<number>();
  const items = token.split(',');
  if (items.length > MAX_ITEMS) return `${label} has too many items`;
  const allowQuestion = name === 'dayOfMonth' || name === 'dayOfWeek';
  for (const item of items) {
    if (item === '') return `${label} has an empty item`;
    const [base, stepText, extra] = item.split('/');
    if (extra !== undefined) return `${label}: "${item}" has more than one step`;
    let step = 1;
    if (stepText !== undefined) {
      if (!/^\d{1,4}$/.test(stepText) || Number(stepText) < 1) return `${label}: step "${stepText}" must be a whole number of at least 1`;
      step = Number(stepText);
    }
    let from: number;
    let to: number;
    if (base === '*' || (base === '?' && allowQuestion)) {
      if (base === '?' && stepText !== undefined) return `${label}: "?" cannot have a step`;
      from = min;
      to = name === 'dayOfWeek' ? 6 : max;
    } else if (base === '?') {
      return `${label}: "?" is only allowed in day of month and day of week`;
    } else if (base.includes('-')) {
      const parts = base.split('-');
      if (parts.length !== 2) return `${label}: "${base}" is not a valid range`;
      const a = parseValue(parts[0], name);
      const b = parseValue(parts[1], name);
      if (typeof a === 'string') return `${label}: ${a}`;
      if (typeof b === 'string') return `${label}: ${b}`;
      if (a < min || a > max) return `${label}: ${a} is out of range ${min}-${max}`;
      if (b < min || b > max) return `${label}: ${b} is out of range ${min}-${max}`;
      if (a > b) return `${label}: range ${a}-${b} is backwards`;
      from = a;
      to = b;
    } else {
      const v = parseValue(base, name);
      if (typeof v === 'string') return `${label}: ${v}`;
      if (v < min || v > max) return `${label}: ${v} is out of range ${min}-${max}`;
      from = v;
      to = stepText !== undefined ? (name === 'dayOfWeek' ? 6 : max) : v;
    }
    if (step > to - from + 1 && stepText !== undefined && step > max) return `${label}: step ${step} is larger than the field`;
    for (let v = from; v <= to; v += step) set.add(name === 'dayOfWeek' && v === 7 ? 0 : v);
  }
  const values = [...set].sort((a, b) => a - b);
  return { name, raw: token, values, wildcard: token.startsWith('*') || token === '?', min, max: name === 'dayOfWeek' ? 6 : max };
}

/**
 * Parses an expression of 5 fields (minute hour day-of-month month day-of-week) or 6 fields (a leading seconds field).
 * Supports `*`, lists, ranges, steps (`*&#47;5`, `10-30/5`, `5/15`), month and weekday names and the macros `@hourly`, `@daily`, `@weekly`, `@monthly`, `@yearly`.
 * Never throws: a bad input gives `{ ok: false, error }` naming the field.
 *
 * @param seconds `true` requires 6 fields, `false` requires 5, `undefined` accepts either.
 */
export function tngCronParse(expression: string, seconds?: boolean): TngCronParseResult {
  if (typeof expression !== 'string') return { ok: false, error: 'The expression is not text' };
  const text = expression.trim();
  if (text === '') return { ok: false, error: 'The expression is empty' };
  if (text.length > MAX_LENGTH) return { ok: false, error: `The expression is longer than ${MAX_LENGTH} characters` };
  let source = text;
  if (source.startsWith('@')) {
    const macro = MACROS[source.toLowerCase()];
    if (!macro) return { ok: false, error: `"${source.slice(0, 20)}" is not a supported shortcut` };
    source = seconds ? '0 ' + macro : macro;
  }
  const tokens = source.split(/\s+/);
  const six = tokens.length === 6;
  if (tokens.length !== 5 && tokens.length !== 6) return { ok: false, error: `Expected 5 fields (or 6 with seconds), found ${tokens.length}` };
  if (seconds === true && !six) return { ok: false, error: `Expected 6 fields with seconds, found ${tokens.length}` };
  if (seconds === false && six) return { ok: false, error: `Expected 5 fields, found ${tokens.length}` };
  const names = tngCronFieldNames(six);
  const fields: Partial<Record<TngCronFieldName, TngCronField>> = {};
  for (let i = 0; i < names.length; i++) {
    const f = parseField(tokens[i], names[i]);
    if (typeof f === 'string') return { ok: false, error: f, field: names[i] };
    fields[names[i]] = f;
  }
  const second = fields.second ?? { name: 'second' as const, raw: '0', values: [0], wildcard: false, min: 0, max: 59 };
  return {
    ok: true,
    cron: {
      seconds: six,
      second,
      minute: fields.minute!,
      hour: fields.hour!,
      dayOfMonth: fields.dayOfMonth!,
      month: fields.month!,
      dayOfWeek: fields.dayOfWeek!,
      normalized: tokens.join(' '),
    },
  };
}

/** Built-in presets offered by the builder. */
export const TNG_CRON_PRESETS: { label: string; value: string }[] = [
  { label: 'Every minute', value: '* * * * *' },
  { label: 'Every 5 minutes', value: '*/5 * * * *' },
  { label: 'Every 15 minutes', value: '*/15 * * * *' },
  { label: 'Every hour', value: '0 * * * *' },
  { label: 'Every day at midnight', value: '0 0 * * *' },
  { label: 'Every day at 09:00', value: '0 9 * * *' },
  { label: 'Weekdays at 09:00', value: '0 9 * * 1-5' },
  { label: 'Every Monday at 08:30', value: '30 8 * * 1' },
  { label: 'First day of the month at 06:00', value: '0 6 1 * *' },
  { label: 'Every January 1st at midnight', value: '0 0 1 1 *' },
];

/** Words and phrases of {@link tngCronDescribe}. Placeholders in braces are replaced. */
export interface TngCronTexts {
  and: string;
  or: string;
  monthNames: string[];
  dayNames: string[];
  everyMinute: string;
  everySecond: string;
  everyNMinutes: string;
  everyNSeconds: string;
  everyNHours: string;
  atMinute: string;
  atMinutes: string;
  pastEveryHour: string;
  atSecond: string;
  atSeconds: string;
  ofEveryMinute: string;
  at: string;
  duringHour: string;
  duringHours: string;
  between: string;
  hoursThrough: string;
  onDay: string;
  onDays: string;
  everyNDays: string;
  daysThrough: string;
  on: string;
  through: string;
  inMonths: string;
  monthsThrough: string;
  everyNMonths: string;
  /** Joins the time part and the date part. */
  join: string;
}

/** English wording used by {@link tngCronDescribe}. */
export const TNG_CRON_TEXTS: TngCronTexts = {
  and: 'and',
  or: 'or',
  monthNames: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  everyMinute: 'every minute',
  everySecond: 'every second',
  everyNMinutes: 'every {n} minutes',
  everyNSeconds: 'every {n} seconds',
  everyNHours: 'every {n} hours',
  atMinute: 'at minute {list}',
  atMinutes: 'at minutes {list}',
  pastEveryHour: '{minutes} past every hour',
  atSecond: 'at second {list}',
  atSeconds: 'at seconds {list}',
  ofEveryMinute: '{seconds} of every minute',
  at: 'at {list}',
  duringHour: 'during hour {list}',
  duringHours: 'during hours {list}',
  between: 'between {from} and {to}',
  hoursThrough: 'from hour {from} through {to}',
  onDay: 'on day {list} of the month',
  onDays: 'on days {list} of the month',
  everyNDays: 'every {n} days',
  daysThrough: 'on days {from} through {to} of the month',
  on: 'on {list}',
  through: 'on {from} through {to}',
  inMonths: 'in {list}',
  monthsThrough: 'from {from} through {to}',
  everyNMonths: 'every {n} months',
  join: ', ',
};

const rep = (t: string, p: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k) => String(p[k] ?? ''));
const pad = (n: number) => String(n).padStart(2, '0');

type Kind = { kind: 'any' } | { kind: 'step'; n: number; from: number; to?: number } | { kind: 'range'; from: number; to: number } | { kind: 'list' };

function classify(f: TngCronField): Kind {
  const size = f.max - f.min + 1;
  if (f.values.length >= size) return { kind: 'any' };
  if (!f.raw.includes(',')) {
    const m = /^(\*|\d+|\d+-\d+|[A-Za-z]+|[A-Za-z]+-[A-Za-z]+)\/(\d+)$/.exec(f.raw);
    if (m) {
      const n = Number(m[2]);
      const v = f.values;
      return { kind: 'step', n, from: v[0], to: m[1].includes('-') ? v[v.length - 1] : undefined };
    }
    if (f.values.length > 2 && f.raw.includes('-') && !f.raw.includes('/')) {
      const v = f.values;
      if (v[v.length - 1] - v[0] === v.length - 1) return { kind: 'range', from: v[0], to: v[v.length - 1] };
    }
  }
  return { kind: 'list' };
}

function joinList(items: string[], word: string): string {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join(', ') + ' ' + word + ' ' + items[items.length - 1];
}

/**
 * Writes a cron expression in plain English (override the wording with `texts`). Returns `null` for an expression that does not parse.
 *
 * @example
 * tngCronDescribe('0 9 * * 1-5') // "At 09:00, on Monday through Friday"
 */
export function tngCronDescribe(expression: string | TngCron, texts: Partial<TngCronTexts> = {}, seconds?: boolean): string | null {
  const t = { ...TNG_CRON_TEXTS, ...texts };
  let cron: TngCron;
  if (typeof expression === 'string') {
    const p = tngCronParse(expression, seconds);
    if (!p.ok) return null;
    cron = p.cron;
  } else {
    cron = expression;
  }
  const sec = classify(cron.second);
  const min = classify(cron.minute);
  const hr = classify(cron.hour);
  const secUsed = cron.seconds && !(cron.second.values.length === 1 && cron.second.values[0] === 0);

  let time: string;
  const timesFixed = min.kind === 'list' && hr.kind === 'list' && cron.minute.values.length * cron.hour.values.length * (secUsed ? cron.second.values.length : 1) <= 8 && (!secUsed || sec.kind === 'list');
  if (timesFixed) {
    const times: string[] = [];
    for (const h of cron.hour.values)
      for (const m of cron.minute.values) {
        if (secUsed) for (const s of cron.second.values) times.push(`${pad(h)}:${pad(m)}:${pad(s)}`);
        else times.push(`${pad(h)}:${pad(m)}`);
      }
    time = rep(t.at, { list: joinList(times, t.and) });
  } else {
    let minutePiece: string;
    switch (min.kind) {
      case 'any':
        minutePiece = t.everyMinute;
        break;
      case 'step':
        minutePiece = min.n === 1 ? t.everyMinute : rep(t.everyNMinutes, { n: min.n });
        if (cron.minute.values[0] !== 0 || min.to !== undefined) minutePiece += ` (${cron.minute.values.slice(0, 6).join(', ')}${cron.minute.values.length > 6 ? ', …' : ''})`;
        break;
      case 'range':
        minutePiece = `${rep(t.atMinutes, { list: `${min.from}-${min.to}` })}`;
        break;
      default:
        minutePiece = rep(cron.minute.values.length === 1 ? t.atMinute : t.atMinutes, { list: joinList(cron.minute.values.map(String), t.and) });
    }
    let hourPiece = '';
    switch (hr.kind) {
      case 'any':
        break;
      case 'step':
        hourPiece = hr.n === 1 ? '' : rep(t.everyNHours, { n: hr.n });
        break;
      case 'range':
        hourPiece = rep(t.between, { from: `${pad(hr.from)}:00`, to: `${pad(hr.to)}:59` });
        break;
      default:
        hourPiece = rep(cron.hour.values.length === 1 ? t.duringHour : t.duringHours, { list: joinList(cron.hour.values.map(String), t.and) });
    }
    if (min.kind === 'list' && hr.kind === 'any') minutePiece = rep(t.pastEveryHour, { minutes: minutePiece });
    time = minutePiece + (hourPiece ? t.join + hourPiece : '');
    if (secUsed) {
      let secPiece: string;
      switch (sec.kind) {
        case 'any':
          secPiece = t.everySecond;
          break;
        case 'step':
          secPiece = sec.n === 1 ? t.everySecond : rep(t.everyNSeconds, { n: sec.n });
          break;
        default:
          secPiece = rep(cron.second.values.length === 1 ? t.atSecond : t.atSeconds, { list: joinList(cron.second.values.map(String), t.and) });
      }
      if (min.kind === 'any' && hr.kind === 'any') time = sec.kind === 'list' ? rep(t.ofEveryMinute, { seconds: secPiece }) : secPiece;
      else time = secPiece + t.join + time;
    }
  }

  const parts: string[] = [time];

  const dom = classify(cron.dayOfMonth);
  const dow = classify(cron.dayOfWeek);
  const domText = (): string => {
    switch (dom.kind) {
      case 'step':
        return rep(t.everyNDays, { n: dom.n });
      case 'range':
        return rep(t.daysThrough, { from: dom.from, to: dom.to });
      default:
        return rep(cron.dayOfMonth.values.length === 1 ? t.onDay : t.onDays, { list: joinList(cron.dayOfMonth.values.map(String), t.and) });
    }
  };
  const dowText = (): string => {
    const name = (n: number) => t.dayNames[n] ?? String(n);
    if (dow.kind === 'range') return rep(t.through, { from: name(dow.from), to: name(dow.to) });
    return rep(t.on, { list: joinList(cron.dayOfWeek.values.map(name), t.and) });
  };
  const domOn = dom.kind !== 'any';
  const dowOn = dow.kind !== 'any';
  if (domOn && dowOn) parts.push(`${domText()} ${t.or} ${dowText()}`);
  else if (domOn) parts.push(domText());
  else if (dowOn) parts.push(dowText());

  const mon = classify(cron.month);
  if (mon.kind !== 'any') {
    const name = (n: number) => t.monthNames[n - 1] ?? String(n);
    if (mon.kind === 'range') parts.push(rep(t.monthsThrough, { from: name(mon.from), to: name(mon.to) }));
    else if (mon.kind === 'step') parts.push(rep(t.everyNMonths, { n: mon.n }));
    else parts.push(rep(t.inMonths, { list: joinList(cron.month.values.map(name), t.and) }));
  }

  const text = parts.join(t.join);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ---------------------------------------------------------------- scheduling in a time zone

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    if (formatters.size > 50) formatters.clear();
    formatters.set(timeZone, f);
  }
  return f;
}

/** True when the runtime knows the IANA time zone name. */
export function tngCronValidTimeZone(timeZone: string): boolean {
  if (typeof timeZone !== 'string' || !timeZone) return false;
  try {
    formatter(timeZone);
    return true;
  } catch {
    return false;
  }
}

/** The wall-clock time of an instant in a zone, as milliseconds of the same fields read as UTC. */
function wallNaive(ms: number, timeZone: string): number {
  const parts = formatter(timeZone).formatToParts(new Date(ms));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour') % 24, get('minute'), get('second'));
}

function offsetAt(ms: number, timeZone: string): number {
  const s = Math.floor(ms / 1000) * 1000;
  return wallNaive(s, timeZone) - s;
}

/** The earliest instant whose wall clock in `timeZone` reads `naive`, or `null` when that time does not exist (a daylight-saving gap). */
function wallToInstant(naive: number, timeZone: string): number | null {
  const offsets = new Set([offsetAt(naive - 86400000, timeZone), offsetAt(naive + 86400000, timeZone), offsetAt(naive, timeZone)]);
  let best: number | null = null;
  for (const o of offsets) {
    const cand = naive - o;
    if (wallNaive(cand, timeZone) === naive && (best === null || cand < best)) best = cand;
  }
  return best;
}

/**
 * The next `count` run times after `from` (default now) of an expression, computed on the wall clock of `timeZone` (default UTC) with `Intl` only.
 * Times that do not exist because of a daylight-saving jump are skipped; a repeated hour fires once, at its first occurrence.
 * Returns an empty list for an invalid expression, an unknown zone or a rule that never fires (such as 31 February).
 */
export function tngCronNext(expression: string, count = 5, options: { from?: Date; timeZone?: string; seconds?: boolean } = {}): Date[] {
  const p = tngCronParse(expression, options.seconds);
  if (!p.ok) return [];
  const tz = options.timeZone || 'UTC';
  if (!tngCronValidTimeZone(tz)) return [];
  const n = Math.max(0, Math.min(100, Math.floor(count)));
  const out: Date[] = [];
  if (n === 0) return out;
  const c = p.cron;
  const fromMs = (options.from ?? new Date()).getTime();
  if (!Number.isFinite(fromMs)) return [];
  const months = new Set(c.month.values);
  const hours = new Set(c.hour.values);
  const minutes = new Set(c.minute.values);
  const seconds = new Set(c.second.values);
  const domAny = c.dayOfMonth.wildcard;
  const dowAny = c.dayOfWeek.wildcard;
  const doms = new Set(c.dayOfMonth.values);
  const dows = new Set(c.dayOfWeek.values);
  const dayOk = (y: number, mo: number, d: number): boolean => {
    if (new Date(Date.UTC(y, mo - 1, d)).getUTCMonth() !== mo - 1) return false;
    const domHit = doms.has(d);
    const dowHit = dows.has(new Date(Date.UTC(y, mo - 1, d)).getUTCDay());
    if (domAny && dowAny) return true;
    if (domAny) return dowHit;
    if (dowAny) return domHit;
    return domHit || dowHit;
  };
  let t = Math.floor(wallNaive(fromMs, tz) / 1000) * 1000 + 1000;
  const startYear = new Date(t).getUTCFullYear();
  for (let guard = 0; guard < 400000 && out.length < n; guard++) {
    const d = new Date(t);
    const y = d.getUTCFullYear();
    if (y > startYear + 12) break;
    const mo = d.getUTCMonth() + 1;
    const day = d.getUTCDate();
    const h = d.getUTCHours();
    const mi = d.getUTCMinutes();
    const s = d.getUTCSeconds();
    if (!months.has(mo)) {
      t = Date.UTC(y, mo, 1);
      continue;
    }
    if (!dayOk(y, mo, day)) {
      t = Date.UTC(y, mo - 1, day + 1);
      continue;
    }
    if (!hours.has(h)) {
      t = Date.UTC(y, mo - 1, day, h + 1);
      continue;
    }
    if (!minutes.has(mi)) {
      t = Date.UTC(y, mo - 1, day, h, mi + 1);
      continue;
    }
    if (!seconds.has(s)) {
      const nextSecond = c.second.values.find((v) => v > s);
      t = nextSecond !== undefined ? Date.UTC(y, mo - 1, day, h, mi, nextSecond) : Date.UTC(y, mo - 1, day, h, mi + 1);
      continue;
    }
    const inst = wallToInstant(t, tz);
    if (inst !== null && inst > fromMs) out.push(new Date(inst));
    t += 1000;
  }
  return out;
}
