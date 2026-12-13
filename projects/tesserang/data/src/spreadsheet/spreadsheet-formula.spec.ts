import { TngSheetEngine, tngEvaluateSheet } from './spreadsheet-engine';
import {
  TngSheetError,
  TngSheetResult,
  TngSheetValue,
  tngCellAddress,
  tngColumnIndex,
  tngColumnLabel,
  tngIsSheetError,
  tngParseAddress,
  tngParseFormula,
  tngShiftFormula,
} from './spreadsheet-formula';

/** Evaluates one formula in cell A1 of a sheet whose other cells are given. */
function calc(formula: string, rest: TngSheetValue[][] = [], opts: { rows?: number; cols?: number; now?: () => number } = {}): TngSheetResult {
  const data: TngSheetValue[][] = [[formula], ...rest];
  return tngEvaluateSheet(data, opts)[0][0];
}

function code(v: TngSheetResult): string {
  return tngIsSheetError(v) ? v.code : 'not an error: ' + String(v);
}

describe('addresses', () => {
  it('labels columns like a spreadsheet', () => {
    expect(tngColumnLabel(0)).toBe('A');
    expect(tngColumnLabel(25)).toBe('Z');
    expect(tngColumnLabel(26)).toBe('AA');
    expect(tngColumnLabel(27)).toBe('AB');
    expect(tngColumnLabel(701)).toBe('ZZ');
    expect(tngColumnLabel(702)).toBe('AAA');
    expect(tngColumnLabel(-1)).toBe('');
  });

  it('turns labels back into indexes', () => {
    for (const i of [0, 1, 25, 26, 51, 701, 702, 16383]) expect(tngColumnIndex(tngColumnLabel(i))).toBe(i);
    expect(tngColumnIndex('a')).toBe(0);
    expect(tngColumnIndex('1')).toBe(-1);
  });

  it('parses and prints cell addresses', () => {
    expect(tngCellAddress(0, 0)).toBe('A1');
    expect(tngCellAddress(9, 27)).toBe('AB10');
    expect(tngParseAddress('$B$3')).toEqual({ row: 2, col: 1 });
    expect(tngParseAddress('A0')).toBeNull();
    expect(tngParseAddress('hello')).toBeNull();
  });
});

describe('tngParseFormula', () => {
  it('parses a formula with or without the equals sign', () => {
    expect(tngParseFormula('=1+2').ast).toEqual(tngParseFormula('1+2').ast);
    expect(tngParseFormula('=1+2').error).toBeNull();
  });

  it('reports the cells and ranges a formula reads', () => {
    const p = tngParseFormula('=A1+$B$2+SUM(C3:D5)+SUM(F9:E8)');
    expect(p.cells).toEqual([
      { row: 0, col: 0 },
      { row: 1, col: 1 },
    ]);
    expect(p.ranges).toEqual([
      { r1: 2, c1: 2, r2: 4, c2: 3 },
      { r1: 7, c1: 4, r2: 8, c2: 5 },
    ]);
  });

  it('does not throw on broken text and says what is wrong', () => {
    for (const bad of ['=1+', '=(1+2', '=SUM(1,', '="open', '=1 2', '=@', '=A1:', '=#NOPE!']) {
      const p = tngParseFormula(bad);
      expect(p.ast).toBeNull();
      expect(p.error).toBeTruthy();
    }
  });

  it('refuses absurdly deep or long input instead of overflowing the stack', () => {
    expect(tngParseFormula('=' + '('.repeat(5000) + '1' + ')'.repeat(5000)).ast).toBeNull();
    expect(tngParseFormula('=' + '-'.repeat(5000) + '1').ast).toBeNull();
    expect(tngParseFormula('=1' + '+1'.repeat(20000)).ast).toBeNull();
  });

  it('treats a reference past XFD or row 1048576 as #REF!', () => {
    expect(code(calc('=ZZZ1'))).toBe('#REF!');
    expect(code(calc('=A9999999'))).toBe('#REF!');
  });
});

