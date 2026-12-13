import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { TngButton, TngCodeBlock, TngIcon, TngIconRegistry, TngIconSet } from 'tesserang';
import { TESSERA_ICON_SET } from 'tesserang-icons';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './icons-page.en.json';

registerEn('icons', en);

interface PackInfo {
  prefix: string;
  name: string;
  count: number;
  license: { title?: string; spdx?: string; url?: string };
  author: { name?: string; url?: string };
  kb: number;
}

const OWN: PackInfo = {
  prefix: 'tng',
  name: 'TesseraNG',
  count: Object.keys(TESSERA_ICON_SET.icons).length,
  license: { title: 'MIT', spdx: 'MIT' },
  author: { name: 'TesseraNG' },
  kb: 0,
};
const PAGE = 240;

@Component({
  imports: [TngIcon, TngButton, TngCodeBlock, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'icons.title' | t }}</h1>
    <p class="lead">{{ 'icons.lead' | t }}</p>

    <section class="browser" [attr.aria-label]="'icons.browser.ariaLabel' | t" data-ai-skip>
      <div class="bar">
        <label class="field grow">
          <span>{{ 'icons.browser.search' | t }}</span>
          <input type="search" [placeholder]="'icons.browser.searchPlaceholder' | t" [value]="query()" (input)="query.set($any($event.target).value); shown.set(PAGE)" />
        </label>
      </div>

      <p class="meta">
        <span [tHtml]="'icons.browser.summary'" [tHtmlParams]="{ total: total(), ready: ready(), sets: packs().length }"></span>
        @if (loading()) { <span class="attr">{{ 'icons.browser.loading' | t }}</span> }
      </p>

      @if (failedSets().length) {
        <p class="note bad" role="alert" [tHtml]="'icons.browser.failed'" [tHtmlParams]="{ sets: failedSets().join(', ') }"></p>
      }
      @if (true) {
        <p class="note" role="status">{{ (matches().length === 1 ? 'icons.browser.countOne' : 'icons.browser.countOther') | t: { count: matches().length } }}@if (query()) { {{ 'icons.browser.matching' | t: { query: query() } }} }</p>
        <div class="grid" role="list">
          @for (n of visible(); track n) {
            <button type="button" class="cell" role="listitem" [class.on]="n === selected()" [attr.title]="n" [attr.aria-label]="n" (click)="selected.set(n)">
              <tng-icon [name]="n" size="1.6rem" />
              <span>{{ short(n) }}</span>
            </button>
          } @empty {
            <p class="note">{{ 'icons.browser.empty' | t }}</p>
          }
        </div>
        @if (matches().length > visible().length) {
          <div class="more">
            <button tng-button variant="outline" size="sm" (click)="shown.set(shown() + PAGE)">{{ 'icons.browser.showMore' | t: { count: Math.min(PAGE, matches().length - visible().length) } }}</button>
          </div>
        }
      }

      @if (selected(); as n) {
        <div class="detail" aria-live="polite">
          <div class="big"><tng-icon [name]="n" [size]="size()" [label]="n" /></div>
          <div class="info">
            <h2>{{ n }}</h2>
            @if (selInfo(); as i) {
              <p class="meta">
                {{ 'icons.detail.by' | t: { name: i.name, author: i.author.name ?? '', license: i.license.title ?? '' } }}
                @if (i.license.spdx === 'CC-BY-4.0') {
                  <span class="attr">{{ 'icons.detail.attribution' | t: { name: i.name, author: i.author.name ?? '' } }}</span>
                }
              </p>
            }
            <label class="field">
              <span>{{ 'icons.detail.size' | t: { size: size() } }}</span>
              <input type="range" min="16" max="96" step="4" [value]="size()" (input)="size.set(+$any($event.target).value)" />
            </label>
            <tng-code-block [code]="usage()" language="html" />
            <div class="row">
              <button tng-button size="sm" (click)="copy(n)">{{ (copied() === n ? 'icons.detail.copied' : 'icons.detail.copyName') | t }}</button>
              @if (n.startsWith('tng:')) {
                <button tng-button size="sm" variant="outline" (click)="copy('tng-i tng-i-' + short(n))">{{ (copied() === 'tng-i tng-i-' + short(n) ? 'icons.detail.copied' : 'icons.detail.copyClass') | t }}</button>
              }
            </div>
          </div>
        </div>
      }
    </section>

    <h2>{{ 'icons.install.heading' | t }}</h2>
    <p [tHtml]="'icons.install.steps'"></p>
    <tng-code-block [code]="packTs" language="ts" />
    <p [tHtml]="'icons.install.loading'"></p>
    <tng-code-block [code]="usageHtml" language="html" />
    <h2>{{ 'icons.names.heading' | t }}</h2>
    <p>{{ 'icons.names.intro' | t }}</p>
    <web-demo [title]="'icons.names.demo' | t" [code]="namesCode" [ts]="providerTs">
      <div class="try">
        <tng-icon name="search" size="1.6rem" label="search" />
        <tng-icon name="rocket" size="1.6rem" label="rocket" />
        <tng-icon name="beer" size="1.6rem" label="beer" />
        <tng-icon name="github" size="1.6rem" label="github" />
        <tng-icon name="lucide:home" size="1.6rem" label="home from Lucide" />
      </div>
    </web-demo>

    <h2>{{ 'icons.size.heading' | t }}</h2>
    <p [tHtml]="'icons.size.intro'"></p>
    <web-demo [title]="'icons.size.demo' | t" [code]="sizeCode">
      <div class="try">
        <tng-icon name="bell" size="1rem" />
        <tng-icon name="bell" size="2rem" />
        <tng-icon name="bell" size="3rem" style="color: var(--tng-primary)" />
        <tng-icon name="bell" size="2rem" label="Notifications" />
      </div>
    </web-demo>

    <h2>{{ 'icons.classes.heading' | t }}</h2>
    <p>{{ 'icons.classes.intro' | t }}</p>
    <web-demo [title]="'icons.classes.demo' | t" [code]="classCode">
      <div class="try"><i class="tng-i tng-i-user" style="font-size: 1.6rem"></i> <i class="tng-i tng-i-settings" style="font-size: 1.6rem"></i></div>
    </web-demo>

    <p [tHtml]="'icons.classes.outro'"></p>
    <p class="note" [tHtml]="'icons.licences'"></p>

    <h2>{{ 'icons.own.heading' | t }}</h2>
    <p>{{ 'icons.own.intro' | t }}</p>
    <tng-code-block [code]="ownTs" language="ts" />

    <h2>{{ 'icons.pack.heading' | t }}</h2>
    <p [tHtml]="'icons.pack.body'" [tHtmlParams]="{ count: ownCount }"></p>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1.25rem; max-width: 62ch; }
    .browser { border: 1px solid var(--tng-border); border-radius: 16px; background: var(--tng-surface); padding: 1rem; margin: 0 0 2rem; }
    .bar { display: flex; flex-wrap: wrap; gap: 0.75rem 1rem; align-items: flex-end; }
    .field { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.04em; text-transform: uppercase; color: var(--tng-text-muted); }
    .field.grow { flex: 1 1 14rem; }
    select, input[type='search'] {
      box-sizing: border-box; height: 2.35rem; padding: 0 0.7rem; border: 1px solid var(--tng-border-strong, var(--tng-border));
      border-radius: var(--tng-radius-sm, 8px); background: var(--tng-surface); color: var(--tng-text); font: inherit; font-size: 0.9rem; text-transform: none; letter-spacing: 0; font-weight: 500;
    }
    input[type='search'] { width: 100%; }
    select:focus-visible, input:focus-visible, .cell:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    .meta { margin: 0.9rem 0 0; font-size: 0.85rem; color: var(--tng-text-muted); }
    .attr { display: block; margin-top: 0.25rem; color: var(--tng-text); }
    .note { margin: 0.9rem 0 0.6rem; font-size: 0.85rem; color: var(--tng-text-muted); }
    .bad { color: var(--tng-danger); }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(5.6rem, 1fr)); gap: 0.4rem; max-height: 26rem; overflow: auto; padding: 0.15rem; }
    .cell {
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.45rem; min-width: 0; padding: 0.75rem 0.3rem 0.55rem;
      border: 1px solid var(--tng-border); border-radius: 10px; background: var(--tng-surface); color: var(--tng-text); cursor: pointer; font: inherit;
      transition: border-color 0.12s ease, background-color 0.12s ease;
    }
    .cell span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.6875rem; color: var(--tng-text-muted); }
    .cell:hover { border-color: var(--tng-primary); background: color-mix(in srgb, var(--tng-primary) 6%, var(--tng-surface)); }
    .cell.on { border-color: var(--tng-primary); background: color-mix(in srgb, var(--tng-primary) 12%, var(--tng-surface)); }
    .cell.on span { color: var(--tng-text); }
    .more { display: flex; justify-content: center; margin-top: 0.75rem; }
    .detail { display: grid; grid-template-columns: minmax(7rem, 11rem) minmax(0, 1fr); gap: 1.25rem; margin-top: 1.1rem; padding-top: 1.1rem; border-top: 1px solid var(--tng-border); }
    .big { display: grid; place-items: center; min-height: 9rem; border: 1px dashed var(--tng-border-strong, var(--tng-border)); border-radius: 12px; color: var(--tng-primary); }
    .info { min-width: 0; display: flex; flex-direction: column; gap: 0.7rem; }
    .info h2 { margin: 0; font-size: 1rem; overflow-wrap: anywhere; }
    .row { display: flex; gap: 0.5rem; }
    @media (max-width: 36rem) { .detail { grid-template-columns: minmax(0, 1fr); } }
    h2 { margin: 2rem 0 0.5rem; }
    .try { display: flex; gap: 1.25rem; align-items: center; }
  `,
})
export class IconsPage implements OnInit {
  private readonly registry = inject(TngIconRegistry);
  protected readonly PAGE = PAGE;
  protected readonly Math = Math;
  protected readonly ownCount = OWN.count;

  protected readonly packs = signal<PackInfo[]>([OWN]);
  protected readonly query = signal('');
  protected readonly shown = signal(PAGE);
  protected readonly selected = signal<string | null>('tng:search');
  protected readonly size = signal(48);
  protected readonly copied = signal('');
  /** Bumped when another set finishes loading, so the combined list recomputes. */
  private readonly loaded = signal(0);
  protected readonly failedSets = signal<string[]>([]);
  protected readonly loading = signal(false);

  /** Every icon of every loaded set as `prefix:name`, the TesseraNG pack first. */
  private readonly all = computed(() => {
    this.loaded();
    const out: string[] = [];
    for (const p of this.packs()) for (const n of this.registry.names(p.prefix)) out.push(`${p.prefix}:${n}`);
    return out;
  });
  protected readonly total = computed(() => this.all().length);
  protected readonly ready = computed(() => this.packs().filter((p) => this.registry.status(p.prefix) === 'ready').length);
  protected readonly matches = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.all().filter((id) => id.startsWith('tng:'));
    const hit = this.all().filter((id) => id.includes(q));
    // our own first, then names that start with the word, then the rest
    const rank = (id: string) => (id.startsWith('tng:') ? 0 : 2) + (this.short(id).startsWith(q) ? 0 : 1);
    return hit.sort((x, y) => rank(x) - rank(y));
  });
  protected readonly visible = computed(() => this.matches().slice(0, this.shown()));
  protected readonly selInfo = computed(() => {
    const id = this.selected();
    return id ? (this.packs().find((p) => p.prefix === id.split(':')[0]) ?? null) : null;
  });
  protected readonly usage = computed(() => {
    const id = this.selected() ?? '';
    const own = id.startsWith('tng:');
    return `<tng-icon name="${own ? this.short(id) : id}" size="${this.size()}" />` + (own ? `\n<i class="tng-i tng-i-${this.short(id)}"></i>` : '');
  });

  protected short(id: string): string {
    return id.startsWith('tng:') ? id.slice(4) : id;
  }

  ngOnInit(): void {
    // the class-based form of the pack (tng-i-*) for the demo
    if (typeof document !== 'undefined' && !document.getElementById('tng-icons-css')) {
      const link = document.createElement('link');
      link.id = 'tng-icons-css';
      link.rel = 'stylesheet';
      link.href = '/icons/tng-icons.css';
      document.head.appendChild(link);
    }
    this.loaded.update((n) => n + 1);
    fetch('/icons/packs.json')
      .then((r) => (r.ok ? r.json() : []))
      .then(async (list: PackInfo[]) => {
        this.packs.set([OWN, ...list]);
        // fetch the sets one after the other so the page stays responsive; the list grows as each arrives
        this.loading.set(true);
        for (const p of list) {
          try {
            await this.registry.load(p.prefix);
          } catch {
            this.failedSets.update((f) => [...f, p.name]);
          }
          this.loaded.update((n) => n + 1);
        }
        this.loading.set(false);
      })
      .catch(() => undefined);
  }

  protected copy(name: string): void {
    void navigator.clipboard?.writeText(name).then(() => {
      this.copied.set(name);
      setTimeout(() => this.copied.set(''), 1500);
    });
  }

  protected readonly packTs = `// npm install tesserang-icons
