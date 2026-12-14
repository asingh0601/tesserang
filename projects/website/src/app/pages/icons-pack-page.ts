import { Component, computed, inject, signal } from '@angular/core';
import { TngButton, TngCopyButton, TngIcon, TngSegmented } from 'tesserang';
import {
  TESSERA_BRAND_PATHS,
  TESSERA_EXTRA_LINE_PATHS,
  TESSERA_ICON_ALIASES,
  TESSERA_ICON_PATHS,
  TESSERA_SOLID_PATHS,
  tngIconAlias,
} from 'tesserang-icons';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteI18n, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './icons-pack-page.en.json';

registerEn('icons-pack', en);

type Group = 'core' | 'line' | 'solid' | 'brand';

interface PackIcon {
  /** The name as it is written in code. */
  readonly name: string;
  readonly group: Group;
}

const CORE = Object.keys(TESSERA_ICON_PATHS);
const LINE = Object.keys(TESSERA_EXTRA_LINE_PATHS);
const SOLID = Object.keys(TESSERA_SOLID_PATHS);
const BRAND = Object.keys(TESSERA_BRAND_PATHS);

/** Core icons answer to a bare name; the other groups live in the set `tng-plus`. */
const ALL: readonly PackIcon[] = [
  ...CORE.map((name): PackIcon => ({ name, group: 'core' })),
  ...LINE.map((name): PackIcon => ({ name: 'tng-plus:' + name, group: 'line' })),
  ...SOLID.map((name): PackIcon => ({ name: 'tng-plus:' + name, group: 'solid' })),
  ...BRAND.map((name): PackIcon => ({ name: 'tng-plus:' + name, group: 'brand' })),
];

const PAGE = 120;
const TABLE_ROWS = 12;

