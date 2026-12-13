import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCodeEditor } from './code-editor';
import {
  tngCompletionApply,
  tngCompletionContext,
  tngCompletionFilter,
  tngCompletionMatch,
  tngCompletionWord,
  TngCompletionAccepted,
  TngCompletionItem,
  TngCompletionProvider,
} from './code-complete';
import { tngCodeTokenizeLine, TngCodeLanguage } from './code-logic';

const ITEMS: TngCompletionItem[] = [
  { label: 'signal', kind: 'function', detail: 'Angular core' },
  { label: 'computed', kind: 'function' },
  { label: 'setTimeout', kind: 'function' },
  { label: 'sortBy', kind: 'function' },
  { label: 'myCoolSignal', kind: 'variable' },
  { label: 'if', insert: 'if ($0) {\n  \n}', kind: 'snippet' },
];

describe('tngCompletionWord and context', () => {
  it('reads the identifier before the caret', () => {
    expect(tngCompletionWord('const foo = this.ba')).toBe('ba');
    expect(tngCompletionWord('x = $cou')).toBe('$cou');
    expect(tngCompletionWord('')).toBe('');
    expect(tngCompletionWord('a + ')).toBe('');
  });

  it('html words keep a leading bracket, hash or at sign and dashes', () => {
    expect(tngCompletionWord('<tng-bu', 'html')).toBe('tng-bu');
    expect(tngCompletionWord('<tng-select [(ng', 'html')).toBe('[(ng');
    expect(tngCompletionWord('<tng-select (cl', 'html')).toBe('(cl');
    expect(tngCompletionWord('<div #re', 'html')).toBe('#re');
    expect(tngCompletionWord('  @i', 'html')).toBe('@i');
    expect(tngCompletionWord('{{ fn(ba', 'html')).toBe('ba');
  });

  it('works on the caret line only', () => {
    const text = 'one\ntwo thr\nfour';
    const ctx = tngCompletionContext(text, 11);
    expect(ctx.line).toBe('two thr');
    expect(ctx.before).toBe('two thr');
    expect(ctx.word).toBe('thr');
  });

  it('survives an empty text, caret 0, the end, a bad caret and a huge line', () => {
    expect(tngCompletionContext('', 0).word).toBe('');
    expect(tngCompletionContext('abc', 0).word).toBe('');
    expect(tngCompletionContext('abc', 3).word).toBe('abc');
    expect(tngCompletionContext('abc', 99).word).toBe('abc');
    expect(tngCompletionContext('abc', -5).word).toBe('');
    expect(tngCompletionContext('abc', NaN).word).toBe('');
    const huge = 'x'.repeat(2_000_000);
    const t0 = performance.now();
    const ctx = tngCompletionContext(huge, 1_000_000);
    expect(ctx.line.length).toBeLessThanOrEqual(8000);
    expect(performance.now() - t0).toBeLessThan(200);
  });

  it('costs the line, not the document, in a 10,000 line text', () => {
    const doc = Array.from({ length: 10000 }, (_, i) => `const value${i} = ${i};`).join('\n');
    const t0 = performance.now();
    for (let k = 0; k < 200; k++) tngCompletionContext(doc, doc.length - 3);
    expect(performance.now() - t0).toBeLessThan(250);
  });
});

