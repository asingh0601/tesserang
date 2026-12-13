import { tngParseCsv } from 'tesserang/data';
import {
  tngExportBuild,
  tngExportCellText,
  tngExportColumnsFrom,
  tngExportEscapeHtml,
  tngExportFilename,
  tngExportGuardFormula,
  tngToCsv,
  tngToHtmlTable,
  tngToJson,
  tngExportToTsv,
} from './export-writers';

const cols = [{ key: 'name', label: 'Name' }, { key: 'note', label: 'Note' }];

describe('tngToCsv', () => {
  it('writes a header and rows with CRLF', () => {
    expect(tngToCsv([{ name: 'Ann', note: 'hi' }], cols)).toBe('Name,Note\r\nAnn,hi');
  });
  it('quotes fields with separators, quotes, line breaks and edge spaces', () => {
    const csv = tngToCsv([{ name: 'a,b', note: 'say "x"' }, { name: 'l1\nl2', note: ' pad ' }], cols);
    expect(csv).toBe('Name,Note\r\n"a,b","say ""x"""\r\n"l1\nl2"," pad "');
  });
  it('round-trips through the parser', () => {
    const rows = [{ name: 'a,b', note: 'x "y"\r\nz' }, { name: '', note: 'Zoë 日本 😀' }, { name: ' sp ', note: ';|\t' }];
    const back = tngParseCsv(tngToCsv(rows, cols), { delimiter: ',' }).rows;
    expect(back.slice(1)).toEqual(rows.map(r => [r.name, r.note]));
  });
  it('honours the delimiter, header flag, newline and bom', () => {
    const csv = tngToCsv([{ name: 'a;b', note: 'c' }], cols, { delimiter: ';', header: false, newline: '\n', bom: true });
    expect(csv).toBe(String.fromCharCode(0xfeff) + '"a;b";c');
  });
  it('can quote everything', () => {
    expect(tngToCsv([{ name: 'a', note: 'b' }], cols, { quoteAll: true, header: false })).toBe('"a","b"');
  });
  it('turns null, undefined, dates, booleans and objects into text', () => {
    const csv = tngToCsv([{ name: null, note: undefined }, { name: new Date(Date.UTC(2024, 0, 2)), note: true }, { name: { a: 1 }, note: 5n }], cols, { header: false });
    expect(csv).toBe(',\r\n2024-01-02T00:00:00.000Z,true\r\n"{""a"":1}",5');
  });
  it('survives a cyclic object and an invalid date and NaN', () => {
    const o: any = {};
    o.self = o;
    expect(() => tngToCsv([{ name: o, note: new Date('x') }, { name: NaN, note: Infinity }], cols)).not.toThrow();
    expect(tngToCsv([{ name: new Date('x'), note: NaN }], cols, { header: false })).toBe(',');
  });
  it('applies a column formatter and survives a throwing one', () => {
    const c = [{ key: 'n', format: (v: unknown) => Number(v) * 2 }, { key: 'm', format: () => { throw new Error('x'); } }];
    expect(tngToCsv([{ n: 2, m: 'raw' }], c, { header: false })).toBe('4,raw');
  });
  it('derives columns from the row keys when none are given', () => {
    expect(tngToCsv([{ a: 1 }, { b: 2, a: 3 }])).toBe('a,b\r\n1,\r\n3,2');
    expect(tngExportColumnsFrom([])).toEqual([]);
  });
  it('writes only a header for no rows, and nothing without columns', () => {
    expect(tngToCsv([], cols)).toBe('Name,Note');
    expect(tngToCsv([])).toBe('');
  });
  it('handles a missing or odd row', () => {
    expect(() => tngToCsv([null, undefined, 5, 'x'] as any[], cols)).not.toThrow();
  });
  it('handles unicode and a giant field', () => {
    const big = 'é'.repeat(1_000_000);
    expect(tngToCsv([{ name: big, note: '' }], cols, { header: false }).length).toBe(1_000_001);
  });
  it('writes 100,000 rows quickly', () => {
    const rows = Array.from({ length: 100000 }, (_, i) => ({ name: 'Name ' + i, note: 'n,' + i }));
    const t0 = performance.now();
    const csv = tngToCsv(rows, cols);
    expect(csv.split('\r\n').length).toBe(100001);
    expect(performance.now() - t0).toBeLessThan(5000);
  });
});

describe('CSV injection protection', () => {
  it('prefixes text that a spreadsheet would run as a formula', () => {
    for (const bad of ['=1+1', '+SUM(A1)', '-2+3', '@cmd', '\tx', '\rx', "=HYPERLINK(\"http://evil\",\"x\")", '-cmd|calc']) {
      expect(tngExportGuardFormula(bad)).toBe("'" + bad);
    }
  });
  it('leaves plain text and plain numbers alone', () => {
    for (const ok of ['hello', '', '5', '-5', '+3.5', '-.5', '1e3', 'a=b', 'x@y.com', ' =x']) {
      expect(tngExportGuardFormula(ok)).toBe(ok);
    }
  });
  it('is on by default in the CSV writer, including in headers', () => {
    const csv = tngToCsv([{ a: '=1+1', b: 7, c: -7 }], [{ key: 'a', label: '=evil' }, { key: 'b' }, { key: 'c' }]);
    expect(csv).toBe("'=evil,b,c\r\n'=1+1,7,-7");
  });
  it('never touches real numbers, even negative ones, and can be switched off', () => {
    expect(tngToCsv([{ a: -5 }], [{ key: 'a' }], { header: false })).toBe('-5');
    expect(tngToCsv([{ a: '=1' }], [{ key: 'a' }], { header: false, guardFormulas: false })).toBe('=1');
  });
  it('also guards TSV and a quoted formula', () => {
    expect(tngExportToTsv([{ a: '=1', b: 'x\ty' }], [{ key: 'a' }, { key: 'b' }], { header: false })).toBe("'=1\t\"x\ty\"");
    expect(tngToCsv([{ a: '=a,b' }], [{ key: 'a' }], { header: false })).toBe("\"'=a,b\"");
  });
});

