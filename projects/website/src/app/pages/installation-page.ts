import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TngCodeBlock } from 'tesserang';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './installation-page.en.json';

registerEn('installation', en);

@Component({
  imports: [TngCodeBlock, RouterLink, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'installation.title' | t }}</h1>
    <p class="lead">{{ 'installation.lead' | t }}</p>

    <h2>{{ 'installation.ngAdd.heading' | t }}</h2>
    <p [tHtml]="'installation.ngAdd.text'"></p>
    <tng-code-block [code]="ngAdd" language="bash" />

    <p>{{ 'installation.ngAdd.optionsIntro' | t }}</p>
    <tng-code-block [code]="ngAddOptions" language="bash" />

    <div class="scroll">
      <table>
        <thead><tr><th>{{ 'installation.options.option' | t }}</th><th>{{ 'installation.options.whatItDoes' | t }}</th></tr></thead>
        <tbody>
          <tr><td><code>--project</code></td><td>{{ 'installation.options.project' | t }}</td></tr>
          <tr><td><code>--brand</code></td><td [tHtml]="'installation.options.brand'"></td></tr>
          <tr><td><code>--mode</code></td><td [tHtml]="'installation.options.mode'"></td></tr>
          <tr><td><code>--i18n</code></td><td>{{ 'installation.options.i18n' | t }}</td></tr>
          <tr><td><code>--font</code></td><td [tHtml]="'installation.options.font'"></td></tr>
          <tr><td><code>--icons</code></td><td [tHtml]="'installation.options.icons'"></td></tr>
        </tbody>
      </table>
    </div>

    <p>{{ 'installation.ngAdd.writes' | t }}</p>
    <tng-code-block [code]="appConfig" language="ts" />

    <h2>{{ 'installation.manual.heading' | t }}</h2>
    <tng-code-block [code]="manualInstall" language="bash" />
    <p [tHtml]="'installation.manual.styles'"></p>
    <tng-code-block [code]="manualStyles" language="json" />
    <p [tHtml]="'installation.manual.optional'"></p>

    <h2>{{ 'installation.provider.heading' | t }}</h2>
    <p>{{ 'installation.provider.text' | t }}</p>
    <tng-code-block [code]="providerCode" language="ts" />

    <h2>{{ 'installation.tokens.heading' | t }}</h2>
    <p>
      {{ 'installation.tokens.before' | t }} <a routerLink="/theming" fragment="export-title">{{ 'installation.tokens.link' | t }}</a> {{ 'installation.tokens.after' | t }}
    </p>
    <tng-code-block [code]="tokenCode" language="ts" />
    <tng-code-block [code]="tokenCli" language="bash" />

    <h2>{{ 'installation.dark.heading' | t }}</h2>
    <p [tHtml]="'installation.dark.text'"></p>
    <tng-code-block [code]="darkCode" language="scss" />

    <h2>{{ 'installation.base.heading' | t }}</h2>
    <p [tHtml]="'installation.base.text'"></p>
    <tng-code-block [code]="baseStyles" language="json" />
    <p [tHtml]="'installation.base.tokens'"></p>
    <p [tHtml]="'installation.base.keys'"></p>

    <h2>{{ 'installation.migrate.heading' | t }}</h2>
    <p [tHtml]="'installation.migrate.text'"></p>
    <tng-code-block [code]="migrateCode" language="bash" />
    <p class="muted" [tHtml]="'installation.migrate.note'"></p>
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
  protected readonly migrateCode = `ng generate tesserang:from-primeng --path src\nng generate tesserang:from-ngx-translate --path src`;
  protected readonly ngAddOptions = 'ng add tesserang --project my-app --brand teal --mode dark --i18n --font --icons';
  protected readonly appConfig = `import { ApplicationConfig } from '@angular/core';
import { provideTesserang } from 'tesserang';

export const appConfig: ApplicationConfig = {
  providers: [
    provideTesserang({ brand: '#0f766e', mode: 'dark' }),
  ],
};`;
  protected readonly darkCode = `@use 'tesserang/styles/dark' as tng;

.card {
  background: #fff;
  @include tng.dark { background: #151d1f; }
}`;
  protected readonly baseStyles = `"styles": ["node_modules/tesserang/styles/tesserang-base.css", "node_modules/tesserang/styles/tesserang.css", "src/styles.css"]`;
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