describe('matching and ranking', () => {
  it('prefix beats word boundary beats subsequence', () => {
    const prefix = tngCompletionMatch('signal', 'sig')!;
    const boundary = tngCompletionMatch('myCoolSignal', 'sig')!;
    const subseq = tngCompletionMatch('setTimeout', 'sT')!;
    expect(prefix.score).toBeGreaterThan(boundary.score);
    expect(boundary.score).toBeGreaterThan(subseq.score);
    expect(tngCompletionMatch('signal', 'xyz')).toBeNull();
    expect(tngCompletionMatch('ab', 'abc')).toBeNull();
  });

  it('returns the matched ranges for highlighting', () => {
    expect(tngCompletionMatch('signal', 'sig')!.ranges).toEqual([[0, 3]]);
    expect(tngCompletionMatch('myCoolSignal', 'sig')!.ranges).toEqual([[6, 9]]);
    expect(tngCompletionMatch('setTimeout', 'sT')!.ranges.length).toBeGreaterThan(1);
  });

  it('is case-insensitive and an empty query matches everything', () => {
    expect(tngCompletionMatch('Signal', 'SIG')).not.toBeNull();
    expect(tngCompletionMatch('x', '')!.ranges).toEqual([]);
  });

  it('filters, ranks, uses frequency, then alphabetical order', () => {
    const r = tngCompletionFilter(ITEMS, 'sig').map((x) => x.item.label);
    expect(r[0]).toBe('signal');
    expect(r).toContain('myCoolSignal');
    expect(r).not.toContain('computed');
    const tied = tngCompletionFilter([{ label: 'bb-1' }, { label: 'aa-1' }, { label: 'cc-1' }], '1');
    expect(tied.map((x) => x.item.label)).toEqual(['aa-1', 'bb-1', 'cc-1']);
    const freq = new Map([['cc-1', 3]]);
    expect(tngCompletionFilter([{ label: 'bb-1' }, { label: 'aa-1' }, { label: 'cc-1' }], '1', freq)[0].item.label).toBe('cc-1');
    expect(tngCompletionFilter(ITEMS.slice(0, 3), 'this')).toEqual([]);
  });

  it('drops duplicates and junk, honours the limit and hides a lone exact match', () => {
    const junk = [{ label: 'a' }, { label: 'a' }, { label: '' }, null, { label: 5 }] as unknown as TngCompletionItem[];
    expect(tngCompletionFilter(junk, '').map((x) => x.item.label)).toEqual(['a']);
    expect(tngCompletionFilter(ITEMS, '', undefined, 2)).toHaveLength(2);
    expect(tngCompletionFilter([{ label: 'signal' }], 'signal')).toEqual([]);
    expect(tngCompletionFilter([{ label: 'signal' }, { label: 'signals' }], 'signal')).toHaveLength(2);
  });

  it('handles regex characters and hostile queries', () => {
    expect(tngCompletionFilter(ITEMS, '(*[\\')).toEqual([]);
    expect(tngCompletionFilter(ITEMS, 'x'.repeat(10000))).toEqual([]);
    expect(() => tngCompletionFilter(ITEMS, '\u0000 </script>')).not.toThrow();
  });
});

describe('tngCompletionApply', () => {
  it('replaces the word', () => {
    const r = tngCompletionApply('foo sig', 7, 3, { label: 'signal' });
    expect(r.value).toBe('foo signal');
    expect(r.caret).toBe(10);
    expect(r.from).toBe(4);
  });

  it('places the caret at $0 and keeps the indent of new lines', () => {
    const r = tngCompletionApply('  if', 4, 2, { label: 'if', insert: 'if ($0) {\n  \n}' });
    expect(r.value).toBe('  if () {\n    \n  }');
    expect(r.caret).toBe(6);
    expect(r.value.includes('$0')).toBe(false);
  });

  it('does not double a closer that auto-close already added', () => {
    expect(tngCompletionApply('[val]', 4, 4, { label: '[value]', insert: '[value]="$0"' }).value).toBe('[value]=""');
    expect(tngCompletionApply('(cli)', 4, 4, { label: '(click)', insert: '(click)="$0"' }).value).toBe('(click)=""');
    expect(tngCompletionApply('x(a)', 3, 1, { label: 'abs()' , insert: 'abs()'}).value).toBe('x(abs()');
  });

  it('copes with a bad caret and a word longer than the text', () => {
    expect(tngCompletionApply('ab', 99, 99, { label: 'abc' }).value).toBe('abc');
    expect(tngCompletionApply('', 0, 0, { label: 'x' }).value).toBe('x');
    expect(tngCompletionApply('ab', 2, -4, { label: 'c' }).value).toBe('abc');
  });
});

@Component({
  imports: [TngCodeEditor],
  template: `<tng-code-editor
    [(value)]="code"
    language="ts"
    [autoComplete]="auto()"
    [completions]="items"
    [completionProvider]="provider()"
    [readOnly]="ro()"
    ariaLabel="Script"
    (completionAccepted)="accepted.push($event)"
  />`,
})
class Host {
  code = signal('');
  auto = signal(true);
  ro = signal(false);
  items = ITEMS;
  provider = signal<TngCompletionProvider | null>(null);
  accepted: TngCompletionAccepted[] = [];
}

