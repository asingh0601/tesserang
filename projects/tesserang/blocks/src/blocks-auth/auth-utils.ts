import { DestroyRef, inject, PLATFORM_ID, Signal, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/** A rule a new password must satisfy. `test` receives the password and returns true when the rule is met. */
export interface TngPasswordRule {
  /** Stable id of the rule. */
  id: string;
  /** Text shown in the checklist. */
  label: string;
  /** Returns true when the password satisfies the rule. */
  test: (password: string) => boolean;
}

/** Options of `tngPasswordRules`. Every text can be translated. */
export interface TngPasswordRuleOptions {
  /** Minimum length. 0 turns the rule off. */
  minLength?: number;
  /** Requires a lower case letter. */
  lower?: boolean;
  /** Requires an upper case letter. */
  upper?: boolean;
  /** Requires a digit. */
  digit?: boolean;
  /** Requires a character that is neither a letter nor a digit. */
  symbol?: boolean;
  /** Texts of the rules; `{n}` in `minLength` becomes the number. */
  labels?: Partial<Record<'minLength' | 'lower' | 'upper' | 'digit' | 'symbol', string>>;
}

/** Builds the common password rules (length, lower, upper, digit, symbol). Defaults: 8 characters, lower, upper, digit. */
export function tngPasswordRules(options: TngPasswordRuleOptions = {}): TngPasswordRule[] {
  const o = { minLength: 8, lower: true, upper: true, digit: true, symbol: false, ...options };
  const t = {
    minLength: 'At least {n} characters',
    lower: 'A lower case letter',
    upper: 'An upper case letter',
    digit: 'A number',
    symbol: 'A symbol',
    ...options.labels,
  };
  const rules: TngPasswordRule[] = [];
  if (o.minLength > 0) {
    rules.push({
      id: 'minLength',
      label: t.minLength.replace('{n}', String(o.minLength)),
      test: (p) => Array.from(p).length >= o.minLength,
    });
  }
  if (o.lower) rules.push({ id: 'lower', label: t.lower, test: (p) => /\p{Ll}/u.test(p) });
  if (o.upper) rules.push({ id: 'upper', label: t.upper, test: (p) => /\p{Lu}/u.test(p) });
  if (o.digit) rules.push({ id: 'digit', label: t.digit, test: (p) => /\p{Nd}/u.test(p) });
  if (o.symbol) rules.push({ id: 'symbol', label: t.symbol, test: (p) => /[^\p{L}\p{Nd}\s]/u.test(p) });
  return rules;
}

/** The result of checking a password against rules. */
export interface TngPasswordRuleResult {
  rule: TngPasswordRule;
  met: boolean;
}

/** Checks a password against rules. A rule that throws counts as not met. */
export function tngCheckPasswordRules(password: string, rules: readonly TngPasswordRule[]): TngPasswordRuleResult[] {
  return rules.map((rule) => {
    let met = false;
    try {
      met = !!rule.test(password);
    } catch {
      met = false;
    }
    return { rule, met };
  });
}

/** True when the text looks like an e-mail address (one @, a dot in the domain, no spaces). The server must still verify it. */
export function tngIsValidAuthEmail(value: string): boolean {
  const v = value.trim();
  return v.length <= 254 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(v);
}

export type TngDateInput = Date | string | number;

function toMs(d: TngDateInput): number {
  return d instanceof Date ? d.getTime() : typeof d === 'number' ? d : Date.parse(d);
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 86400_000],
  ['month', 30 * 86400_000],
  ['week', 7 * 86400_000],
  ['day', 86400_000],
  ['hour', 3600_000],
  ['minute', 60_000],
];

/** "3 days ago" or "in 2 months". Under a minute gives `nowLabel`. An unreadable date gives an empty string. */
export function tngAuthRelativeTime(date: TngDateInput, now: TngDateInput = Date.now(), locale = 'en', nowLabel = 'just now'): string {
  const t = toMs(date);
  const n = toMs(now);
  if (!Number.isFinite(t) || !Number.isFinite(n)) return '';
  const diff = t - n;
  if (Math.abs(diff) < 60_000) return nowLabel;
  let fmt: Intl.RelativeTimeFormat;
  try {
    fmt = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  } catch {
    fmt = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  }
  for (const [unit, ms] of UNITS) {
    if (Math.abs(diff) >= ms) return fmt.format(Math.trunc(diff / ms), unit);
  }
  return nowLabel;
}

/** A readable, locale aware date and time, used as the hover text of a relative time. */
export function tngAbsoluteTime(date: TngDateInput, locale = 'en'): string {
  const t = toMs(date);
  if (!Number.isFinite(new Date(t).getTime())) return ''; // finite numbers beyond the Date range (1e300) are not dates
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(t);
  } catch {
    return new Date(t).toISOString();
  }
}

/** ISO text for a `<time datetime>` attribute, or null for an unreadable date. */
export function tngIsoTime(date: TngDateInput): string | null {
  const t = toMs(date);
  return Number.isFinite(new Date(t).getTime()) ? new Date(t).toISOString() : null;
}

/** Hides most of an IP address: `203.0.113.42` becomes `203.0.•.•`, `2001:db8:85a3::1` becomes `2001:db8:•`. */
export function tngMaskIp(ip: string | null | undefined): string {
  if (!ip || typeof ip !== 'string') return '';
  const v = ip.trim();
  if (v.includes(':')) {
    const parts = v.split(':').filter(Boolean);
    return parts.slice(0, 2).join(':') + ':•';
  }
  const parts = v.split('.');
  if (parts.length === 4) return `${parts[0]}.${parts[1]}.•.•`;
  return '•••';
}

/** Dots for a secret, capped so the length of the secret is not revealed beyond `max`. */
export function tngMaskSecret(secret: string, max = 32): string {
  return '•'.repeat(Math.max(8, Math.min(Array.from(secret).length, max)));
}

/**
 * A signal with the current time in milliseconds that refreshes every `everyMs` (default one minute), so relative times
 * stay true on a page that stays open. Call it in an injection context; the timer is cleaned up with the component.
 */
export function tngNowSignal(everyMs = 60_000): Signal<number> {
  const now = signal(Date.now());
  if (isPlatformBrowser(inject(PLATFORM_ID))) {
    const id = setInterval(() => now.set(Date.now()), everyMs);
    inject(DestroyRef).onDestroy(() => clearInterval(id));
  }
  return now;
}
