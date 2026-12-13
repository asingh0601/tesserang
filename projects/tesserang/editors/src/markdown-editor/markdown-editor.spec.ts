import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TngMarkdownEditor } from './markdown-editor';
import { tngParseMarkdown, tngRenderMarkdown, tngSafeUrl, TngMdBlock, TngMdInline } from './markdown-parser';
import { tngMdApply, tngMdEnter, tngMdIndent, tngMdLines, tngMdLink, tngMdWrap } from './markdown-edit';

const one = (src: string): TngMdBlock => tngParseMarkdown(src)[0];
const inl = (src: string): TngMdInline[] => (one(src) as { children: TngMdInline[] }).children;

function render(src: string): HTMLElement {
  const host = document.createElement('div');
  tngRenderMarkdown(document, tngParseMarkdown(src), host);
  return host;
}

describe('markdown parser: blocks', () => {
  it('parses headings, ATX and setext', () => {
    expect(one('# Title')).toMatchObject({ type: 'heading', level: 1 });
    expect(one('###### six')).toMatchObject({ type: 'heading', level: 6 });
    expect(one('Title\n=====')).toMatchObject({ type: 'heading', level: 1 });
    expect(one('Title\n-----')).toMatchObject({ type: 'heading', level: 2 });
    expect(one('#hashtag')).toMatchObject({ type: 'paragraph' });
  });

  it('parses paragraphs, hard breaks and soft breaks', () => {
    expect(tngParseMarkdown('a\n\nb')).toHaveLength(2);
    expect(inl('one  \ntwo').map((n) => n.type)).toEqual(['text', 'br', 'text']);
    expect(inl('one\\\ntwo').map((n) => n.type)).toEqual(['text', 'br', 'text']);
    expect(inl('one\ntwo')).toEqual([{ type: 'text', value: 'one\ntwo' }]);
  });

  it('parses emphasis, strong, strike and inline code', () => {
    expect(inl('*a*')).toEqual([{ type: 'em', children: [{ type: 'text', value: 'a' }] }]);
    expect(inl('**a**')).toEqual([{ type: 'strong', children: [{ type: 'text', value: 'a' }] }]);
    expect(inl('~~a~~')).toEqual([{ type: 'del', children: [{ type: 'text', value: 'a' }] }]);
    expect(inl('`a*b*`')).toEqual([{ type: 'code', value: 'a*b*' }]);
    expect(inl('***a***')[0]).toMatchObject({ type: 'em', children: [{ type: 'strong' }] });
    expect(inl('2 * 3 * 4')).toEqual([{ type: 'text', value: '2 * 3 * 4' }]);
    expect(inl('snake_case_name')).toEqual([{ type: 'text', value: 'snake_case_name' }]);
    expect(inl('_a_ and __b__').map((n) => n.type)).toEqual(['em', 'text', 'strong']);
  });

  it('parses fenced code without interpreting its content', () => {
    expect(one('```ts\nconst a = *b*;\n<b>x</b>\n```')).toEqual({ type: 'code', lang: 'ts', value: 'const a = *b*;\n<b>x</b>' });
    expect(one('~~~\nx\n~~~')).toEqual({ type: 'code', lang: '', value: 'x' });
    expect(one('```\nunterminated')).toEqual({ type: 'code', lang: '', value: 'unterminated' });
  });

  it('parses block quotes with nested blocks', () => {
    const q = one('> # Head\n> text\n>\n> - item') as { children: TngMdBlock[] };
    expect(q.children.map((c) => c.type)).toEqual(['heading', 'paragraph', 'list']);
  });

  it('parses bullet, ordered and task lists with nesting', () => {
    const l = one('- a\n- b\n  - c\n  - d\n- e') as Extract<TngMdBlock, { type: 'list' }>;
    expect(l.items).toHaveLength(3);
    expect(l.items[1].children.map((c) => c.type)).toEqual(['paragraph', 'list']);
    const o = one('3. x\n4. y') as Extract<TngMdBlock, { type: 'list' }>;
    expect(o).toMatchObject({ ordered: true, start: 3 });
    expect(o.items).toHaveLength(2);
    const t = one('- [x] done\n- [ ] todo\n- plain') as Extract<TngMdBlock, { type: 'list' }>;
    expect(t.items.map((i) => i.checked)).toEqual([true, false, null]);
    expect(t.items[0].children[0]).toMatchObject({ type: 'paragraph', children: [{ type: 'text', value: 'done' }] });
  });

  it('keeps ordered items separate from bullet items', () => {
    expect(tngParseMarkdown('- a\n1. b').map((b) => b.type)).toEqual(['list', 'list']);
  });

  it('parses tables with alignment', () => {
    const t = one('| A | B | C |\n|:--|:-:|--:|\n| 1 | 2 | 3 |\n| x | y |') as Extract<TngMdBlock, { type: 'table' }>;
    expect(t.align).toEqual(['left', 'center', 'right']);
    expect(t.head).toHaveLength(3);
    expect(t.rows).toHaveLength(2);
    expect(t.rows[1]).toHaveLength(3);
  });

  it('parses horizontal rules', () => {
    expect(tngParseMarkdown('a\n\n---\n\nb').map((b) => b.type)).toEqual(['paragraph', 'hr', 'paragraph']);
    expect(one('* * *')).toEqual({ type: 'hr' });
  });

  it('survives absurd nesting without overflowing the stack', () => {
    expect(() => tngParseMarkdown('>'.repeat(5000) + ' deep')).not.toThrow();
    expect(() => tngParseMarkdown(Array.from({ length: 3000 }, (_, i) => ' '.repeat(Math.min(i, 200)) + '- x').join('\n'))).not.toThrow();
    expect(() => tngParseMarkdown('['.repeat(5000) + 'a' + ']'.repeat(5000))).not.toThrow();
    expect(() => tngParseMarkdown('*'.repeat(5000))).not.toThrow();
  });
});

