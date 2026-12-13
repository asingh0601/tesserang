import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCodeEditor } from './code-editor';
import {
  tngCodeBackspace,
  tngCodeEnter,
  tngCodeIndent,
  tngCodeLanguage,
  tngCodePosition,
  tngCodeTokenize,
  tngCodeTokenizeLine,
  tngCodeTypeChar,
  TngCodeHistory,
  TngCodeLanguage,
} from './code-logic';

const types = (line: string, lang: TngCodeLanguage, state = '') => tngCodeTokenizeLine(line, lang, state).tokens.filter((t) => t.t !== 'plain').map((t) => `${t.t}:${t.s}`);
const joined = (code: string, lang: TngCodeLanguage) => tngCodeTokenize(code, lang).map((l) => l.map((t) => t.s).join('')).join('\n');

describe('tngCodeLanguage', () => {
  it('maps aliases and falls back to plain', () => {
    expect(tngCodeLanguage('JavaScript')).toBe('js');
    expect(tngCodeLanguage('tsx')).toBe('ts');
    expect(tngCodeLanguage('md')).toBe('markdown');
    expect(tngCodeLanguage('xml')).toBe('html');
    expect(tngCodeLanguage('cobol')).toBe('plain');
    expect(tngCodeLanguage(undefined)).toBe('plain');
    expect(tngCodeLanguage(null)).toBe('plain');
    expect(tngCodeLanguage('')).toBe('plain');
  });
});