describe('TngCodeEditor autocomplete', () => {
  async function render(setup?: (h: Host) => void) {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    setup?.(f.componentInstance);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  const ta = (f: any) => f.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
  const opts = (f: any) => [...f.nativeElement.querySelectorAll('.tng-code-editor__opt')] as HTMLElement[];
  const key = (el: HTMLElement, k: string, init: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(e);
    return e;
  };
  /** Types text at the caret like a keyboard would: keydown, then an insertText input event. */
  const type = (f: any, text: string) => {
    const el = ta(f);
    el.focus();
    for (const ch of text) {
      const e = key(el, ch);
      if (!e.defaultPrevented) {
        const pos = el.selectionStart;
        el.setRangeText(ch, pos, el.selectionEnd, 'end');
        el.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: ch, bubbles: true }));
      }
      f.detectChanges();
    }
  };

  it('stays off by default and adds no combobox role', async () => {
    const f = await render((h) => h.auto.set(false));
    type(f, 'sig');
    expect(opts(f)).toHaveLength(0);
    expect(ta(f).getAttribute('role')).toBeNull();
  });

  it('opens while typing, filters, and wires the ARIA attributes', async () => {
    const f = await render();
    type(f, 'si');
    const el = ta(f);
    expect(opts(f).length).toBeGreaterThan(0);
    expect(el.getAttribute('role')).toBe('combobox');
    expect(el.getAttribute('aria-expanded')).toBe('true');
    const list = f.nativeElement.querySelector('[role=listbox]') as HTMLElement;
    expect(el.getAttribute('aria-controls')).toBe(list.id);
    const active = el.getAttribute('aria-activedescendant')!;
    expect(f.nativeElement.querySelector('#' + active).getAttribute('aria-selected')).toBe('true');
    expect(opts(f)[0].getAttribute('role')).toBe('option');
    const live = [...f.nativeElement.querySelectorAll('[role=status]')].map((n: HTMLElement) => n.textContent).join(' ');
    expect(live).toMatch(/suggestion/);
    type(f, 'g');
    expect(opts(f)[0].textContent).toContain('signal');
  });

  it('moves with the arrows and wraps', async () => {
    const f = await render();
    type(f, 's');
    const n = opts(f).length;
    expect(n).toBeGreaterThan(2);
    const el = ta(f);
    key(el, 'ArrowDown');
    f.detectChanges();
    expect(opts(f)[1].getAttribute('aria-selected')).toBe('true');
    key(el, 'ArrowUp');
    key(el, 'ArrowUp');
    f.detectChanges();
    expect(opts(f)[n - 1].getAttribute('aria-selected')).toBe('true');
  });

  it('accepts with Enter and with Tab, and emits completionAccepted', async () => {
    const f = await render();
    type(f, 'sig');
    const e = key(ta(f), 'Enter');
    f.detectChanges();
    expect(e.defaultPrevented).toBe(true);
    expect(f.componentInstance.code()).toBe('signal');
    expect(f.componentInstance.accepted[0].item.label).toBe('signal');
    expect(opts(f)).toHaveLength(0);
    f.componentInstance.code.set('');
    f.detectChanges();
    type(f, 'comp');
    key(ta(f), 'Tab');
    f.detectChanges();
    expect(f.componentInstance.code()).toBe('computed');
  });

  it('accepts a snippet and puts the caret at $0', async () => {
    const f = await render();
    type(f, 'if');
    key(ta(f), 'Enter');
    f.detectChanges();
    expect(f.componentInstance.code()).toBe('if () {\n  \n}');
    expect(ta(f).selectionStart).toBe(4);
  });

  it('Escape closes the list and is not the first half of Escape then Tab', async () => {
    const f = await render();
    type(f, 'sig');
    const el = ta(f);
    key(el, 'Escape');
    f.detectChanges();
    expect(opts(f)).toHaveLength(0);
    expect(el.getAttribute('aria-expanded')).toBe('false');
    // Tab still indents, because the Escape only closed the list
    const tab = key(el, 'Tab');
    expect(tab.defaultPrevented).toBe(true);
    // a second Escape (list closed) arms the focus escape
    key(el, 'Escape');
    expect(key(el, 'Tab').defaultPrevented).toBe(false);
  });

  it('Ctrl+Space opens the list by hand, even on an empty word', async () => {
    const f = await render();
    const el = ta(f);
    el.focus();
    const e = key(el, ' ', { ctrlKey: true });
    f.detectChanges();
    expect(e.defaultPrevented).toBe(true);
    expect(opts(f)).toHaveLength(ITEMS.length);
  });

  it('Backspace re-filters', async () => {
    const f = await render();
    type(f, 'sig');
    const before = opts(f).length;
    const el = ta(f);
    el.setRangeText('', 2, 3, 'end');
    el.dispatchEvent(new InputEvent('input', { inputType: 'deleteContentBackward', bubbles: true }));
    f.detectChanges();
    expect(opts(f).length).toBeGreaterThanOrEqual(before);
    expect(opts(f).length).toBeGreaterThan(0);
  });

  it('clicking an item accepts it', async () => {
    const f = await render();
    type(f, 'comp');
    opts(f)[0].dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(f.componentInstance.code()).toBe('computed');
  });

  it('closes on blur and when the caret moves away', async () => {
    const f = await render();
    type(f, 'sig');
    ta(f).dispatchEvent(new Event('blur'));
    f.detectChanges();
    expect(opts(f)).toHaveLength(0);
    type(f, 'x');
    type(f, 'si');
    ta(f).dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowLeft', bubbles: true }));
    f.detectChanges();
    expect(opts(f)).toHaveLength(0);
  });

  it('ignores IME composition', async () => {
    const f = await render();
    const el = ta(f);
    el.focus();
    el.dispatchEvent(new Event('compositionstart'));
    el.setRangeText('sig', 0, 0, 'end');
    el.dispatchEvent(new InputEvent('input', { inputType: 'insertCompositionText', data: 's', isComposing: true, bubbles: true }));
    f.detectChanges();
    expect(opts(f)).toHaveLength(0);
    const e = key(el, 'Enter', { isComposing: true });
    expect(e.defaultPrevented).toBe(false);
  });

  it('never opens when read-only or disabled', async () => {
    const f = await render((h) => h.ro.set(true));
    const el = ta(f);
    el.focus();
    key(el, ' ', { ctrlKey: true });
    f.detectChanges();
    expect(opts(f)).toHaveLength(0);
  });

  it('uses the provider instead of the static list and survives a throwing provider', async () => {
    const f = await render((h) => h.provider.set(() => [{ label: 'onlyThis' }]));
    type(f, 'o');
    expect(opts(f).map((o) => o.textContent)[0]).toContain('onlyThis');
  });

  it('a throwing provider never breaks typing', async () => {
    const g = await render((h) =>
      h.provider.set(() => {
        throw new Error('boom');
      }),
    );
    expect(() => type(g, 'a')).not.toThrow();
    expect(opts(g)).toHaveLength(0);
  });

  it('a provider that returns null shows nothing', async () => {
    const h = await render((x) => x.provider.set(() => null));
    type(h, 'si');
    expect(opts(h)).toHaveLength(0);
  });

  it('keeps the popup inside the editor (position is clamped)', async () => {
    const f = await render();
    type(f, 's');
    const pop = f.nativeElement.querySelector('.tng-code-editor__pop') as HTMLElement;
    expect(parseFloat(pop.style.left)).toBeGreaterThanOrEqual(0);
    expect(parseFloat(pop.style.top)).toBeGreaterThanOrEqual(0);
  });
});