describe('operators and literals', () => {
  it('follows operator precedence', () => {
    expect(calc('=1+2*3')).toBe(7);
    expect(calc('=(1+2)*3')).toBe(9);
    expect(calc('=10-2-3')).toBe(5);
    expect(calc('=2*3+4*5')).toBe(26);
    expect(calc('=8/4/2')).toBe(1);
  });

  it('evaluates ^ from the left and binds unary minus tighter, like Excel', () => {
    expect(calc('=2^3^2')).toBe(64);
    expect(calc('=-2^2')).toBe(4);
    expect(calc('=2^-1')).toBe(0.5);
  });

  it('handles percent and unary signs', () => {
    expect(calc('=50%')).toBe(0.5);
    expect(calc('=200*10%')).toBe(20);
    expect(calc('=--5')).toBe(5);
    expect(calc('=+5')).toBe(5);
    expect(calc('=-(2+3)')).toBe(-5);
  });

  it('handles strings, booleans and concatenation', () => {
    expect(calc('="a"&"b"&1')).toBe('ab1');
    expect(calc('="say ""hi"""')).toBe('say "hi"');
    expect(calc('=TRUE')).toBe(true);
    expect(calc('=false')).toBe(false);
    expect(calc('=1&2')).toBe('12');
    expect(calc('=TRUE&"x"')).toBe('TRUEx');
  });

  it('compares numbers, text (ignoring case) and mixed types', () => {
    expect(calc('=1<2')).toBe(true);
    expect(calc('=2<=2')).toBe(true);
    expect(calc('=3<>3')).toBe(false);
    expect(calc('="abc"="ABC"')).toBe(true);
    expect(calc('="a"<"b"')).toBe(true);
    expect(calc('=1<"a"')).toBe(true);
    expect(calc('="a"<TRUE')).toBe(true);
    expect(calc('=B1=0', [])).toBe(true);
  });

  it('coerces text to numbers in arithmetic', () => {
    expect(calc('="5"+1')).toBe(6);
    expect(calc('=TRUE+1')).toBe(2);
    expect(code(calc('="abc"+1'))).toBe('#VALUE!');
  });

  it('avoids binary floating point noise in text', () => {
    expect(calc('=0.1+0.2&""')).toBe('0.3');
  });
});

describe('references and ranges', () => {
  it('reads cells, absolute or not, and empty cells as 0', () => {
    expect(calc('=B1+$C$1', [[null, 4, 5]] as TngSheetValue[][])).toBe(0);
    const data: TngSheetValue[][] = [['=B1+$C$1+D1', 4, 5]];
    expect(tngEvaluateSheet(data)[0][0]).toBe(9);
  });

  it('sums ranges and ignores text and booleans inside them', () => {
    const data: TngSheetValue[][] = [['=SUM(A2:B4)'], [1, 2], ['x', true], [null, 4]];
    expect(tngEvaluateSheet(data)[0][0]).toBe(7);
  });

  it('accepts a reversed range', () => {
    const data: TngSheetValue[][] = [['=SUM(B3:A2)'], [1, 2], [3, 4]];
    expect(tngEvaluateSheet(data)[0][0]).toBe(10);
  });

  it('gives #VALUE! when a range is used where one value is needed', () => {
    const data: TngSheetValue[][] = [['=A2:A3+1'], [1], [2]];
    expect(code(tngEvaluateSheet(data)[0][0])).toBe('#VALUE!');
  });

  it('gives #REF! for a reference beyond the sheet bounds', () => {
    expect(code(calc('=A5', [], { rows: 3, cols: 3 }))).toBe('#REF!');
    expect(code(calc('=SUM(A2:A9)', [], { rows: 3, cols: 3 }))).toBe('#REF!');
    expect(code(calc('=Z1', [], { rows: 3, cols: 3 }))).toBe('#REF!');
  });

  it('keeps a #REF! literal as an error', () => {
    expect(code(calc('=#REF!+1'))).toBe('#REF!');
  });
});

