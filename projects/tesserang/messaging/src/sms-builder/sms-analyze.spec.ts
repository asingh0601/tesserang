import {
  tngSmsAnalyze,
  tngSmsFindLinks,
  tngSmsMergeRange,
  tngSmsRemoveNonGsm,
  tngSmsReplaceSmartChars,
  tngSmsSanitizePaste,
  tngSmsShortenLinks,
  tngSmsSplit,
} from './sms-analyze';

describe('tngSmsAnalyze encoding', () => {
  const table: [string, string, 'GSM-7' | 'UCS-2', number][] = [
    ['plain ascii', 'Hello world', 'GSM-7', 11],
    ['gsm accents', 'café üñ £¥', 'GSM-7', 10],
    ['extension chars cost 2', '^{}\\[~]|€', 'GSM-7', 18],
    ['form feed is extension', '\f', 'GSM-7', 2],
    ['newline and CR are basic', 'a\r\nb', 'GSM-7', 4],
    ['emoji', 'Hi 😀', 'UCS-2', 5],
    ['accent outside gsm', 'Garçon ê', 'UCS-2', 8],
    ['arabic', 'مرحبا', 'UCS-2', 5],
    ['curly quotes', '“Hi”', 'UCS-2', 4],
    ['en dash', 'a – b', 'UCS-2', 5],
  ];
  for (const [name, text, enc, units] of table) {
    it(`${name}: ${enc}, ${units} units`, () => {
      const a = tngSmsAnalyze(text);
      expect(a.encoding).toBe(enc);
      expect(a.units).toBe(units);
    });
  }

  it('lists the offending characters once each, in order', () => {
    const a = tngSmsAnalyze('“A” “ –');
    expect(a.nonGsmChars).toEqual(['“', '”', '–']);
  });

  it('counts a surrogate pair as 2 UCS-2 units and 1 character', () => {
    const a = tngSmsAnalyze('😀');
    expect(a.units).toBe(2);
    expect(a.length).toBe(1);
    expect(a.nonGsmChars).toEqual(['😀']);
  });

  it('an empty message has no segments', () => {
    const a = tngSmsAnalyze('');
    expect(a.segments).toBe(0);
    expect(a.remaining).toBe(160);
    expect(a.encoding).toBe('GSM-7');
  });
});

describe('tngSmsAnalyze segment boundaries', () => {
  const cases: [string, string, number, number, number][] = [
    // [encoding char, name, length, segments, perSegment]
    ['a', 'GSM 160', 160, 1, 160],
    ['a', 'GSM 161', 161, 2, 153],
    ['a', 'GSM 306', 306, 2, 153],
    ['a', 'GSM 307', 307, 3, 153],
    ['ç', 'UCS2 70 (ç is not GSM... see below)', 70, 1, 70],
    ['ç', 'UCS2 71', 71, 2, 67],
    ['ç', 'UCS2 134', 134, 2, 67],
    ['ç', 'UCS2 135', 135, 3, 67],
  ];
  for (const [ch, name, len, segs, per] of cases) {
    it(`${name} -> ${segs} segment(s) of ${per}`, () => {
      const a = tngSmsAnalyze(ch.repeat(len));
      expect(a.segments).toBe(segs);
      expect(a.perSegment).toBe(per);
    });
  }

  it('reports the units left in the last segment', () => {
    expect(tngSmsAnalyze('a'.repeat(100)).remaining).toBe(60);
    expect(tngSmsAnalyze('a'.repeat(160)).remaining).toBe(0);
    expect(tngSmsAnalyze('a'.repeat(161)).remaining).toBe(153 * 2 - 161);
    expect(tngSmsAnalyze('ç'.repeat(71)).remaining).toBe(67 * 2 - 71);
  });

  it('extension characters count double at the boundary', () => {
    expect(tngSmsAnalyze('{'.repeat(80)).segments).toBe(1);
    expect(tngSmsAnalyze('{'.repeat(81)).segments).toBe(2);
    expect(tngSmsAnalyze('a'.repeat(159) + '{').segments).toBe(2);
  });

  it('never splits an extension pair or surrogate pair across segments', () => {
    const text = 'a'.repeat(152) + '{' + 'a'.repeat(10);
    const parts = tngSmsSplit(text);
    expect(parts.length).toBe(2);
    expect(parts[0]).toBe('a'.repeat(152));
    expect(parts[1].startsWith('{')).toBe(true);
    const emoji = 'ç'.repeat(66) + '😀' + 'x'.repeat(5);
    const ucs = tngSmsSplit(emoji);
    expect(ucs[0].length).toBe(66);
    expect(ucs.join('')).toBe(emoji);
  });

  it('mergeSampleLength replaces tokens with plain characters', () => {
    expect(tngSmsAnalyze('Hi {{first_name}}!').units).toBeGreaterThan(20);
    expect(tngSmsAnalyze('Hi {{first_name}}!', { mergeSampleLength: 8 }).units).toBe(3 + 8 + 1);
  });
});

describe('merge ranges', () => {
  const fields = [
    { label: 'First name', token: '{{first_name}}', sample: 'Priya', maxLength: 20 },
    { label: 'Code', token: '{{code}}', sample: '1234' },
  ];

  it('builds min, expected and max versions and flags unknown tokens', () => {
    const r = tngSmsMergeRange('Hi {{first_name}} code {{ code }} {{oops}}', fields);
    expect(r.min).toBe('Hi  code  {{oops}}');
    expect(r.expected).toBe('Hi Priya code 1234 {{oops}}');
    expect(r.max).toBe('Hi Priya' + 'a'.repeat(15) + ' code 1234 {{oops}}');
    expect(r.unknown).toEqual(['{{oops}}']);
  });

  it('changes the segment count between min and max', () => {
    const template = 'a'.repeat(145) + '{{first_name}}';
    const r = tngSmsMergeRange(template, fields);
    expect(tngSmsAnalyze(r.min).segments).toBe(1);
    expect(tngSmsAnalyze(r.expected).segments).toBe(1);
    expect(tngSmsAnalyze(r.max).segments).toBe(2);
  });
});

describe('fix-it transforms', () => {
  it('replaces smart quotes, dashes and ellipsis', () => {
    expect(tngSmsReplaceSmartChars('“It’s” – ok…')).toBe('"It\'s" - ok...');
    expect(tngSmsAnalyze(tngSmsReplaceSmartChars('“It’s”')).encoding).toBe('GSM-7');
  });

  it('removes non-GSM characters including emoji', () => {
    expect(tngSmsRemoveNonGsm('Hi 😀 ê there م')).toBe('Hi   there ');
    expect(tngSmsRemoveNonGsm('keep {this} €')).toBe('keep {this} €');
  });
});

describe('paste sanitising', () => {
  it('normalises line endings and strips control and zero-width characters', () => {
    const r = tngSmsSanitizePaste('a\r\nb\rc​d\u0007e\tf﻿');
    expect(r.text).toBe('a\nb\ncde f');
    expect(r.removed).toBe(3);
  });
});

describe('links', () => {
  it('finds links without trailing punctuation', () => {
    expect(tngSmsFindLinks('See https://example.com/a?b=1. Or www.test.org, ok')).toEqual(['https://example.com/a?b=1', 'www.test.org']);
  });
  it('models a shortener', () => {
    expect(tngSmsShortenLinks('Go https://example.com/very/long/path.', 10)).toBe('Go xxxxxxxxxx.');
  });
});