describe('markdown parser: links and images', () => {
  it('keeps allowed links and drops the others to plain text', () => {
    expect(inl('[a](https://x.dev/p?q=1 "t")')[0]).toMatchObject({ type: 'link', href: 'https://x.dev/p?q=1', title: 't' });
    expect(inl('[a](mailto:me@x.dev)')[0]).toMatchObject({ type: 'link' });
    expect(inl('[a](tel:+15551234)')[0]).toMatchObject({ type: 'link' });
    expect(inl('[a](/docs/page#top)')[0]).toMatchObject({ type: 'link', href: '/docs/page#top' });
    expect(inl('[a](javascript:alert(1))')).toEqual([{ type: 'text', value: 'a' }]);
    expect(inl('[a](data:text/html;base64,AAAA)')).toEqual([{ type: 'text', value: 'a' }]);
    expect(inl('[a](//evil.example/x)')).toEqual([{ type: 'text', value: 'a' }]);
  });

  it('allows https and relative images only', () => {
    expect(inl('![cat](https://x.dev/c.png)')[0]).toMatchObject({ type: 'image', src: 'https://x.dev/c.png', alt: 'cat' });
    expect(inl('![cat](/img/c.png)')[0]).toMatchObject({ type: 'image' });
    expect(inl('![cat](http://x.dev/c.png)')).toEqual([{ type: 'text', value: 'cat' }]);
    expect(inl('![x](data:image/svg+xml;base64,AAAA)')).toEqual([{ type: 'text', value: 'x' }]);
  });

  it('turns autolinks and bare urls into links', () => {
    expect(inl('<https://x.dev>')[0]).toMatchObject({ type: 'link', href: 'https://x.dev' });
    expect(inl('<me@x.dev>')[0]).toMatchObject({ type: 'link', href: 'mailto:me@x.dev' });
    expect(inl('see https://x.dev/a.')[1]).toMatchObject({ type: 'link', href: 'https://x.dev/a' });
  });

  it('checks urls with the allowlist', () => {
    expect(tngSafeUrl('HTTPS://x.dev')).toBe('HTTPS://x.dev');
    expect(tngSafeUrl('  JaVaScRiPt:alert(1)')).toBeNull();
    expect(tngSafeUrl('java\tscript:alert(1)')).toBeNull();
    expect(tngSafeUrl('vbscript:x')).toBeNull();
    expect(tngSafeUrl('')).toBeNull();
    expect(tngSafeUrl('foo:bar')).toBeNull();
    expect(tngSafeUrl('http://x.dev', 'image')).toBeNull();
  });

  it('shows raw html as text', () => {
    expect(inl('<b>x</b>')).toEqual([{ type: 'text', value: '<b>x</b>' }]);
    const host = render('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>');
    expect(host.querySelector('script, img')).toBeNull();
    expect(host.textContent).toContain('<script>alert(1)</script>');
  });
});

