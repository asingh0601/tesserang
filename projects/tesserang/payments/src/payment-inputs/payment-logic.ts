/*
 * Pure validators and formatters of the card, IBAN and VAT inputs. None of them logs, stores or sends a value.
 * A passing check means the text has the right shape and check digits; it does not mean the card, account or
 * company exists.
 */

// ---------------------------------------------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------------------------------------------

/** A card scheme the input recognises from the first digits. */
export type TngCardBrand = 'visa' | 'mastercard' | 'amex' | 'discover' | 'jcb' | 'diners' | 'unionpay' | 'rupay' | 'maestro' | 'unknown';

/** What is known about a card scheme: valid lengths, CVC length and how the number is grouped. */
export interface TngCardBrandInfo {
  /** The scheme. */
  brand: TngCardBrand;
  /** Display name of the scheme. */
  name: string;
  /** Allowed numbers of digits. */
  lengths: readonly number[];
  /** Digits of the security code (4 for American Express, otherwise 3). */
  cvcLength: number;
}

const BRAND_INFO: Record<TngCardBrand, TngCardBrandInfo> = {
  visa: { brand: 'visa', name: 'Visa', lengths: [13, 16, 19], cvcLength: 3 },
  mastercard: { brand: 'mastercard', name: 'Mastercard', lengths: [16], cvcLength: 3 },
  amex: { brand: 'amex', name: 'American Express', lengths: [15], cvcLength: 4 },
  discover: { brand: 'discover', name: 'Discover', lengths: [16, 17, 18, 19], cvcLength: 3 },
  jcb: { brand: 'jcb', name: 'JCB', lengths: [16, 17, 18, 19], cvcLength: 3 },
  diners: { brand: 'diners', name: 'Diners Club', lengths: [14, 15, 16, 17, 18, 19], cvcLength: 3 },
  unionpay: { brand: 'unionpay', name: 'UnionPay', lengths: [16, 17, 18, 19], cvcLength: 3 },
  rupay: { brand: 'rupay', name: 'RuPay', lengths: [16], cvcLength: 3 },
  maestro: { brand: 'maestro', name: 'Maestro', lengths: [12, 13, 14, 15, 16, 17, 18, 19], cvcLength: 3 },
  unknown: { brand: 'unknown', name: 'Card', lengths: [12, 13, 14, 15, 16, 17, 18, 19], cvcLength: 3 },
};

/** The digits of a text: everything else (spaces, dashes, letters) is dropped. */
export function tngDigitsOnly(text: string | null | undefined): string {
  return (text ?? '').replace(/\D/g, '');
}

/**
 * The Luhn (mod 10) check of a digit string, as used by payment cards, Italian VAT numbers and more. Text with
 * anything but digits, or an empty text, fails.
 *
 * @example
 * `tngLuhn('4111111111111111')` is `true`; `tngLuhn('4111111111111112')` is `false`.
 */
