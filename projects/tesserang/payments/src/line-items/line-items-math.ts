/*
 * Money arithmetic of the line items table. Everything is computed on exact decimal digits and BigInt minor units
 * (cents), so 0.1 + 0.2 style errors cannot happen and large amounts stay exact.
 *
 * Rounding rules (all "half away from zero", 0.5 cents goes up, -0.5 cents goes down):
 *  1. A line is quantity x unit price, exact. A line discount (percent of the line, or an amount) is subtracted
 *     exactly. The line is rounded once, when it is turned into minor units: `gross` is the rounded product,
 *     `total` the rounded result after the discount and `discount` is `gross - total`, so the displayed numbers add up.
 *  2. The subtotal is the sum of the rounded line totals.
 *  3. An order discount (percent of the subtotal, rounded once, or an amount that cannot exceed the subtotal) is shared
 *     over the tax rates in proportion to their amounts with the largest remainder method, so the parts add up exactly.
 *  4. Tax is computed once per tax rate on the sum of that rate (never per line) and rounded once. With
 *     `taxMode: 'exclusive'` the tax is added on top: `base x rate / 100`. With `'inclusive'` the prices already contain the tax:
 *     `amount x rate / (100 + rate)`.
 *  5. Shipping is added after the order discount, taxed at `shippingTaxRate`, and counts into the tax group of that rate.
 */

import { tngCurrencyDecimals, tngDecimalFrom } from 'tesserang';

/** How a discount is read: a percentage or a fixed amount of money. */
export type TngDiscountType = 'percent' | 'amount';

/** Whether prices include tax (`inclusive`) or tax is added to them (`exclusive`). */
export type TngTaxMode = 'exclusive' | 'inclusive';

/** One row of the line items table. */
export interface TngLineItem {
  /** Stable id of the row; generated when missing. */
  id?: string | number;
  /** What is sold. */
  description: string;
  /** Quantity; decimals allowed (1.5 hours). */
  quantity: number | null;
  /** Price of one unit in major units. May have more decimals than the currency (0.0125). */
  unitPrice: number | null;
  /** Tax rate in percent (20 for 20 %). */
  taxRate: number | null;
  /** Discount of this line, a percent or an amount, see `discountType`. */
  discount: number | null;
  /** How `discount` is read; percent when missing. */
  discountType?: TngDiscountType;
}

/** The order level discount. */
export interface TngOrderDiscount {
  /** Percent of the subtotal or a fixed amount. */
  type: TngDiscountType;
  /** The percentage or the amount. */
  value: number | null;
}

/** Settings of {@link tngLineTotals}. */
export interface TngLineTotalsOptions {
  /** ISO 4217 code; sets the number of decimals (JPY 0, USD 2, KWD 3). Default USD. */
  currency?: string;
  /** Overrides the number of decimals of the currency. */
  decimals?: number;
  /** Whether prices include tax. Default `exclusive`. */
  taxMode?: TngTaxMode;
  /** Discount on the whole subtotal. */
  orderDiscount?: TngOrderDiscount | null;
  /** Shipping in major units (with tax when the mode is inclusive). */
  shipping?: number | null;
  /** Tax rate in percent that applies to shipping. Default 0. */
  shippingTaxRate?: number | null;
}

/** The amounts of one line, in minor units. */
export interface TngLineAmounts {
  /** Quantity times unit price, rounded. */
  gross: number;
  /** The line discount (`gross - total`). */
  discount: number;
  /** The line after its discount: without tax in `exclusive` mode, with tax in `inclusive` mode. */
  total: number;
}

/** Tax of one rate in the breakdown, in minor units. */
export interface TngTaxLine {
  /** The rate in percent. */
  rate: number;
  /** Amount the tax is computed on, without tax (after the order discount, with shipping). */
  base: number;
  /** The tax of this rate. */
  tax: number;
}

/** The result of {@link tngLineTotals}; every amount is an integer in minor units (cents). */
export interface TngLineTotalsResult {
  /** Amounts per input line, in the same order. */
  lines: TngLineAmounts[];
  /** Sum of the line totals. */
  subtotal: number;
  /** The order level discount, a positive number. */
  discount: number;
  /** Shipping as entered. */
  shipping: number;
  /** Tax by rate, ascending, without empty groups. */
  taxLines: TngTaxLine[];
  /** Sum of the tax. */
  tax: number;
  /** Amount to pay. */
  total: number;
  /** Decimals of the currency: divide the minor units by `10 ** decimals`. */
  decimals: number;
}

