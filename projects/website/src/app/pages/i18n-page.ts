import { Component, inject } from '@angular/core';
import { TngI18n, TngLanguageSwitcher, TngTranslatePipe } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './i18n-page.en.json';

registerEn('i18n', en);

/** Translating an app with the built-in layer: no ngx-translate or Angular i18n build step. */
@Component({
  imports: [DemoBlock, TngLanguageSwitcher, TngTranslatePipe, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'i18n.title' | t }}</h1>
    <p class="lead" [tHtml]="'i18n.lead'"></p>
    <p [tHtml]="'i18n.compatible'"></p>

    <h2>{{ 'i18n.how.heading' | t }}</h2>
    <ol class="steps">
      <li><span class="n">1</span><strong>{{ 'i18n.how.provide.title' | t }}</strong><span>{{ 'i18n.how.provide.text' | t }}</span></li>
      <li><span class="n">2</span><strong>{{ 'i18n.how.switcher.title' | t }}</strong><span [tHtml]="'i18n.how.switcher.text'"></span></li>
      <li><span class="n">3</span><strong>{{ 'i18n.how.translate.title' | t }}</strong><span [tHtml]="'i18n.how.translate.text'"></span></li>
    </ol>

    <web-demo [title]="'i18n.try.title' | t" [code]="demoCode" [ts]="demoTs">
      <div class="try">
        <div class="try__bar">
          <span class="try__label">{{ 'i18n.try.language' | t }}</span>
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
        <p class="muted">{{ 'i18n.try.missing' | t }} <code>{{ 'demo.nope' | tngT }}</code></p>
      </div>
    </web-demo>

    <h2>{{ 'i18n.setup.heading' | t }}</h2>
    <web-demo [title]="'i18n.setup.jsonTitle' | t" [code]="configCode">
      <p class="muted" [tHtml]="'i18n.setup.jsonText'"></p>
    </web-demo>
    <web-demo [title]="'i18n.setup.codeTitle' | t" [code]="inlineCode">
      <p class="muted" [tHtml]="'i18n.setup.codeText'"></p>
    </web-demo>

    <h2>{{ 'i18n.adv.heading' | t }}</h2>
    <web-demo [title]="'i18n.adv.title' | t" [code]="advancedCode">
      <ul class="muted">
        <li [tHtml]="'i18n.adv.use'"></li>
        <li [tHtml]="'i18n.adv.loader'"></li>
        <li [tHtml]="'i18n.adv.ssr'"></li>
        <li [tHtml]="'i18n.adv.merge'"></li>
        <li [tHtml]="'i18n.adv.safe'"></li>
        <li [tHtml]="'i18n.adv.hooks'"></li>
        <li [tHtml]="'i18n.adv.keys'"></li>
        <li [tHtml]="'i18n.adv.migrate'"></li>
      </ul>
    </web-demo>

    <h2>{{ 'i18n.good.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'i18n.good.keys'"></li>
      <li [tHtml]="'i18n.good.format'"></li>
      <li [tHtml]="'i18n.good.stored'"></li>
      <li [tHtml]="'i18n.good.other'"></li>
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

  protected readonly advancedCode = `provideTngI18n({
  languages: [{ key: 'en', label: 'English' }, { key: 'es', label: 'Español' }],
  defaultLanguage: 'en',                       // always loaded, the fallback of t() and has()
  loader: (lang) => fetch('/i18n/' + lang + '.json?v=' + BUILD).then((r) => r.json()),  // a promise or an observable
  initialLanguage: () => inject(REQUEST_LANG, { optional: true }) ?? readCookie('lang'), // wins over the stored choice
  storageKey: null,                            // or your own key; null turns remembering off
  setHtmlLang: false,                          // you set <html lang> yourself
  missingKey: 'empty',                         // 'key' (default) or ''
  onMissingKey: (key, lang) => log.warn('missing text', key, lang),
  onLoadError: (lang, err) => log.error('could not load', lang, err),
});

await i18n.use('es');          // switches once the texts are in; i18n.switching() shows the target meanwhile
i18n.loadError();              // { language, error } of the last failure, language stays as it was
i18n.addMessages('en', { nav: { contact: 'Contact' } });   // deep merge; { replace: true } replaces`;
}
