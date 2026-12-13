/*
 * Decimal arithmetic for money without floating point: amounts are handled as strings of digits and as BigInt
 * minor units (cents), so 0.1 + 0.2 style errors cannot happen.
 */

/** A decimal number as digit strings. `int` has no leading zeros (but at least `0`), `frac` has no sign. */
export interface TngDecimal {
  neg: boolean;
  int: string;
  frac: string;
}

/** Decimal and group characters of a locale. */
export interface TngAmountSeparators {
  decimal: string;
  group: string;
}

/** Writes a number without exponent notation, using the shortest decimal text that reads back as the same number. */
function plainNumberString(n: number): string {
  const s = String(n).toLowerCase();
  if (!s.includes('e')) return s;
  const [mant, ex] = s.split('e');
  const exp = Number(ex);
  const neg = mant.startsWith('-');
  const [i, f = ''] = mant.replace('-', '').split('.');
  const digits = i + f;
  const point = i.length + exp;
  let out: string;
  if (point <= 0) out = `0.${'0'.repeat(-point)}${digits}`;
  else if (point >= digits.length) out = digits + '0'.repeat(point - digits.length);
  else out = `${digits.slice(0, point)}.${digits.slice(point)}`;
  return (neg ? '-' : '') + out;
}

/** Reads a number or a plain decimal string (`-12.50`) into digit strings. Returns null for anything else. */
export function tngDecimalFrom(value: number | string | null | undefined): TngDecimal | null {
  if (value === null || value === undefined) return null;
  let s = typeof value === 'number' ? (Number.isFinite(value) ? plainNumberString(value) : '') : value.trim();
  const m = /^([+-]?)(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (m[2] === '' && (m[3] ?? '') === '')) return null;
  s = m[2];
  return { neg: m[1] === '-', int: s.replace(/^0+(?=\d)/, '') || '0', frac: m[3] ?? '' };
}

/** Rounds to `decimals` places, half away from zero (0.125 to 2 places is 0.13, -0.125 is -0.13). */
export function tngRoundDecimal(d: TngDecimal, decimals: number): TngDecimal {
  if (d.frac.length <= decimals) return { ...d, frac: d.frac.padEnd(decimals, '0') };
  const keep = d.frac.slice(0, decimals);
  const up = d.frac.charCodeAt(decimals) >= 53; // '5'
  let n = BigInt(d.int + keep);
  if (up) n += 1n;
  const digits = n.toString().padStart(decimals + 1, '0');
  const int = decimals ? digits.slice(0, -decimals) : digits;
  const frac = decimals ? digits.slice(-decimals) : '';
  const zero = /^0*$/.test(int + frac);
  return { neg: d.neg && !zero, int: int.replace(/^0+(?=\d)/, '') || '0', frac };
}

/** The amount in minor units (cents) as a BigInt, rounded half away from zero. `tngToMinorUnits(12.345, 2)` is `1235n`. */
export function tngToMinorUnits(value: number | string | TngDecimal, decimals: number): bigint {
  const dec = typeof value === 'object' ? value : tngDecimalFrom(value);
  if (!dec) return 0n;
  const r = tngRoundDecimal(dec, decimals);
  const n = BigInt(r.int + r.frac);
  return r.neg ? -n : n;
}

/** Minor units to digit strings. */
export function tngDecimalFromMinor(minor: bigint | number, decimals: number): TngDecimal {
  const m = typeof minor === 'bigint' ? minor : BigInt(Math.round(minor));
  const neg = m < 0n;
  const digits = (neg ? -m : m).toString().padStart(decimals + 1, '0');
  return { neg, int: (decimals ? digits.slice(0, -decimals) : digits).replace(/^0+(?=\d)/, '') || '0', frac: decimals ? digits.slice(-decimals) : '' };
}

/** Minor units to a plain decimal string such as `-12.50`. */
export function tngDecimalToString(d: TngDecimal): string {
  return `${d.neg ? '-' : ''}${d.int}${d.frac ? '.' + d.frac : ''}`;
}

/** Digit strings to a JS number (the nearest double of the decimal text, so no arithmetic error is added). */
export function tngDecimalToNumber(d: TngDecimal): number {
  const n = Number(tngDecimalToString(d));
  return n === 0 ? 0 : n;
}

/** The decimal and group characters a locale uses (Latin digits). Falls back to `.` and `,`. */
export function tngSeparatorsOf(locale: string): TngAmountSeparators {
  try {
    const parts = new Intl.NumberFormat(tngLatinLocale(locale), { minimumFractionDigits: 1 }).formatToParts(1111111.1);
    return {
      decimal: parts.find((p) => p.type === 'decimal')?.value ?? '.',
      group: parts.find((p) => p.type === 'group')?.value ?? ',',
    };
  } catch {
    return { decimal: '.', group: ',' };
  }
}

/** The locale tag with Latin digits forced, so formatted text can be parsed back. */
export function tngLatinLocale(locale: string): string {
  try {
    return new Intl.Locale(locale, { numberingSystem: 'latn' }).toString();
  } catch {
    return 'en-US';
  }
}