describe('functions', () => {
  const col: TngSheetValue[][] = [['=0'], [10], [20], [30], ['text'], [null], [true]];

  it('SUM, AVERAGE, MIN, MAX', () => {
    const run = (f: string): TngSheetResult => tngEvaluateSheet([[f], ...col.slice(1)])[0][0];
    expect(run('=SUM(A2:A7)')).toBe(60);
    expect(run('=AVERAGE(A2:A7)')).toBe(20);
    expect(run('=MIN(A2:A7)')).toBe(10);
    expect(run('=MAX(A2:A7)')).toBe(30);
    expect(run('=SUM(A2:A4,5,A2)')).toBe(75);
  });

  it('counts only numbers with COUNT and anything non empty with COUNTA', () => {
    const run = (f: string): TngSheetResult => tngEvaluateSheet([[f], ...col.slice(1)])[0][0];
    expect(run('=COUNT(A2:A7)')).toBe(3);
    expect(run('=COUNTA(A2:A7)')).toBe(5);
  });

  it('AVERAGE of nothing is #DIV/0!, MIN and MAX of nothing are 0', () => {
    expect(code(calc('=AVERAGE(B1:B3)'))).toBe('#DIV/0!');
    expect(calc('=MIN(B1:B3)')).toBe(0);
    expect(calc('=MAX(B1:B3)')).toBe(0);
  });

  it('SUM of direct text that is not a number is #VALUE!', () => {
    expect(code(calc('=SUM("abc",1)'))).toBe('#VALUE!');
    expect(calc('=SUM("2",1)')).toBe(3);
  });

  it('ROUND rounds half away from zero', () => {
    expect(calc('=ROUND(2.5,0)')).toBe(3);
    expect(calc('=ROUND(-2.5,0)')).toBe(-3);
    expect(calc('=ROUND(1.005,2)')).toBe(1.01);
    expect(calc('=ROUND(1234.5678,-2)')).toBe(1200);
    expect(calc('=ROUND(3.14159,3)')).toBe(3.142);
    expect(calc('=ROUND(7)')).toBe(7);
  });

  it('ABS, SQRT, POWER', () => {
    expect(calc('=ABS(-4.5)')).toBe(4.5);
    expect(calc('=SQRT(16)')).toBe(4);
    expect(code(calc('=SQRT(-1)'))).toBe('#NUM!');
    expect(calc('=POWER(2,10)')).toBe(1024);
    expect(code(calc('=POWER(0,-1)'))).toBe('#DIV/0!');
  });

  it('IF evaluates only the branch it takes', () => {
    expect(calc('=IF(1>0,"yes","no")')).toBe('yes');
    expect(calc('=IF(1<0,"yes","no")')).toBe('no');
    expect(calc('=IF(TRUE,1,1/0)')).toBe(1);
    expect(calc('=IF(FALSE,1/0,2)')).toBe(2);
    expect(calc('=IF(FALSE,1)')).toBe(false);
    expect(code(calc('=IF("maybe",1,2)'))).toBe('#VALUE!');
    expect(code(calc('=IF(1/0,1,2)'))).toBe('#DIV/0!');
  });

  it('AND, OR, NOT', () => {
    expect(calc('=AND(1<2,2<3)')).toBe(true);
    expect(calc('=AND(1<2,2>3)')).toBe(false);
    expect(calc('=OR(1>2,2<3)')).toBe(true);
    expect(calc('=OR(1>2,2>3)')).toBe(false);
    expect(calc('=NOT(1>2)')).toBe(true);
    expect(calc('=NOT(0)')).toBe(true);
  });

  it('CONCAT, LEN, UPPER, LOWER', () => {
    const data: TngSheetValue[][] = [['=CONCAT(A2:A4,"!")'], ['a'], ['b'], [3]];
    expect(tngEvaluateSheet(data)[0][0]).toBe('ab3!');
    expect(calc('=LEN("hello")')).toBe(5);
    expect(calc('=LEN(12345)')).toBe(5);
    expect(calc('=UPPER("abC")')).toBe('ABC');
    expect(calc('=LOWER("AbC")')).toBe('abc');
  });

  it('TODAY and NOW use the clock as a spreadsheet serial number', () => {
    const noon = Date.UTC(2024, 0, 15, 12, 0, 0);
    // The clock is read in local time, so build the expected serial the same way the function does.
    const d = new Date(noon);
    const today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 + 25569;
    expect(calc('=TODAY()', [], { now: () => noon })).toBe(today);
    const now = calc('=NOW()', [], { now: () => noon }) as number;
    expect(Math.floor(now)).toBe(today);
    expect(now).toBeGreaterThanOrEqual(today);
  });

  it('VLOOKUP finds exact and approximate matches', () => {
    const table: TngSheetValue[][] = [[null], ['apple', 1.5], ['banana', 0.25], ['cherry', 8]];
    const run = (f: string): TngSheetResult => tngEvaluateSheet([[f], ...table.slice(1)])[0][0];
    expect(run('=VLOOKUP("banana",A2:B4,2,FALSE)')).toBe(0.25);
    expect(run('=VLOOKUP("BANANA",A2:B4,2,FALSE)')).toBe(0.25);
    expect(code(run('=VLOOKUP("kiwi",A2:B4,2,FALSE)'))).toBe('#N/A');
    expect(run('=VLOOKUP("blueberry",A2:B4,2)')).toBe(0.25);
    expect(code(run('=VLOOKUP("a",A2:B4,2)'))).toBe('#N/A');
    expect(code(run('=VLOOKUP("apple",A2:B4,3,FALSE)'))).toBe('#REF!');
    expect(code(run('=VLOOKUP("apple",A2:B4,0,FALSE)'))).toBe('#VALUE!');
  });

  it('VLOOKUP on numbers', () => {
    const data: TngSheetValue[][] = [['=VLOOKUP(75,A2:B4,2)'], [0, 'F'], [60, 'C'], [90, 'A']];
    expect(tngEvaluateSheet(data)[0][0]).toBe('C');
  });

  it('IFERROR replaces an error', () => {
    expect(calc('=IFERROR(1/0,"n/a")')).toBe('n/a');
    expect(calc('=IFERROR(4,"n/a")')).toBe(4);
  });

  it('unknown functions are #NAME? and a wrong argument count is #VALUE!', () => {
    expect(code(calc('=FROBNICATE(1)'))).toBe('#NAME?');
    expect(code(calc('=foo'))).toBe('#NAME?');
    expect(code(calc('=ABS()'))).toBe('#VALUE!');
    expect(code(calc('=ABS(1,2)'))).toBe('#VALUE!');
  });
});