describe('Angular template colouring', () => {
  const kinds = (line: string, lang: TngCodeLanguage = 'html', state = '') => tngCodeTokenizeLine(line, lang, state).tokens.filter((t) => t.t !== 'plain').map((t) => `${t.t}:${t.s}`);

  it('colours tng-* elements apart from plain tags', () => {
    expect(kinds('<tng-button>x</tng-button>')).toEqual(['component:<tng-button', 'tag:>', 'component:</tng-button', 'tag:>']);
    expect(kinds('<div>')).toEqual(['tag:<div>']);
  });

  it('colours property, event, two-way and reference attributes', () => {
    expect(kinds('<tng-select [options]="cities" (changed)="go($event)" [(ngModel)]="city" #sel *ngIf="x" label="a">')).toEqual([
      'component:<tng-select',
      'binding:[options]',
      'punct:=',
      'string:"',
      'string:"',
      'event:(changed)',
      'punct:=',
      'string:"',
      'fn:go',
      'punct:(',
      'punct:)',
      'string:"',
      'binding:[(ngModel)]',
      'punct:=',
      'string:"',
      'string:"',
      'ref:#sel',
      'keyword:*ngIf',
      'punct:=',
      'string:"',
      'string:"',
      'attr:label',
      'punct:=',
      'string:"a"',
      'tag:>',
    ]);
  });

  it('colours the expression inside a binding value', () => {
    const k = kinds('<p [hidden]="!open() && count > 3">');
    expect(k).toContain('fn:open');
    expect(k).toContain('number:3');
  });

  it('colours interpolation with a TypeScript expression, also across lines', () => {
    const k = kinds('<p>Hi {{ user.name + 1 }}!</p>');
    expect(k).toContain('meta:{{');
    expect(k).toContain('meta:}}');
    expect(k).toContain('number:1');
    const open = tngCodeTokenizeLine('{{ total(', 'html');
    expect(open.state).toBe('ix');
    const close = tngCodeTokenizeLine('  )  }} done', 'html', 'ix');
    expect(close.state).toBe('');
    expect(close.tokens.map((t) => t.t)).toContain('meta');
  });

  it('colours control flow blocks and @let', () => {
    const w = kinds('@if (items().length > 0) {');
    expect(w[0]).toBe('keyword:@if');
    expect(w).toContain('fn:items');
    expect(w).toContain('number:0');
    expect(w[w.length - 1]).toBe('punct:{');
    const k = kinds('@for (item of items; track item.id) {');
    expect(k[0]).toBe('keyword:@for');
    expect(k).toContain('keyword:of');
    expect(k[k.length - 1]).toBe('punct:{');
    expect(kinds('} @else {')).toEqual(['punct:}', 'keyword:@else', 'punct:{']);
    expect(kinds('@let total = price() * 2;')).toContain('keyword:@let');
    expect(kinds('@let total = price() * 2;')).toContain('number:2');
    expect(kinds('mail me@example.com')).toEqual([]);
  });

  it('keeps comments, entities and quoted values, also across lines', () => {
    expect(kinds('<!-- a {{ b }} -->')).toEqual(['comment:<!-- a {{ b }} -->']);
    const a = tngCodeTokenizeLine('<p title="one', 'html');
    expect(a.state.startsWith('v')).toBe(true);
    const b = tngCodeTokenizeLine('two" class="x">', 'html', a.state);
    expect(b.state).toBe('');
    const c = tngCodeTokenizeLine('<p [x]="a +', 'html');
    expect(tngCodeTokenizeLine('b">', 'html', c.state).state).toBe('');
  });

  it('never throws or loses text on hostile or unfinished lines', () => {
    for (const line of ['<', '<<<', '{{', '}}', '@', '@if', '@if (((', '<a [', '<a "', "<a '", '<a =', '{{ \'', '&', '<!--', '--> <a', '\u0000', '@let', '@let x', '@let x =']) {
      const out = tngCodeTokenizeLine(line, 'html');
      expect(out.tokens.map((t) => t.s).join('')).toBe(line);
    }
  });
});

describe('TypeScript colouring', () => {
  const kinds = (line: string) => tngCodeTokenizeLine(line, 'ts').tokens.filter((t) => t.t !== 'plain').map((t) => `${t.t}:${t.s}`);
  it('colours keywords, types, decorators, calls, numbers and template literals', () => {
    const k = kinds('private readonly count: number = signal(0);');
    expect(k).toContain('keyword:private');
    expect(k).toContain('keyword:readonly');
    expect(k).toContain('type:number');
    expect(k).toContain('fn:signal');
    expect(k).toContain('number:0');
    expect(kinds('@Component({})')).toContain('meta:@Component');
    expect(kinds('title = `Hi ${name}`;')).toContain('string:`Hi ${name}`');
    expect(kinds('this.items.update(x => x)')).toContain('prop:items');
    expect(kinds('x: Array<string>')).toContain('type:Array');
  });
});
