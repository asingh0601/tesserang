import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngRegexTester } from './regex-tester';
import {
  tngRegexBuild,
  tngRegexExecute,
  tngRegexNormalizeFlags,
  tngRegexRisky,
  tngRegexRun,
  tngRegexSegments,
  tngRegexWorkerSource,
} from './regex-logic';

const ok = (r: ReturnType<typeof tngRegexRun>) => {
  if (!r.ok) throw new Error(r.error);
  return r;
};

describe('tngRegexBuild', () => {
  it('compiles good patterns', () => {
    expect(tngRegexBuild('a+', 'gi').ok).toBe(true);
    expect(tngRegexBuild('(?<y>\\d{4})', 'g').ok).toBe(true);
  });

  it('gives a short readable message for bad patterns and flags', () => {
    const a = tngRegexBuild('(', 'g');
    expect(a.ok).toBe(false);
    expect(!a.ok && a.error.startsWith('Invalid regular expression')).toBe(false);
    expect(tngRegexBuild('a', 'gg').ok).toBe(false);
    expect(tngRegexBuild('a', 'x').ok).toBe(false);
    expect(tngRegexBuild('a', 'uv').ok).toBe(false);
    expect(tngRegexBuild('[z-a]', '').ok).toBe(false);
    expect(tngRegexBuild('*a', '').ok).toBe(false);
    expect(tngRegexBuild('\\', '').ok).toBe(false);
  });

  it('rejects empty and huge patterns and non-text input', () => {
    expect(tngRegexBuild('', 'g')).toEqual({ ok: false, error: 'Enter a pattern' });
    expect(tngRegexBuild('a'.repeat(6000), '').ok).toBe(false);
    expect(tngRegexBuild(undefined as any, '').ok).toBe(false);
    expect(tngRegexBuild('a', null as any).ok).toBe(false);
  });
});