describe('error values', () => {
  it('divides by zero', () => {
    expect(code(calc('=1/0'))).toBe('#DIV/0!');
    expect(code(calc('=5/(2-2)'))).toBe('#DIV/0!');
  });

  it('propagates errors through operators and functions', () => {
    expect(code(calc('=1/0+1'))).toBe('#DIV/0!');
    expect(code(calc('=SUM(1,1/0)'))).toBe('#DIV/0!');
    expect(code(calc('=UPPER(1/0)'))).toBe('#DIV/0!');
    const data: TngSheetValue[][] = [['=SUM(A2:A3)'], ['=1/0'], [5]];
    expect(code(tngEvaluateSheet(data)[0][0])).toBe('#DIV/0!');
  });

  it('a formula that does not parse is #ERROR!', () => {
    expect(code(calc('=1+'))).toBe('#ERROR!');
    expect(code(calc('='))).toBe('#ERROR!');
  });

  it('error values are instances of TngSheetError, text that looks like one is not', () => {
    const [[a, b]] = tngEvaluateSheet([['=1/0', '#DIV/0!']]);
    expect(a instanceof TngSheetError).toBe(true);
    expect(b).toBe('#DIV/0!');
    expect(tngIsSheetError(b)).toBe(false);
  });
});

describe('cycles', () => {
  it('detects a cell that reads itself', () => {
    expect(code(calc('=A1+1'))).toBe('#CYCLE!');
    expect(code(calc('=SUM(A1:B1)'))).toBe('#CYCLE!');
  });

  it('detects a loop of two and marks what is downstream of it', () => {
    const data: TngSheetValue[][] = [['=B1', '=A1', '=A1+1', 7, '=D1*2']];
    const [row] = tngEvaluateSheet(data);
    expect(code(row[0])).toBe('#CYCLE!');
    expect(code(row[1])).toBe('#CYCLE!');
    expect(code(row[2])).toBe('#CYCLE!');
    expect(row[3]).toBe(7);
    expect(row[4]).toBe(14);
  });

  it('detects a loop through a range', () => {
    const data: TngSheetValue[][] = [['=SUM(A2:A3)'], ['=A1'], [1]];
    const out = tngEvaluateSheet(data);
    expect(code(out[0][0])).toBe('#CYCLE!');
    expect(code(out[1][0])).toBe('#CYCLE!');
  });

  it('recovers when the loop is broken', () => {
    const engine = new TngSheetEngine();
    engine.load([['=B1', '=A1']]);
    expect(code(engine.value(0, 0))).toBe('#CYCLE!');
    engine.apply([{ row: 0, col: 1, value: 3 }]);
    expect(engine.value(0, 0)).toBe(3);
  });

  it('does not overflow the stack on a long chain', () => {
    const n = 20000;
    const data: TngSheetValue[][] = [[1]];
    for (let i = 1; i < n; i++) data.push([`=A${i}+1`]);
    const engine = new TngSheetEngine();
    engine.load(data);
    expect(engine.value(n - 1, 0)).toBe(n);
    engine.apply([{ row: 0, col: 0, value: 11 }]);
    expect(engine.value(n - 1, 0)).toBe(n + 10);
  });
});

