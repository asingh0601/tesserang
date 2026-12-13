import { Component, computed, inject, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { TngButton, TngCodeBlock, TngConsent, TngConsentPosition, TngConsentRecord, TngCookieConsent, TngSegmentOption, TngSegmented } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteI18n, SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './cookie-consent-page.en.json';

registerEn('cookie-consent', en);

@Component({
  imports: [TngCookieConsent, TngButton, TngSegmented, TngCodeBlock, JsonPipe, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'cookie-consent.title' | t }}</h1>
    <p class="lead" [tHtml]="'cookie-consent.lead'"></p>

    <p class="note" [tHtml]="'cookie-consent.note'"></p>

    <h2>{{ 'cookie-consent.banner.heading' | t }}</h2>
    <p [tHtml]="'cookie-consent.banner.intro'"></p>
    <web-demo [title]="'cookie-consent.banner.demo' | t" [code]="bannerCode" [ts]="bannerTs">
      <div class="stack">
        <tng-segmented [options]="positions()" [(value)]="position" [label]="'cookie-consent.banner.position' | t" />
        <tng-cookie-consent
          inline
          storageKey="docs-demo-consent"
          [position]="position()"
          policyUrl="/privacy"
          (consentChange)="last.set($event)"
        />
        <div class="row">
          <button tng-button variant="outline" size="sm" (click)="consent.reset()">{{ 'cookie-consent.banner.reset' | t }}</button>
          <button tng-button variant="outline" size="sm" (click)="consent.openPreferences()">{{ 'cookie-consent.banner.openPreferences' | t }}</button>
        </div>
      </div>
    </web-demo>

    <h2>{{ 'cookie-consent.gate.heading' | t }}</h2>
    <p [tHtml]="'cookie-consent.gate.intro'"></p>
    <web-demo [title]="'cookie-consent.gate.demo' | t" [code]="gateCode" [ts]="gateTs">
      <ul class="status">
        <li>{{ 'cookie-consent.gate.analytics' | t }} <strong>{{ (analytics() ? 'cookie-consent.gate.allowed' : 'cookie-consent.gate.notAllowed') | t }}</strong></li>
        <li>{{ 'cookie-consent.gate.marketing' | t }} <strong>{{ (marketing() ? 'cookie-consent.gate.allowed' : 'cookie-consent.gate.notAllowed') | t }}</strong></li>
        <li>{{ 'cookie-consent.gate.decided' | t }} <strong>{{ (consent.decided() ? 'cookie-consent.gate.yes' : 'cookie-consent.gate.no') | t }}</strong></li>
      </ul>
    </web-demo>

    <h2>{{ 'cookie-consent.saved.heading' | t }}</h2>
    <web-demo [title]="'cookie-consent.saved.demo' | t" [code]="recordCode">
      <div class="stack">
        <pre class="json">{{ consent.record() | json }}</pre>
        <p class="muted" [tHtml]="'cookie-consent.saved.last'" [tHtmlParams]="{ date: last() ? last()!.date : ('cookie-consent.saved.noneYet' | t) }"></p>
      </div>
    </web-demo>

    <h2>{{ 'cookie-consent.custom.heading' | t }}</h2>
    <p [tHtml]="'cookie-consent.custom.intro'"></p>
    <tng-code-block language="html" [code]="customCode" />

    <h2>{{ 'cookie-consent.again.heading' | t }}</h2>
    <p [tHtml]="'cookie-consent.again.intro'"></p>
    <tng-code-block language="html" [code]="versionCode" />

    <h2>{{ 'cookie-consent.notes.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'cookie-consent.notes.cookie'"></li>
      <li [tHtml]="'cookie-consent.notes.storage'"></li>
      <li>{{ 'cookie-consent.notes.server' | t }}</li>
      <li>{{ 'cookie-consent.notes.policy' | t }}</li>
    </ul>

    <h2>{{ 'cookie-consent.accessibility.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'cookie-consent.accessibility.banner'"></li>
      <li [tHtml]="'cookie-consent.accessibility.dialog'"></li>
      <li>{{ 'cookie-consent.accessibility.switch' | t }}</li>
      <li>{{ 'cookie-consent.accessibility.liveRegion' | t }}</li>
      <li [tHtml]="'cookie-consent.accessibility.small'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead, .muted { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .note { margin: 0 0 1rem; padding: 0.75rem 1rem; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface-raised); }
    .stack { display: flex; flex-direction: column; gap: 1rem; width: 100%; min-width: 0; }
    .row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .status { margin: 0; padding-left: 1.1rem; }
    .json { margin: 0; padding: 0.75rem; overflow: auto; border: 1px solid var(--tng-border); border-radius: var(--tng-radius); background: var(--tng-surface-raised); font-size: 0.8125rem; max-width: 100%; }
    .stack .muted { margin: 0; }
  `,
})
export class CookieConsentPage {
  protected readonly consent = inject(TngConsent);
  protected readonly analytics = this.consent.has('analytics');
  protected readonly marketing = this.consent.has('marketing');
  protected readonly position = signal<TngConsentPosition>('bar');
  protected readonly last = signal<TngConsentRecord | null>(null);
  private readonly site = inject(SiteI18n);
  protected readonly positions = computed<TngSegmentOption[]>(() => [
    { label: this.site.t('cookie-consent.banner.positions.bar'), value: 'bar' },
    { label: this.site.t('cookie-consent.banner.positions.card'), value: 'card' },
    { label: this.site.t('cookie-consent.banner.positions.center'), value: 'center' },
  ]);

  protected readonly bannerCode = `<tng-cookie-consent
  storageKey="my-app-consent"
  position="bar"
  policyUrl="/privacy"
  (consentChange)="onChoice($event)"
/>

<!-- anywhere: reopen the dialog -->
<button (click)="consent.openPreferences()">Cookie settings</button>
<!-- add "inline" to render in the page flow instead of fixed to the viewport -->`;
  protected readonly bannerTs = `import { TngConsent, TngConsentRecord, TngCookieConsent } from 'tesserang';

consent = inject(TngConsent);
onChoice(r: TngConsentRecord) {
  console.log(r.categories, r.version, r.date);
}`;
  protected readonly gateCode = `@if (analytics()) { <!-- inject the analytics script --> }`;
  protected readonly gateTs = `import { TngConsent } from 'tesserang';

readonly analytics = inject(TngConsent).has('analytics');   // Signal<boolean>

constructor() {
  effect(() => {
    if (this.analytics()) loadAnalyticsScript();
  });
}`;
  protected readonly recordCode = `<!-- consentChange emits and TngConsent.record() holds: -->
{ "categories": { "necessary": true, "analytics": false }, "version": 1, "date": "2026-12-13T09:30:00.000Z" }`;
  protected readonly customCode = `<tng-cookie-consent
  [categories]="categories"
  title="Votre vie privée"
  description="Nous utilisons des cookies..."
  rejectLabel="Tout refuser"
  acceptLabel="Tout accepter"
  customiseLabel="Personnaliser"
  saveLabel="Enregistrer"
  preferencesTitle="Préférences"
  requiredLabel="Toujours actif"
  closeLabel="Fermer"
  savedMessage="Vos choix ont été enregistrés."
/>

categories: TngConsentCategory[] = [
  { id: 'necessary', label: 'Nécessaires', description: 'Indispensables au site.', required: true },
  { id: 'analytics', label: 'Mesure d’audience', description: 'Statistiques anonymes.' },
  { id: 'comfort', label: 'Confort', description: 'Mémorise vos réglages.', defaultOn: true },
];`;
  protected readonly versionCode = `<tng-cookie-consent [version]="2" />   <!-- was 1: everyone is asked again -->`;
}
