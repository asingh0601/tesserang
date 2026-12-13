import { Component, inject, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { TngButton, TngCodeBlock, TngConsent, TngConsentPosition, TngConsentRecord, TngCookieConsent, TngSegmentOption, TngSegmented } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngCookieConsent, TngButton, TngSegmented, TngCodeBlock, JsonPipe, DemoBlock],
  template: `
    <h1>Cookie consent</h1>
    <p class="lead">
      A consent banner with a preferences dialog. The choice is saved in <code>localStorage</code> (and optionally a cookie), a root service tells
      the rest of the app what was allowed, and a new <code>version</code> asks again.
    </p>

    <p class="note">
      <strong>Fair by design.</strong> <em>Reject non-essential</em> and <em>Accept all</em> are the same size, weight and colour, side by side. The
      banner never blocks the page, nothing is switched on unless you set <code>defaultOn</code>, and closing the preferences dialog without saving
      counts as no choice. This is a technical aid, not legal advice: the wording and the categories must match what your site really does.
    </p>

    <h2>Banner and preferences</h2>
    <p>
      These demos render the banner <strong>inline</strong> (<code>inline</code>) so it does not stick to the bottom of this page; in your app leave
      it off and the banner is fixed to the viewport. The demo saves under its own key, <code>docs-demo-consent</code>.
    </p>
    <web-demo title="Banner, Customise and Save choices" [code]="bannerCode" [ts]="bannerTs">
      <div class="stack">
        <tng-segmented [options]="positions" [(value)]="position" label="Position" />
        <tng-cookie-consent
          inline
          storageKey="docs-demo-consent"
          [position]="position()"
          policyUrl="/privacy"
          (consentChange)="last.set($event)"
        />
        <div class="row">
          <button tng-button variant="outline" size="sm" (click)="consent.reset()">Reset (ask again)</button>
          <button tng-button variant="outline" size="sm" (click)="consent.openPreferences()">Open preferences</button>
        </div>
      </div>
    </web-demo>

    <h2>Gate scripts on the choice</h2>
    <p>
      <code>TngConsent.has('analytics')</code> returns a signal. Load a script, or start a tracker, only while it is true. It is always false before
      a choice. Accept or reject above and watch these lines.
    </p>
    <web-demo title="TngConsent.has()" [code]="gateCode" [ts]="gateTs">
      <ul class="status">
        <li>Analytics script: <strong>{{ analytics() ? 'allowed, would load' : 'not allowed' }}</strong></li>
        <li>Marketing pixel: <strong>{{ marketing() ? 'allowed, would load' : 'not allowed' }}</strong></li>
        <li>Has the visitor decided? <strong>{{ consent.decided() ? 'yes' : 'no' }}</strong></li>
      </ul>
    </web-demo>

    <h2>What is saved</h2>
    <web-demo title="consentChange and the stored record" [code]="recordCode">
      <div class="stack">
        <pre class="json">{{ consent.record() | json }}</pre>
        <p class="muted">Last <code>consentChange</code> event: {{ last() ? last()!.date : 'none yet' }}</p>
      </div>
    </web-demo>

    <h2>Your own categories and text</h2>
    <p>
      Every visible string is an input with an English default, so translating is a matter of binding. Mark strictly necessary categories
      <code>required</code>; they are shown switched on and locked.
    </p>
    <tng-code-block language="html" [code]="customCode" />

    <h2>Asking again</h2>
    <p>
      Raise <code>version</code> whenever you add a category or change what you do with data. A choice made under an older version is ignored, the
      banner opens again and <code>TngConsent.has()</code> stays false until the visitor chooses. <code>TngConsent.reset()</code> does the same on
      demand, and <code>TngConsent.openPreferences()</code> opens the dialog from a footer link such as "Cookie settings".
    </p>
    <tng-code-block language="html" [code]="versionCode" />

    <h2>Cookie, SSR and storage notes</h2>
    <ul>
      <li>Set <code>cookieName</code> to also write the choice to a cookie (path <code>/</code>, <code>SameSite=Lax</code>, <code>Secure</code> on https) for servers that need to read it. <code>cookieDays</code> sets its lifetime.</li>
      <li>Storage is read in a <code>try/catch</code>: if <code>localStorage</code> is blocked, the choice still applies for the visit and the cookie, if any, is the fallback source.</li>
      <li>On the server nothing is read or written, so the banner is not in the server-rendered HTML; it appears after hydration only for visitors who have not chosen.</li>
      <li>The policy link accepts only http, https, mailto, tel and relative addresses.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The banner is a <code>region</code> named by its title. It is <strong>non-modal</strong> and does not take focus, so it never traps a keyboard or screen reader user.</li>
      <li>The preferences dialog is modal: focus moves inside, <kbd>Tab</kbd> and <kbd>Shift</kbd>+<kbd>Tab</kbd> stay inside, <kbd>Escape</kbd> closes it without saving and focus returns to the <em>Customise</em> button.</li>
      <li>Each category is a labelled switch; a required category is announced as disabled and on.</li>
      <li>After a choice a polite live region says that it was saved, and focus returns to where it was before the banner appeared.</li>
      <li>On screens up to 640px wide the buttons stack and stretch to the full width. Entrance animation is off under <code>prefers-reduced-motion</code>.</li>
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
  protected readonly positions: TngSegmentOption[] = [
    { label: 'Bar', value: 'bar' },
    { label: 'Card', value: 'card' },
    { label: 'Centre', value: 'center' },
  ];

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
