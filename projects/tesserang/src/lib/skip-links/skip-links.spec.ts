import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngSkipLink, TngSkipLinks, TngSkipResult, tngFindSkipTarget, tngFocusElement, TNG_SKIP_LINKS_DOCS, TNG_SKIP_LINKS_SHELL } from './skip-links';

describe('tngFindSkipTarget', () => {
  beforeEach(() => {
    document.body.insertAdjacentHTML('beforeend', '<div id="sk-root"><main id="sk-main"><h1 class="sk-h">T</h1></main><nav class="sk-nav"></nav></div>');
  });
  afterEach(() => document.getElementById('sk-root')?.remove());

  it('finds by id, by #id and by selector', () => {
    expect(tngFindSkipTarget(document, 'sk-main')?.tagName).toBe('MAIN');
    expect(tngFindSkipTarget(document, '#sk-main')?.tagName).toBe('MAIN');
    expect(tngFindSkipTarget(document, '.sk-nav')?.tagName).toBe('NAV');
    expect(tngFindSkipTarget(document, '#sk-root main h1')?.className).toBe('sk-h');
  });

  it('returns null for nothing, empty text and an invalid selector', () => {
    expect(tngFindSkipTarget(document, 'does-not-exist')).toBeNull();
    expect(tngFindSkipTarget(document, '')).toBeNull();
    expect(tngFindSkipTarget(document, '   ')).toBeNull();
    expect(tngFindSkipTarget(document, '###')).toBeNull();
    expect(tngFindSkipTarget(document, '[')).toBeNull();
  });
});

describe('tngFocusElement', () => {
  afterEach(() => document.getElementById('sk-box')?.remove());

  it('gives a plain element tabindex -1 only until it loses focus', () => {
    document.body.insertAdjacentHTML('beforeend', '<div id="sk-box"><section id="sk-s">S</section><button id="sk-b">B</button></div>');
    const s = document.getElementById('sk-s')!;
    expect(tngFocusElement(s)).toBe(true);
    expect(document.activeElement).toBe(s);
    expect(s.getAttribute('tabindex')).toBe('-1');
    document.getElementById('sk-b')!.focus();
    expect(s.hasAttribute('tabindex')).toBe(false);
  });

  it('keeps an existing tabindex and leaves natively focusable elements alone', () => {
    document.body.insertAdjacentHTML('beforeend', '<div id="sk-box"><article id="sk-a" tabindex="-1">A</article><button id="sk-b">B</button></div>');
    const a = document.getElementById('sk-a')!;
    const b = document.getElementById('sk-b')!;
    expect(tngFocusElement(a)).toBe(true);
    b.focus();
    expect(a.getAttribute('tabindex')).toBe('-1');
    expect(tngFocusElement(b)).toBe(true);
    expect(b.hasAttribute('tabindex')).toBe(false);
  });

  it('returns false and cleans up when the element cannot be focused', () => {
    document.body.insertAdjacentHTML('beforeend', '<div id="sk-box"><section id="sk-h" style="display:none">H</section></div>');
    const h = document.getElementById('sk-h')!;
    expect(tngFocusElement(h)).toBe(false);
    expect(h.hasAttribute('tabindex')).toBe(false);
  });
});

@Component({
  imports: [TngSkipLinks],
  template: `
    <tng-skip-links [links]="links()" [hideMissing]="hide" (skipped)="results.push($event)" />
    <nav id="sk-nav" aria-label="Site"><a href="/x">One</a></nav>
    <div id="sk-content">Content</div>
  `,
})
class Host {
  links = signal<TngSkipLink[]>([
    { label: 'Skip to content', target: 'sk-content' },
    { label: 'Skip to navigation', target: '#sk-nav' },
    { label: 'Skip to ghost', target: '#sk-ghost' },
  ]);
  hide = true;
  results: TngSkipResult[] = [];
}

describe('TngSkipLinks', () => {
  async function render(hide = true) {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.componentInstance.hide = hide;
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }
  const links = (f: any) => Array.from(f.nativeElement.querySelectorAll('.tng-skip__link') as NodeListOf<HTMLAnchorElement>);

  it('lists the links, in order, inside a named navigation', async () => {
    const f = await render(false);
    expect(links(f).map((a) => a.textContent)).toEqual(['Skip to content', 'Skip to navigation', 'Skip to ghost']);
    expect(f.nativeElement.querySelector('nav.tng-skip__nav')?.getAttribute('aria-label')).toBe('Skip links');
    expect(links(f)[0].getAttribute('href')).toBe('#sk-content');
    expect(links(f)[2].getAttribute('href')).toBe('#sk-ghost');
    f.nativeElement.remove();
  });

  it('leaves out links whose target is not on the page', async () => {
    const f = await render();
    expect(links(f).map((a) => a.textContent)).toEqual(['Skip to content', 'Skip to navigation']);
    f.nativeElement.remove();
  });

  it('moves focus to the target and emits, without following the hash', async () => {
    const f = await render();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    links(f)[0].dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(document.activeElement?.id).toBe('sk-content');
    expect(f.componentInstance.results[0]).toMatchObject({ found: true, link: { target: 'sk-content' } });
    links(f)[1].click();
    expect(document.activeElement?.id).toBe('sk-nav');
    f.nativeElement.remove();
  });

  it('reports a link whose target vanished, and does not move focus', async () => {
    const f = await render(false);
    links(f)[2].focus();
    links(f)[2].click();
    expect(f.componentInstance.results.at(-1)).toMatchObject({ found: false });
    expect(document.activeElement).toBe(links(f)[2]);
    f.nativeElement.remove();
  });

  it('shows a link again once its target appears (re-checked on focus)', async () => {
    const f = await render();
    const ghost = document.createElement('div');
    ghost.id = 'sk-ghost';
    document.body.appendChild(ghost);
    links(f)[0].dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    f.detectChanges();
    expect(links(f).length).toBe(3);
    ghost.remove();
    f.nativeElement.remove();
  });

  it('ships ready-made link sets for the app shell and the docs layout', () => {
    expect(TNG_SKIP_LINKS_SHELL.map((l) => l.target)).toEqual(['.tng-shell__main', '.tng-nav', '.tng-search input']);
    expect(TNG_SKIP_LINKS_DOCS.map((l) => l.target)).toEqual(['.tng-docs__content', '.tng-docs__nav']);
  });
});