export function tngLuhn(digits: string): boolean {
  if (!/^\d+$/.test(digits)) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = digits.charCodeAt(i) - 48;
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

function prefixIn(d: string, lo: number, hi: number): boolean {
  const n = String(lo).length;
  if (d.length < n) return false;
  const p = Number(d.slice(0, n));
  return p >= lo && p <= hi;
}

/**
 * Recognises the card scheme from the leading digits (best effort: the ranges are public but change over time). Returns
 * `'unknown'` while there are too few digits to tell.
 *
 * @example
 * `tngCardBrand('4111 1111')` is `'visa'`; `tngCardBrand('3782')` is `'amex'`.
 */
export function tngCardBrand(number: string): TngCardBrand {
  const d = tngDigitsOnly(number);
  if (!d) return 'unknown';
  if (/^3[47]/.test(d)) return 'amex';
  if (prefixIn(d, 300, 305) || /^3095/.test(d) || /^3[689]/.test(d)) return 'diners';
  if (prefixIn(d, 3528, 3589)) return 'jcb';
  if (/^(5018|5020|5038|5893|6304|6759|676[1-3]|0604)/.test(d)) return 'maestro';
  if (d[0] === '4') return 'visa';
  if (prefixIn(d, 51, 55) || prefixIn(d, 2221, 2720)) return 'mastercard';
  if (/^6011/.test(d) || prefixIn(d, 644, 649) || prefixIn(d, 622126, 622925)) return 'discover';
  if (/^(6521|6522|60|508|81|82)/.test(d)) return 'rupay';
  if (/^65/.test(d)) return 'discover';
  if (/^62/.test(d)) return 'unionpay';
  return 'unknown';
}

/** Lengths, CVC length and name of a card scheme. */
export function tngCardBrandInfo(brand: TngCardBrand): TngCardBrandInfo {
  return BRAND_INFO[brand];
}

/** Number of digits of the security code for a card number: 4 for American Express, otherwise 3. */
export function tngCardCvcLength(number: string): number {
  return BRAND_INFO[tngCardBrand(number)].cvcLength;
}

/** Longest card number of the scheme in digits (19 for most). */
export function tngCardMaxLength(number: string): number {
  const l = BRAND_INFO[tngCardBrand(number)].lengths;
  return l[l.length - 1];
}

/**
 * Groups a card number for display: 4 4 4 4, and 4 6 5 for American Express (4 6 4 for 14 digit Diners Club). Anything
 * that is not a digit is dropped and extra digits beyond the longest length of the scheme are cut.
 *
 * @example
 * `tngCardFormat('378282246310005')` is `'3782 822463 10005'`.
 */
export function tngCardFormat(number: string): string {
  let d = tngDigitsOnly(number);
  const brand = tngCardBrand(d);
  d = d.slice(0, tngCardMaxLength(d));
  const gaps = brand === 'amex' ? [4, 10] : brand === 'diners' && d.length <= 14 ? [4, 10] : [4, 8, 12, 16];
  let out = '';
  for (let i = 0; i < d.length; i++) out += (gaps.includes(i) ? ' ' : '') + d[i];
  return out;
}

/** Why a card number failed. */
export type TngCardNumberProblem = 'empty' | 'incomplete' | 'length' | 'luhn';

/** Result of checking a card number. */
export interface TngCardNumberResult {
  /** True when length and check digit are right. */
  valid: boolean;
  /** The recognised scheme. */
  brand: TngCardBrand;
  /** Why the number failed, absent when valid. */
  problem?: TngCardNumberProblem;
}

/**
 * Checks a card number: allowed length for its scheme and the Luhn check digit. `incomplete` means more digits may
 * still come (the number is shorter than every allowed length); `length` means it is too long or in between.
 *
 * @example
 * `tngCardNumberCheck('4242 4242 4242 4242').valid` is `true`.
 */
export function tngCardNumberCheck(number: string): TngCardNumberResult {
  const d = tngDigitsOnly(number);
  const brand = tngCardBrand(d);
  if (!d) return { valid: false, brand, problem: 'empty' };
  const lens = BRAND_INFO[brand].lengths;
  if (d.length < lens[0]) return { valid: false, brand, problem: 'incomplete' };
  if (!lens.includes(d.length)) return { valid: false, brand, problem: 'length' };
  if (!tngLuhn(d)) return { valid: false, brand, problem: 'luhn' };
  return { valid: true, brand };
}

/** True when the card number has a valid length and check digit. */
export function tngCardNumberValid(number: string): boolean {
  return tngCardNumberCheck(number).valid;
}

/** How an expiry date is written: two digit year (`MM/YY`, default) or four digit year (`MM/YYYY`). */
export type TngExpiryFormat = 'MM/YY' | 'MM/YYYY';

/** Why an expiry date failed. */
export type TngExpiryProblem = 'empty' | 'incomplete' | 'month' | 'expired' | 'far';

/** Result of checking an expiry date. */
export interface TngExpiryResult {
  /** True for a real month that has not ended yet. */
  valid: boolean;
  /** Month 1 to 12 when the text had one. */
  month?: number;
  /** Four digit year when the text had two or four year digits. */
  year?: number;
  /** Why the date failed, absent when valid. */
  problem?: TngExpiryProblem;
}

/**
 * Checks an expiry date typed as MM/YY (MM/YYYY is accepted too). A card is good through the last day of its month, and
 * a date more than 20 years ahead is rejected as a typo.
 *
 * With `format` `'MM/YYYY'` the year must be written with four digits (`12/30` is `incomplete`).
 *
 * @example
 * `tngExpiryCheck('12/30', new Date(2026, 0, 1)).valid` is `true`; `'01/20'` is `expired` in 2026.
 */
export function tngExpiryCheck(text: string, now: Date = new Date(), format: TngExpiryFormat = 'MM/YY'): TngExpiryResult {
  const d = tngDigitsOnly(text);
  if (!d) return { valid: false, problem: 'empty' };
  if (d.length < 4 || d.length === 5 || (format === 'MM/YYYY' && d.length === 4)) return { valid: false, problem: 'incomplete' };
  const month = Number(d.slice(0, 2));
  const yy = d.slice(2);
  const year = yy.length === 2 ? 2000 + Number(yy) : Number(yy);
  if (month < 1 || month > 12) return { valid: false, month, year, problem: 'month' };
  const ny = now.getFullYear();
  const nm = now.getMonth() + 1;
  if (year < ny || (year === ny && month < nm)) return { valid: false, month, year, problem: 'expired' };
  if (year > ny + 20) return { valid: false, month, year, problem: 'far' };
  return { valid: true, month, year };
}

/** True for a real expiry date that has not passed. */
export function tngExpiryValid(text: string, now: Date = new Date(), format: TngExpiryFormat = 'MM/YY'): boolean {
  return tngExpiryCheck(text, now, format).valid;
}

/**
 * Formats typed digits as `MM/YY`. A first digit above 1 gets a leading zero (`4` is `04/`); a six digit paste
 * `12/2030` is shortened to `12/30`.
 *
 * @example
 * `tngExpiryFormat('1230')` is `'12/30'`.
 */
export function tngExpiryFormat(text: string, format: TngExpiryFormat = 'MM/YY'): string {
  let d = tngDigitsOnly(text);
  const long = format === 'MM/YYYY';
  if (!long && d.length === 6) d = d.slice(0, 2) + d.slice(4);
  if (d.length >= 1 && d[0] > '1') d = '0' + d;
  d = d.slice(0, long ? 6 : 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

/** Why a billing postal code failed. */
export type TngPostalProblem = 'empty' | 'invalid';

/** How a postal code is checked: `us` is five digits or ZIP+4, `any` is a loose check (3 to 10 letters, digits, spaces or hyphens with at least 3 letters or digits). */
export type TngPostalFormat = 'us' | 'any';

/**
 * Cleans a postal code while typing. `us` keeps digits only and writes ZIP+4 as `12345-6789`; `any` keeps upper case letters,
 * digits, spaces and hyphens (at most 10 characters).
 *
 * @example
 * `tngPostalFormat('123456789', 'us')` is `'12345-6789'`.
 */
export function tngPostalFormat(text: string, format: TngPostalFormat = 'any'): string {
  if (format === 'us') {
    const d = tngDigitsOnly(text).slice(0, 9);
    return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
  }
  return (text ?? '').toUpperCase().replace(/[^A-Z0-9 -]/g, '').slice(0, 10);
}

/**
 * Checks a billing postal code. `us`: five digits or ZIP+4. `any`: at least three letters or digits. Format only, never proof the code exists.
 *
 * @example
 * `tngPostalCheck('12345', 'us')` is `null`; `tngPostalCheck('1234', 'us')` is `'invalid'`.
 */
export function tngPostalCheck(text: string, format: TngPostalFormat = 'any'): TngPostalProblem | null {
  const t = (text ?? '').trim();
  if (!t) return 'empty';
  if (format === 'us') {
    const n = tngDigitsOnly(t).length;
    return n === 5 || n === 9 ? null : 'invalid';
  }
  return t.replace(/[^A-Z0-9]/gi, '').length >= 3 ? null : 'invalid';
}

/** True when the security code is digits only and has the length the scheme needs (4 for American Express, else 3). */
export function tngCvcValid(cvc: string, cardNumber = ''): boolean {
  return /^\d+$/.test(cvc) && cvc.length === tngCardCvcLength(cardNumber);
}

// ---------------------------------------------------------------------------------------------------------------
// IBAN
// ---------------------------------------------------------------------------------------------------------------

/** Length of an IBAN by country code (ISO 3166 alpha 2), after the SWIFT IBAN registry plus the territories that share a country's format. */
export const TNG_IBAN_LENGTHS: Readonly<Record<string, number>> = {
  AD: 24, AE: 23, AL: 28, AT: 20, AX: 18, AZ: 28, BA: 20, BE: 16, BG: 22, BH: 22, BI: 27, BL: 27, BR: 29, BY: 28,
  CH: 21, CR: 22, CY: 28, CZ: 24, DE: 22, DJ: 27, DK: 18, DO: 28, EE: 20, EG: 29, ES: 24, FI: 18, FK: 18, FO: 18,
  FR: 27, GB: 22, GE: 22, GF: 27, GG: 22, GI: 23, GL: 18, GP: 27, GR: 27, GT: 28, HR: 21, HU: 28, IE: 22, IL: 23,
  IM: 22, IQ: 23, IS: 26, IT: 27, JE: 22, JO: 30, KW: 30, KZ: 20, LB: 28, LC: 32, LI: 21, LT: 20, LU: 20, LV: 21,
  LY: 25, MC: 27, MD: 24, ME: 22, MF: 27, MK: 19, MN: 20, MQ: 27, MR: 27, MT: 31, MU: 30, NC: 27, NI: 28, NL: 18,
  NO: 15, OM: 23, PF: 27, PK: 24, PL: 28, PM: 27, PS: 29, PT: 25, QA: 29, RE: 27, RO: 24, RS: 22, RU: 33, SA: 24,
  SC: 31, SD: 18, SE: 24, SI: 19, SK: 24, SM: 27, SO: 23, ST: 25, SV: 28, TF: 27, TL: 23, TN: 24, TR: 26, UA: 29,
  VA: 22, VG: 24, WF: 27, XK: 20, YE: 30, YT: 27,
};

/** Upper case IBAN without spaces or any other separator. */
export function tngIbanClean(text: string | null | undefined): string {
  return (text ?? '').replace(/[^0-9a-zA-Z]/g, '').toUpperCase();
}

/**
 * Writes an IBAN in blocks of four, as printed on paper. Spaces, dashes and lower case in the input are fine.
 *
 * @example
 * `tngIbanFormat('gb82west12345698765432')` is `'GB82 WEST 1234 5698 7654 32'`.
 */
export function tngIbanFormat(text: string | null | undefined): string {
  return (tngIbanClean(text).match(/.{1,4}/g) ?? []).join(' ');
}

/** Why an IBAN failed. */
export type TngIbanProblem = 'empty' | 'country' | 'length' | 'chars' | 'checksum';

/** Result of checking an IBAN. */
export interface TngIbanResult {
  /** True when country, length and the mod 97 check all pass. */
  valid: boolean;
  /** Country code as typed, when it has two letters. */
  country?: string;
  /** Why the IBAN failed, absent when valid. */
  problem?: TngIbanProblem;
  /** The length the country requires, when the country is known. */
  expectedLength?: number;
}

function mod97(s: string): number {
  let rem = 0;
  for (const ch of s) {
    const v = ch >= '0' && ch <= '9' ? ch : String(ch.charCodeAt(0) - 55);
    for (const c of v) rem = (rem * 10 + (c.charCodeAt(0) - 48)) % 97;
  }
  return rem;
}

/**
 * Checks an IBAN: country known, right length for the country, only letters and digits in the right places, and the
 * mod 97 check digits. It does not check the bank's own national check digits or that the account exists.
 *
 * @example
 * `tngIbanCheck('DE89 3704 0044 0532 0130 00').valid` is `true`.
 */
export function tngIbanCheck(text: string | null | undefined): TngIbanResult {
  const s = tngIbanClean(text);
  if (!s) return { valid: false, problem: 'empty' };
  const country = s.slice(0, 2);
  if (!/^[A-Z]{2}$/.test(country) || !(country in TNG_IBAN_LENGTHS)) return { valid: false, country: /^[A-Z]{2}$/.test(country) ? country : undefined, problem: 'country' };
  const expectedLength = TNG_IBAN_LENGTHS[country];
  if (s.length !== expectedLength) return { valid: false, country, expectedLength, problem: 'length' };
  if (!/^\d{2}$/.test(s.slice(2, 4))) return { valid: false, country, expectedLength, problem: 'chars' };
  if (mod97(s.slice(4) + s.slice(0, 4)) !== 1) return { valid: false, country, expectedLength, problem: 'checksum' };
  return { valid: true, country, expectedLength };
}

/** True when the IBAN has a known country, the right length and correct mod 97 check digits. */
export function tngIbanValid(text: string | null | undefined): boolean {
  return tngIbanCheck(text).valid;
}

// ---------------------------------------------------------------------------------------------------------------
// VAT and tax ids
// ---------------------------------------------------------------------------------------------------------------

/** A tax id format: the country prefix, a human readable pattern and the check. */
export interface TngVatCountry {
  /** Prefix used in the id (Greece is `EL`). */
  code: string;
  /** Country or tax name. */
  name: string;
  /** Pattern of the part after the prefix. */
  pattern: RegExp;
  /** An example written as printed on invoices (invented or published example numbers). */
  example: string;
  /** Checks the check digit of the part after the prefix. Absent when only the format is checked. */
  checksum?: (number: string) => boolean;
  /** True when the id is written without a country prefix (India GSTIN, Australia ABN). */
  noPrefix?: boolean;
}

const digitsOf = (s: string) => [...s].map((c) => c.charCodeAt(0) - 48);
const weighted = (s: string, w: number[]) => digitsOf(s).reduce((a, d, i) => a + d * w[i], 0);

function deVat(n: string): boolean {
  let p = 10;
  for (const d of digitsOf(n.slice(0, 8))) {
    let s = (d + p) % 10;
    if (s === 0) s = 10;
    p = (2 * s) % 11;
  }
  const c = 11 - p === 10 ? 0 : 11 - p;
  return c === Number(n[8]);
}
function atVat(n: string): boolean {
  const d = digitsOf(n.slice(1));
  let sum = 0;
  for (let i = 0; i < 7; i++) {
    const v = d[i] * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(v / 10) + (v % 10);
  }
  return (96 - sum) % 10 === d[7];
}
function frVat(n: string): boolean {
  if (!/^\d{2}/.test(n)) return true; // keys with letters are not checked
  const siren = Number(n.slice(2));
  return (12 + 3 * (siren % 97)) % 97 === Number(n.slice(0, 2));
}
function beVat(n: string): boolean {
  const v = n.length === 9 ? '0' + n : n;
  return 97 - (Number(v.slice(0, 8)) % 97) === Number(v.slice(8));
}
function plVat(n: string): boolean {
  const s = weighted(n.slice(0, 9), [6, 5, 7, 2, 3, 4, 5, 6, 7]) % 11;
  return s !== 10 && s === Number(n[9]);
}
function dkVat(n: string): boolean {
  return weighted(n, [2, 7, 6, 5, 4, 3, 2, 1]) % 11 === 0;
}
function seVat(n: string): boolean {
  return tngLuhn(n.slice(0, 10));
}
function fiVat(n: string): boolean {
  const c = 11 - (weighted(n.slice(0, 7), [7, 9, 10, 5, 8, 4, 2]) % 11);
  return c !== 10 && (c === 11 ? 0 : c) === Number(n[7]);
}
function ptVat(n: string): boolean {
  const c = 11 - (weighted(n.slice(0, 8), [9, 8, 7, 6, 5, 4, 3, 2]) % 11);
  return (c >= 10 ? 0 : c) === Number(n[8]);
}
function luVat(n: string): boolean {
  return Number(n.slice(0, 6)) % 89 === Number(n.slice(6));
}
function gstin(n: string): boolean {
  const chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const v = chars.indexOf(n[i]) * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(v / 36) + (v % 36);
  }
  return chars[(36 - (sum % 36)) % 36] === n[14];
}
function abn(n: string): boolean {
  const d = digitsOf(n);
  d[0] -= 1;
  return d.reduce((a, v, i) => a + v * [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19][i], 0) % 89 === 0;
}

/** The countries the VAT input knows: EU member states, Northern Ireland, and a few others as examples of non EU formats. */
export const TNG_VAT_COUNTRIES: readonly TngVatCountry[] = [
  { code: 'AT', name: 'Austria', pattern: /^U\d{8}$/, example: 'ATU13585627', checksum: atVat },
  { code: 'BE', name: 'Belgium', pattern: /^[01]\d{9}$/, example: 'BE0417497106', checksum: beVat },
  { code: 'BG', name: 'Bulgaria', pattern: /^\d{9,10}$/, example: 'BG175074752' },
  { code: 'CY', name: 'Cyprus', pattern: /^\d{8}[A-Z]$/, example: 'CY10259033P' },
  { code: 'CZ', name: 'Czechia', pattern: /^\d{8,10}$/, example: 'CZ25123891' },
  { code: 'DE', name: 'Germany', pattern: /^\d{9}$/, example: 'DE136695976', checksum: deVat },
  { code: 'DK', name: 'Denmark', pattern: /^\d{8}$/, example: 'DK13585628', checksum: dkVat },
  { code: 'EE', name: 'Estonia', pattern: /^\d{9}$/, example: 'EE100207415' },
  { code: 'EL', name: 'Greece', pattern: /^\d{9}$/, example: 'EL094259216' },
  { code: 'ES', name: 'Spain', pattern: /^[A-Z0-9]\d{7}[A-Z0-9]$/, example: 'ESA12345674' },
  { code: 'FI', name: 'Finland', pattern: /^\d{8}$/, example: 'FI20774740', checksum: fiVat },
  { code: 'FR', name: 'France', pattern: /^[A-Z0-9]{2}\d{9}$/, example: 'FR40303265045', checksum: frVat },
  { code: 'HR', name: 'Croatia', pattern: /^\d{11}$/, example: 'HR33392005961' },
  { code: 'HU', name: 'Hungary', pattern: /^\d{8}$/, example: 'HU12892312' },
  { code: 'IE', name: 'Ireland', pattern: /^(\d{7}[A-W][A-IW]?|\d[A-Z+*]\d{5}[A-W])$/, example: 'IE6388047V' },
  { code: 'IT', name: 'Italy', pattern: /^\d{11}$/, example: 'IT00743110157', checksum: tngLuhn },
  { code: 'LT', name: 'Lithuania', pattern: /^(\d{9}|\d{12})$/, example: 'LT119511515' },
  { code: 'LU', name: 'Luxembourg', pattern: /^\d{8}$/, example: 'LU15027442', checksum: luVat },
  { code: 'LV', name: 'Latvia', pattern: /^\d{11}$/, example: 'LV40003521600' },
  { code: 'MT', name: 'Malta', pattern: /^\d{8}$/, example: 'MT11679112' },
  { code: 'NL', name: 'Netherlands', pattern: /^\d{9}B\d{2}$/, example: 'NL004495445B01' },
  { code: 'PL', name: 'Poland', pattern: /^\d{10}$/, example: 'PL5260001246', checksum: plVat },
  { code: 'PT', name: 'Portugal', pattern: /^\d{9}$/, example: 'PT501964843', checksum: ptVat },
  { code: 'RO', name: 'Romania', pattern: /^\d{2,10}$/, example: 'RO19386056' },
  { code: 'SE', name: 'Sweden', pattern: /^\d{10}01$/, example: 'SE556703748501', checksum: seVat },
  { code: 'SI', name: 'Slovenia', pattern: /^\d{8}$/, example: 'SI50223054' },
  { code: 'SK', name: 'Slovakia', pattern: /^\d{10}$/, example: 'SK2020317068' },
  { code: 'XI', name: 'Northern Ireland', pattern: /^(\d{9}|\d{12}|GD\d{3}|HA\d{3})$/, example: 'XI123456782' },
  { code: 'GB', name: 'United Kingdom', pattern: /^(\d{9}|\d{12}|GD\d{3}|HA\d{3})$/, example: 'GB123456782' },
  { code: 'NO', name: 'Norway', pattern: /^\d{9}(MVA)?$/, example: 'NO923456783MVA' },
  { code: 'CH', name: 'Switzerland', pattern: /^E\d{9}(MWST|TVA|IVA)?$/, example: 'CHE123456788MWST' },
  { code: 'IN', name: 'India (GSTIN)', pattern: /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, example: '27AAPFU0939F1ZV', checksum: gstin, noPrefix: true },
  { code: 'AU', name: 'Australia (ABN)', pattern: /^\d{11}$/, example: '51 824 753 556', checksum: abn, noPrefix: true },
];

/** Why a tax id failed. */
export type TngVatProblem = 'empty' | 'country' | 'format' | 'checksum';

/** Result of checking a tax id. */
export interface TngVatResult {
  /** True when the format (and the check digit, where the country has a simple one) is right. This is not registry validity. */
  valid: boolean;
  /** The country prefix, when one was recognised. */
  country?: string;
  /** The id without prefix, spaces or dots. */
  number?: string;
  /** True when the country has a check digit rule that was applied. */
  checksumVerified: boolean;
  /** Why the id failed, absent when valid. */
  problem?: TngVatProblem;
}

/** Upper case without spaces, dots, dashes or slashes. */
export function tngVatClean(text: string | null | undefined): string {
  return (text ?? '').replace(/[\s.\-/]/g, '').toUpperCase();
}

/** Splits a tax id into country and number. `defaultCountry` is used when the text has no recognised prefix. */
function splitVat(text: string | null | undefined, defaultCountry?: string | null): { country: string | null; number: string } {
  let s = tngVatClean(text);
  const fixed = defaultCountry ? (defaultCountry.toUpperCase() === 'GR' ? 'EL' : defaultCountry.toUpperCase()) : null;
  if (fixed) {
    const meta = TNG_VAT_COUNTRIES.find((c) => c.code === fixed);
    if (meta && !meta.noPrefix && s.startsWith(fixed)) s = s.slice(2);
    if (meta?.code === 'EL' && s.startsWith('GR')) s = s.slice(2);
    return { country: fixed, number: s };
  }
  if (s.startsWith('GR') && /^GR\d{9}$/.test(s)) s = 'EL' + s.slice(2);
  const prefix = s.slice(0, 2);
  if (TNG_VAT_COUNTRIES.some((c) => c.code === prefix && !c.noPrefix)) return { country: prefix, number: s.slice(2) };
  // no prefix: a GSTIN has its own shape
  if (/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(s)) return { country: 'IN', number: s };
  return { country: /^[A-Z]{2}/.test(prefix) ? prefix : null, number: s };
}

/**
 * Checks the format of a VAT or tax id (and its check digit for countries where the rule is simple). Format validity
 * is not registry validity: a number that passes can still be unregistered, closed or never issued. Confirm
 * a business customer with the tax authority's service (VIES for the EU).
 *
 * @example
 * `tngVatCheck('DE 136 695 976').valid` is `true`.
 */
export function tngVatCheck(text: string | null | undefined, country?: string | null): TngVatResult {
  const s = tngVatClean(text);
  if (!s) return { valid: false, checksumVerified: false, problem: 'empty' };
  const parts = splitVat(text, country);
  const meta = TNG_VAT_COUNTRIES.find((c) => c.code === parts.country);
  if (!meta) return { valid: false, country: parts.country ?? undefined, number: parts.number, checksumVerified: false, problem: 'country' };
  if (!meta.pattern.test(parts.number)) return { valid: false, country: meta.code, number: parts.number, checksumVerified: false, problem: 'format' };
  if (meta.checksum) {
    const core = meta.code === 'NO' ? parts.number.replace(/MVA$/, '') : parts.number;
    if (!meta.checksum(core)) return { valid: false, country: meta.code, number: parts.number, checksumVerified: true, problem: 'checksum' };
    return { valid: true, country: meta.code, number: parts.number, checksumVerified: true };
  }
  return { valid: true, country: meta.code, number: parts.number, checksumVerified: false };
}

/** True when the id passes the format (and, where simple, check digit) rules. Not a registry lookup. */
export function tngVatValid(text: string | null | undefined, country?: string | null): boolean {
  return tngVatCheck(text, country).valid;
}

/**
 * Writes a tax id the way invoices print it: prefix, a space, the number (an Australian ABN as 2 3 3 3 digits, a
 * Swiss id without spaces). Text that has no recognised country is only cleaned and upper cased.
 *
 * @example
 * `tngVatFormat('de136695976')` is `'DE 136695976'`.
 */
export function tngVatFormat(text: string | null | undefined, country?: string | null): string {
  const parts = splitVat(text, country);
  const meta = TNG_VAT_COUNTRIES.find((c) => c.code === parts.country);
  if (!meta) return tngVatClean(text);
  if (meta.code === 'AU') return (parts.number.match(/^(\d{0,2})(\d{0,3})(\d{0,3})(\d{0,3})/) ?? []).slice(1).filter(Boolean).join(' ');
  if (meta.noPrefix) return parts.number;
  if (!parts.number) return meta.code;
  return `${meta.code} ${parts.number}`;
}
