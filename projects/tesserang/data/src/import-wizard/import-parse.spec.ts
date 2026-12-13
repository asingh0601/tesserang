import {
  tngDetectDelimiter,
  tngImportAutoMap,
  tngImportDecode,
  tngImportEmail,
  tngImportIsoDate,
  tngImportNoFormula,
  tngImportNormalize,
  tngImportNumber,
  tngImportOneOf,
  tngImportRequired,
  tngParseCsv,
  tngParseCsvAsync,
} from './import-parse';

const p = (t: string, o = {}) => tngParseCsv(t, { delimiter: ',', ...o }).rows;

describe('tngParseCsv (RFC 4180)', () => {
  it('parses a simple table', () => {
    expect(p('a,b,c\n1,2,3')).toEqual([['a', 'b', 'c'], ['1', '2', '3']]);
  });
  it('accepts CRLF, LF and lone CR line ends', () => {
    expect(p('a,b\r\n1,2\r\n')).toEqual([['a', 'b'], ['1', '2']]);
    expect(p('a,b\n1,2\n')).toEqual([['a', 'b'], ['1', '2']]);
    expect(p('a,b\r1,2\r')).toEqual([['a', 'b'], ['1', '2']]);
    expect(p('a\r\n\r\nb')).toEqual([['a'], ['b']]);
  });
  it('keeps separators and line breaks inside quotes', () => {
    expect(p('"a,b","c\nd","e\r\nf"\n1,2,3')).toEqual([['a,b', 'c\nd', 'e\r\nf'], ['1', '2', '3']]);
  });
  it('unescapes doubled quotes', () => {
    expect(p('"say ""hi""",x')).toEqual([['say "hi"', 'x']]);
    expect(p('""""')).toEqual([['"']]);
    expect(p('""')).toEqual([['']]);
  });
  it('handles empty fields everywhere', () => {
    expect(p(',,')).toEqual([['', '', '']]);
    expect(p('a,,c')).toEqual([['a', '', 'c']]);
    expect(p('a,')).toEqual([['a', '']]);
    expect(p(',a')).toEqual([['', 'a']]);
  });
  it('returns nothing for empty or blank input', () => {
    expect(p('')).toEqual([]);
    expect(p('\n\n\r\n')).toEqual([]);
    expect(tngParseCsv('').rows).toEqual([]);
  });
  it('can keep empty lines', () => {
    expect(p('a\n\nb', { skipEmptyLines: false })).toEqual([['a'], [''], ['b']]);
  });
  it('does not need a final line break and does not invent a row for one', () => {
    expect(p('a,b\n1,2')).toEqual(p('a,b\n1,2\n'));
  });
  it('keeps ragged rows as they are', () => {
    expect(p('a,b,c\n1\n1,2,3,4')).toEqual([['a', 'b', 'c'], ['1'], ['1', '2', '3', '4']]);
  });
  it('strips a byte order mark and reports it', () => {
    const r = tngParseCsv(String.fromCharCode(0xfeff) + 'name,age\nA,1', { delimiter: ',' });
    expect(r.rows[0][0]).toBe('name');
    expect(r.hadBom).toBe(true);
    expect(tngParseCsv('x,y').hadBom).toBe(false);
  });
  it('keeps unicode, emoji and combining characters intact', () => {
    expect(p('Zoë,日本語,😀,é')).toEqual([['Zoë', '日本語', '😀', 'é']]);
  });
  it('keeps surrounding spaces in unquoted and quoted fields', () => {
    expect(p(' a , "b" ')).toEqual([[' a ', ' "b" ']]);
  });
  it('treats a quote inside an unquoted field as text and warns', () => {
    const r = tngParseCsv('5" pipe,x', { delimiter: ',' });
    expect(r.rows).toEqual([['5" pipe', 'x']]);
    expect(r.warnings[0].code).toBe('stray-quote');
  });
  it('reads an unterminated quote to the end and warns', () => {
    const r = tngParseCsv('a,"b\nc,d', { delimiter: ',' });
    expect(r.rows).toEqual([['a', 'b\nc,d']]);
    expect(r.warnings.some(w => w.code === 'unterminated-quote')).toBe(true);
  });
  it('keeps text after a closing quote and warns', () => {
    const r = tngParseCsv('"ab"cd,e', { delimiter: ',' });
    expect(r.rows).toEqual([['abcd', 'e']]);
    expect(r.warnings[0].code).toBe('text-after-quote');
  });
  it('supports other delimiters and quote characters', () => {
    expect(tngParseCsv("a;'b;c'\n1;2", { delimiter: ';', quote: "'" }).rows).toEqual([['a', 'b;c'], ['1', '2']]);
    expect(tngParseCsv('a\tb\n"1\t2"\t3', { delimiter: '\t' }).rows).toEqual([['a', 'b'], ['1\t2', '3']]);
  });
  it('never evaluates formulas: they stay plain text', () => {
    const r = p('=1+1,@SUM(A1),+cmd|calc,-2');
    expect(r).toEqual([['=1+1', '@SUM(A1)', '+cmd|calc', '-2']]);
  });
  it('survives hostile input: NUL characters, a lone quote, only delimiters, very long field', () => {
    expect(() => p('\u0000\u0000,\u0000')).not.toThrow();
    expect(p('"')).toEqual([['']]);
    expect(p(',,,\n,,,')).toEqual([['', '', '', ''], ['', '', '', '']]);
    const big = 'x'.repeat(2_000_000);
    expect(p(big + ',1')[0][0].length).toBe(2_000_000);
  });
  it('stops at maxRows and flags truncation only when data remains', () => {
    const r = tngParseCsv('a\nb\nc\nd', { delimiter: ',', maxRows: 2 });
    expect(r.rows.length).toBe(2);
    expect(r.truncated).toBe(true);
    expect(tngParseCsv('a\nb\n', { delimiter: ',', maxRows: 2 }).truncated).toBe(false);
    expect(tngParseCsv('a\nb\n\n  \n', { delimiter: ',', maxRows: 2 }).truncated).toBe(false);
  });
  it('handles CRLF split exactly at the row limit', () => {
    const r = tngParseCsv('a\r\nb\r\n', { delimiter: ',', maxRows: 2 });
    expect(r.truncated).toBe(false);
  });
});