describe('tngToJson', () => {
  it('writes only the chosen columns', () => {
    expect(tngToJson([{ id: 1, name: 'Ann', secret: 'x' }], [{ key: 'id' }, { key: 'name' }], { pretty: false })).toBe('[{"id":1,"name":"Ann"}]');
  });
  it('can use labels and arrays', () => {
    expect(tngToJson([{ id: 1 }], [{ key: 'id', label: 'ID' }], { pretty: false, useLabels: true })).toBe('[{"ID":1}]');
    expect(tngToJson([{ id: 1 }], [{ key: 'id', label: 'ID' }], { pretty: false, asArrays: true })).toBe('[["ID"],[1]]');
    expect(tngToJson([{ id: 1 }], [{ key: 'id', label: 'ID' }], { pretty: false, asArrays: true, header: false })).toBe('[[1]]');
  });
  it('is valid JSON for dates, bigint, undefined, NaN, cycles', () => {
    const o: any = { a: 1 };
    o.self = o;
    const out = tngToJson([{ d: new Date(Date.UTC(2024, 0, 1)), b: 3n, u: undefined, n: NaN, o }], [{ key: 'd' }, { key: 'b' }, { key: 'u' }, { key: 'n' }, { key: 'o' }]);
    const back = JSON.parse(out);
    expect(back[0].d).toBe('2024-01-01T00:00:00.000Z');
    expect(back[0].b).toBe('3');
    expect(back[0].u).toBeNull();
    expect(back[0].n).toBeNull();
    expect(back[0].o.self).toBe('[Circular]');
  });
  it('writes an empty array for no rows and keeps unicode', () => {
    expect(tngToJson([], [{ key: 'a' }])).toBe('[]');
    expect(JSON.parse(tngToJson([{ a: '日本😀' }]))[0].a).toBe('日本😀');
  });
});

describe('tngToHtmlTable', () => {
  it('escapes everything', () => {
    const html = tngToHtmlTable([{ a: '<script>alert(1)</script>', b: '"&\'' }], [{ key: 'a', label: '<b>A</b>' }, { key: 'b' }], { title: '<x>' });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('&lt;b&gt;A&lt;/b&gt;');
    expect(html).toContain('&lt;x&gt;');
    expect(html).toContain('&quot;&amp;&#39;');
  });
  it('can drop the header and has a table with rows', () => {
    const html = tngToHtmlTable([{ a: 1 }, { a: 2 }], [{ key: 'a' }], { header: false });
    expect(html).not.toContain('<thead>');
    expect((html.match(/<tr>/g) ?? []).length).toBe(2);
  });
  it('escapes html in a helper', () => {
    expect(tngExportEscapeHtml('<&>"\'')).toBe('&lt;&amp;&gt;&quot;&#39;');
  });
});

describe('tngExportBuild and tngExportFilename', () => {
  const base = { header: true, delimiter: ';', guardFormulas: true, bom: false };
  it('picks the writer by format', () => {
    const rows = [{ name: 'a', note: 'b' }];
    expect(tngExportBuild(rows, cols, { ...base, format: 'csv' })).toMatchObject({ text: 'Name;Note\r\na;b', extension: 'csv' });
    expect(tngExportBuild(rows, cols, { ...base, format: 'tsv' }).text).toBe('Name\tNote\r\na\tb');
    expect(tngExportBuild(rows, cols, { ...base, format: 'json' }).extension).toBe('json');
    expect(tngExportBuild(rows, cols, { ...base, format: 'html' }).mime).toContain('text/html');
  });
  it('sanitises file names', () => {
    expect(tngExportFilename('report', 'csv')).toBe('report.csv');
    expect(tngExportFilename('report.csv', 'csv')).toBe('report.csv');
    expect(tngExportFilename('../my:report?', 'csv')).toBe('_my_report_.csv');
    expect(tngExportFilename('', 'json')).toBe('export.json');
    expect(tngExportFilename('  ...  ', 'json')).toBe('export.json');
    expect(tngExportFilename('CON', 'csv')).toBe('_CON.csv');
    expect(tngExportFilename('a\u0001b', 'csv')).toBe('ab.csv');
    expect(tngExportFilename('x'.repeat(500), 'csv').length).toBe(124);
    expect(tngExportFilename('Jahresübersicht 日本', 'csv')).toBe('Jahresübersicht 日本.csv');
  });
  it('turns odd values into text', () => {
    expect(tngExportCellText(undefined)).toBe('');
    expect(tngExportCellText([1, 2])).toBe('[1,2]');
    expect(tngExportCellText(Symbol('x') as any)).toBe('');
  });
});
