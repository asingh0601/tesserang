import { Component, signal } from '@angular/core';
import { TngButton, TngSkipLink, TngSkipLinks, TngSkipResult } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngSkipLinks, TngButton, DemoBlock],
  template: `
    <h1>Skip links</h1>
    <p class="lead">
      Links that stay out of sight until a keyboard user tabs to them, then jump straight to the main content, the navigation or the search box.
      This site uses them: reload the page, press <kbd>Tab</kbd> once and they slide in at the top left.
    </p>

    <web-demo title="Try it on a small page" [code]="basicCode" [ts]="basicTs">
      <div class="mock">
        <tng-skip-links [links]="links" ariaLabel="Skip links for the sample page" (skipped)="last.set($event)" />
        <header class="mock__head" id="demo-head">Acme Store</header>
        <div class="mock__body">
          <nav class="mock__nav" id="demo-nav" aria-label="Sample sections">
            <a href="#" (click)="$event.preventDefault()">Shoes</a>
            <a href="#" (click)="$event.preventDefault()">Bags</a>
            <a href="#" (click)="$event.preventDefault()">Sale</a>
          </nav>
          <main class="mock__main" id="demo-main"><h2>Spring collection</h2><p>Lightweight shoes for long days.</p></main>
        </div>
      </div>
      <div class="row">
        <button tng-button variant="outline" (click)="focusFirst($event)">Focus the first skip link</button>
        <span class="muted">{{ message() }}</span>
      </div>
    </web-demo>

    <web-demo title="Ready-made sets for the app shell and the docs layout" [code]="presetCode" [ts]="presetTs">
      <p class="muted">
        <code>TNG_SKIP_LINKS_SHELL</code> points at <code>tng-app-shell</code>'s main area, the sidebar navigation and the search box.
        <code>TNG_SKIP_LINKS_DOCS</code> points at the article and the navigation tree of <code>tng-docs-layout</code>. A link whose target is not on
        the page (a landing page without a sidebar) is left out when the links get focus.
      </p>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Put the component first in the page, before the header, so it is the first stop of <kbd>Tab</kbd>. It is a <code>nav</code> with a name and a list of real links.</li>
      <li><kbd>Enter</kbd> on a link moves focus to its target and scrolls it into view. A target that cannot take focus (a heading, a region) gets <code>tabindex="-1"</code> until it loses focus again, so the tab order is not changed.</li>
      <li>The click is handled instead of following the <code>#hash</code>, which is what makes it work with a <code>&lt;base href&gt;</code> and with the router.</li>
      <li>A target is an element id (<code>main-content</code>) or a CSS selector (<code>.tng-docs__content</code>, <code>tng-search input</code>); the id is tried first.</li>
      <li><code>skipped</code> tells you which link was used and whether its target was found, for analytics or a fallback.</li>
      <li>The links are hidden by moving them off screen, never with <code>display:none</code>, so they stay reachable. Dark mode and reduced motion follow the theme.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; }
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin-top: 0.75rem; }
    /* a transform makes the fixed skip links position against this box instead of the window */
    .mock { position: relative; transform: translateZ(0); border: 1px solid var(--tng-border); border-radius: var(--tng-radius); overflow: hidden; background: var(--tng-surface); }
    .mock__head { padding: 0.75rem 1rem; font-weight: 700; border-bottom: 1px solid var(--tng-border); background: var(--tng-surface-raised); }
    .mock__body { display: flex; min-height: 9rem; }
    .mock__nav { display: flex; flex-direction: column; gap: 0.4rem; padding: 0.75rem 1rem; border-right: 1px solid var(--tng-border); min-width: 6rem; }
    .mock__main { flex: 1; padding: 0.5rem 1rem; min-width: 0; }
    .mock__main:focus, .mock__nav:focus { outline: 3px solid var(--tng-focus-ring); outline-offset: -3px; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
    kbd { padding: 0 0.35rem; border: 1px solid var(--tng-border-strong); border-radius: 4px; font-family: ui-monospace, Consolas, monospace; font-size: 0.85em; }
  `,
})
export class SkipLinksPage {
  protected readonly links: TngSkipLink[] = [
    { label: 'Skip to main content', target: 'demo-main' },
    { label: 'Skip to navigation', target: 'demo-nav' },
    { label: 'Skip to header', target: '#demo-head' },
  ];
  protected readonly last = signal<TngSkipResult | null>(null);

  protected message(): string {
    const r = this.last();
    return r ? `Last used: "${r.link.label}", ${r.found ? 'target focused' : 'target not found'}.` : 'Nothing used yet.';
  }

  protected focusFirst(e: Event): void {
    const host = (e.target as HTMLElement).closest('web-demo')?.querySelector<HTMLElement>('.tng-skip__link');
    host?.focus();
  }

  protected readonly basicCode = `<tng-skip-links [links]="links" (skipped)="log($event)" />

<header id="head">Acme Store</header>
<nav id="nav" aria-label="Sections">...</nav>
<main id="main">...</main>`;
  protected readonly basicTs = `import { TngSkipLink, TngSkipLinks } from 'tesserang';

links: TngSkipLink[] = [
  { label: 'Skip to main content', target: 'main' },   // an element id
  { label: 'Skip to navigation', target: '#nav' },     // or a CSS selector
  { label: 'Skip to search', target: 'tng-search input' },
];`;

  protected readonly presetCode = `<!-- app shell -->
<tng-skip-links [links]="shellLinks" />
<tng-app-shell>...</tng-app-shell>

<!-- docs layout -->
<tng-skip-links [links]="docsLinks" />
<tng-docs-layout [nav]="nav">...</tng-docs-layout>`;
  protected readonly presetTs = `import { TNG_SKIP_LINKS_DOCS, TNG_SKIP_LINKS_SHELL } from 'tesserang';

shellLinks = TNG_SKIP_LINKS_SHELL; // .tng-shell__main, .tng-nav, .tng-search input
docsLinks = TNG_SKIP_LINKS_DOCS;   // .tng-docs__content, .tng-docs__nav`;
}