describe('markdown rendering and XSS', () => {
  const payloads = [
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    '[x](javascript:alert(1))',
    '[x](  javascript:alert(1))',
    '[x](JaVaScRiPt:alert(1))',
    '[x](java&#x09;script:alert(1))',
    '[x](&#106;avascript:alert(1))',
    '[x](data:text/html,<script>alert(1)</script>)',
    '![x](javascript:alert(1))',
    '![x](https://x.dev/a.png"onerror="alert(1))',
    '<a href="javascript:alert(1)">x</a>',
    '<svg onload=alert(1)>',
    '[x](https://x.dev "\\" onmouseover=\\"alert(1)")',
    '`</code><script>alert(1)</script>`',
    '| a |\n|---|\n| <img src=x onerror=alert(1)> |',
    '<iframe src="https://evil.example"></iframe>',
    '[<img src=x onerror=alert(1)>](https://x.dev)',
    '<https://x.dev" onclick="alert(1)>',
    '[x](vbscript:msgbox(1))',
    '> <script>alert(1)</script>\n\n- <style>*{display:none}</style>',
  ];

  it.each(payloads)('keeps payload inert: %s', (payload) => {
    const host = render(payload);
    expect(host.querySelector('script, iframe, style, svg, object, embed, form')).toBeNull();
    for (const el of Array.from(host.querySelectorAll('*'))) {
      for (const attr of Array.from(el.attributes)) {
        expect(attr.name.startsWith('on')).toBe(false);
        expect(attr.name).not.toBe('style');
      }
    }
    for (const a of Array.from(host.querySelectorAll('a'))) {
      expect(a.getAttribute('href')).toMatch(/^(https?:|mailto:|tel:|[^:]*$)/i);
      expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    }
    for (const img of Array.from(host.querySelectorAll('img'))) {
      expect(img.getAttribute('src')).toMatch(/^(https:|[^:]*$)/i);
    }
  });

  it('renders the main constructs to the expected elements', () => {
    const host = render('# T\n\nHello **bold** _em_ ~~gone~~ `code` [l](https://x.dev) ![i](/a.png)\n\n- [x] a\n- b\n\n1. c\n\n> q\n\n```js\nlet a;\n```\n\n| h |\n|---|\n| c |\n\n---');
    const q = (s: string) => host.querySelectorAll(s).length;
    expect(q('h1')).toBe(1);
    expect(q('strong')).toBe(1);
    expect(q('em')).toBe(1);
    expect(q('del')).toBe(1);
    expect(q('p code')).toBe(1);
    expect(q('a[href="https://x.dev"][target="_blank"]')).toBe(1);
    expect(q('img[src="/a.png"]')).toBe(1);
    expect(q('ul li input[type=checkbox][disabled][checked]')).toBe(1);
    expect(q('ol li')).toBe(1);
    expect(q('blockquote')).toBe(1);
    expect(q('pre code.language-js')).toBe(1);
    expect(q('table th[scope=col]')).toBe(1);
    expect(q('hr')).toBe(1);
  });
});

describe('markdown editing transforms', () => {
  it('wraps, unwraps and uses a placeholder', () => {
    const v = 'a word b';
    const w = tngMdWrap(v, 2, 6, '**');
    expect(tngMdApply(v, w)).toBe('a **word** b');
    expect(w).toMatchObject({ selStart: 4, selEnd: 8 });
    const u = tngMdApply('a **word** b', tngMdWrap('a **word** b', 4, 8, '**'));
    expect(u).toBe('a word b');
    expect(tngMdApply('', tngMdWrap('', 0, 0, '_', '_', 'it'))).toBe('_it_');
  });

  it('toggles line prefixes over several lines', () => {
    const v = 'one\ntwo';
    const e = tngMdLines(v, 0, v.length, 'bullet');
    expect(tngMdApply(v, e)).toBe('- one\n- two');
    expect(tngMdApply('- one\n- two', tngMdLines('- one\n- two', 0, 11, 'bullet'))).toBe('one\ntwo');
    expect(tngMdApply(v, tngMdLines(v, 0, v.length, 'numbered'))).toBe('1. one\n2. two');
    expect(tngMdApply('- a', tngMdLines('- a', 0, 3, 'task'))).toBe('- [ ] a');
    expect(tngMdApply('x', tngMdLines('x', 0, 0, 'quote'))).toBe('> x');
    let h = 'x';
    h = tngMdApply(h, tngMdLines(h, 0, 0, 'heading'));
    expect(h).toBe('# x');
    h = tngMdApply(h, tngMdLines(h, 0, 0, 'heading'));
    expect(h).toBe('## x');
  });

  it('builds a link template and wraps a selected url', () => {
    expect(tngMdApply('', tngMdLink('', 0, 0))).toBe('[link text](https://)');
    expect(tngMdApply('go', tngMdLink('go', 0, 2))).toBe('[go](https://)');
    expect(tngMdApply('https://x.dev', tngMdLink('https://x.dev', 0, 13))).toBe('[link text](https://x.dev)');
  });

  it('continues and ends list items on Enter', () => {
    const v = '- a';
    expect(tngMdApply(v, tngMdEnter(v, 3, 3)!)).toBe('- a\n- ');
    const o = '1. a';
    expect(tngMdApply(o, tngMdEnter(o, 4, 4)!)).toBe('1. a\n2. ');
    const t = '- [x] a';
    expect(tngMdApply(t, tngMdEnter(t, 7, 7)!)).toBe('- [x] a\n- [ ] ');
    const empty = '- a\n- ';
    expect(tngMdApply(empty, tngMdEnter(empty, 6, 6)!)).toBe('- a\n');
    expect(tngMdEnter('plain', 5, 5)).toBeNull();
    expect(tngMdApply('> q', tngMdEnter('> q', 3, 3)!)).toBe('> q\n> ');
  });

  it('indents and outdents list items with Tab', () => {
    const v = '- a\n- b';
    expect(tngMdApply(v, tngMdIndent(v, 6, 6, false)!)).toBe('- a\n    - b');
    expect(tngMdApply('- a\n    - b', tngMdIndent('- a\n    - b', 10, 10, true)!)).toBe('- a\n- b');
    expect(tngMdIndent('plain', 0, 0, false)).toBeNull();
    expect(tngMdIndent('- a', 0, 0, true)).toBeNull();
  });
});

