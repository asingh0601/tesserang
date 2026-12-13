import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngHighlight, TngHighlightText, tngHighlightParts } from './highlight';

const joined = (parts: { text: string }[]) => parts.map((p) => p.text).join('');

describe('tngHighlightParts', () => {
  it('returns the whole text unmatched without a query', () => {
    expect(tngHighlightParts('Hello', '')).toEqual([{ text: 'Hello', match: false }]);
    expect(tngHighlightParts('Hello', null)).toEqual([{ text: 'Hello', match: false }]);
    expect(tngHighlightParts('', 'a')).toEqual([]);
    expect(tngHighlightParts(null, 'a')).toEqual([]);
  });

  it('splits into matched and unmatched parts, ignoring case', () => {
    expect(tngHighlightParts('Angular signals', 'SIG')).toEqual([
      { text: 'Angular ', match: false },
      { text: 'sig', match: true },
      { text: 'nals', match: false },
    ]);
  });

  it('respects caseSensitive', () => {
    expect(tngHighlightParts('Abc abc', 'abc', { caseSensitive: true })).toEqual([
      { text: 'Abc ', match: false },
      { text: 'abc', match: true },
    ]);
  });

  it('treats regex characters literally', () => {
    expect(tngHighlightParts('price (USD) 3.50*', '(usd)')).toEqual([
      { text: 'price ', match: false },
      { text: '(USD)', match: true },
      { text: ' 3.50*', match: false },
    ]);
    expect(tngHighlightParts('a.b axb', 'a.b').filter((p) => p.match).length).toBe(1);
    expect(() => tngHighlightParts('x', '[')).not.toThrow();
    expect(() => tngHighlightParts('x', '\\')).not.toThrow();
  });

  it('highlights several terms and merges overlaps', () => {
    const parts = tngHighlightParts('red green blue', 'red blue');
    expect(parts.filter((p) => p.match).map((p) => p.text)).toEqual(['red', 'blue']);
    const merged = tngHighlightParts('foobar', ['foo', 'oba', 'bar']);
    expect(merged).toEqual([{ text: 'foobar', match: true }]);
  });

  it('accepts an array of terms and skips empty ones', () => {
    expect(tngHighlightParts('one two', ['', 'two']).filter((p) => p.match).map((p) => p.text)).toEqual(['two']);
  });

  it('ignores diacritics by default and keeps the original text', () => {
    const parts = tngHighlightParts('Café crème', 'cafe creme');
    expect(parts.filter((p) => p.match).map((p) => p.text)).toEqual(['Café', 'crème']);
    expect(joined(parts)).toBe('Café crème');
    expect(tngHighlightParts('Café', 'é').some((p) => p.match)).toBe(true);
  });

  it('can be diacritic sensitive', () => {
    expect(tngHighlightParts('Café', 'cafe', { diacriticSensitive: true }).some((p) => p.match)).toBe(false);
    expect(tngHighlightParts('Café', 'café', { diacriticSensitive: true }).some((p) => p.match)).toBe(true);
  });

  it('handles decomposed accents and astral characters without breaking the text', () => {
    const decomposed = 'café 😀 ok';
    const parts = tngHighlightParts(decomposed, 'cafe');
    expect(joined(parts)).toBe(decomposed);
    expect(parts[0]).toEqual({ text: 'café', match: true });
    expect(joined(tngHighlightParts(decomposed, 'ok'))).toBe(decomposed);
  });

  it('never loses or reorders text', () => {
    const text = 'The Quick brown fox, jumps over the lazy dog.';
    expect(joined(tngHighlightParts(text, 'the o'))).toBe(text);
  });
});

@Component({
  imports: [TngHighlight, TngHighlightText],
  template: `
    <p id="pipe">
      @for (p of text | tngHighlight: q; track $index) {
        @if (p.match) {<mark>{{ p.text }}</mark>} @else {<ng-container>{{ p.text }}</ng-container>}
      }
    </p>
    <p id="cmp"><tng-highlight-text [text]="text" [query]="q" /></p>
  `,
})
class Host {
  text = '<b>bold</b> & Angular';
  q = 'ang';
}

describe('highlight pipe and component', () => {
  it('renders marks and escapes markup', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    await f.whenStable();
    const el: HTMLElement = f.nativeElement;
    expect(el.querySelector('#cmp mark')?.textContent).toBe('Ang');
    expect(el.querySelector('#cmp b')).toBeNull();
    expect(el.querySelector('#cmp')?.textContent).toBe('<b>bold</b> & Angular');
    expect(el.querySelector('#pipe mark')?.textContent).toBe('Ang');
    expect(el.querySelector('#pipe b')).toBeNull();
  });
});
