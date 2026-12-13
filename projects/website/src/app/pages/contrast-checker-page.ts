import { Component, signal } from '@angular/core';
import { TngContrastChecker, TngContrastResult, tngContrastLevels, tngContrastRatio, tngFormatContrast, tngSuggestPassing } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface Pair {
  name: string;
  fg: string;
  bg: string;
  ratio: string;
  aa: boolean;
  aaa: boolean;
  fix: string;
}

@Component({
  imports: [TngContrastChecker, DemoBlock],
  template: `
    <h1>Contrast checker</h1>
    <p class="lead">
      Type or pick a text colour and a background colour and see the WCAG 2.x contrast ratio at once, with AA and AAA results for normal text,
      large text and user interface components, a live preview and the closest colours that would pass. Colours can be hex, <code>rgb()</code>,
      <code>hsl()</code> or CSS names.
    </p>

    <web-demo title="Checker with suggestions" [code]="basicCode" [ts]="basicTs">
      <tng-contrast-checker [(foreground)]="fg" [(background)]="bg" (changed)="seen.set($event)" />
      <p class="muted">Reported by <code>(changed)</code>: ratio {{ ratioText() }}, AA {{ seen()?.levels?.aaNormal ? 'pass' : seen() ? 'fail' : '-' }}.</p>
    </web-demo>

    <web-demo title="Transparent colours are laid on a backdrop" [code]="alphaCode">
      <tng-contrast-checker foreground="rgba(15, 23, 42, 0.55)" background="rgb(14 165 233 / 20%)" backdrop="#0f172a" />
    </web-demo>

    <web-demo title="Aim for AAA and translate the texts" [code]="labelsCode" [ts]="labelsTs">
      <tng-contrast-checker foreground="#6b7a90" background="#eef2f7" suggestLevel="aaa" [labels]="es" />
    </web-demo>

    <web-demo title="The pure functions" [code]="fnCode" [ts]="fnTs">
      <table class="pairs">
        <caption class="sr">Contrast of sample colour pairs, computed with tngContrastRatio and tngSuggestPassing</caption>
        <thead>
          <tr><th scope="col">Pair</th><th scope="col">Ratio</th><th scope="col">AA</th><th scope="col">AAA</th><th scope="col">Closest passing text colour</th></tr>
        </thead>
        <tbody>
          @for (p of pairs; track p.name) {
            <tr>
              <th scope="row"><span class="chip" [style.color]="p.fg" [style.background]="p.bg">Aa</span> {{ p.name }}</th>
              <td>{{ p.ratio }}:1</td>
              <td>{{ p.aa ? 'Pass' : 'Fail' }}</td>
              <td>{{ p.aaa ? 'Pass' : 'Fail' }}</td>
              <td>{{ p.fix }}</td>
            </tr>
          }
        </tbody>
      </table>
    </web-demo>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Every field has a visible label. A value that is not a colour sets <code>aria-invalid</code>, shows a message tied to the field with <code>aria-describedby</code>, and the results show a dash instead of a wrong number.</li>
      <li>Results are a real table with row and column headers. Pass and fail are shown as words and icons, never by colour alone. The ratio and the verdict sit in a polite live region.</li>
      <li>The ratio is cut, not rounded, to two decimals (4.499 shows as 4.49), so a pair never looks like it passes when it does not. A pass needs 4.5 for normal text AA, 7 for AAA, 3 for large text AA and for user interface components, 4.5 for large text AAA.</li>
      <li>A suggestion keeps hue and saturation and moves only the lightness, in steps of a quarter point, to the nearest value that passes after rounding to 8-bit colour. Text colour and background are both tried, darker and lighter. Pressing a suggestion applies it.</li>
      <li>A colour with alpha is composited: the background over the backdrop, then the text over that. The backdrop field appears when a colour is transparent.</li>
      <li>The swap button, the native colour pickers and the suggestions are all buttons or inputs reachable with <kbd>Tab</kbd>. At phone width the fields stack and the swap button turns.</li>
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
    kbd { padding: 0 0.35rem; border: 1px solid var(--tng-border-strong); border-radius: 4px; font-family: ui-monospace, Consolas, monospace; font-size: 0.85em; }
  `,
})
export class ContrastCheckerPage {
  protected readonly fg = signal('#8a94a6');
  protected readonly bg = signal('#ffffff');
  protected readonly seen = signal<TngContrastResult | null>(null);
  protected ratioText(): string {
    const s = this.seen();
    return s ? tngFormatContrast(s.ratio) + ':1' : '-';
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
    ['Body text', '#1f2937', '#ffffff'],
    ['Placeholder grey', '#9ca3af', '#ffffff'],
    ['Brand blue on white', '#0369a1', '#ffffff'],
    ['White on amber', '#ffffff', '#f59e0b'],
    ['Link on dark', '#7dd3fc', '#0f172a'],
  ].map(([name, fg, bg]) => {
    const ratio = tngContrastRatio(fg, bg);
    const levels = tngContrastLevels(ratio);
    const fix = levels.aaNormal ? 'Already passes' : (tngSuggestPassing(fg, bg)[0]?.color ?? 'None');
    return { name, fg, bg, ratio: tngFormatContrast(ratio), aa: levels.aaNormal, aaa: levels.aaaNormal, fix };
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