@Component({
  imports: [TngButton, TngCopyButton, TngIcon, TngSegmented, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'icons-pack.title' | t }}</h1>
    <p class="lead">{{ 'icons-pack.lead' | t }}</p>

    <h2>{{ 'icons-pack.install.heading' | t }}</h2>
    <p [tHtml]="'icons-pack.install.text'" [tHtmlParams]="{ core: core.length }"></p>
    <web-demo [title]="'icons-pack.install.code' | t" [code]="installCode">
      <p class="muted">{{ 'icons-pack.install.code' | t }}</p>
    </web-demo>

    <h2>{{ 'icons-pack.sets.heading' | t }}</h2>
    <p [tHtml]="'icons-pack.sets.intro'"></p>
    <div class="scroll">
      <table>
        <thead>
          <tr>
            <th scope="col">{{ 'icons-pack.sets.group' | t }}</th>
            <th scope="col">{{ 'icons-pack.sets.count' | t }}</th>
            <th scope="col">{{ 'icons-pack.sets.how' | t }}</th>
          </tr>
        </thead>
        <tbody>
          <tr><th scope="row">{{ 'icons-pack.sets.core' | t }}</th><td>{{ core.length }}</td><td [tHtml]="'icons-pack.sets.coreHow'"></td></tr>
          <tr><th scope="row">{{ 'icons-pack.sets.line' | t }}</th><td>{{ line.length }}</td><td [tHtml]="'icons-pack.sets.lineHow'"></td></tr>
          <tr><th scope="row">{{ 'icons-pack.sets.solid' | t }}</th><td>{{ solid.length }}</td><td [tHtml]="'icons-pack.sets.solidHow'"></td></tr>
          <tr><th scope="row">{{ 'icons-pack.sets.brand' | t }}</th><td>{{ brand.length }}</td><td [tHtml]="'icons-pack.sets.brandHow'"></td></tr>
          <tr><th scope="row">{{ 'icons-pack.sets.aliases' | t }}</th><td>{{ aliasCount }}</td><td [tHtml]="'icons-pack.sets.aliasesHow'"></td></tr>
        </tbody>
      </table>
    </div>

    <h2>{{ 'icons-pack.gallery.heading' | t }}</h2>
    <p>{{ 'icons-pack.gallery.intro' | t }}</p>
    <section class="gallery" [attr.aria-label]="'icons-pack.gallery.aria' | t" data-ai-skip>
      <div class="bar">
        <label class="field">
          <span>{{ 'icons-pack.gallery.search' | t }}</span>
          <input type="search" [placeholder]="'icons-pack.gallery.placeholder' | t" [value]="query()" (input)="query.set($any($event.target).value); shown.set(PAGE)" />
        </label>
        <div class="field">
          <span>{{ 'icons-pack.gallery.groups' | t }}</span>
          <tng-segmented [options]="groupOptions()" [value]="group()" (valueChange)="group.set($any($event)); shown.set(PAGE)" [label]="'icons-pack.gallery.groups' | t" />
        </div>
      </div>
      <p class="muted" role="status">{{ (matches().length === 1 ? 'icons-pack.gallery.countOne' : 'icons-pack.gallery.count') | t: { count: matches().length } }}</p>
      <div class="grid" role="list">
        @for (i of visible(); track i.name) {
          <button type="button" class="cell" role="listitem" [class.on]="i.name === selected()" [attr.aria-label]="i.name" [attr.title]="i.name" [attr.aria-pressed]="i.name === selected()" (click)="selected.set(i.name)">
            <tng-icon [name]="i.name" size="1.5rem" />
            <span>{{ short(i.name) }}</span>
          </button>
        } @empty {
          <p class="muted">{{ 'icons-pack.gallery.empty' | t }}</p>
        }
      </div>
      @if (matches().length > visible().length) {
        <p class="more"><button tng-button variant="outline" size="sm" (click)="shown.set(shown() + PAGE)">{{ 'icons-pack.gallery.more' | t: { count: Math.min(PAGE, matches().length - visible().length) } }}</button></p>
      }
      @if (selected(); as n) {
        <div class="detail" aria-live="polite">
          <span class="big"><tng-icon [name]="n" size="2.5rem" /></span>
          <div class="info">
            <strong>{{ 'icons-pack.gallery.selected' | t }}: {{ n }}</strong>
            <code>{{ tag(n) }}</code>
            <p class="muted" [tHtml]="'icons-pack.gallery.decorative'"></p>
          </div>
          <tng-copy-button variant="text" size="sm" [value]="tag(n)" [label]="'icons-pack.gallery.copy' | t" [copiedLabel]="'icons-pack.gallery.copied' | t" />
        </div>
      }
    </section>

    <h2>{{ 'icons-pack.filled.heading' | t }}</h2>
    <p [tHtml]="'icons-pack.filled.text'"></p>
    <web-demo [title]="'icons-pack.filled.demo' | t" [code]="filledCode">
      <div class="row">
        @for (n of pairs; track n) {
          <span class="pair">
            <tng-icon [name]="n" size="1.6rem" />
            <tng-icon [name]="n" size="1.6rem" [filled]="true" />
            <small>{{ n }}</small>
          </span>
        }
      </div>
      <p class="muted">{{ 'icons-pack.filled.line' | t }} / {{ 'icons-pack.filled.solid' | t }}</p>
    </web-demo>

    <h2>{{ 'icons-pack.brands.heading' | t }}</h2>
    <p>{{ 'icons-pack.brands.text' | t }}</p>
    <web-demo [title]="'icons-pack.brands.demo' | t" [code]="brandCode">
      <div class="row">
        @for (n of brands; track n) {
          <span class="pair"><tng-icon [name]="'tng-plus:' + n" size="2rem" /><small>{{ n }}</small></span>
        }
      </div>
    </web-demo>

    <h2>{{ 'icons-pack.alias.heading' | t }}</h2>
    <p [tHtml]="'icons-pack.alias.intro'"></p>
    <web-demo [title]="'icons-pack.alias.demo' | t" [code]="aliasCode">
      <div class="alias">
        <label class="field">
          <span>{{ 'icons-pack.alias.input' | t }}</span>
          <input type="text" autocomplete="off" spellcheck="false" [value]="legacy()" (input)="legacy.set($any($event.target).value)" />
        </label>
        <p class="out" aria-live="polite">
          <span>{{ 'icons-pack.alias.result' | t }}:</span>
          <code>{{ mapped() }}</code>
          <tng-icon [name]="mapped()" size="1.5rem" />
        </p>
      </div>
      <p class="muted" [tHtml]="'icons-pack.alias.examples'"></p>
    </web-demo>
    <web-demo [title]="'icons-pack.alias.tableDemo' | t" [code]="tableCode">
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">{{ 'icons-pack.alias.legacy' | t }}</th>
              <th scope="col">{{ 'icons-pack.alias.own' | t }}</th>
              <th scope="col">{{ 'icons-pack.alias.icon' | t }}</th>
            </tr>
          </thead>
          <tbody>
            @for (r of aliasRows; track r[0]) {
              <tr>
                <td><code>{{ r[0] }}</code></td>
                <td><code>{{ r[1] }}</code></td>
                <td><tng-icon [name]="r[1]" size="1.25rem" /></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p class="muted">{{ 'icons-pack.alias.tableNote' | t: { bi: biCount, fa: faCount, brands: brandAliasCount, shown: aliasRows.length } }}</p>
    </web-demo>
    <p class="muted" [tHtml]="'icons-pack.alias.iconName'"></p>

    <h2>{{ 'icons-pack.migrate.heading' | t }}</h2>
    <p [tHtml]="'icons-pack.migrate.intro'"></p>
    <ol>
      <li [tHtml]="'icons-pack.migrate.step1'"></li>
      <li [tHtml]="'icons-pack.migrate.step2'"></li>
      <li [tHtml]="'icons-pack.migrate.step3'"></li>
    </ol>
    <web-demo [title]="'icons-pack.migrate.code' | t" [code]="migrateCode">
      <p class="muted">{{ 'icons-pack.migrate.code' | t }}</p>
    </web-demo>

    <h2>{{ 'icons-pack.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'icons-pack.a11y.decorative'"></li>
      <li [tHtml]="'icons-pack.a11y.button'"></li>
      <li [tHtml]="'icons-pack.a11y.colour'"></li>
      <li [tHtml]="'icons-pack.a11y.filled'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); }
    .lead { margin: 0 0 1rem; }
    .muted { font-size: 0.9rem; }
    code { padding: 0.1rem 0.35rem; border-radius: 4px; background: var(--tng-surface-raised); font-size: 0.85em; overflow-wrap: anywhere; }
    .scroll { overflow-x: auto; max-width: 100%; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; vertical-align: top; }
    th { color: var(--tng-text-muted); font-weight: 600; font-size: 0.85rem; white-space: nowrap; }
    .gallery { border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); padding: 1rem; margin: 1rem 0; min-width: 0; }
    .bar { display: flex; flex-wrap: wrap; gap: 0.75rem 1rem; align-items: end; }
    .field { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.85rem; color: var(--tng-text-muted); min-width: 0; }
    .field input { box-sizing: border-box; width: 100%; min-width: 12rem; padding: 0.5rem 0.7rem; border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius-sm); background: var(--tng-surface); color: var(--tng-text); font: inherit; }
    .field input:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 1px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(5.5rem, 1fr)); gap: 0.5rem; margin-top: 0.5rem; }
    .cell { display: flex; flex-direction: column; align-items: center; gap: 0.35rem; min-width: 0; padding: 0.7rem 0.25rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-surface); color: var(--tng-text); font: inherit; cursor: pointer; }
    .cell span { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.7rem; color: var(--tng-text-muted); }
    .cell:hover { border-color: var(--tng-primary); }
    .cell.on { border-color: var(--tng-primary); background: color-mix(in srgb, var(--tng-primary) 12%, var(--tng-surface)); }
    .cell:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    .more { margin: 0.75rem 0 0; text-align: center; }
    .detail { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; margin-top: 1rem; padding: 0.75rem 1rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius-sm); background: var(--tng-surface-raised); }
    .detail .info { flex: 1 1 14rem; min-width: 0; display: flex; flex-direction: column; gap: 0.35rem; }
    .detail .info p { margin: 0; }
    .big { display: inline-flex; align-items: center; justify-content: center; width: 4rem; height: 4rem; border-radius: var(--tng-radius-sm); background: var(--tng-surface); border: 1px solid var(--tng-border); }
    .row { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; }
    .pair { display: inline-flex; flex-direction: column; align-items: center; gap: 0.35rem; min-width: 4.5rem; }
    .pair small { color: var(--tng-text-muted); font-size: 0.7rem; }
    .alias { display: flex; flex-direction: column; gap: 0.75rem; max-width: 28rem; }
    .out { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin: 0; }
  `,
})
export class IconsPackPage {
  private readonly site = inject(SiteI18n);
  protected readonly Math = Math;
  protected readonly PAGE = PAGE;
  protected readonly core = CORE;
  protected readonly line = LINE;
  protected readonly solid = SOLID;
  protected readonly brand = BRAND;
  protected readonly biCount = Object.keys(TESSERA_ICON_ALIASES.bi).length;
  protected readonly faCount = Object.keys(TESSERA_ICON_ALIASES.fa).length;
  protected readonly brandAliasCount = Object.keys(TESSERA_ICON_ALIASES.brands).length;
  protected readonly aliasCount = this.biCount + this.faCount + this.brandAliasCount;
  protected readonly aliasRows: readonly (readonly [string, string])[] = Object.entries(TESSERA_ICON_ALIASES.bi)
    .slice(0, TABLE_ROWS)
    .map(([from, to]) => ['bi:' + from, to] as const);

  protected readonly pairs = ['lock', 'bell', 'star', 'heart', 'home', 'user', 'info', 'check-circle'];
  protected readonly brands = BRAND.slice(0, 8);

  protected readonly query = signal('');
  protected readonly group = signal<'all' | Group>('all');
  protected readonly shown = signal(PAGE);
  protected readonly selected = signal('search');
  protected readonly legacy = signal('bi bi-trash3');
  protected readonly mapped = computed(() => tngIconAlias(this.legacy()));

  protected readonly groupOptions = computed(() => [
    { label: this.site.t('icons-pack.gallery.groupAll'), value: 'all' },
    { label: this.site.t('icons-pack.gallery.groupCore'), value: 'core' },
    { label: this.site.t('icons-pack.gallery.groupLine'), value: 'line' },
    { label: this.site.t('icons-pack.gallery.groupSolid'), value: 'solid' },
    { label: this.site.t('icons-pack.gallery.groupBrand'), value: 'brand' },
  ]);
  protected readonly matches = computed(() => {
    const q = this.query().trim().toLowerCase();
    const g = this.group();
    return ALL.filter((i) => (g === 'all' || i.group === g) && (!q || i.name.includes(q)));
  });
  protected readonly visible = computed(() => this.matches().slice(0, this.shown()));

  protected short(name: string): string {
    return name.startsWith('tng-plus:') ? name.slice(9) : name;
  }

  protected tag(name: string): string {
    return `<tng-icon name="${name}" />`;
  }

  protected readonly installCode = `import { provideTesserang } from 'tesserang';