describe('dependency graph and incremental recalculation', () => {
  it('recalculates dependents, directly and through chains and ranges', () => {
    const engine = new TngSheetEngine();
    engine.load([[1, '=A1*2', '=B1+1', '=SUM(A1:C1)']]);
    expect(engine.value(0, 3)).toBe(1 + 2 + 3);
    const res = engine.apply([{ row: 0, col: 0, value: 10 }]);
    expect(engine.value(0, 1)).toBe(20);
    expect(engine.value(0, 2)).toBe(21);
    expect(engine.value(0, 3)).toBe(51);
    expect(res.changes).toEqual([{ row: 0, col: 0, before: 1, after: 10 }]);
  });

  it('leaves formulas that do not depend on the change alone', () => {
    let t = 1000;
    const engine = new TngSheetEngine();
    engine.clock = () => t;
    // B1 depends on A1; C1 is volatile and reads nothing.
    engine.load([[1, '=A1+1', '=NOW()']]);
    const before = engine.value(0, 2);
    t = 5 * 86400000;
    engine.apply([{ row: 0, col: 0, value: 2 }]);
    expect(engine.value(0, 1)).toBe(3);
    expect(engine.value(0, 2)).toBe(before);
  });

  it('reads cells that were empty when a formula was written', () => {
    const engine = new TngSheetEngine();
    engine.load([['=B3*2']]);
    expect(engine.value(0, 0)).toBe(0);
    engine.apply([{ row: 2, col: 1, value: 4 }]);
    expect(engine.value(0, 0)).toBe(8);
  });

  it('follows a formula that is replaced by a number and back', () => {
    const engine = new TngSheetEngine();
    engine.load([[2, '=A1*3', '=B1']]);
    engine.apply([{ row: 0, col: 1, value: 100 }]);
    expect(engine.value(0, 2)).toBe(100);
    engine.apply([{ row: 0, col: 1, value: '=A1*5' }]);
    expect(engine.value(0, 2)).toBe(10);
    engine.apply([{ row: 0, col: 0, value: 3 }]);
    expect(engine.value(0, 2)).toBe(15);
  });

  it('stops following the old references when a formula changes', () => {
    const engine = new TngSheetEngine();
    engine.load([[1, 2, '=A1']]);
    engine.apply([{ row: 0, col: 2, value: '=B1' }]);
    engine.apply([{ row: 0, col: 0, value: 50 }]);
    expect(engine.value(0, 2)).toBe(2);
  });

  it('does not touch the input array and shares unchanged rows', () => {
    const input: TngSheetValue[][] = [[1], [2], [3]];
    const engine = new TngSheetEngine();
    engine.load(input);
    const { data } = engine.apply([{ row: 1, col: 0, value: 9 }]);
    expect(input[1][0]).toBe(2);
    expect(data).not.toBe(input);
    expect(data[0]).toBe(input[0]);
    expect(data[2]).toBe(input[2]);
    expect(data[1]).toEqual([9]);
  });

  it('grows the data when a cell far outside it is written', () => {
    const engine = new TngSheetEngine();
    engine.load([[1]]);
    const { data } = engine.apply([{ row: 3, col: 2, value: 'x' }]);
    expect(data.length).toBe(4);
    expect(data[3]).toEqual([null, null, 'x']);
    expect(engine.value(3, 2)).toBe('x');
  });

  it('ignores edits that change nothing', () => {
    const engine = new TngSheetEngine();
    engine.load([[1, null]]);
    expect(engine.apply([{ row: 0, col: 0, value: 1 }, { row: 0, col: 1, value: '' }]).changes).toEqual([]);
  });

  it('calculates 10,000 formulas quickly', () => {
    const data: TngSheetValue[][] = [];
    for (let r = 0; r < 10000; r++) data.push([r, r * 2, `=A${r + 1}+B${r + 1}`, `=SUM(A1:A${r + 1})`.replace(/A1:A\d+/, `A${Math.max(1, r - 5)}:A${r + 1}`)]);
    const start = Date.now();
    const engine = new TngSheetEngine();
    engine.load(data);
    expect(engine.value(9999, 2)).toBe(9999 * 3);
    expect(Date.now() - start).toBeLessThan(3000);
  });
});

