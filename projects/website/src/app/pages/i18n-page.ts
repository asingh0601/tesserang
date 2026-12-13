import { Component, inject } from '@angular/core';
import { TngI18n, TngLanguageSwitcher, TngTranslatePipe } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

/** Translating an app with the built-in layer: no ngx-translate or Angular i18n build step. */
@Component({
  imports: [DemoBlock, TngLanguageSwitcher, TngTranslatePipe],
  template: `
    <h1>Translation</h1>
    <p class="lead">
      A small translation layer is built in. Give it your language JSON, drop in the language switcher, and every
      <code>tngT</code> pipe or <code>t()</code> call updates when the language changes. No extra package, no build step per language.
    </p>

    <h2>How it works</h2>
    <ol class="steps">
      <li><span class="n">1</span><strong>Provide languages</strong><span>Point to your JSON files, or pass the texts in code.</span></li>
      <li><span class="n">2</span><strong>Add the switcher</strong><span><code>&lt;tng-language-switcher /&gt;</code> needs no inputs and switches the whole app.</span></li>
      <li><span class="n">3</span><strong>Translate</strong><span>Use the <code>tngT</code> pipe in templates or <code>TngI18n.t()</code> in code.</span></li>
    </ol>

    <web-demo title="Try it" [code]="demoCode" [ts]="demoTs">
      <div class="try">
        <div class="try__bar">
          <span class="try__label">Language</span>
          <tng-language-switcher />
          <span class="try__lang"><code>{{ i18n.language() }}</code></span>
        </div>
        <div class="try__card">
          <h3>{{ 'demo.title' | tngT }}</h3>
          <p>{{ 'demo.greeting' | tngT: { name: 'Asha' } }}</p>
          <p>{{ 'demo.items' | tngT: { count: 3 } }}</p>
          <div class="try__actions">
            <span class="try__btn try__btn--solid">{{ 'demo.actions.save' | tngT }}</span>
            <span class="try__btn">{{ 'demo.actions.cancel' | tngT }}</span>
          </div>
        </div>
        <p class="muted">A missing key shows the key itself: <code>{{ 'demo.nope' | tngT }}</code></p>
      </div>
    </web-demo>

    <h2>Setup</h2>
    <web-demo title="Language files from JSON" [code]="configCode">
      <p class="muted">Each file is fetched the first time that language is chosen and cached. Open this site's <code>/i18n/es.json</code> to see the format.</p>
    </web-demo>
    <web-demo title="Texts in code" [code]="inlineCode">
      <p class="muted">Good for a few labels, or merge JSON you loaded yourself with <code>addMessages()</code>.</p>
    </web-demo>

    <h2>Good to know</h2>
    <ul>
      <li>Keys are dotted paths into nested JSON (<code>demo.actions.save</code>). A missing text falls back to the default language, then to the key.</li>
      <li>Files use the ngx-translate format: nested JSON, dotted keys, and placeholders written <code ngNonBindable>{{name}}</code> that are replaced from the params object (a single <code>{{ '{name}' }}</code> also works).</li>
      <li>The choice is stored (<code>tng-language</code>) and restored on the next visit, and <code>&lt;html lang&gt;</code> follows it.</li>
      <li>Already using ngx-translate or Angular i18n? Skip <code>provideTngI18n</code> and bind the switcher yourself: <code>[languages]</code>, <code>[(value)]</code> and <code>(changed)</code>.</li>
    </ul>
  `,
  styles: `
    .steps { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 0.9rem; margin: 1rem 0 1.5rem; padding: 0; list-style: none; }
    .steps li { display: flex; flex-direction: column; gap: 0.35rem; padding: 1rem 1.1rem; border: 1px solid var(--tng-border); border-radius: 14px; background: var(--tng-surface); font-size: 0.9rem; color: var(--tng-text-muted); }
    .steps strong { color: var(--tng-text); font-size: 1rem; }
    .n { display: inline-grid; place-items: center; width: 1.6rem; height: 1.6rem; border-radius: 50%; background: var(--tng-primary); color: #fff; font-size: 0.8rem; font-weight: 700; }
    .try { display: flex; flex-direction: column; gap: 0.9rem; width: 100%; }
    .try__bar { display: flex; align-items: center; gap: 0.75rem; }
    .try__label { color: var(--tng-text-muted); font-size: 0.8rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; }
    .try__lang { margin-left: auto; font-size: 0.8rem; }
    .try__card { padding: 1.1rem 1.25rem; border: 1px solid var(--tng-border); border-radius: 14px; background: var(--tng-surface); box-shadow: 0 1px 2px rgb(0 0 0 / 0.06); }
    .try__card h3 { margin: 0 0 0.5rem; font-family: var(--web-display); }
    .try__card p { margin: 0 0 0.35rem; }
    .try__actions { display: flex; gap: 0.5rem; margin-top: 0.9rem; }
    .try__btn { padding: 0.4rem 0.9rem; border: 1px solid var(--tng-border); border-radius: 8px; font-size: 0.85rem; font-weight: 600; }
    .try__btn--solid { border-color: var(--tng-primary); background: var(--tng-primary); color: #fff; }
    .muted { margin: 0; font-size: 0.85rem; }
  `,
})
export class I18nPage {
  protected readonly i18n = inject(TngI18n);

  protected readonly demoCode = `<tng-language-switcher />

<h3>{{ 'demo.title' | tngT }}</h3>
<p>{{ 'demo.greeting' | tngT: { name: 'Asha' } }}</p>
<p>{{ 'demo.items' | tngT: { count: 3 } }}</p>`;

  protected readonly demoTs = `import { Component, inject } from '@angular/core';
import { TngI18n, TngLanguageSwitcher, TngTranslatePipe } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngLanguageSwitcher, TngTranslatePipe],
  template: \`...\`,
})
export class Example {
  private readonly i18n = inject(TngI18n);

  // in code: reactive, so use it inside computed() or a template
  protected readonly title = () => this.i18n.t('demo.title');
}`;

  protected readonly configCode = `// app.config.ts
import { provideTngI18n } from 'tesserang';

export const appConfig = {
  providers: [
    provideTngI18n({
      languages: [
        { key: 'en', label: 'English' },
        { key: 'es', label: 'Español' },
      ],
      defaultLanguage: 'en',
      url: (lang) => '/i18n/' + lang + '.json',
    }),
  ],
};

// public/i18n/es.json
{ "demo": { "greeting": "Hola {{name}}", "actions": { "save": "Guardar" } } }`;

  protected readonly inlineCode = `provideTngI18n({
  languages: [{ key: 'en', label: 'English' }, { key: 'es', label: 'Español' }],
  messages: {
    en: { hello: 'Hello {{name}}' },
    es: { hello: 'Hola {{name}}' },
  },
});

// later, add or merge texts for a language
inject(TngI18n).addMessages('es', { bye: 'Adiós' });`;
}