import { provideTesseraIcons } from 'tesserang-icons';

export const appConfig = {
  providers: [provideTesserang(), provideTesseraIcons()],   // ng add tesserang --icons does this
};`;

  protected readonly filledCode = `<tng-icon name="lock" />                 <!-- line -->
<tng-icon name="lock" filled />          <!-- solid: shows lock-fill -->
<tng-icon name="lock-fill" />            <!-- the same, written out -->`;

  protected readonly brandCode = `<tng-icon name="brand-visa" />
<tng-icon name="brand-mastercard" />
<tng-icon name="brand-whatsapp" />
<tng-icon name="tng-plus:brand-visa" />   <!-- exact set -->`;

  protected readonly aliasCode = `import { tngIconAlias } from 'tesserang-icons';

tngIconAlias('bi bi-trash3');        // 'trash'
tngIconAlias('bi:arrow-clockwise');  // 'refresh'
tngIconAlias('fa-solid fa-gavel');   // 'gavel'
tngIconAlias('fa6-brands:cc-visa');  // 'brand-visa'
tngIconAlias('lock');                // 'lock' (no pair listed: unchanged)
tngIconAlias('bi:chat', { extra: { chat: 'message-dots' } });  // your own pair wins`;

  protected readonly tableCode = `import { TESSERA_ICON_ALIASES } from 'tesserang-icons';

// { bi: {...}, fa: {...}, brands: {...} }, each a map of legacy name to TesseraNG name
Object.entries(TESSERA_ICON_ALIASES.bi).slice(0, 12);`;

  protected readonly migrateCode = `<!-- before: a bare Bootstrap name -->
<tng-icon name="trash3" />

<!-- after, option 1: the pack's own icon -->
<tng-icon name="trash" />

<!-- after, option 2: keep the exact Bootstrap glyph -->
<tng-icon name="bi:trash3" />

<!-- data from a server: map it once, where it is read -->
<tng-icon [name]="icon()" />      // icon = computed(() => tngIconAlias(item.icon))`;
}
