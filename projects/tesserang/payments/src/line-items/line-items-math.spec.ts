import { TngLineItem, tngLineItemProblems, tngLineTotals, tngMinorToMajor, tngParseLooseNumber } from './line-items-math';

const line = (quantity: number | null, unitPrice: number | null, taxRate: number | null = 0, discount: number | null = null, extra: Partial<TngLineItem> = {}): TngLineItem => ({
  description: 'x',
  quantity,
  unitPrice,
  taxRate,
  discount,
  ...extra,
});

describe('tngLineTotals: money without floating point error', () => {
  it('adds 0.1 and 0.2 exactly', () => {
    const r = tngLineTotals([line(1, 0.1), line(1, 0.2)]);
    expect(r.subtotal).toBe(30);
    expect(r.total).toBe(30);
  });
  it('multiplies 3 x 0.1 and 1.1 x 3 exactly', () => {
    expect(tngLineTotals([line(3, 0.1)]).total).toBe(30);
    expect(tngLineTotals([line(3, 1.1)]).total).toBe(330);
    expect(tngLineTotals([line(0.07, 100)]).total).toBe(700);
  });
  it('rounds half away from zero on the exact product', () => {
    expect(tngLineTotals([line(1, 1.005)]).total).toBe(101);
    expect(tngLineTotals([line(1, 2.675)]).total).toBe(268);
    expect(tngLineTotals([line(1, 0.004)]).total).toBe(0);
    expect(tngLineTotals([line(-1, 1.005)]).total).toBe(-101);
    expect(tngLineTotals([line(-1, 0.005)]).total).toBe(-1);
  });
  it('keeps unit prices with more decimals than the currency', () => {
    expect(tngLineTotals([line(1000, 0.0125)]).total).toBe(1250); // 12.50
    expect(tngLineTotals([line(3, 0.0125)]).total).toBe(4); // 0.0375 -> 0.04
  });
  it('stays exact with large amounts', () => {
    const r = tngLineTotals([line(1_000_000, 9_999_999.99), line(1, 0.01)]);
    expect(r.lines[0].total).toBe(999999999000000);
    expect(r.subtotal).toBe(999999999000001);
    const t = tngLineTotals([line(123456789, 987654.32, 19)]);
    // 123456789 x 987654.32 = 121932629103... checked digit by digit with BigInt
    expect(BigInt(t.lines[0].total)).toBe((123456789n * 98765432n) / 1n);
  });
  it('knows the currency decimals', () => {
    expect(tngLineTotals([line(3, 1.5)], { currency: 'JPY' }).total).toBe(5); // 4.5 yen rounds to 5
    expect(tngLineTotals([line(1, 1.2345)], { currency: 'KWD' }).total).toBe(1235);
    expect(tngLineTotals([line(1, 1)], { decimals: 4 }).total).toBe(10000);
    expect(tngLineTotals([line(1, 19.99)]).decimals).toBe(2);
  });
  it('treats missing numbers as zero and an empty list as zero', () => {
    expect(tngLineTotals([line(null, 5)]).total).toBe(0);
    expect(tngLineTotals([line(2, null)]).total).toBe(0);
    const r = tngLineTotals([]);
    expect(r.total).toBe(0);
    expect(r.taxLines).toEqual([]);
  });
});

describe('tngLineTotals: discounts', () => {
  it('applies a line discount in percent and amount and keeps gross - discount = total', () => {
    const r = tngLineTotals([line(3, 3.33, 0, 10), line(2, 5, 0, 1.5, { discountType: 'amount' })]);
    expect(r.lines[0]).toEqual({ gross: 999, discount: 100, total: 899 }); // 9.99 - 0.999 = 8.991 -> 8.99
    expect(r.lines[1]).toEqual({ gross: 1000, discount: 150, total: 850 });
    for (const l of r.lines) expect(l.gross - l.discount).toBe(l.total);
  });
  it('applies an order discount in percent, rounded once', () => {
    const r = tngLineTotals([line(1, 10.05)], { orderDiscount: { type: 'percent', value: 10 } });
    expect(r.discount).toBe(101); // 100.5 cents rounds up
    expect(r.total).toBe(904);
  });
  it('caps an amount discount at the subtotal and ignores negative values', () => {
    expect(tngLineTotals([line(1, 10)], { orderDiscount: { type: 'amount', value: 50 } }).total).toBe(0);
    expect(tngLineTotals([line(1, 10)], { orderDiscount: { type: 'amount', value: -5 } }).total).toBe(1000);
    expect(tngLineTotals([line(1, 10)], { orderDiscount: { type: 'percent', value: null } }).total).toBe(1000);
  });
  it('shares the order discount over tax rates so the parts add up', () => {
    const items = [line(1, 0.01, 0), line(1, 0.01, 10), line(1, 0.01, 20)];
    const r = tngLineTotals(items, { orderDiscount: { type: 'amount', value: 0.01 } });
    expect(r.discount).toBe(1);
    // one cent goes to exactly one group (the first on equal remainders), bases add up to subtotal - discount
    expect(r.taxLines.reduce((a, t) => a + t.base, 0)).toBe(r.subtotal - r.discount);
  });
});