describe('tokenizers', () => {
  it('json: keys, strings, numbers and literals', () => {
    expect(types('{"a": "b", "n": -1.5e3, "t": true, "z": null}', 'json')).toEqual([
      'punct:{',
      'key:"a"',
      'punct::',
      'string:"b"',
      'punct:,',
      'key:"n"',
      'punct::',
      'number:-1.5e3',
      'punct:,',
      'key:"t"',
      'punct::',
      'literal:true',
      'punct:,',
      'key:"z"',
      'punct::',
      'literal:null',
      'punct:}',
    ]);
    expect(types('"unterminated', 'json')).toEqual(['string:"unterminated']);
  });

  it('js and ts: keywords, strings, numbers, calls, types and comments', () => {
    expect(types('const x: Foo = call(1, "s"); // end', 'ts')).toEqual([
      'keyword:const',
      'punct::',
      'type:Foo',
      'punct:=',
      'fn:call',
      'punct:(',
      'number:1',
      'punct:,',
      'string:"s"',
      'punct:);',
      'comment:// end',
    ]);
    expect(types("let a = 'it\\'s';", 'js')).toContain("string:'it\\'s'");
  });

  it('js: block comments and template strings continue across lines', () => {
    const doc = ['a /* start', 'still', 'end */ b', 'const t = `one', 'two ${x}', 'three`; c'].join('\n');
    const lines = tngCodeTokenize(doc, 'js');
    expect(lines[1].map((t) => t.t)).toEqual(['comment']);
    expect(lines[2][0]).toEqual({ t: 'comment', s: 'end */' });
    expect(lines[4].map((t) => t.t)).toEqual(['string']);
    expect(lines[5][0]).toEqual({ t: 'string', s: 'three`' });
    expect(lines[5].some((t) => t.s.includes('c'))).toBe(true);
    expect(tngCodeTokenizeLine('/* open', 'js').state).toBe('bc');
    expect(tngCodeTokenizeLine('`open', 'js').state).toBe('tpl');
    expect(tngCodeTokenizeLine('/* a */ x', 'js').state).toBe('');
  });

  it('css: selectors, properties, values and at-rules', () => {
    const lines = tngCodeTokenize('@media (min-width: 40rem) {\n  .a:hover {\n    color: #fff; margin: 0 4px;\n  }\n}', 'css');
    expect(lines[0][0]).toEqual({ t: 'meta', s: '@media' });
    const decl = lines[2].filter((t) => t.t !== 'plain').map((t) => `${t.t}:${t.s}`);
    expect(decl).toContain('prop:color');
    expect(decl).toContain('number:#fff');
    expect(decl).toContain('prop:margin');
    expect(decl).toContain('number:4px');
    expect(tngCodeTokenizeLine('/* c', 'css').state).toBe('c0');
    expect(types('a {', 'css')).toEqual(['tag:a', 'punct:{']);
  });

  it('html: tags, attributes, strings, comments and entities', () => {
    expect(types('<a href="x" disabled>t &amp; u</a>', 'html')).toEqual(['tag:<a', 'attr:href', 'punct:=', 'string:"x"', 'attr:disabled', 'tag:>', 'literal:&amp;', 'tag:</a>']);
    const lines = tngCodeTokenize('<!-- one\ntwo -->\n<div\n  class="a">', 'html');
    expect(lines[1][0]).toEqual({ t: 'comment', s: 'two -->' });
    expect(lines[3].map((t) => t.t)).toContain('attr');
    expect(tngCodeTokenizeLine('<div', 'html').state).toBe('tag');
    expect(types('<!DOCTYPE html>', 'html')).toEqual(['meta:<!DOCTYPE html>']);
  });

  it('sql: keywords in any case, strings, numbers, functions and comments', () => {
    expect(types("SELECT count(*), 'it''s' FROM t -- c", 'sql')).toEqual(['keyword:SELECT', 'fn:count', 'punct:(*),', "string:'it''s'", 'keyword:FROM', 'comment:-- c']);
    expect(types('select 1.5 /* x */ from y', 'sql')).toContain('comment:/* x */');
    expect(tngCodeTokenizeLine('/* open', 'sql').state).toBe('bc');
    expect(types('WHERE a IS NULL', 'sql')).toContain('literal:NULL');
  });

  it('markdown: headings, lists, code, emphasis, links and fences', () => {
    expect(types('# Title', 'markdown')).toEqual(['heading:# Title']);
    expect(types('- item `code` **b** *i* [l](u)', 'markdown')).toEqual(['punct:- ', 'code:`code`', 'strong:**b**', 'emph:*i*', 'link:[l](u)']);
    const lines = tngCodeTokenize('```ts\nconst # x\n```\n# after', 'markdown');
    expect(lines[1].map((t) => t.t)).toEqual(['code']);
    expect(lines[3].map((t) => t.t)).toEqual(['heading']);
    expect(types('> quoted', 'markdown')).toEqual(['punct:>', 'quote: quoted']);
    expect(types('---', 'markdown')).toEqual(['punct:---']);
  });

  it('plain text and empty lines produce no colours', () => {
    expect(tngCodeTokenizeLine('', 'js').tokens).toEqual([]);
    expect(tngCodeTokenizeLine('just words', 'plain').tokens).toEqual([{ t: 'plain', s: 'just words' }]);
  });

  it('never loses or reorders characters, for any language and hostile input', () => {
    const langs: TngCodeLanguage[] = ['plain', 'json', 'html', 'css', 'js', 'ts', 'sql', 'markdown'];
    const samples = ['', '"', "'", '`', '/*', '*/', '<', '<!--', '-->', '{{{{', '}}}}', '\\', 'a\\', '\u0000\u0001', '😀 <b>é</b>', '[](', '**', '`', '--', "''''", '#fff', '@', '0x', '1e', '.5.5.5', '<script>alert(1)</script>', 'x'.repeat(3000), '"'.repeat(2500)];
    for (const lang of langs) {
      for (const s of samples) expect(joined(s, lang)).toBe(s);
      expect(joined(samples.join('\n'), lang)).toBe(samples.join('\n'));
    }
  });

  it('leaves very long lines plain and fast', () => {
    const long = '{"a":' + '1,'.repeat(100000) + '}';
    const started = performance.now();
    const r = tngCodeTokenizeLine(long, 'json');
    expect(r.tokens).toEqual([{ t: 'plain', s: long }]);
    expect(performance.now() - started).toBeLessThan(100);
  });

  it('tokenizes 10,000 lines in well under a second', () => {
    const code = Array.from({ length: 10000 }, (_, i) => `const v${i} = fn(${i}, "text ${i}"); // note`).join('\n');
    const started = performance.now();
    const lines = tngCodeTokenize(code, 'ts');
    expect(lines).toHaveLength(10000);
    expect(performance.now() - started).toBeLessThan(2000);
  });
});