describe('tngRegexRun', () => {
  it('finds every match with positions', () => {
    const r = ok(tngRegexRun('\\d+', 'g', 'a1 b22 c333', 100, null));
    expect(r.matches.map((m) => [m.text, m.index, m.end])).toEqual([
      ['1', 1, 2],
      ['22', 4, 6],
      ['333', 8, 11],
    ]);
    expect(r.truncated).toBe(false);
    expect(r.replaced).toBeNull();
  });

  it('returns only the first match without the g flag', () => {
    expect(ok(tngRegexRun('\\d+', '', 'a1 b22', 100, null)).matches).toHaveLength(1);
    expect(ok(tngRegexRun('\\d+', 'y', '12 34', 100, null)).matches).toHaveLength(1);
  });

  it('lists numbered and named groups with indexes', () => {
    const r = ok(tngRegexRun('(?<year>\\d{4})-(\\d{2})-(?:x)?(?<day>\\d{2})?', 'g', 'on 2026-03-14 ok', 10, null));
    const m = r.matches[0];
    expect(m.groups.map((g) => [g.index, g.name, g.text])).toEqual([
      [1, 'year', '2026'],
      [2, undefined, '03'],
      [3, 'day', '14'],
    ]);
    expect(m.groups[0].start).toBe(3);
    expect(m.groups[0].end).toBe(7);
  });

  it('marks groups that did not take part', () => {
    const m = ok(tngRegexRun('(a)|(b)', 'g', 'b', 10, null)).matches[0];
    expect(m.groups[0].text).toBeUndefined();
    expect(m.groups[0].start).toBe(-1);
    expect(m.groups[1].text).toBe('b');
  });

  it('does not count escaped brackets, classes or lookarounds as groups', () => {
    const m = ok(tngRegexRun('\\((x)\\)[(]?(?=y)(?<!z)', 'g', '(x)y', 10, null)).matches[0];
    expect(m.groups).toHaveLength(1);
    expect(m.groups[0].name).toBeUndefined();
    expect(m.groups[0].text).toBe('x');
  });

  it('handles empty matches without looping forever', () => {
    const r = ok(tngRegexRun('x*', 'g', 'abc', 100, null));
    expect(r.matches.map((m) => m.index)).toEqual([0, 1, 2, 3]);
    expect(ok(tngRegexRun('', 'g', 'abc', 100, null)).matches.length).toBeLessThanOrEqual(4);
    const emoji = ok(tngRegexRun('(?:)', 'gu', '😀', 100, null));
    expect(emoji.matches.map((m) => m.index)).toEqual([0, 2]);
  });

  it('stops at the match limit and says so', () => {
    const r = ok(tngRegexRun('a', 'g', 'a'.repeat(5000), 50, null));
    expect(r.matches).toHaveLength(50);
    expect(r.truncated).toBe(true);
  });

  it('previews a replacement with groups, names and the whole match', () => {
    expect(ok(tngRegexRun('(\\d+)-(?<b>\\d+)', 'g', '1-2 3-4', 10, '$<b>/$1 [$&]')).replaced).toBe('2/1 [1-2] 4/3 [3-4]');
    expect(ok(tngRegexRun('a', '', 'aaa', 10, 'b')).replaced).toBe('baa');
    expect(ok(tngRegexRun('a', 'g', 'aaa', 10, '')).replaced).toBe('');
    expect(ok(tngRegexRun('a', 'g', 'abc', 10, '$$')).replaced).toBe('$bc');
  });

  it('reports a bad pattern as an error result, never throws', () => {
    const r = tngRegexRun('(', 'g', 'abc', 10, null);
    expect(r.ok).toBe(false);
    expect(tngRegexRun('a', 'zz', 'abc', 10, null).ok).toBe(false);
  });

  it('works on empty and hostile text', () => {
    expect(ok(tngRegexRun('a', 'g', '', 10, null)).matches).toEqual([]);
    const r = ok(tngRegexRun('<[^>]+>', 'g', '<script>alert(1)</script>', 10, null));
    expect(r.matches[0].text).toBe('<script>');
    expect(ok(tngRegexRun('.', 'gs', 'a\nb', 10, null)).matches).toHaveLength(3);
    expect(ok(tngRegexRun('^b', 'gm', 'a\nb', 10, null)).matches).toHaveLength(1);
  });

  it('is self-contained so the Worker can run its source', () => {
    const src = tngRegexWorkerSource();
    expect(src).toContain('self.onmessage');
    const run = new Function('return (' + tngRegexRun.toString() + ')')();
    expect(run('b+', 'g', 'abbbc', 5, null).matches[0].text).toBe('bbb');
  });
});

