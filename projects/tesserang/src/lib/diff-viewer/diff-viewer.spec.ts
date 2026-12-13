import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngDiffViewer } from './diff-viewer';
import { tngDiffLines, tngDiffLinesDetailed, tngDiffStats, tngDiffWords, tngSplitLines } from './diff-algorithm';

const script = (a: string[], b: string[]) =>
  tngDiffLines(a, b)
    .map((o) => (o.type === 'equal' ? '=' : o.type === 'add' ? '+' : '-') + o.text)
    .join(' ');

/** Applying the edit script to `a` must give `b`, and equal lines must exist in both. */
function reconstruct(a: string[], b: string[]): string[] {
  const out: string[] = [];
  for (const o of tngDiffLines(a, b)) {
    if (o.type === 'equal') {
      expect(a[o.aIndex]).toBe(o.text);
      expect(b[o.bIndex]).toBe(o.text);
      out.push(o.text);
    } else if (o.type === 'add') {
      expect(b[o.bIndex]).toBe(o.text);
      out.push(o.text);
    } else expect(a[o.aIndex]).toBe(o.text);
  }
  return out;
}

describe('line diff', () => {
  it('reports identical texts as all equal', () => {
    expect(script(['a', 'b'], ['a', 'b'])).toBe('=a =b');
  });

  it('handles empty sides', () => {
    expect(script([], ['x', 'y'])).toBe('+x +y');
    expect(script(['x', 'y'], [])).toBe('-x -y');
    expect(script([], [])).toBe('');
  });

  it('finds a single insertion, deletion and replacement', () => {
    expect(script(['a', 'c'], ['a', 'b', 'c'])).toBe('=a +b =c');
    expect(script(['a', 'b', 'c'], ['a', 'c'])).toBe('=a -b =c');
    expect(script(['a', 'b', 'c'], ['a', 'x', 'c'])).toBe('=a -b +x =c');
  });

  it('matches the classic Myers example with a minimal script', () => {
    const a = 'ABCABBA'.split('');
    const b = 'CBABAC'.split('');
    const ops = tngDiffLines(a, b);
    const stats = tngDiffStats(ops);
    expect(stats.added + stats.removed).toBe(5);
    expect(stats.unchanged).toBe(4);
    expect(reconstruct(a, b)).toEqual(b);
  });

  it('puts removals before additions inside one changed region', () => {
    expect(script(['a', 'x', 'y', 'z'], ['a', 'p', 'q', 'z'])).toBe('=a -x -y +p +q =z');
  });

  it('keeps indices zero based and consistent', () => {
    const ops = tngDiffLines(['a', 'b', 'c'], ['a', 'c', 'd']);
    expect(ops.find((o) => o.text === 'b')).toMatchObject({ type: 'remove', aIndex: 1, bIndex: -1 });
    expect(ops.find((o) => o.text === 'd')).toMatchObject({ type: 'add', aIndex: -1, bIndex: 2 });
    expect(ops.find((o) => o.text === 'c')).toMatchObject({ type: 'equal', aIndex: 2, bIndex: 1 });
  });

  it('accepts strings and ignores one trailing line break', () => {
    expect(tngSplitLines('a\r\nb\n')).toEqual(['a', 'b']);
    expect(tngDiffLines('a\nb\n', 'a\nc\n').map((o) => o.type)).toEqual(['equal', 'remove', 'add']);
  });

  it('is correct on random inputs', () => {
    let seed = 12345;
    const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let t = 0; t < 60; t++) {
      const a = Array.from({ length: Math.floor(rnd() * 30) }, () => String(Math.floor(rnd() * 5)));
      const b = Array.from({ length: Math.floor(rnd() * 30) }, () => String(Math.floor(rnd() * 5)));
      expect(reconstruct(a, b)).toEqual(b);
    }
  });

  it('handles 20000 lines with a few edits quickly', () => {
    const a = Array.from({ length: 20000 }, (_, i) => `line ${i}`);
    const b = [...a];
    b[100] = 'changed';
    b.splice(10000, 0, 'inserted');
    b.splice(19000, 3);
    const t = Date.now();
    const r = tngDiffLinesDetailed(a, b);
    expect(Date.now() - t).toBeLessThan(2000);
    expect(r.approximate).toBe(false);
    expect(tngDiffStats(r.ops)).toMatchObject({ added: 2, removed: 4 });
  });

  it('falls back to a coarse but valid result when the texts are completely different and huge', () => {
    const a = Array.from({ length: 6000 }, (_, i) => `a${i}`);
    const b = Array.from({ length: 6000 }, (_, i) => `b${i}`);
    const r = tngDiffLinesDetailed(a, b, { maxEdits: 200 });
    expect(r.approximate).toBe(true);
    expect(tngDiffStats(r.ops)).toEqual({ added: 6000, removed: 6000, unchanged: 0 });
  });
});