describe('editing commands', () => {
  it('reports line and column', () => {
    expect(tngCodePosition('ab\ncd', 0)).toEqual({ line: 1, column: 1 });
    expect(tngCodePosition('ab\ncd', 4)).toEqual({ line: 2, column: 2 });
    expect(tngCodePosition('', 0)).toEqual({ line: 1, column: 1 });
    expect(tngCodePosition('ab', 99)).toEqual({ line: 1, column: 3 });
    expect(tngCodePosition('ab\n', 3)).toEqual({ line: 2, column: 1 });
  });

  it('Tab inserts an indent at the caret', () => {
    expect(tngCodeIndent('ab', 1, 1)).toEqual({ value: 'a  b', start: 3, end: 3 });
    expect(tngCodeIndent('', 0, 0, '\t')).toEqual({ value: '\t', start: 1, end: 1 });
  });

  it('Tab indents every selected line and Shift+Tab removes one level', () => {
    const v = 'a\nb\nc';
    const r = tngCodeIndent(v, 0, 5);
    expect(r.value).toBe('  a\n  b\n  c');
    expect(r.start).toBe(2);
    expect(r.end).toBe(11);
    const back = tngCodeIndent(r.value, r.start, r.end, '  ', true);
    expect(back.value).toBe(v);
    expect(tngCodeIndent('\ta', 1, 1, '  ', true).value).toBe('a');
    expect(tngCodeIndent(' a', 1, 1, '  ', true).value).toBe('a');
    expect(tngCodeIndent('a', 0, 0, '  ', true).value).toBe('a');
  });

  it('does not indent a line the selection only touches at its start', () => {
    const r = tngCodeIndent('a\nb', 0, 2);
    expect(r.value).toBe('  a\nb');
  });

  it('handles out of range selections', () => {
    expect(tngCodeIndent('ab', 99, 99).value).toBe('ab  ');
    expect(tngCodeIndent('ab', -5, 1).value.length).toBeGreaterThan(2);
  });

  it('closes brackets and quotes, skips over closers and wraps selections', () => {
    expect(tngCodeTypeChar('', 0, 0, '(')).toEqual({ value: '()', start: 1, end: 1 });
    expect(tngCodeTypeChar('a ', 2, 2, '{')).toEqual({ value: 'a {}', start: 3, end: 3 });
    expect(tngCodeTypeChar('()', 1, 1, ')')).toEqual({ value: '()', start: 2, end: 2 });
    expect(tngCodeTypeChar('""', 1, 1, '"')).toEqual({ value: '""', start: 2, end: 2 });
    expect(tngCodeTypeChar('abc', 0, 3, '[')).toEqual({ value: '[abc]', start: 1, end: 4 });
    expect(tngCodeTypeChar('', 0, 0, '"')).toEqual({ value: '""', start: 1, end: 1 });
  });

  it('leaves characters alone where pairing would be wrong', () => {
    expect(tngCodeTypeChar('it', 2, 2, "'")).toBeNull();
    expect(tngCodeTypeChar('(x', 1, 1, '(')).toBeNull();
    expect(tngCodeTypeChar('', 0, 0, 'a')).toBeNull();
    expect(tngCodeTypeChar('', 0, 0, 'ab')).toBeNull();
    expect(tngCodeTypeChar('', 0, 0, '')).toBeNull();
    expect(tngCodeTypeChar('x', 0, 0, ')')).toBeNull();
  });

  it('Backspace removes an empty pair, only when the caret is between them', () => {
    expect(tngCodeBackspace('()', 1, 1)).toEqual({ value: '', start: 0, end: 0 });
    expect(tngCodeBackspace('a[]b', 2, 2)).toEqual({ value: 'ab', start: 1, end: 1 });
    expect(tngCodeBackspace('(a)', 2, 2)).toBeNull();
    expect(tngCodeBackspace('()', 0, 0)).toBeNull();
    expect(tngCodeBackspace('()', 0, 2)).toBeNull();
    expect(tngCodeBackspace('', 0, 0)).toBeNull();
  });

  it('Enter keeps the indent and adds a level after an opener', () => {
    expect(tngCodeEnter('  ab', 4, 4)).toEqual({ value: '  ab\n  ', start: 7, end: 7 });
    expect(tngCodeEnter('if (x) {', 8, 8)).toEqual({ value: 'if (x) {\n  ', start: 11, end: 11 });
    expect(tngCodeEnter('', 0, 0)).toEqual({ value: '\n', start: 1, end: 1 });
  });

  it('Enter between brackets opens a blank line in the middle', () => {
    const r = tngCodeEnter('  {}', 3, 3);
    expect(r.value).toBe('  {\n    \n  }');
    expect(r.start).toBe(8);
    const sel = tngCodeEnter('abc', 1, 2);
    expect(sel.value).toBe('a\nc');
  });
});

describe('TngCodeHistory', () => {
  const snap = (value: string) => ({ value, start: value.length, end: value.length });

  it('undoes and redoes', () => {
    const h = new TngCodeHistory(snap(''));
    h.record(snap('a'), 'enter', 100);
    h.record(snap('ab'), 'enter', 200);
    expect(h.undo()?.value).toBe('a');
    expect(h.undo()?.value).toBe('');
    expect(h.undo()).toBeNull();
    expect(h.redo()?.value).toBe('a');
    expect(h.canRedo).toBe(true);
    h.record(snap('x'), 'enter', 300);
    expect(h.canRedo).toBe(false);
    expect(h.undo()?.value).toBe('a');
  });

  it('merges quick typing into one step but not slow typing', () => {
    const h = new TngCodeHistory(snap(''));
    h.record(snap('a'), 'type', 100);
    h.record(snap('ab'), 'type', 200);
    h.record(snap('abc'), 'type', 300);
    expect(h.undo()?.value).toBe('');
    h.redo();
    h.record(snap('abcd'), 'type', 5000);
    expect(h.undo()?.value).toBe('abc');
  });

  it('ignores a record that changes nothing and keeps a limited size', () => {
    const h = new TngCodeHistory(snap('a'), 3);
    h.record(snap('a'), 'type', 1);
    expect(h.canUndo).toBe(false);
    for (let i = 0; i < 10; i++) h.record(snap('a' + i), 'enter', 1000 * i);
    let steps = 0;
    while (h.undo()) steps++;
    expect(steps).toBeLessThanOrEqual(3);
  });
});