import { provideTesserang } from 'tesserang';
import { provideTesseraIcons } from 'tesserang-icons';

export const appConfig = { providers: [provideTesserang(), provideTesseraIcons()] };`;

  protected readonly namesCode = `<tng-icon name="search" size="1.6rem" label="search" />   <!-- TesseraNG pack -->
<tng-icon name="rocket" size="1.6rem" label="rocket" />   <!-- not in the pack: found in another set -->
<tng-icon name="beer" size="1.6rem" label="beer" />
<tng-icon name="github" size="1.6rem" label="github" />
<tng-icon name="lucide:home" size="1.6rem" label="home from Lucide" />  <!-- prefix picks the set -->`;

  protected readonly providerTs = `import { provideTesserang } from 'tesserang';
import { provideTesseraIcons } from 'tesserang-icons';

export const appConfig = { providers: [provideTesserang(), provideTesseraIcons()] };`;

  protected readonly sizeCode = `<tng-icon name="bell" size="1rem" />
<tng-icon name="bell" size="2rem" />
<tng-icon name="bell" size="3rem" style="color: var(--tng-primary)" />
<tng-icon name="bell" size="2rem" label="Notifications" />  <!-- an image for screen readers -->`;

  protected readonly classCode = `<!-- add node_modules/tesserang-icons/icons.css to the styles in angular.json (ng add --icons does) -->
<i class="tng-i tng-i-user"></i>
<i class="tng-i tng-i-settings" style="font-size: 1.6rem"></i>  <!-- sized with font-size, coloured with color -->`;

  protected readonly usageHtml = `<tng-icon name="search" />                           <!-- TesseraNG pack -->
<tng-icon name="rocket" size="1.5rem" />              <!-- not in the pack: found by name in another set -->
<tng-icon name="lucide:home" />                       <!-- pick a set: prefix:name -->
<tng-icon name="bell" label="Notifications" />        <!-- label makes it an image for screen readers -->
<i class="tng-i tng-i-user"></i>                      <!-- the TesseraNG icons as a class -->`;

  protected readonly ownTs = `import { inject } from '@angular/core';
import { TngIconRegistry } from 'tesserang';

const registry = inject(TngIconRegistry);
registry.add({
  prefix: 'acme',
  width: 24,
  height: 24,
  icons: {
    logo: { body: '<path d="M4 20L12 4l8 16z" fill="currentColor"/>' },
  },
});
// <tng-icon name="acme:logo" />`;
}