describe('word diff', () => {
  const show = (a: string, b: string) =>
    tngDiffWords(a, b)
      .map((p) => (p.type === 'equal' ? p.text : p.type === 'add' ? `[+${p.text}]` : `[-${p.text}]`))
      .join('');

  it('marks the changed word only', () => {
    expect(show('the quick brown fox', 'the quick red fox')).toBe('the quick [-brown][+red] fox');
  });

  it('marks inserted and removed words and keeps spacing', () => {
    expect(show('a b', 'a x b')).toBe('a [+x ]b');
    expect(show('a x b', 'a b')).toBe('a [-x ]b');
  });

  it('treats punctuation as separate tokens', () => {
    expect(show('call(a, b)', 'call(a, c)')).toBe('call(a, [-b][+c])');
  });

  it('returns nothing for two empty strings and one part for equal strings', () => {
    expect(tngDiffWords('', '')).toEqual([]);
    expect(tngDiffWords('same', 'same')).toEqual([{ type: 'equal', text: 'same' }]);
  });
});

@Component({
  imports: [TngDiffViewer],
  template: `<tng-diff-viewer [original]="a()" [modified]="b()" [mode]="mode()" [contextLines]="1" [responsive]="false" />`,
})
class Host {
  a = signal('one\ntwo\nthree\nfour\nfive apples today\nsix\nseven\neight\nnine');
  b = signal('one\ntwo\nthree\nfour\nfive oranges today\nsix\nseven\neight\nnine\nten');
  mode = signal<'side-by-side' | 'inline'>('side-by-side');
}

describe('TngDiffViewer', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  const q = (f: { nativeElement: HTMLElement }, sel: string) => Array.from(f.nativeElement.querySelectorAll<HTMLElement>(sel));

  it('shows the summary with counts', async () => {
    const f = await render();
    const s = (f.nativeElement.querySelector('.tng-diff__summary') as HTMLElement).textContent!;
    expect(s).toContain('+2 added');
    expect(s).toContain('1 removed');
  });

  it('collapses long unchanged regions and expands them on request', async () => {
    const f = await render();
    const gaps = q(f, '.tng-diff__gap-btn');
    expect(gaps.map((g) => g.textContent!.trim())).toEqual(['Show 3 lines', 'Show 2 lines']);
    gaps[0].click();
    f.detectChanges();
    await f.whenStable();
    expect(q(f, '.tng-diff__gap-btn').map((g) => g.textContent!.trim())).toEqual(['Show 2 lines']);
  });

  it('labels changed lines for assistive technology and uses text markers', async () => {
    const f = await render();
    expect(q(f, '.tng-diff__mark[aria-label="removed"]').length).toBe(1);
    expect(q(f, '.tng-diff__mark[aria-label="added"]').length).toBe(2);
    expect(q(f, '.tng-diff__mark[aria-label="added"]').map((m) => m.textContent)).toEqual(['+', '+']);
  });

  it('highlights the changed word inside a changed line and switches to inline mode', async () => {
    const f = await render();
    expect(q(f, '.tng-diff__w-del').map((e) => e.textContent)).toEqual(['apples']);
    expect(q(f, '.tng-diff__w-add').map((e) => e.textContent)).toEqual(['oranges']);
    f.componentInstance.mode.set('inline');
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(q(f, '.tng-diff--inline').length).toBe(1);
    expect(q(f, '.tng-diff__w-del').map((e) => e.textContent)).toEqual(['apples']);
    expect(q(f, '.tng-diff__text--del').length).toBe(1);
    expect(q(f, '.tng-diff__text--add').length).toBe(2);
  });

  it('shows a message instead of comparing more than maxLines', async () => {
    TestBed.configureTestingModule({ imports: [TngDiffViewer] });
    const f = TestBed.createComponent(TngDiffViewer);
    f.componentRef.setInput('original', Array.from({ length: 30 }, (_, i) => `l${i}`));
    f.componentRef.setInput('modified', 'x');
    f.componentRef.setInput('maxLines', 10);
    f.detectChanges();
    expect((f.nativeElement as HTMLElement).querySelector('.tng-diff__notice')!.textContent).toContain('longer than 10 lines');
    expect((f.nativeElement as HTMLElement).querySelector('.tng-diff__row')).toBeNull();
  });
});