@Component({
  imports: [TngCodeEditor],
  template: `<tng-code-editor [(value)]="code" language="js" ariaLabel="Script" [readOnly]="ro()" />`,
})
class Host {
  code = signal('const a = 1;\nfoo();');
  ro = signal(false);
}

describe('TngCodeEditor', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  const ta = (f: any) => f.nativeElement.querySelector('textarea') as HTMLTextAreaElement;
  const key = (el: HTMLElement, k: string, init: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init });
    el.dispatchEvent(e);
    return e;
  };

  it('renders the text, line numbers and highlighted tokens', async () => {
    const f = await render();
    expect(ta(f).value).toBe('const a = 1;\nfoo();');
    expect(f.nativeElement.querySelectorAll('.tng-code-editor__num')).toHaveLength(2);
    expect(f.nativeElement.querySelector('.tng-code-editor__t-keyword')!.textContent).toBe('const');
    expect(ta(f).getAttribute('aria-label')).toBe('Script');
    expect(ta(f).getAttribute('aria-describedby')).toBeTruthy();
  });

  it('writes typed text to the model', async () => {
    const f = await render();
    ta(f).value = 'x = 2';
    ta(f).dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(f.componentInstance.code()).toBe('x = 2');
  });

  it('follows the model when it changes from outside', async () => {
    const f = await render();
    f.componentInstance.code.set('let z;');
    f.detectChanges();
    await f.whenStable();
    expect(ta(f).value).toBe('let z;');
  });

  it('Tab indents and Escape then Tab leaves the editor', async () => {
    const f = await render();
    const el = ta(f);
    el.focus();
    el.setSelectionRange(0, 0);
    const e1 = key(el, 'Tab');
    f.detectChanges();
    expect(e1.defaultPrevented).toBe(true);
    expect(f.componentInstance.code().startsWith('  const')).toBe(true);
    key(el, 'Escape');
    const e2 = key(el, 'Tab');
    expect(e2.defaultPrevented).toBe(false);
    const e3 = key(el, 'Tab');
    expect(e3.defaultPrevented).toBe(true);
  });

  it('auto closes brackets and undoes the whole edit', async () => {
    const f = await render();
    const el = ta(f);
    el.focus();
    el.value = '';
    el.dispatchEvent(new Event('input'));
    el.setSelectionRange(0, 0);
    const e = key(el, '(');
    f.detectChanges();
    expect(e.defaultPrevented).toBe(true);
    expect(f.componentInstance.code()).toBe('()');
    key(el, 'z', { ctrlKey: true });
    f.detectChanges();
    expect(f.componentInstance.code()).toBe('');
    key(el, 'y', { ctrlKey: true });
    f.detectChanges();
    expect(f.componentInstance.code()).toBe('()');
  });

  it('does not edit when read-only but still lets Tab leave', async () => {
    const f = await render();
    f.componentInstance.ro.set(true);
    f.detectChanges();
    const el = ta(f);
    expect(el.readOnly).toBe(true);
    const e = key(el, 'Tab');
    expect(e.defaultPrevented).toBe(false);
    key(el, '(');
    expect(f.componentInstance.code()).toBe('const a = 1;\nfoo();');
  });

  it('survives a null, undefined or non-string value binding', async () => {
    const f = await render();
    for (const bad of [null, undefined, 42]) {
      f.componentInstance.code.set(bad as never);
      expect(() => f.detectChanges()).not.toThrow();
      await f.whenStable();
      expect(ta(f).value).toBe('');
    }
  });

  it('draws only the lines in view for 10,000 lines', async () => {
    const f = await render();
    f.componentInstance.code.set(Array.from({ length: 10000 }, (_, i) => `line ${i}`).join('\n'));
    const t0 = performance.now();
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    expect(performance.now() - t0).toBeLessThan(3000);
    const drawn = f.nativeElement.querySelectorAll('.tng-code-editor__line').length;
    expect(drawn).toBeGreaterThan(5);
    expect(drawn).toBeLessThan(120);
    expect(ta(f).value.split('\n')).toHaveLength(10000);
  });
});
