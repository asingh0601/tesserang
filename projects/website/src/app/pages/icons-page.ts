import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { TngButton, TngCodeBlock, TngIcon, TngIconRegistry, TngIconSet } from 'tesserang';
import { TESSERA_ICON_SET } from 'tesserang-icons';
import { DemoBlock } from '../shared/demo-block';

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
  imports: [TngIcon, TngButton, TngCodeBlock, DemoBlock],
  template: `
    <h1>Icons</h1>
    <p class="lead">
      One list of icons, used one way. Install the optional package tesserang-icons and every icon works by its plain name in the
      tng-icon component: a name the TesseraNG pack has uses the TesseraNG icon, and any other name is looked up in Lucide, Tabler,
      Heroicons, Bootstrap Icons, Material, Phosphor and the other sets. Write the prefix first (lucide:home) to choose a set.
      Nothing to register per set.
    </p>

    <section class="browser" aria-label="Icon browser" data-ai-skip>
      <div class="bar">
        <label class="field grow">
          <span>Search</span>
          <input type="search" placeholder="Search icons, for example arrow or user" [value]="query()" (input)="query.set($any($event.target).value); shown.set(PAGE)" />
        </label>
      </div>

      <p class="meta">
        <b>{{ total() }}</b> icons from {{ ready() }} of {{ packs().length }} sets in one list. The TesseraNG pack comes first; the others are marked with their set and keep their own licence.
        @if (loading()) { <span class="attr">Loading more sets...</span> }
      </p>

      @if (failedSets().length) {
        <p class="note bad" role="alert">Some sets could not be loaded ({{ failedSets().join(', ') }}). Run <code>npm run gen</code> to stage the icon sets, then reload.</p>
      }
      @if (true) {
        <p class="note" role="status">{{ matches().length }} {{ matches().length === 1 ? 'icon' : 'icons' }}@if (query()) { matching "{{ query() }}" }</p>
        <div class="grid" role="list">
          @for (n of visible(); track n) {
            <button type="button" class="cell" role="listitem" [class.on]="n === selected()" [attr.title]="n" [attr.aria-label]="n" (click)="selected.set(n)">
              <tng-icon [name]="n" size="1.6rem" />
              <span>{{ short(n) }}</span>
            </button>
          } @empty {
            <p class="note">No icon matches. Try a shorter word.</p>
          }
        </div>
        @if (matches().length > visible().length) {
          <div class="more">
            <button tng-button variant="outline" size="sm" (click)="shown.set(shown() + PAGE)">Show {{ Math.min(PAGE, matches().length - visible().length) }} more</button>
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
                {{ i.name }} by {{ i.author.name }}, licence {{ i.license.title }}
                @if (i.license.spdx === 'CC-BY-4.0') {
                  <span class="attr">Attribution required: keep the credit "{{ i.name }} by {{ i.author.name }}, CC BY 4.0".</span>
                }
              </p>
            }
            <label class="field">
              <span>Size {{ size() }}px</span>
              <input type="range" min="16" max="96" step="4" [value]="size()" (input)="size.set(+$any($event.target).value)" />
            </label>
            <tng-code-block [code]="usage()" language="html" />
            <div class="row">
              <button tng-button size="sm" (click)="copy(n)">{{ copied() === n ? 'Copied' : 'Copy name' }}</button>
              @if (n.startsWith('tng:')) {
                <button tng-button size="sm" variant="outline" (click)="copy('tng-i tng-i-' + short(n))">{{ copied() === 'tng-i tng-i-' + short(n) ? 'Copied' : 'Copy class' }}</button>
              }
            </div>
          </div>
        </div>
      }
    </section>

    <h2>Install</h2>
    <p>
      <code>ng add tesserang --icons</code> installs the package, registers it and serves its <code>sets/</code> folder at
      <code>/tng-icons</code>. Or by hand: <code>npm install tesserang-icons</code>, the provider below, and the assets entry
      <code>{{ '{' }} glob: '**&#47;*', input: 'node_modules/tesserang-icons/sets', output: '/tng-icons' {{ '}' }}</code> in
      <code>angular.json</code>.
    </p>
    <tng-code-block [code]="packTs" language="ts" />
    <p>
      The big sets are plain JSON files, not part of your bundle: a set is fetched the first time one of its icons is drawn, and a small
      name index (fetched once) tells <code>name="home"</code> which set has it. A name that exists in the TesseraNG pack always uses the
      TesseraNG icon.
    </p>
    <tng-code-block [code]="usageHtml" language="html" />
    <h2>Plain names</h2>
    <p>The first icon is in the TesseraNG pack; the others are found in other sets by the same plain name.</p>
    <web-demo title="Names from the pack and from other sets" [code]="namesCode" [ts]="providerTs">
      <div class="try">
        <tng-icon name="search" size="1.6rem" label="search" />
        <tng-icon name="rocket" size="1.6rem" label="rocket" />
        <tng-icon name="beer" size="1.6rem" label="beer" />
        <tng-icon name="github" size="1.6rem" label="github" />
        <tng-icon name="lucide:home" size="1.6rem" label="home from Lucide" />
      </div>
    </web-demo>

    <h2>Size, colour and accessible name</h2>
    <p>Icons take the text colour and any size. Without <code>label</code> an icon is decorative and hidden from screen readers.</p>
    <web-demo title="Size, colour and label" [code]="sizeCode">
      <div class="try">
        <tng-icon name="bell" size="1rem" />
        <tng-icon name="bell" size="2rem" />
        <tng-icon name="bell" size="3rem" style="color: var(--tng-primary)" />
        <tng-icon name="bell" size="2rem" label="Notifications" />
      </div>
    </web-demo>

    <h2>As a class</h2>
    <p>The TesseraNG icons are also CSS classes, for places where a component is awkward (a pseudo-element, plain HTML).</p>
    <web-demo title="The tng-i class" [code]="classCode">
      <div class="try"><i class="tng-i tng-i-user" style="font-size: 1.6rem"></i> <i class="tng-i tng-i-settings" style="font-size: 1.6rem"></i></div>
    </web-demo>

    <p>
      Icons are drawn in the current text colour, at the size you give, and only drawing elements are kept: scripts, styles and external
      links inside a set are removed. The TesseraNG icons are also available as classes, <code>&lt;i class="tng-i tng-i-user"&gt;&lt;/i&gt;</code>
      (the <code>icons.css</code> file of the package).
    </p>
    <p class="note">
      <b>Licences.</b> The sets are other projects' work, redistributed under their own licences (MIT, ISC, Apache 2.0, CC0 and, for Font
      Awesome, CC BY 4.0, which asks you to keep a credit). The package carries a <code>sets/NOTICE.md</code> with the credits; keep it
      with the files you ship.
    </p>

    <h2>Your own icons</h2>
    <p>Register a set of your own with the same shape, or add icons to the registry at run time.</p>
    <tng-code-block [code]="ownTs" language="ts" />

    <h2>The TesseraNG pack</h2>
    <p>
      {{ ownCount }} line icons on a 24 by 24 grid with 2 px round strokes, all drawn for this library and released with it under the MIT
      licence. The pack is a separate, optional package: the library itself ships only the few icons its own components use.
    </p>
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
