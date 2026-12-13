import { Component, signal } from '@angular/core';
import { TngButton, TngSkipLink, TngSkipLinks, TngSkipResult } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './skip-links-page.en.json';

registerEn('skip-links', en);

@Component({
  imports: [TngSkipLinks, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'skip-links.title' | t }}</h1>
    <p class="lead" [tHtml]="'skip-links.lead'"></p>

    <web-demo [title]="'skip-links.try.title' | t" [code]="basicCode" [ts]="basicTs">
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
        <button tng-button variant="outline" (click)="focusFirst($event)">{{ 'skip-links.try.focusFirst' | t }}</button>
        <span class="muted">{{ last() ? ((last()!.found ? 'skip-links.try.usedFound' : 'skip-links.try.usedMissing') | t: { label: last()!.link.label }) : ('skip-links.try.nothingUsed' | t) }}</span>
      </div>
    </web-demo>

    <web-demo [title]="'skip-links.presets.title' | t" [code]="presetCode" [ts]="presetTs">
      <p class="muted" [tHtml]="'skip-links.presets.note'"></p>
    </web-demo>

    <h2>{{ 'skip-links.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'skip-links.a11y.first'"></li>
      <li [tHtml]="'skip-links.a11y.enter'"></li>
      <li [tHtml]="'skip-links.a11y.click'"></li>
      <li [tHtml]="'skip-links.a11y.target'"></li>
      <li [tHtml]="'skip-links.a11y.skipped'"></li>
      <li [tHtml]="'skip-links.a11y.hidden'"></li>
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