@Component({
  imports: [TngMarkdownEditor, ReactiveFormsModule],
  template: `<tng-markdown-editor label="Notes" [formControl]="ctl" [(view)]="view" [maxLength]="40" />`,
})
class Host {
  ctl = new FormControl('# Hi\n\n**there**', { nonNullable: true });
  view = signal<'split' | 'write' | 'preview'>('split');
}

describe('TngMarkdownEditor', () => {
  async function setup() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  const flush = async (f: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
  };

  it('writes the control value into the textarea and renders the preview', async () => {
    const f = await setup();
    const el = f.nativeElement as HTMLElement;
    expect((el.querySelector('textarea') as HTMLTextAreaElement).value).toBe('# Hi\n\n**there**');
    expect(el.querySelector('.tng-md__preview h1')!.textContent).toBe('Hi');
    expect(el.querySelector('.tng-md__preview strong')!.textContent).toBe('there');
    expect(el.querySelector('label')!.textContent).toBe('Notes');
    expect(el.querySelector('.tng-md__count')!.textContent).toContain('3 words');
  });

  it('writes typed text back to the form control and updates the preview', async () => {
    const f = await setup();
    const el = f.nativeElement as HTMLElement;
    const ta = el.querySelector('textarea') as HTMLTextAreaElement;
    ta.value = '## Next';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    await flush(f);
    expect(f.componentInstance.ctl.value).toBe('## Next');
    expect(el.querySelector('.tng-md__preview h2')!.textContent).toBe('Next');
  });

  it('applies the bold shortcut and the toolbar to the selection', async () => {
    const f = await setup();
    const el = f.nativeElement as HTMLElement;
    const ta = el.querySelector('textarea') as HTMLTextAreaElement;
    ta.value = 'word';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    ta.setSelectionRange(0, 4);
    ta.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', ctrlKey: true, bubbles: true, cancelable: true }));
    await flush(f);
    expect(f.componentInstance.ctl.value).toBe('**word**');
    (el.querySelector('[aria-label="Italic"]') as HTMLButtonElement).click();
    await flush(f);
    expect(f.componentInstance.ctl.value).toContain('_');
  });

  it('switches views and keeps the toolbar usable only while writing', async () => {
    const f = await setup();
    const el = f.nativeElement as HTMLElement;
    (el.querySelector('.tng-md__views button:last-child') as HTMLButtonElement).click();
    await flush(f);
    expect(f.componentInstance.view()).toBe('preview');
    expect(el.querySelector('textarea')!.classList.contains('tng-md__off')).toBe(true);
    expect((el.querySelector('[aria-label="Bold"]') as HTMLButtonElement).disabled).toBe(true);
    expect(el.querySelector('.tng-md__views [aria-pressed="true"]')!.textContent).toBe('Preview');
  });

  it('follows disabled state from the form control', async () => {
    const f = await setup();
    f.componentInstance.ctl.disable();
    await flush(f);
    const el = f.nativeElement as HTMLElement;
    expect((el.querySelector('textarea') as HTMLTextAreaElement).disabled).toBe(true);
    expect(el.querySelector('tng-markdown-editor')!.classList.contains('tng-disabled')).toBe(true);
  });

  it('limits the text to maxLength', async () => {
    const f = await setup();
    const ta = (f.nativeElement as HTMLElement).querySelector('textarea') as HTMLTextAreaElement;
    ta.value = 'x'.repeat(60);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
    await flush(f);
    expect(f.componentInstance.ctl.value.length).toBe(40);
    expect((f.nativeElement as HTMLElement).querySelector('.tng-md__count')!.textContent).toContain('40 / 40');
  });
});