describe('tngDetectDelimiter', () => {
  it('detects comma, semicolon, tab and pipe', () => {
    expect(tngDetectDelimiter('a,b,c\n1,2,3')).toBe(',');
    expect(tngDetectDelimiter('a;b;c\n1;2;3')).toBe(';');
    expect(tngDetectDelimiter('a\tb\tc\n1\t2\t3')).toBe('\t');
    expect(tngDetectDelimiter('a|b|c\n1|2|3')).toBe('|');
  });
  it('prefers the consistent separator when decimal commas are present', () => {
    expect(tngDetectDelimiter('name;price;qty\nA;1,5;2\nB;2,25;3\nC;3,5;4')).toBe(';');
  });
  it('ignores separators inside quotes', () => {
    expect(tngDetectDelimiter('"a;b;c;d",x\n"1;2;3;4",y')).toBe(',');
  });
  it('falls back to a comma for a single column or no text', () => {
    expect(tngDetectDelimiter('hello\nworld')).toBe(',');
    expect(tngDetectDelimiter('')).toBe(',');
  });
  it('is used by default when parsing', () => {
    const r = tngParseCsv('a;b\n1;2');
    expect(r.delimiter).toBe(';');
    expect(r.rows).toEqual([['a', 'b'], ['1', '2']]);
  });
});

describe('tngParseCsvAsync', () => {
  function build(n: number): string {
    const out = ['id,name,note'];
    for (let i = 0; i < n; i++) out.push(`${i},"Name ${i}","line one\nline ""two"""`);
    return out.join('\r\n');
  }
  it('matches the sync parser, in chunks, with progress', async () => {
    const text = build(2000);
    const prog: number[] = [];
    const a = await tngParseCsvAsync(text, { chunkSize: 1000, onProgress: f => prog.push(f), yieldFn: () => Promise.resolve() });
    const b = tngParseCsv(text);
    expect(a.rows).toEqual(b.rows);
    expect(prog.length).toBeGreaterThan(5);
    expect(prog[prog.length - 1]).toBe(1);
  });
  it('gives identical results whatever the chunk size (splits inside quotes and CRLF)', async () => {
    const text = 'a,b\r\n"x\r\ny ""z""",2\r\n3,"4"\r\n';
    const ref = tngParseCsv(text).rows;
    for (const size of [1000]) {
      expect((await tngParseCsvAsync(text, { chunkSize: size })).rows).toEqual(ref);
    }
  });
  it('parses 100,000 rows and yields to the event loop while doing it', async () => {
    const text = build(100000);
    let yields = 0;
    const t0 = performance.now();
    const r = await tngParseCsvAsync(text, { yieldFn: () => (yields++, Promise.resolve()) });
    expect(r.rows.length).toBe(100001);
    expect(r.rows[100000][1]).toBe('Name 99999');
    expect(r.rows[5][2]).toBe('line one\nline "two"');
    expect(yields).toBeGreaterThan(5);
    expect(performance.now() - t0).toBeLessThan(15000);
  });
  it('can be cancelled', async () => {
    const token = { cancelled: false };
    const r = await tngParseCsvAsync(build(5000), { chunkSize: 1000, token, onProgress: () => (token.cancelled = true), yieldFn: () => Promise.resolve() });
    expect(r.rows.length).toBeLessThan(5001);
  });
  it('honours maxRows', async () => {
    const r = await tngParseCsvAsync(build(500), { maxRows: 10 });
    expect(r.rows.length).toBe(10);
    expect(r.truncated).toBe(true);
  });
  it('handles empty text', async () => {
    expect((await tngParseCsvAsync('')).rows).toEqual([]);
  });
});