describe('tngRegexRisky and tngRegexExecute', () => {
  it('flags the classic catastrophic shapes', () => {
    expect(tngRegexRisky('(a+)+$')).toBe(true);
    expect(tngRegexRisky('(a*)*b')).toBe(true);
    expect(tngRegexRisky('(a|aa)+')).toBe(true);
    expect(tngRegexRisky('(x+x+)+y')).toBe(true);
    expect(tngRegexRisky('\\d+-\\d+')).toBe(false);
    expect(tngRegexRisky('(abc)+')).toBe(false);
    expect(tngRegexRisky('[a-z]+@[a-z]+')).toBe(false);
  });

  it('runs a safe pattern', async () => {
    const res = await tngRegexExecute({ pattern: 'o', flags: 'g', text: 'foo', max: 10, replacement: null }, 1000).promise;
    expect(res.ok && res.matches.length).toBe(2);
  });

  it('refuses a risky pattern when no Worker is available instead of freezing', async () => {
    if (typeof Worker !== 'undefined') return; // in a browser the Worker is used and killed on timeout
    const started = Date.now();
    const res = await tngRegexExecute({ pattern: '(a+)+$', flags: '', text: 'a'.repeat(40) + '!', max: 10, replacement: null }, 200).promise;
    expect(res.ok).toBe(false);
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('cancel never resolves a result', async () => {
    const job = tngRegexExecute({ pattern: 'a', flags: 'g', text: 'aaa', max: 10, replacement: null }, 1000);
    job.cancel();
    const winner = await Promise.race([job.promise.then(() => 'result'), new Promise((r) => setTimeout(() => r('none'), 50))]);
    expect(winner).toBe('none');
  });
});

describe('tngRegexSegments and flags', () => {
  it('cuts the text around matches', () => {
    const r = ok(tngRegexRun('b+', 'g', 'abbcb', 10, null));
    expect(tngRegexSegments('abbcb', r.matches)).toEqual([
      { text: 'a', match: -1 },
      { text: 'bb', match: 0 },
      { text: 'c', match: -1 },
      { text: 'b', match: 1 },
    ]);
  });

  it('copes with no matches, empty text, empty matches and stale offsets', () => {
    expect(tngRegexSegments('abc', [])).toEqual([{ text: 'abc', match: -1 }]);
    expect(tngRegexSegments('', [])).toEqual([{ text: '', match: -1 }]);
    expect(tngRegexSegments('abc', [{ index: 1, end: 1, text: '', groups: [] }])).toEqual([{ text: 'abc', match: -1 }]);
    expect(tngRegexSegments('ab', [{ index: 1, end: 9, text: 'zzzz', groups: [] }])).toEqual([{ text: 'ab', match: -1 }]);
  });

  it('normalises flags', () => {
    expect(tngRegexNormalizeFlags('yig')).toBe('giy');
    expect(tngRegexNormalizeFlags('gg')).toBe('g');
    expect(tngRegexNormalizeFlags('xyz')).toBe('y');
  });
});

@Component({
  imports: [TngRegexTester],
  template: `<tng-regex-tester [(pattern)]="pattern" [(flags)]="flags" [(text)]="text" [debounce]="0" (ran)="reports.push($event)" />`,
})
class Host {
  pattern = signal('(\\d+)');
  flags = signal('g');
  text = signal('a1 b22');
  reports: any[] = [];
}

describe('TngRegexTester', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await new Promise((r) => setTimeout(r, 60));
    await f.whenStable();
    f.detectChanges();
    return f;
  }

  it('survives a null, undefined or non-string binding for pattern, flags and text', async () => {
    const f = await render();
    for (const bad of [null, undefined, 42]) {
      f.componentInstance.flags.set(bad as never);
      f.componentInstance.text.set(bad as never);
      f.componentInstance.pattern.set(bad as never);
      expect(() => f.detectChanges()).not.toThrow();
      await new Promise((r) => setTimeout(r, 20));
      expect(() => f.detectChanges()).not.toThrow();
    }
  });

  it('runs, highlights and lists the matches', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('.tng-rx__status')!.textContent).toContain('2 matches');
    expect(el.querySelectorAll('mark.tng-rx__mark')).toHaveLength(2);
    expect(el.querySelectorAll('.tng-rx__item')).toHaveLength(2);
    expect(el.querySelector('.tng-rx__groups')!.textContent).toContain('1');
  });

  it('shows a clear error and clears matches for an invalid pattern', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    const input = el.querySelector('.tng-rx__input') as HTMLInputElement;
    input.value = '(';
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
    await new Promise((r) => setTimeout(r, 30));
    f.detectChanges();
    expect(el.querySelector('.tng-rx__error')!.textContent!.length).toBeGreaterThan(3);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelectorAll('.tng-rx__item')).toHaveLength(0);
  });

  it('toggles flags and reruns', async () => {
    const f = await render();
    const el = f.nativeElement as HTMLElement;
    const g = Array.from(el.querySelectorAll('.tng-rx__flag')).find((b) => b.textContent!.trim() === 'g') as HTMLElement;
    expect(g.getAttribute('aria-pressed')).toBe('true');
    g.click();
    f.detectChanges();
    await new Promise((r) => setTimeout(r, 60));
    f.detectChanges();
    expect(f.componentInstance.flags()).toBe('');
    expect(el.querySelectorAll('.tng-rx__item')).toHaveLength(1);
  });

  it('puts the typed text into the model', async () => {
    const f = await render();
    const ta = f.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
    ta.value = 'x9';
    ta.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(f.componentInstance.text()).toBe('x9');
  });
});