describe('tngLineTotals: tax', () => {
  it('computes tax once per rate, not per line', () => {
    const r = tngLineTotals([line(1, 0.33, 20), line(1, 0.33, 20), line(1, 0.33, 20)]);
    expect(r.taxLines).toEqual([{ rate: 20, base: 99, tax: 20 }]); // 0.198 -> 0.20, not 3 x 0.07
    expect(r.total).toBe(119);
  });
  it('lists the breakdown by rate in ascending order', () => {
    const r = tngLineTotals([line(1, 100, 20), line(1, 50, 7), line(2, 10, 0)]);
    expect(r.taxLines.map((t) => t.rate)).toEqual([0, 7, 20]);
    expect(r.tax).toBe(350 + 2000);
    expect(r.total).toBe(10000 + 5000 + 2000 + 350 + 2000);
  });
  it('supports fractional rates', () => {
    const r = tngLineTotals([line(1, 100, 7.5)]);
    expect(r.tax).toBe(750);
    expect(tngLineTotals([line(1, 0.1, 8.875)]).tax).toBe(1); // 0.0089 -> 0.01
  });
  it('handles prices that include tax', () => {
    const r = tngLineTotals([line(1, 120, 20)], { taxMode: 'inclusive' });
    expect(r.taxLines).toEqual([{ rate: 20, base: 10000, tax: 2000 }]);
    expect(r.total).toBe(12000);
    expect(r.subtotal).toBe(12000);
    const r2 = tngLineTotals([line(1, 10, 19)], { taxMode: 'inclusive' });
    expect(r2.tax).toBe(160); // 10 x 19 / 119 = 1.5966
    expect(r2.total).toBe(1000);
  });
  it('adds shipping after the discount, taxed at its own rate', () => {
    const r = tngLineTotals([line(1, 100, 20)], { shipping: 10, shippingTaxRate: 20, orderDiscount: { type: 'percent', value: 10 } });
    expect(r.discount).toBe(1000);
    expect(r.taxLines).toEqual([{ rate: 20, base: 10000, tax: 2000 }]); // 90 + 10
    expect(r.total).toBe(9000 + 1000 + 2000);
    const free = tngLineTotals([line(1, 100, 20)], { shipping: 5 });
    expect(free.taxLines.map((t) => t.rate)).toEqual([0, 20]);
    expect(free.total).toBe(10000 + 2000 + 500);
  });
  it('allows credit lines (negative quantity)', () => {
    const r = tngLineTotals([line(2, 50, 10), line(-1, 50, 10)]);
    expect(r.subtotal).toBe(5000);
    expect(r.tax).toBe(500);
  });
});

describe('helpers', () => {
  it('converts minor units to major', () => {
    expect(tngMinorToMajor(1999, 2)).toBe(19.99);
    expect(tngMinorToMajor(30, 2)).toBe(0.3);
    expect(tngMinorToMajor(5, 0)).toBe(5);
    expect(tngMinorToMajor(-5, 2)).toBe(-0.05);
  });
  it('reads typed numbers loosely', () => {
    expect(tngParseLooseNumber('1,5')).toBe(1.5);
    expect(tngParseLooseNumber('1,234.50')).toBe(1234.5);
    expect(tngParseLooseNumber('1.234,50')).toBe(1234.5);
    expect(tngParseLooseNumber('1,234,567')).toBe(1234567);
    expect(tngParseLooseNumber(' -12 ')).toBe(-12);
    expect(tngParseLooseNumber('')).toBeNull();
    expect(tngParseLooseNumber('-')).toBeNull();
    expect(tngParseLooseNumber('1.')).toBeNull();
    expect(tngParseLooseNumber('abc')).toBeNull();
    expect(tngParseLooseNumber('1e5')).toBeNull();
  });
  it('validates a row', () => {
    expect(tngLineItemProblems(line(1, 5, 0, null, { description: '  ' }))).toEqual(['description']);
    const ok = { description: 'Work', quantity: 2, unitPrice: 10, taxRate: 20, discount: 10 } as TngLineItem;
    expect(tngLineItemProblems(ok)).toEqual([]);
    expect(tngLineItemProblems({ ...ok, quantity: 0 })).toEqual(['quantity']);
    expect(tngLineItemProblems({ ...ok, quantity: -1 })).toEqual(['quantity']);
    expect(tngLineItemProblems({ ...ok, quantity: -1 }, true)).toEqual([]);
    expect(tngLineItemProblems({ ...ok, quantity: null })).toEqual(['quantity']);
    expect(tngLineItemProblems({ ...ok, unitPrice: -1 })).toEqual(['unitPrice']);
    expect(tngLineItemProblems({ ...ok, taxRate: 120 })).toEqual(['taxRate']);
    expect(tngLineItemProblems({ ...ok, discount: 101 })).toEqual(['discount']);
    expect(tngLineItemProblems({ ...ok, discount: 25, discountType: 'amount' })).toEqual(['discount']);
    expect(tngLineItemProblems({ ...ok, discount: 20, discountType: 'amount' })).toEqual([]);
  });
});
