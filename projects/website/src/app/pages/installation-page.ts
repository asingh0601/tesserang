import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TngCodeBlock } from 'tesserang';

@Component({
  imports: [TngCodeBlock, RouterLink],
  template: `
    <h1>Installation</h1>
    <p class="lead">Add Tesserang to an Angular 20, 21 or 22 app with one command, or by hand in three steps.</p>

    <h2>With ng add</h2>
    <p>
      The schematic installs the package, adds the stylesheet to <code>angular.json</code> and registers
      <code>provideTesserang()</code> in your app config. Running it twice changes nothing.
    </p>
    <tng-code-block [code]="ngAdd" language="bash" />

    <p>Pass the options on the command line to skip the questions:</p>
    <tng-code-block [code]="ngAddOptions" language="bash" />

    <div class="scroll">
      <table>
        <thead><tr><th>Option</th><th>What it does</th></tr></thead>
        <tbody>
          <tr><td><code>--project</code></td><td>The application to set up (default: the first application in the workspace).</td></tr>
          <tr><td><code>--brand</code></td><td>A hex colour such as <code>#7c3aed</code>, or <code>ocean</code>, <code>navy</code>, <code>slate</code>, <code>teal</code>, <code>forest</code>, <code>claret</code>.</td></tr>
          <tr><td><code>--mode</code></td><td>Colour mode until the visitor chooses: <code>system</code> (default), <code>light</code> or <code>dark</code>.</td></tr>
          <tr><td><code>--i18n</code></td><td>Sets up the built-in translation layer with English.</td></tr>
          <tr><td><code>--font</code></td><td>Installs <code>&#64;fontsource-variable/inter</code> and uses it as the UI font.</td></tr>
          <tr><td><code>--icons</code></td><td>Installs the separate <code>tesserang-icons</code> package (the optional TesseraNG icon pack, about 160 icons) and registers it with <code>provideTesseraIcons()</code>.</td></tr>
        </tbody>
      </table>
    </div>

    <p>What it writes into your app config:</p>
    <tng-code-block [code]="appConfig" language="ts" />

    <h2>By hand</h2>
    <tng-code-block [code]="manualInstall" language="bash" />
    <p>Add the stylesheet (design tokens and the styles directive-based controls need) to <code>styles</code> in <code>angular.json</code>:</p>
    <tng-code-block [code]="manualStyles" language="json" />
    <p><code>provideTesserang()</code> is optional; without it the library works with the stylesheet defaults.</p>

    <h2>provideTesserang options</h2>
    <p>
      The same options the schematic writes. A colour mode or brand colour that a visitor saved (with the colour mode switch or the theme
      changer) always wins over the configured default.
    </p>
    <tng-code-block [code]="providerCode" language="ts" />

    <h2>Export the design tokens</h2>
    <p>
      The <a routerLink="/theming" fragment="export-title">theme designer</a> exports the tokens as W3C Design Tokens JSON, Tokens Studio / Figma
      Variables JSON, CSS custom properties, SCSS variables or a Tailwind theme extension, for light and dark mode, with a copy and a download
      button. The same exporter is available in code and from the command line:
    </p>
    <tng-code-block [code]="tokenCode" language="ts" />
    <tng-code-block [code]="tokenCli" language="bash" />
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .scroll { margin: 0.75rem 0 1rem; overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--tng-border); text-align: left; vertical-align: top; }
    th { color: var(--tng-text-muted); font-size: 0.8rem; }
    td:first-child { white-space: nowrap; }
  `,
})
export class InstallationPage {
  protected readonly ngAdd = 'ng add tesserang';
  protected readonly ngAddOptions = 'ng add tesserang --project my-app --brand teal --mode dark --i18n --font --icons';
  protected readonly appConfig = `import { ApplicationConfig } from '@angular/core';
import { provideTesserang } from 'tesserang';

export const appConfig: ApplicationConfig = {
  providers: [
    provideTesserang({ brand: '#0f766e', mode: 'dark' }),
  ],
};`;
  protected readonly manualInstall = 'npm install tesserang';
  protected readonly manualStyles = `"styles": ["node_modules/tesserang/styles/tesserang.css", "src/styles.css"]`;
  protected readonly providerCode = `provideTesserang({
  mode: 'system',                       // 'light' | 'dark' | 'system'
  brand: '#7c3aed',                     // re-brands every component
  font: "'Inter Variable', sans-serif", // value of --tng-font
  i18n: { languages: [{ key: 'en', label: 'English' }, { key: 'es', label: 'Español' }] },
});`;
  protected readonly tokenCode = `import { inject } from '@angular/core';
import { tngExportTokens, TngTheme } from 'tesserang';

// any format: 'w3c' | 'tokens-studio' | 'css' | 'scss' | 'tailwind'
const json = tngExportTokens('w3c', { brand: '#7c3aed', mode: 'both' });

// or from the running theme (it includes the brand chosen at run time)
const css = inject(TngTheme).exportTokens('css');`;
  protected readonly tokenCli = `# writes every format to dist/tesserang/tokens
node tools/export-tokens.mjs --brand "#7c3aed" --radius 12`;
}