// ---- exact decimals -------------------------------------------------------------------------------------------

interface Dec {
  n: bigint;
  s: number;
}

const POW = (k: number): bigint => 10n ** BigInt(k);

function dec(v: number | null | undefined): Dec {
  const d = v === null || v === undefined ? null : tngDecimalFrom(v);
  if (!d) return { n: 0n, s: 0 };
  const n = BigInt(d.int + d.frac);
  return { n: d.neg ? -n : n, s: d.frac.length };
}
const mul = (a: Dec, b: Dec): Dec => ({ n: a.n * b.n, s: a.s + b.s });
function sub(a: Dec, b: Dec): Dec {
  const s = Math.max(a.s, b.s);
  return { n: a.n * POW(s - a.s) - b.n * POW(s - b.s), s };
}
const abs = (x: bigint) => (x < 0n ? -x : x);

/** n / d rounded half away from zero; d must be positive. */
function divRound(n: bigint, d: bigint): bigint {
  const q = abs(n) / d;
  const r = abs(n) % d;
  const up = r * 2n >= d ? q + 1n : q;
  return n < 0n ? -up : up;
}
/** The value in minor units, rounded half away from zero. */
function toMinor(a: Dec, decimals: number): bigint {
  if (a.s <= decimals) return a.n * POW(decimals - a.s);
  return divRound(a.n, POW(a.s - decimals));
}
function floorDiv(n: bigint, d: bigint): bigint {
  const q = n / d;
  return n % d !== 0n && n < 0n !== d < 0n ? q - 1n : q;
}

/**
 * Totals of an invoice style item list, in exact integer minor units. See the rounding rules at the top of this file:
 * every line is rounded once, tax is computed once per rate, the order discount is shared over the rates with the
 * largest remainder method. Missing numbers count as 0. Values are not clamped: validate them first
 * (see the component's validation).
 *
 * @example
 * `tngLineTotals([{ description: 'Pen', quantity: 3, unitPrice: 0.1, taxRate: 20, discount: null }]).total` is `36` (0.36).
 */
export function tngLineTotals(items: readonly TngLineItem[], options: TngLineTotalsOptions = {}): TngLineTotalsResult {
  const decimals = options.decimals ?? tngCurrencyDecimals(options.currency ?? 'USD');
  const inclusive = options.taxMode === 'inclusive';

  const lines: TngLineAmounts[] = [];
  const groups = new Map<number, bigint>(); // rate -> sum of line totals
  let subtotal = 0n;
  for (const it of items) {
    const gross = mul(dec(it.quantity), dec(it.unitPrice));
    const d = dec(it.discount);
    const discount: Dec = it.discountType === 'amount' ? d : { n: mul(gross, d).n, s: mul(gross, d).s + 2 };
    const g = toMinor(gross, decimals);
    const t = toMinor(sub(gross, discount), decimals);
    lines.push({ gross: Number(g), discount: Number(g - t), total: Number(t) });
    subtotal += t;
    const rate = it.taxRate ?? 0;
    groups.set(rate, (groups.get(rate) ?? 0n) + t);
  }

  // order discount
  let orderDiscount = 0n;
  const od = options.orderDiscount;
  if (od && od.value && od.value > 0 && subtotal > 0n) {
    const v = dec(od.value);
    orderDiscount = od.type === 'amount' ? toMinor(v, decimals) : toMinor({ n: v.n * subtotal, s: v.s + 2 }, 0);
    if (orderDiscount > subtotal) orderDiscount = subtotal;
  }

  // share it over the rates (largest remainder)
  const rates = [...groups.keys()].sort((a, b) => a - b);
  const share = new Map<number, bigint>();
  if (orderDiscount > 0n) {
    const parts = rates.map((r, i) => {
      const num = orderDiscount * groups.get(r)!;
      const f = floorDiv(num, subtotal);
      return { r, f, rem: num - f * subtotal, i };
    });
    let left = orderDiscount - parts.reduce((a, p) => a + p.f, 0n);
    for (const p of [...parts].sort((a, b) => (a.rem === b.rem ? a.i - b.i : a.rem > b.rem ? -1 : 1))) {
      if (left > 0n) {
        p.f += 1n;
        left -= 1n;
      }
    }
    for (const p of parts) share.set(p.r, p.f);
  }

  // shipping joins the group of its tax rate
  const shipMinor = toMinor(dec(options.shipping), decimals);
  const shipRate = options.shippingTaxRate ?? 0;
  const bases = new Map<number, bigint>();
  for (const r of rates) bases.set(r, groups.get(r)! - (share.get(r) ?? 0n));
  if (shipMinor !== 0n) bases.set(shipRate, (bases.get(shipRate) ?? 0n) + shipMinor);

  const taxLines: TngTaxLine[] = [];
  let tax = 0n;
  for (const r of [...bases.keys()].sort((a, b) => a - b)) {
    const b = bases.get(r)!;
    const rate = dec(r);
    // exclusive: b * r / 100; inclusive: b * r / (100 + r), both over the exact rate digits
    const t = inclusive ? divRound(b * rate.n, 100n * POW(rate.s) + rate.n) : toMinor({ n: b * rate.n, s: rate.s + 2 }, 0);
    if (b === 0n && t === 0n) continue;
    taxLines.push({ rate: r, base: Number(inclusive ? b - t : b), tax: Number(t) });
    tax += t;
  }

  const total = subtotal - orderDiscount + shipMinor + (inclusive ? 0n : tax);
  return {
    lines,
    subtotal: Number(subtotal),
    discount: Number(orderDiscount),
    shipping: Number(shipMinor),
    taxLines,
    tax: Number(tax),
    total: Number(total),
    decimals,
  };
}

