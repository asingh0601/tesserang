import { TngSheetValue } from './spreadsheet-formula';
import { tngEvaluateSheet } from './spreadsheet-engine';
import {
  TngSheetRange,
  tngClampPos,
  tngFillEdits,
  tngFillTarget,
  tngFillValue,
  tngFormatSheetValue,
  tngJumpEdge,
  tngNextInRange,
  tngNormalizeRange,
  tngParseSheetInput,
  tngParseTsv,
  tngRangeAddress,
  tngRangeContains,
  tngRangeSize,
  tngRangesContain,
  tngRawToText,
  tngSafeColor,
  tngToTsv,
} from './spreadsheet-utils';

describe('tngParseTsv', () => {
  it('splits rows and fields', () => {
    expect(tngParseTsv('a\tb\tc\n1\t2\t3')).toEqual([
      ['a', 'b', 'c'],
      ['1', '2', '3'],
    ]);
  });

  it('accepts CRLF, CR and LF, and drops one trailing line break (Excel adds it)', () => {
    expect(tngParseTsv('a\tb\r\nc\td\r\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
    expect(tngParseTsv('a\rb')).toEqual([['a'], ['b']]);
    expect(tngParseTsv('a\n\n')).toEqual([['a'], ['']]);
    expect(tngParseTsv('')).toEqual([]);
  });

  it('keeps empty fields', () => {
    expect(tngParseTsv('a\t\tc\t')).toEqual([['a', '', 'c', '']]);
    expect(tngParseTsv('\t\n\t')).toEqual([
      ['', ''],
      ['', ''],
    ]);
  });

  it('reads quoted fields with tabs, line breaks and doubled quotes', () => {
    expect(tngParseTsv('"a\tb"\t"line1\nline2"\t"say ""hi"""')).toEqual([['a\tb', 'line1\nline2', 'say "hi"']]);
    expect(tngParseTsv('"x"\ny')).toEqual([['x'], ['y']]);
    expect(tngParseTsv('""')).toEqual([['']]);
  });

  it('is tolerant of stray and unterminated quotes', () => {
    expect(tngParseTsv('5" pipe\tb')).toEqual([['5" pipe', 'b']]);
    expect(tngParseTsv('"unterminated\tb')).toEqual([['"unterminated', 'b']]);
    expect(tngParseTsv('"ab"cd\te')).toEqual([['abcd', 'e']]);
  });

  it('round trips through tngToTsv', () => {
    const rows = [
      ['plain', 'has\ttab', 'has "quote"'],
      ['multi\nline', '', '1'],
    ];
    expect(tngParseTsv(tngToTsv(rows))).toEqual(rows);
  });
});

describe('tngToTsv', () => {
  it('writes values, empties, booleans and errors', () => {
    const [[err]] = tngEvaluateSheet([['=1/0']]);
    expect(tngToTsv([[1, 'a', null, true, false, err]])).toBe('1\ta\t\tTRUE\tFALSE\t#DIV/0!');
  });

  it('quotes only what needs it', () => {
    expect(tngToTsv([['a b', 'c\td', 'e"f']])).toBe('a b\t"c\td"\t"e""f"');
    expect(tngToTsv([])).toBe('');
  });
});

describe('tngParseSheetInput and tngRawToText', () => {
  it('turns typed text into values', () => {
    expect(tngParseSheetInput('42')).toBe(42);
    expect(tngParseSheetInput(' -3.5 ')).toBe(-3.5);
    expect(tngParseSheetInput('1e3')).toBe(1000);
    expect(tngParseSheetInput('25%')).toBe(0.25);
    expect(tngParseSheetInput('true')).toBe(true);
    expect(tngParseSheetInput('FALSE')).toBe(false);
    expect(tngParseSheetInput('hello')).toBe('hello');
    expect(tngParseSheetInput('')).toBeNull();
    expect(tngParseSheetInput('=A1+1')).toBe('=A1+1');
  });

  it('keeps zip codes and very long numbers as text', () => {
    expect(tngParseSheetInput('00501')).toBe('00501');
    expect(tngParseSheetInput('12345678901234567890')).toBe('12345678901234567890');
    expect(tngParseSheetInput('0.5')).toBe(0.5);
  });

  it('writes raw values back as editable text', () => {
    expect(tngRawToText(null)).toBe('');
    expect(tngRawToText(3.5)).toBe('3.5');
    expect(tngRawToText(true)).toBe('TRUE');
    expect(tngRawToText('=A1')).toBe('=A1');
  });
});

describe('ranges and selection maths', () => {
  it('normalises corners in any order', () => {
    expect(tngNormalizeRange({ row: 5, col: 4 }, { row: 2, col: 7 })).toEqual({ r1: 2, c1: 4, r2: 5, c2: 7 });
    expect(tngNormalizeRange({ row: 1, col: 1 }, { row: 1, col: 1 })).toEqual({ r1: 1, c1: 1, r2: 1, c2: 1 });
  });

  it('tests containment, also over several ranges (Ctrl+click)', () => {
    const a: TngSheetRange = { r1: 1, c1: 1, r2: 3, c2: 3 };
    const b: TngSheetRange = { r1: 10, c1: 0, r2: 10, c2: 0 };
    expect(tngRangeContains(a, 2, 2)).toBe(true);
    expect(tngRangeContains(a, 4, 2)).toBe(false);
    expect(tngRangesContain([a, b], 10, 0)).toBe(true);
    expect(tngRangesContain([a, b], 10, 1)).toBe(false);
    expect(tngRangeSize(a)).toEqual({ rows: 3, cols: 3 });
  });

  it('prints range addresses', () => {
    const label = (c: number): string => String.fromCharCode(65 + c);
    expect(tngRangeAddress({ r1: 0, c1: 0, r2: 0, c2: 0 }, label)).toBe('A1');
    expect(tngRangeAddress({ r1: 1, c1: 1, r2: 4, c2: 3 }, label)).toBe('B2:D5');
  });

  it('keeps a position inside the grid', () => {
    expect(tngClampPos({ row: -3, col: 99 }, 10, 5)).toEqual({ row: 0, col: 4 });
    expect(tngClampPos({ row: 4, col: 2 }, 10, 5)).toEqual({ row: 4, col: 2 });
  });

  describe('tngJumpEdge (Ctrl+Arrow)', () => {
    // Column 0: rows 2..4 filled, row 7 filled, everything else empty.
    const filled = new Set([2, 3, 4, 7]);
    const empty = (r: number): boolean => !filled.has(r);
    const jump = (row: number, d: number): number => tngJumpEdge({ row, col: 0 }, d, 0, 12, 1, empty).row;

    it('goes to the end of a block of filled cells', () => {
      expect(jump(2, 1)).toBe(4);
      expect(jump(3, 1)).toBe(4);
      expect(jump(4, -1)).toBe(2);
    });

    it('goes to the next filled cell from an empty one or from the end of a block', () => {
      expect(jump(0, 1)).toBe(2);
      expect(jump(4, 1)).toBe(7);
      expect(jump(5, 1)).toBe(7);
      expect(jump(7, -1)).toBe(4);
    });

    it('stops at the edge of the sheet', () => {
      expect(jump(7, 1)).toBe(11);
      expect(jump(2, -1)).toBe(0);
      expect(jump(11, 1)).toBe(11);
      expect(jump(0, -1)).toBe(0);
    });
  });

  describe('tngNextInRange (Tab and Enter inside a selection)', () => {
    const r: TngSheetRange = { r1: 1, c1: 1, r2: 2, c2: 3 };

    it('returns null for a single cell', () => {
      expect(tngNextInRange({ r1: 0, c1: 0, r2: 0, c2: 0 }, { row: 0, col: 0 }, 1, 'row')).toBeNull();
    });

    it('walks along rows and wraps', () => {
      expect(tngNextInRange(r, { row: 1, col: 1 }, 1, 'row')).toEqual({ row: 1, col: 2 });
      expect(tngNextInRange(r, { row: 1, col: 3 }, 1, 'row')).toEqual({ row: 2, col: 1 });
      expect(tngNextInRange(r, { row: 2, col: 3 }, 1, 'row')).toEqual({ row: 1, col: 1 });
      expect(tngNextInRange(r, { row: 1, col: 1 }, -1, 'row')).toEqual({ row: 2, col: 3 });
    });

    it('walks down columns and wraps', () => {
      expect(tngNextInRange(r, { row: 1, col: 1 }, 1, 'column')).toEqual({ row: 2, col: 1 });
      expect(tngNextInRange(r, { row: 2, col: 1 }, 1, 'column')).toEqual({ row: 1, col: 2 });
      expect(tngNextInRange(r, { row: 2, col: 3 }, 1, 'column')).toEqual({ row: 1, col: 1 });
      expect(tngNextInRange(r, { row: 1, col: 1 }, -1, 'column')).toEqual({ row: 2, col: 3 });
    });
  });
});

describe('fill', () => {
  const src: TngSheetRange = { r1: 0, c1: 0, r2: 1, c2: 0 };

  it('works out the target from the pointer: the larger overshoot wins', () => {
    expect(tngFillTarget(src, { row: 0, col: 0 })).toBeNull();
    expect(tngFillTarget(src, { row: 5, col: 0 })).toEqual({ vertical: true, backwards: false, range: { r1: 2, r2: 5, c1: 0, c2: 0 } });
    expect(tngFillTarget(src, { row: 3, col: 5 })).toEqual({ vertical: false, backwards: false, range: { r1: 0, r2: 1, c1: 1, c2: 5 } });
    const mid: TngSheetRange = { r1: 4, c1: 4, r2: 5, c2: 5 };
    expect(tngFillTarget(mid, { row: 1, col: 5 })).toEqual({ vertical: true, backwards: true, range: { r1: 1, r2: 3, c1: 4, c2: 5 } });
    expect(tngFillTarget(mid, { row: 5, col: 1 })).toEqual({ vertical: false, backwards: true, range: { r1: 4, r2: 5, c1: 1, c2: 3 } });
  });

  it('continues a numeric series from two or more numbers', () => {
    expect([2, 3, 4].map((p) => tngFillValue([1, 2], p))).toEqual([3, 4, 5]);
    expect([3, 4].map((p) => tngFillValue([10, 20, 30], p))).toEqual([40, 50]);
    expect([-1, -2].map((p) => tngFillValue([10, 20], p))).toEqual([0, -10]);
    expect([2, 3].map((p) => tngFillValue([0.1, 0.2], p))).toEqual([0.3, 0.4]);
  });

  it('copies a single number and cycles other values', () => {
    expect([1, 2].map((p) => tngFillValue([5], p))).toEqual([5, 5]);
    expect([2, 3, 4].map((p) => tngFillValue(['a', 'b'], p))).toEqual(['a', 'b', 'a']);
    expect([3].map((p) => tngFillValue([1, 'x', 3], p))).toEqual([1]);
    expect(tngFillValue([true, null], 3)).toBeNull();
  });

  it('counts text that ends in a number', () => {
    expect([1, 2].map((p) => tngFillValue(['Item 1'], p))).toEqual(['Item 2', 'Item 3']);
    expect([2, 3].map((p) => tngFillValue(['Q1', 'Q2'], p))).toEqual(['Q3', 'Q4']);
    expect(tngFillValue(['Row 007'], 1)).toBe('Row 008');
    expect(tngFillValue(['Item 1', 'Other 2'], 2)).toBe('Item 1');
    expect(tngFillValue(['Item 2'], -3)).toBe('Item 2');
  });

  function fill(data: TngSheetValue[][], source: TngSheetRange, to: { row: number; col: number }): TngSheetValue[][] {
    const target = tngFillTarget(source, to)!;
    const out = data.map((r) => r.slice());
    for (const e of tngFillEdits(source, target, (r, c) => data[r]?.[c] ?? null)) {
      while (out.length <= e.row) out.push([]);
      while (out[e.row].length <= e.col) out[e.row].push(null);
      out[e.row][e.col] = e.value;
    }
    return out;
  }

  it('fills a column down with a series', () => {
    const out = fill([[1], [2]], { r1: 0, c1: 0, r2: 1, c2: 0 }, { row: 4, col: 0 });
    expect(out.map((r) => r[0])).toEqual([1, 2, 3, 4, 5]);
  });

  it('fills up and to the left', () => {
    expect(fill([[null], [null], [5], [6]], { r1: 2, c1: 0, r2: 3, c2: 0 }, { row: 0, col: 0 }).map((r) => r[0])).toEqual([3, 4, 5, 6]);
    expect(fill([[10, 20]], { r1: 0, c1: 1, r2: 0, c2: 1 }, { row: 0, col: 0 }).map((r) => r)).toEqual([[20, 20]]);
  });

  it('adjusts relative references when it fills a formula down', () => {
    const out = fill([[1, 10, '=A1*B1']], { r1: 0, c1: 2, r2: 0, c2: 2 }, { row: 3, col: 2 });
    expect(out.map((r) => r[2])).toEqual(['=A1*B1', '=A2*B2', '=A3*B3', '=A4*B4']);
  });

  it('keeps absolute references and adjusts mixed ones when it fills a formula sideways', () => {
    const out = fill([[1, '=$A$1+A$1+$A1']], { r1: 0, c1: 1, r2: 0, c2: 1 }, { row: 0, col: 3 });
    expect(out[0]).toEqual([1, '=$A$1+A$1+$A1', '=$A$1+B$1+$A1', '=$A$1+C$1+$A1']);
  });

  it('fills several columns at once, each its own lane', () => {
    const out = fill(
      [
        [1, 'a'],
        [2, 'b'],
      ],
      { r1: 0, c1: 0, r2: 1, c2: 1 },
      { row: 3, col: 1 },
    );
    expect(out.map((r) => r[0])).toEqual([1, 2, 3, 4]);
    expect(out.map((r) => r[1])).toEqual(['a', 'b', 'a', 'b']);
  });

  it('filled formulas calculate', () => {
    const out = fill([[1, '=A1*2']], { r1: 0, c1: 1, r2: 0, c2: 1 }, { row: 2, col: 1 });
    // A2 and A3 are empty, so B2 and B3 give 0.
    expect(tngEvaluateSheet(out).map((r) => r[1])).toEqual([2, 0, 0]);
  });
});

describe('formatting', () => {
  const f = (v: number, style: Parameters<typeof tngFormatSheetValue>[1]): string => tngFormatSheetValue(v, style, 'en-US', 'USD');

  it('shows plain numbers without float noise', () => {
    expect(f(0.1 + 0.2, undefined)).toBe('0.3');
    expect(f(1234567, undefined)).toBe('1234567');
    expect(f(1 / 3, undefined)).toBe('0.333333333333');
  });

  it('formats number, percent and currency with decimals', () => {
    expect(f(1234.5, { format: 'number' })).toBe('1,234.50');
    expect(f(1234.5, { format: 'number', decimals: 0 })).toBe('1,235');
    expect(f(0.256, { format: 'percent' })).toBe('26%');
    expect(f(0.256, { format: 'percent', decimals: 1 })).toBe('25.6%');
    expect(f(1234.5, { format: 'currency' })).toBe('$1,234.50');
    expect(f(1234.5, { format: 'currency', decimals: 0 })).toBe('$1,235');
  });

  it('formats a serial number as a date', () => {
    expect(f(45306, { format: 'date' })).toBe('Jan 15, 2024');
  });

  it('uses the locale and currency, and survives an invalid one', () => {
    expect(tngFormatSheetValue(1234.5, { format: 'currency' }, 'de-DE', 'EUR')).toContain('1.234,50');
    expect(tngFormatSheetValue(5, { format: 'currency' }, 'en-US', 'NOT-A-CURRENCY')).toBe('5');
  });

  it('leaves text, booleans, empties and errors alone', () => {
    const [[err]] = tngEvaluateSheet([['=1/0']]);
    expect(tngFormatSheetValue('hi', { format: 'percent' }, 'en-US', 'USD')).toBe('hi');
    expect(tngFormatSheetValue(true, undefined, 'en-US', 'USD')).toBe('TRUE');
    expect(tngFormatSheetValue(null, undefined, 'en-US', 'USD')).toBe('');
    expect(tngFormatSheetValue(err, undefined, 'en-US', 'USD')).toBe('#DIV/0!');
    expect(f(1234.5, { format: 'text' })).toBe('1234.5');
  });

  it('only lets plain CSS colours through', () => {
    expect(tngSafeColor('#ff0000')).toBe('#ff0000');
    expect(tngSafeColor('rgb(10, 20, 30)')).toBe('rgb(10, 20, 30)');
    expect(tngSafeColor('hsl(120 50% 50%)')).toBe('hsl(120 50% 50%)');
    expect(tngSafeColor('tomato')).toBe('tomato');
    expect(tngSafeColor('red; background: url(http://evil)')).toBeNull();
    expect(tngSafeColor('url(http://evil)')).toBeNull();
    expect(tngSafeColor('expression(alert(1))')).toBeNull();
    expect(tngSafeColor(undefined)).toBeNull();
  });
});
