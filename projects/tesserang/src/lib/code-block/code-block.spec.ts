import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCodeBlock } from './code-block';
import { tngGuessLanguage, tngHighlight } from './highlight';

describe('tngHighlight', () => {
  it('escapes HTML so markup can never be injected', () => {
    const out = tngHighlight('<script>alert("x")</script> & more');
    expect(out).not.toContain('<script>');
    expect(out).toContain('&lt;');
    expect(out).toContain('&amp;');
  });

  it('wraps comments, strings, keywords, numbers, types and calls in their classes', () => {
    const out = tngHighlight('const total: Foo = compute("a", 42); // note');
    expect(out).toContain('<span class="tk-k">const</span>');
    expect(out).toContain('<span class="tk-y">Foo</span>');
    expect(out).toContain('<span class="tk-f">compute</span>');
    expect(out).toContain('<span class="tk-s">"a"</span>');
    expect(out).toContain('<span class="tk-n">42</span>');
    expect(out).toContain('<span class="tk-c">// note</span>');
  });

  it('highlights tags with attributes, values and interpolation', () => {
    const out = tngHighlight('<div class="a" disabled>{{ x }}</div>');
    expect(out).toContain('<span class="tk-t">div</span>');
    expect(out).toContain('<span class="tk-a">class</span>');
    expect(out).toContain('<span class="tk-s">"a"</span>');
    expect(out).toContain('<span class="tk-a">disabled</span>');
    expect(out).toContain('<span class="tk-i">{{ x }}</span>');
  });

  it('highlights HTML comments and block comments', () => {
    expect(tngHighlight('<!-- hi -->')).toContain('<span class="tk-c">&lt;!-- hi --&gt;</span>');
    expect(tngHighlight('/* a\nb */')).toContain('<span class="tk-c">/* a\nb */</span>');
  });

  it('is safe on an empty string, whitespace and a single character', () => {
    expect(tngHighlight('')).toBe('');
    expect(tngHighlight('   \n ')).toBe('   \n ');
    expect(() => tngHighlight('<')).not.toThrow();
  });

  it('does not hang on an unterminated tag, string or comment, or on a huge input', () => {
    const start = Date.now();
    tngHighlight('<div class="x ' + 'a '.repeat(2000));
    tngHighlight('"' + 'x'.repeat(20000));
    tngHighlight('/*' + 'x'.repeat(20000));
    tngHighlight('<a b c d e f g h i j k l m n o p q r s t u v w x y z '.repeat(200));
    expect(Date.now() - start).toBeLessThan(2000);
  });

  it('keeps the plain text unchanged when the markup is stripped (no characters lost)', () => {
    const src = 'import { A } from "x";\nlet n = 3.14; // c\n<p [a]="b" (c)="d()">t</p>';
    const text = tngHighlight(src).replace(/<span class="tk-.">|<\/span>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    expect(text).toBe(src);
  });
});

describe('tngGuessLanguage', () => {
  it('guesses HTML for markup and TypeScript otherwise', () => {
    expect(tngGuessLanguage('<div></div>')).toBe('HTML');
    expect(tngGuessLanguage('  \n<tng-card />')).toBe('HTML');
    expect(tngGuessLanguage('const a = 1;')).toBe('TypeScript');
    expect(tngGuessLanguage('')).toBe('TypeScript');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngCodeBlock],
  template: `<tng-code-block [code]="code()" [language]="language()" />`,
})
class Host {
  code = signal('<button>Hi</button>');
  language = signal('');
}

describe('TngCodeBlock', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const q = (fx: { nativeElement: HTMLElement }, sel: string) => fx.nativeElement.querySelector(sel) as HTMLElement | null;
  async function update(fx: Awaited<ReturnType<typeof render>>, fn: (h: Host) => void) {
    fn(fx.componentInstance);
    fx.detectChanges();
    await fx.whenStable();
  }

  it('renders the highlighted code in pre > code and a guessed language label', async () => {
    const fx = await render();
    expect(q(fx, 'pre.tng-code__pre > code.tng-code__src')!.textContent).toBe('<button>Hi</button>');
    expect(q(fx, '.tng-code__src .tk-t')!.textContent).toBe('button');
    expect(q(fx, '.tng-code__lang')!.textContent).toBe('HTML');
    expect(q(fx, 'tng-code-block')!.classList.contains('tng-code')).toBe(true);
  });

  it('language overrides the guess', async () => {
    const fx = await render();
    await update(fx, (h) => h.language.set('Razor'));
    expect(q(fx, '.tng-code__lang')!.textContent).toBe('Razor');
  });

  it('contains a copy button bound to the code with an accessible name', async () => {
    const fx = await render();
    const copy = q(fx, 'tng-copy-button')!;
    expect(copy).not.toBeNull();
    expect(copy.querySelector('button')!.getAttribute('aria-label')).toBe('Copy code');
  });

  it('updates when the code changes, and the label guess follows', async () => {
    const fx = await render();
    await update(fx, (h) => h.code.set('const x = 1;'));
    expect(q(fx, '.tng-code__src')!.textContent).toBe('const x = 1;');
    expect(q(fx, '.tng-code__lang')!.textContent).toBe('TypeScript');
    expect(q(fx, '.tng-code__src .tk-k')!.textContent).toBe('const');
  });

  it('untrusted code never becomes live elements', async () => {
    const fx = await render();
    await update(fx, (h) => h.code.set('<img src=x onerror="alert(1)"><script>boom()</script>'));
    expect(q(fx, '.tng-code__src img')).toBeNull();
    expect(q(fx, '.tng-code__src script')).toBeNull();
    expect(q(fx, '.tng-code__src')!.textContent).toContain('<script>boom()</script>');
  });

  it('an empty code string renders an empty block without throwing', async () => {
    const fx = await render();
    await update(fx, (h) => h.code.set(''));
    expect(q(fx, '.tng-code__src')!.textContent).toBe('');
  });

  it('very long code renders in full', async () => {
    const fx = await render();
    const big = Array.from({ length: 2000 }, (_, i) => `const v${i} = ${i};`).join('\n');
    await update(fx, (h) => h.code.set(big));
    expect(q(fx, '.tng-code__src')!.textContent).toBe(big);
  });
});