/** Minor units (cents) as a number in major units: `tngMinorToMajor(1999, 2)` is `19.99`. */
export function tngMinorToMajor(minor: number, decimals: number): number {
  return decimals > 0 ? Number((minor / 10 ** decimals).toFixed(decimals)) : minor;
}

/**
 * Reads a typed number the loose way: a comma counts as the decimal mark when there is no point, and when both appear
 * the last one is the decimal mark and the other one groups thousands (`1,234.50` and `1.234,50` are 1234.5). Returns
 * `null` for empty or unreadable text and for a half typed number such as `1.` or `-`.
 *
 * @example
 * `tngParseLooseNumber('1.234,50')` is `1234.5`.
 */
export function tngParseLooseNumber(text: string): number | null {
  let s = text.replace(/[\s ']/g, '');
  if (!s || s === '-' || s === '+') return null;
  const lastDot = s.lastIndexOf('.');
  const lastComma = s.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    const decimalMark = lastDot > lastComma ? '.' : ',';
    s = decimalMark === '.' ? s.replace(/,/g, '') : s.replace(/\./g, '').replace(',', '.');
  } else if (lastComma >= 0) {
    s = s.split(',').length === 2 ? s.replace(',', '.') : s.replace(/,/g, '');
  }
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s) || s.endsWith('.')) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Validation problem codes of one row. */
export type TngLineItemProblem = 'description' | 'quantity' | 'unitPrice' | 'taxRate' | 'discount';

/**
 * Checks one row and returns the fields that are wrong: empty description, quantity that is zero (or negative unless
 * `allowNegative`), negative price, tax outside 0 to 100, a discount above 100 % or above the line amount.
 *
 * @example
 * `tngLineItemProblems({ description: '', quantity: 1, unitPrice: 5, taxRate: 0, discount: null })` is `['description']`.
 */
export function tngLineItemProblems(item: TngLineItem, allowNegative = false): TngLineItemProblem[] {
  const out: TngLineItemProblem[] = [];
  if (!item.description?.trim()) out.push('description');
  const q = item.quantity;
  if (q === null || !Number.isFinite(q) || q === 0 || (q < 0 && !allowNegative)) out.push('quantity');
  const p = item.unitPrice;
  if (p === null || !Number.isFinite(p) || (p < 0 && !allowNegative)) out.push('unitPrice');
  const t = item.taxRate;
  if (t !== null && (!Number.isFinite(t) || t < 0 || t > 100)) out.push('taxRate');
  const d = item.discount;
  if (d !== null && d !== 0) {
    const gross = Math.abs((q ?? 0) * (p ?? 0));
    if (!Number.isFinite(d) || d < 0 || (item.discountType === 'amount' ? d > gross + 1e-9 : d > 100)) out.push('discount');
  }
  return out;
}