/** How many decimals a currency has in its minor unit (`USD` 2, `JPY` 0, `KWD` 3). */
export function tngCurrencyDecimals(currency: string, locale = 'en-US'): number {
  try {
    return new Intl.NumberFormat(tngLatinLocale(locale), { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
}

export interface TngParsedAmount {
  /** The amount, or null when the text holds no digit. */
  decimal: TngDecimal | null;
  /** True when a minus sign (or parentheses) was found. */
  negative: boolean;
  /** True when a decimal separator was found, even with no digit after it yet. */
  hasDecimalPoint: boolean;
  /** Index in the text of the decimal separator, or -1. */
  decimalIndex: number;
}

export interface TngParseAmountOptions {
  /** Decimals of the currency; longer fractions are rounded half away from zero (or cut when `truncate`). */
  decimals: number;
  /** Whether a minus sign is kept. Default true. */
  allowNegative?: boolean;
  /** Cut extra fraction digits instead of rounding them (used while typing). */
  truncate?: boolean;
  /**
   * `strict`: only the locale's decimal character is a decimal point (group characters are dropped).
   * `smart` (default): `.` and `,` both work as the decimal point when that is unambiguous, for pasted text.
   */
  mode?: 'strict' | 'smart';
}

/**
 * Reads an amount from text the way a person writes it. In `smart` mode, `1,234.56`, `1.234,56`, `1234,56`,
 * `1 234,56` and `1'234.56` all read as 1234.56; a lone `.` or `,` followed by exactly three digits is taken as a
 * group separator when it is the locale's group character (`1,234` in English is 1234) and as a decimal point
 * otherwise (`1,5` is 1.5, and so is `1.234` in a locale that groups with spaces).
 */
export function tngParseAmount(text: string, seps: TngAmountSeparators, opts: TngParseAmountOptions): TngParsedAmount {
  const allowNeg = opts.allowNegative !== false;
  const negative = allowNeg && (/[-−–]/.test(text) || /^\s*\(.*\d.*\)\s*$/.test(text));
  const chars: { ch: string; idx: number }[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ((ch >= '0' && ch <= '9') || ch === '.' || ch === ',') chars.push({ ch, idx: i });
  }
  const digitsAll = chars.filter((c) => c.ch >= '0' && c.ch <= '9');
  const seq = chars.filter((c) => c.ch === '.' || c.ch === ',');
  // choose which separator (a position in chars) is the decimal point
  let decAt = -1; // index into chars
  if (opts.mode === 'strict') {
    // locale decimal only; it can be ',' or '.' (anything else, like a space, cannot be typed as decimal here)
    decAt = chars.findIndex((c) => c.ch === seps.decimal);
  } else if (seq.length) {
    const kinds = new Set(seq.map((s) => s.ch));
    if (kinds.size === 2) {
      decAt = chars.lastIndexOf(seq[seq.length - 1]);
    } else if (seq.length === 1) {
      const pos = chars.indexOf(seq[0]);
      const before = chars.slice(0, pos).filter((c) => c.ch >= '0' && c.ch <= '9').length;
      const after = chars.slice(pos + 1).filter((c) => c.ch >= '0' && c.ch <= '9').length;
      const c = seq[0].ch;
      if (c === seps.decimal) decAt = pos;
      else if (c === seps.group) decAt = before > 0 && before <= 3 && after === 3 ? -1 : pos;
      else decAt = pos;
    } // several of the same character: all are group separators
  }
  let int = '';
  let frac = '';
  chars.forEach((c, i) => {
    if (!(c.ch >= '0' && c.ch <= '9')) return;
    if (decAt >= 0 && i > decAt) frac += c.ch;
    else int += c.ch;
  });
  const hasPoint = decAt >= 0 && opts.decimals > 0;
  if (!digitsAll.length) return { decimal: null, negative, hasDecimalPoint: hasPoint, decimalIndex: decAt >= 0 ? chars[decAt].idx : -1 };
  let dec: TngDecimal = { neg: negative, int: int.replace(/^0+(?=\d)/, '') || '0', frac };
  if (frac.length > opts.decimals) dec = opts.truncate ? { ...dec, frac: frac.slice(0, opts.decimals) } : tngRoundDecimal(dec, opts.decimals);
  return { decimal: dec, negative, hasDecimalPoint: hasPoint, decimalIndex: decAt >= 0 ? chars[decAt].idx : -1 };
}

/** Options of the public text helpers. */
export interface TngCurrencyTextOptions {
  /** Currency code such as `USD`. Default `USD`. */
  currency?: string;
  /** Locale tag. Default `en-US`. */
  locale?: string;
  /** Decimals; default from the currency. */
  decimals?: number;
}

/** Parses text such as `$1,234.56` or `1.234,56 €` to a number (major units), rounding half away from zero; null when there is no digit. */
export function tngParseCurrency(text: string, options: TngCurrencyTextOptions = {}): number | null {
  const locale = options.locale ?? 'en-US';
  const decimals = options.decimals ?? tngCurrencyDecimals(options.currency ?? 'USD', locale);
  const r = tngParseAmount(text, tngSeparatorsOf(locale), { decimals, mode: 'smart' });
  return r.decimal ? tngDecimalToNumber(r.decimal) : null;
}

/** Formats a number (major units) with the locale's grouping and the currency's symbol, using exact decimal rounding. */
export function tngFormatCurrency(value: number | null | undefined, options: TngCurrencyTextOptions & { currencyDisplay?: 'code' | 'symbol' | 'narrowSymbol' | 'name' } = {}): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '';
  const currency = options.currency ?? 'USD';
  const locale = options.locale ?? 'en-US';
  const decimals = options.decimals ?? tngCurrencyDecimals(currency, locale);
  const dec = tngRoundDecimal(tngDecimalFrom(value)!, decimals);
  // format the exact decimal text: Intl accepts a decimal string as input, so no double is involved
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: options.currencyDisplay ?? 'symbol',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(tngDecimalToString(dec) as unknown as number);
}
