import { Component, computed, inject, signal } from '@angular/core';
import { TNG_TOKEN_FILES, tngExportTokens, TngButton, TngTheme, TngTokenFormat, TngTokenMode } from 'tesserang';
import { TngCodeEditor } from 'tesserang/editors';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './theming-page.en.json';

registerEn('theming', en);

const PRESETS = [
  { name: 'Ocean', key: 'theming.presets.ocean', color: '#0369a1' },
  { name: 'Navy', key: 'theming.presets.navy', color: '#1e3a8a' },
  { name: 'Slate', key: 'theming.presets.slate', color: '#334155' },
  { name: 'Teal', key: 'theming.presets.teal', color: '#0f766e' },
  { name: 'Forest', key: 'theming.presets.forest', color: '#166534' },
  { name: 'Claret', key: 'theming.presets.claret', color: '#881337' },
];

@Component({
  imports: [TngButton, TngCodeEditor, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'theming.title' | t }}</h1>
    <p class="lead">{{ 'theming.lead' | t }}</p>

    <div class="layout">
      <div class="panel">
        <h2>{{ 'theming.brand.heading' | t }}</h2>
        <div class="swatches">
          @for (p of presets; track p.name) {
            <button type="button" class="swatch" [style.background]="p.color" [attr.aria-label]="p.key | t" (click)="setBrand(p.color)"></button>
          }
          <input type="color" [value]="brand()" (input)="setBrand($any($event.target).value)" [attr.aria-label]="'theming.brand.custom' | t" />
        </div>

        <h2>{{ 'theming.shape.heading' | t }}</h2>
        <label>{{ 'theming.shape.radius' | t: { value: radius() } }}
          <input type="range" min="0" max="20" [value]="radius()" (input)="setRadius(+$any($event.target).value)" />
        </label>

        <h2>{{ 'theming.mode.heading' | t }}</h2>
        <div class="row">
          <button tng-button size="sm" variant="outline" (click)="theme.set('light')">{{ 'theming.mode.light' | t }}</button>
          <button tng-button size="sm" variant="outline" (click)="theme.set('dark')">{{ 'theming.mode.dark' | t }}</button>
          <button tng-button size="sm" variant="outline" (click)="theme.set('system')">{{ 'theming.mode.system' | t }}</button>
        </div>

        <button tng-button variant="text" (click)="reset()">{{ 'theming.mode.reset' | t }}</button>
      </div>

      <div class="panel">
        <h2>{{ 'theming.preview.heading' | t }}</h2>
        <div class="row">
          <button tng-button>Solid</button>
          <button tng-button variant="outline">Outline</button>
          <button tng-button variant="text">Text</button>
        </div>
        <h2>{{ 'theming.preview.css' | t }}</h2>
        <tng-code-editor [value]="css()" language="css" [readOnly]="true" [highlightLine]="false" [lineNumbers]="false" height="14rem" [ariaLabel]="'theming.preview.cssLabel' | t" />
      </div>
    </div>

    <section class="panel export" aria-labelledby="export-title">
      <h2 id="export-title">{{ 'theming.export.heading' | t }}</h2>
      <p class="hint">{{ 'theming.export.hint' | t }}</p>
      <div class="export__controls">
        <div class="export__group" role="group" [attr.aria-label]="'theming.export.format' | t">
          @for (f of formats; track f.id) {
            <button type="button" class="chip" [class.is-on]="format() === f.id" [attr.aria-pressed]="format() === f.id" (click)="format.set(f.id)">{{ f.label }}</button>
          }
        </div>
        <div class="export__group" role="group" [attr.aria-label]="'theming.export.colourModes' | t">
          @for (m of modes; track m.id) {
            <button type="button" class="chip" [class.is-on]="mode() === m.id" [attr.aria-pressed]="mode() === m.id" (click)="mode.set(m.id)">{{ m.key | t }}</button>
          }
        </div>
      </div>
      <p class="export__file"><code>{{ fileName() }}</code> <span class="export__size">{{ 'theming.export.characters' | t: { count: exported().length } }}</span></p>
      <tng-code-editor class="export__preview" [value]="exported()" [language]="lang()" [readOnly]="true" [highlightLine]="false" height="22rem" [ariaLabel]="'theming.export.previewLabel' | t" />
      <div class="row">
        <button tng-button size="sm" (click)="copy()">{{ (copied() ? 'theming.export.copied' : 'theming.export.copy') | t }}</button>
        <button tng-button size="sm" variant="outline" (click)="download()">{{ 'theming.export.download' | t }}</button>
        <span class="sr-only" role="status">{{ copied() ? ('theming.export.clipboard' | t) : '' }}</span>
      </div>
      <p class="hint" [tHtml]="'theming.export.cli'"></p>
    </section>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1.25rem; }
    .layout { display: grid; grid-template-columns: repeat(auto-fit, minmax(17rem, 1fr)); gap: 1rem; }
    .panel { padding: 1rem 1.25rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface); min-width: 0; }
    h2 { margin: 1rem 0 0.6rem; font-size: 0.95rem; }
    h2:first-child { margin-top: 0; }
    .swatches, .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.6rem; }
    .swatch { width: 2rem; height: 2rem; border-radius: 50%; border: 2px solid var(--tng-border); cursor: pointer; }
    input[type='color'] { width: 2.4rem; height: 2.2rem; padding: 0; border: 1px solid var(--tng-border); border-radius: 6px; background: none; }
    label { display: grid; gap: 0.4rem; }
    .export { margin-top: 1rem; }
    .hint { margin: 0 0 0.75rem; color: var(--tng-text-muted); font-size: 0.85rem; }
    .export__controls { display: flex; flex-wrap: wrap; gap: 0.6rem 1.25rem; margin-bottom: 0.75rem; }
    .export__group { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .chip { padding: 0.3rem 0.75rem; border: 1px solid var(--tng-border-strong); border-radius: 999px; background: var(--tng-surface); color: var(--tng-text); font: inherit; font-size: 0.8rem; cursor: pointer; }
    .chip:hover { border-color: var(--tng-primary); }
    .chip:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    .chip.is-on { border-color: var(--tng-primary); background: color-mix(in srgb, var(--tng-primary) 14%, var(--tng-surface)); color: var(--tng-primary); font-weight: 600; }
    .export__file { margin: 0 0 0.4rem; font-size: 0.8rem; }
    .export__size { margin-left: 0.5rem; color: var(--tng-text-muted); }
    .export__preview { margin-bottom: 0.75rem; }
    .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    pre { margin: 0; padding: 0.75rem; overflow-x: auto; border-radius: var(--tng-radius-sm); background: var(--tng-surface-raised); font-size: 0.8rem; }
  `,
})
export class ThemingPage {
  protected readonly theme = inject(TngTheme);
  protected readonly presets = PRESETS;
  protected readonly brand = signal('#0369a1');
  protected readonly radius = signal(8);

  protected readonly formats = (Object.keys(TNG_TOKEN_FILES) as TngTokenFormat[]).map((id) => ({ id, label: TNG_TOKEN_FILES[id].label }));
  protected readonly modes: { id: TngTokenMode; key: string }[] = [
    { id: 'both', key: 'theming.export.both' },
    { id: 'light', key: 'theming.mode.light' },
    { id: 'dark', key: 'theming.mode.dark' },
  ];
  protected readonly format = signal<TngTokenFormat>('w3c');
  protected readonly mode = signal<TngTokenMode>('both');
  protected readonly copied = signal(false);
  protected readonly fileName = computed(() => TNG_TOKEN_FILES[this.format()].name);
  /** Colouring language from the file extension: json, css and scss (as css), js. */
  protected readonly lang = computed(() => {
    const ext = this.fileName().split('.').pop() ?? '';
    return ext === 'scss' ? 'css' : ext === 'js' || ext === 'mjs' || ext === 'cjs' ? 'js' : ext === 'json' ? 'json' : ext === 'css' ? 'css' : 'plain';
  });
  protected readonly exported = computed(() => tngExportTokens(this.format(), { mode: this.mode(), brand: this.brand() === '#0369a1' ? null : this.brand(), radius: this.radius() }));

  protected readonly css = computed(
    () => `:root {
  --tng-brand-600: ${this.brand()};
  --tng-radius: ${this.radius()}px;
}`,
  );

  protected setBrand(color: string): void {
    this.brand.set(color);
    this.theme.tokens({
      'brand-300': `color-mix(in srgb, ${color} 40%, white)`,
      'brand-500': color,
      'brand-600': color,
      'brand-700': `color-mix(in srgb, ${color} 80%, black)`,
    });
  }

  protected setRadius(px: number): void {
    this.radius.set(px);
    this.theme.tokens({ radius: `${px}px`, 'radius-sm': `${Math.max(0, px - 2)}px` });
  }

  protected copy(): void {
    // A denied or missing clipboard must not surface as an unhandled rejection.
    void navigator.clipboard
      ?.writeText(this.exported())
      .then(() => {
        this.copied.set(true);
        setTimeout(() => this.copied.set(false), 1800);
      })
      .catch(() => this.copied.set(false));
  }

  protected download(): void {
    const file = TNG_TOKEN_FILES[this.format()];
    const url = URL.createObjectURL(new Blob([this.exported()], { type: file.mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  protected reset(): void {
    this.theme.resetTokens();
    this.brand.set('#0369a1');
    this.radius.set(8);
  }
}