describe('tngShiftFormula', () => {
  it('moves relative references and keeps absolute ones', () => {
    expect(tngShiftFormula('=A1+B2', 1, 0)).toBe('=A2+B3');
    expect(tngShiftFormula('=A1+B2', 0, 2)).toBe('=C1+D2');
    expect(tngShiftFormula('=$A$1+A1', 3, 3)).toBe('=$A$1+D4');
    expect(tngShiftFormula('=$A1+A$1', 2, 2)).toBe('=$A3+C$1');
  });

  it('moves ranges, keeps text, strings and function names', () => {
    expect(tngShiftFormula('=SUM(A1:A3)', 0, 1)).toBe('=SUM(B1:B3)');
    expect(tngShiftFormula('=IF(A1>0,"A1",LOG10(A1))', 1, 0)).toBe('=IF(A2>0,"A1",LOG10(A2))');
    expect(tngShiftFormula('= A1 + 2', 1, 0)).toBe('= A2 + 2');
  });

  it('turns a reference that leaves the sheet into #REF!', () => {
    expect(tngShiftFormula('=A1+B1', -1, 0)).toBe('=#REF!+#REF!');
    expect(tngShiftFormula('=B2', 0, -2)).toBe('=#REF!');
    expect(code(calc(tngShiftFormula('=A1', -1, 0)))).toBe('#REF!');
  });

  it('leaves non formulas and no-op shifts alone', () => {
    expect(tngShiftFormula('hello A1', 1, 1)).toBe('hello A1');
    expect(tngShiftFormula('=A1', 0, 0)).toBe('=A1');
    expect(tngShiftFormula('="unterminated', 1, 1)).toBe('="unterminated');
  });
});
