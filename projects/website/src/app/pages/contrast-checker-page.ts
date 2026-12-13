import { Component, inject, signal } from '@angular/core';
import { TngContrastChecker, TngContrastResult, tngContrastLevels, tngContrastRatio, tngFormatContrast, tngSuggestPassing } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './contrast-checker-page.en.json';

registerEn('contrast-checker', en);

interface Pair {
  name: string;
  fg: string;
  bg: string;
  ratio: string;
  aa: boolean;
  aaa: boolean;
  fix: string | null;
  fixKey: string;
}

@Component({
  imports: [TngContrastChecker, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'contrast-checker.title' | t }}</h1>
    <p class="lead" [tHtml]="'contrast-checker.lead'"></p>

    <web-demo [title]="'contrast-checker.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <tng-contrast-checker [(foreground)]="fg" [(background)]="bg" (changed)="seen.set($event)" />
      <p class="muted" [tHtml]="'contrast-checker.demos.basic.reported'" [tHtmlParams]="{ ratio: ratioText(), aa: aaText() }"></p>
    </web-demo>

    <web-demo [title]="'contrast-checker.demos.alpha.title' | t" [code]="alphaCode">
      <tng-contrast-checker foreground="rgba(15, 23, 42, 0.55)" background="rgb(14 165 233 / 20%)" backdrop="#0f172a" />
    </web-demo>

    <web-demo [title]="'contrast-checker.demos.labels.title' | t" [code]="labelsCode" [ts]="labelsTs">
      <tng-contrast-checker foreground="#6b7a90" background="#eef2f7" suggestLevel="aaa" [labels]="es" />
    </web-demo>

    <web-demo [title]="'contrast-checker.demos.functions.title' | t" [code]="fnCode" [ts]="fnTs">
      <table class="pairs">
        <caption class="sr">{{ 'contrast-checker.demos.functions.caption' | t }}</caption>
        <thead>
          <tr><th scope="col">{{ 'contrast-checker.demos.functions.pair' | t }}</th><th scope="col">{{ 'contrast-checker.demos.functions.ratio' | t }}</th><th scope="col">{{ 'contrast-checker.demos.functions.aa' | t }}</th><th scope="col">{{ 'contrast-checker.demos.functions.aaa' | t }}</th><th scope="col">{{ 'contrast-checker.demos.functions.closest' | t }}</th></tr>
        </thead>
        <tbody>
          @for (p of pairs; track p.name) {
            <tr>
              <th scope="row"><span class="chip" [style.color]="p.fg" [style.background]="p.bg">Aa</span> {{ p.name | t }}</th>
              <td>{{ p.ratio }}:1</td>
              <td>{{ (p.aa ? 'contrast-checker.demos.functions.passes' : 'contrast-checker.demos.functions.fails') | t }}</td>
              <td>{{ (p.aaa ? 'contrast-checker.demos.functions.passes' : 'contrast-checker.demos.functions.fails') | t }}</td>
              <td>{{ p.fix ?? (p.fixKey | t) }}</td>
            </tr>
          }
        </tbody>
      </table>
    </web-demo>

    <h2>{{ 'contrast-checker.accessibility.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'contrast-checker.accessibility.labels'"></li>
      <li>{{ 'contrast-checker.accessibility.table' | t }}</li>
      <li>{{ 'contrast-checker.accessibility.ratio' | t }}</li>
      <li>{{ 'contrast-checker.accessibility.suggestion' | t }}</li>
      <li>{{ 'contrast-checker.accessibility.alpha' | t }}</li>
      <li [tHtml]="'contrast-checker.accessibility.buttons'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.75rem 0 0; }
    .pairs { width: 100%; border-collapse: collapse; font-size: 0.875rem; }
    .pairs th, .pairs td { padding: 0.45rem 0.5rem; border-bottom: 1px solid var(--tng-border); text-align: left; }
    .pairs thead th { color: var(--tng-text-muted); font-size: 0.75rem; }
    .pairs tbody th { font-weight: 600; white-space: nowrap; }
    .chip { display: inline-flex; align-items: center; justify-content: center; width: 1.8rem; height: 1.8rem; margin-right: 0.35rem; border: 1px solid var(--tng-border); border-radius: 6px; font-weight: 700; }
    .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    @media (max-width: 40rem) { .pairs { display: block; overflow-x: auto; } }
    ul { padding-left: 1.25rem; line-height: 1.6; }
    :host ::ng-deep kbd { padding: 0 0.35rem; border: 1px solid var(--tng-border-strong); border-radius: 4px; font-family: ui-monospace, Consolas, monospace; font-size: 0.85em; }
  `,
})
export class ContrastCheckerPage {
  protected readonly fg = signal('#8a94a6');
  protected readonly bg = signal('#ffffff');
  protected readonly seen = signal<TngContrastResult | null>(null);
  private readonly site = inject(SiteI18n);
  protected ratioText(): string {
    const s = this.seen();
    return s ? tngFormatContrast(s.ratio) + ':1' : '-';
  }
  protected aaText(): string {
    const s = this.seen();
    return s?.levels?.aaNormal ? this.site.t('contrast-checker.pass') : s ? this.site.t('contrast-checker.fail') : '-';
  }

  protected readonly es = {
    foreground: 'Color del texto',
    background: 'Color de fondo',
    backdrop: 'Color base',
    invalid: 'No es un color. Prueba #1a2b3c, rgb(26 43 60) o navy.',
    swap: 'Intercambiar texto y fondo',
    preview: 'Vista previa',
    sampleNormal: 'Texto normal: el veloz murcielago hindu comia feliz cardillo y kiwi.',
    sampleLarge: 'Texto grande',
    sampleUi: 'Borde de boton',
    ratio: 'Relacion de contraste',
    results: 'Resultados WCAG 2.x',
    normalText: 'Texto normal',
    largeText: 'Texto grande',
    uiComponents: 'Componentes de interfaz y graficos',
    pass: 'Cumple',
    fail: 'No cumple',
    notDefined: 'No definido',
    verdictAaa: 'Excelente: cumple AAA para texto normal.',
    verdictAa: 'Bien: cumple AA para texto normal.',
    verdictLarge: 'Solo cumple para texto grande y graficos.',
    verdictFail: 'No cumple ningun nivel WCAG.',
    suggestions: 'Colores mas cercanos que alcanzan {target}:1',
    useSuggestion: 'Usar {color} como {field}',
  };

  protected readonly pairs: Pair[] = [
    ['contrast-checker.pairs.bodyText', '#1f2937', '#ffffff'],
    ['contrast-checker.pairs.placeholderGrey', '#9ca3af', '#ffffff'],
    ['contrast-checker.pairs.brandBlue', '#0369a1', '#ffffff'],
    ['contrast-checker.pairs.whiteOnAmber', '#ffffff', '#f59e0b'],
    ['contrast-checker.pairs.linkOnDark', '#7dd3fc', '#0f172a'],
  ].map(([name, fg, bg]) => {
    const ratio = tngContrastRatio(fg, bg);
    const levels = tngContrastLevels(ratio);
    const fix = levels.aaNormal ? null : (tngSuggestPassing(fg, bg)[0]?.color ?? null);
    const fixKey = levels.aaNormal ? 'contrast-checker.demos.functions.alreadyPasses' : 'contrast-checker.demos.functions.none';
    return { name, fg, bg, ratio: tngFormatContrast(ratio), aa: levels.aaNormal, aaa: levels.aaaNormal, fix, fixKey };
  });

  protected readonly basicCode = `<tng-contrast-checker [(foreground)]="fg" [(background)]="bg" (changed)="seen.set($event)" />`;
  protected readonly basicTs = `import { TngContrastChecker, TngContrastResult } from 'tesserang';

fg = signal('#8a94a6');
bg = signal('#ffffff');
seen = signal<TngContrastResult | null>(null);
// TngContrastResult: { foreground, background, ratio, levels: { aaNormal, aaaNormal, aaLarge, aaaLarge, ui } }`;

  protected readonly alphaCode = `<!-- the text is 55% transparent, the background 20% transparent, both are laid on #0f172a -->
<tng-contrast-checker foreground="rgba(15, 23, 42, 0.55)" background="rgb(14 165 233 / 20%)" backdrop="#0f172a" />`;

  protected readonly labelsCode = `<tng-contrast-checker foreground="#6b7a90" background="#eef2f7" suggestLevel="aaa" [labels]="es" />
<!-- suggestLevel: 'aa' (4.5), 'aaa' (7), 'aa-large' (3) or 'ui' (3); labels takes any of the texts -->`;
  protected readonly labelsTs = `es = {
  foreground: 'Color del texto',
  background: 'Color de fondo',
  pass: 'Cumple',
  fail: 'No cumple',
  suggestions: 'Colores mas cercanos que alcanzan {target}:1',
  // ... every key of TngContrastLabels is optional
};`;

  protected readonly fnCode = `<!-- no component needed: the maths is exported as plain functions -->`;
  protected readonly fnTs = `import { tngContrastLevels, tngContrastRatio, tngParseColor, tngSuggestPassing } from 'tesserang';

tngContrastRatio('#000', '#fff');           // 21
tngContrastRatio('#767676', '#ffffff');     // 4.54
tngContrastRatio('rgba(0,0,0,.5)', '#fff'); // the text is laid on the background first
tngParseColor('hsl(210 40% 17%)');          // { r: 26, g: 43, b: 60, a: 1 }, or null when it is not a colour
tngContrastLevels(4.54);                    // { aaNormal: true, aaaNormal: false, aaLarge: true, aaaLarge: true, ui: true }
tngSuggestPassing('#999', '#fff');          // closest passing colours: [{ color, ratio, changed: 'foreground', lightnessDelta }, ...]`;
}