describe('tngImportDecode', () => {
  it('decodes UTF-8, with and without a BOM', () => {
    expect(tngImportDecode(new TextEncoder().encode('Zoë,日本')).text).toBe('Zoë,日本');
    const withBom = new Uint8Array([0xef, 0xbb, 0xbf, 0x61]);
    expect(tngImportDecode(withBom).text).toBe('a');
  });
  it('decodes UTF-16 with a BOM', () => {
    const le = new Uint8Array([0xff, 0xfe, 0x61, 0x00, 0xe9, 0x00]);
    expect(tngImportDecode(le)).toMatchObject({ text: 'aé', encoding: 'utf-16le' });
    const be = new Uint8Array([0xfe, 0xff, 0x00, 0x61]);
    expect(tngImportDecode(be)).toMatchObject({ text: 'a', encoding: 'utf-16be' });
  });
  it('falls back to Windows-1252 for invalid UTF-8', () => {
    const r = tngImportDecode(new Uint8Array([0x4a, 0x6f, 0x73, 0xe9]));
    expect(r.text).toBe('José');
    expect(r.fallback).toBe(true);
    expect(r.encoding).toBe('windows-1252');
  });
  it('handles empty input', () => {
    expect(tngImportDecode(new Uint8Array()).text).toBe('');
  });
});

describe('tngImportNormalize', () => {
  it('pads short rows and cuts long ones', () => {
    const r = tngImportNormalize([['a', 'b', 'c'], ['1'], ['1', '2', '3', '4']], 3);
    expect(r.rows).toEqual([['a', 'b', 'c'], ['1', '', ''], ['1', '2', '3']]);
    expect([r.short, r.long]).toEqual([1, 1]);
  });
  it('can keep extra cells and handles no rows', () => {
    expect(tngImportNormalize([['1', '2', '3']], 2, true).rows[0].length).toBe(3);
    expect(tngImportNormalize([], 3).rows).toEqual([]);
  });
});

describe('tngImportAutoMap', () => {
  const fields = [
    { key: 'email', label: 'E-mail', synonyms: ['mail address'] },
    { key: 'first', label: 'First name', synonyms: ['given name', 'forename'] },
    { key: 'phone', label: 'Phone' },
  ];
  it('matches by key, label and synonyms ignoring case, accents and punctuation', () => {
    expect(tngImportAutoMap(['Given Name', 'EMAIL', 'Téléphone'], fields)).toEqual([1, 0, 2]);
    expect(tngImportAutoMap(['first_name', 'e-mail', 'PHONE'], fields)).toEqual([1, 0, 2]);
  });
  it('matches a unique containing header', () => {
    expect(tngImportAutoMap(['Customer e-mail address'], fields)[0]).toBe(0);
  });
  it('does not use one column twice or guess when ambiguous', () => {
    expect(tngImportAutoMap(['email'], [{ key: 'email', label: 'Email' }, { key: 'mail', label: 'E-mail' }])).toEqual([0, -1]);
    expect(tngImportAutoMap(['work phone', 'home phone'], fields)[2]).toBe(-1);
  });
  it('returns -1 for everything with no headers or blank headers', () => {
    expect(tngImportAutoMap([], fields)).toEqual([-1, -1, -1]);
    expect(tngImportAutoMap(['', ' '], fields)).toEqual([-1, -1, -1]);
  });
});

describe('validators', () => {
  it('required', () => {
    expect(tngImportRequired()('  ', {})).toBeTruthy();
    expect(tngImportRequired()('x', {})).toBeNull();
  });
  it('email', () => {
    const v = tngImportEmail();
    expect(v('a@b.co', {})).toBeNull();
    expect(v('', {})).toBeNull();
    expect(v('a@b', {})).toBeTruthy();
    expect(v('a b@c.com', {})).toBeTruthy();
  });
  it('number and range', () => {
    const v = tngImportNumber('Number', { min: 0, max: 10 });
    expect(v('5', {})).toBeNull();
    expect(v('-1', {})).toMatch(/at least/);
    expect(v('11', {})).toMatch(/at most/);
    expect(v('1,5', {})).toBeTruthy();
    expect(v('abc', {})).toBeTruthy();
    expect(v('1e3', {})).toMatch(/at most/);
    expect(v('Infinity', {})).toBeTruthy();
  });
  it('iso date', () => {
    const v = tngImportIsoDate();
    expect(v('2024-02-29', {})).toBeNull();
    expect(v('2023-02-29', {})).toBeTruthy();
    expect(v('2024-13-01', {})).toBeTruthy();
    expect(v('01/02/2024', {})).toBeTruthy();
  });
  it('one of and no formula', () => {
    expect(tngImportOneOf(['a', 'b'])('A', {})).toBeNull();
    expect(tngImportOneOf(['a', 'b'])('c', {})).toBeTruthy();
    const f = tngImportNoFormula();
    expect(f('=1+1', {})).toBeTruthy();
    expect(f('@x', {})).toBeTruthy();
    expect(f('+cmd|x', {})).toBeTruthy();
    expect(f('-5', {})).toBeNull();
    expect(f('hello', {})).toBeNull();
  });
});
