# Cookie consent

> A consent banner with categories and a saved choice.

- Docs page: https://tesserang.dev/cookie-consent
- Category: Overlay
- Selectors: `tng-cookie-consent`
- Classes: `TngCookieConsent`
- Import from: `tesserang`

## When to use

Use cookie consent when you need this: a consent banner with categories and a saved choice.

## When not to use

If this is not quite what you need, look at: [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md) (tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCookieConsent } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-cookie-consent
  storageKey="my-app-consent"
  position="bar"
  policyUrl="/privacy"
  (consentChange)="onChoice($event)"
/>
```

```ts
import { Component } from '@angular/core';
import { TngCookieConsent } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngCookieConsent],
  template: `
    <tng-cookie-consent
    storageKey="my-app-consent"
    position="bar"
    policyUrl="/privacy"
    (consentChange)="onChoice($event)"
    />
  `,
})
export class Example {
  protected onChoice(): void {
    // your code
  }
}
```

## More examples

### cookie-consent.banner.demo

```html
<tng-cookie-consent
  storageKey="my-app-consent"
  position="bar"
  policyUrl="/privacy"
  (consentChange)="onChoice($event)"
/>

<!-- anywhere: reopen the dialog -->
<button (click)="consent.openPreferences()">Cookie settings</button>
<!-- add "inline" to render in the page flow instead of fixed to the viewport -->
```

```ts
import { TngConsent, TngConsentRecord, TngCookieConsent } from 'tesserang';

consent = inject(TngConsent);
onChoice(r: TngConsentRecord) {
  console.log(r.categories, r.version, r.date);
}
```

### cookie-consent.gate.demo

```html
@if (analytics()) { <!-- inject the analytics script --> }
```

```ts
import { TngConsent } from 'tesserang';

readonly analytics = inject(TngConsent).has('analytics');   // Signal<boolean>

constructor() {
  effect(() => {
    if (this.analytics()) loadAnalyticsScript();
  });
}
```

### cookie-consent.saved.demo

```html
<!-- consentChange emits and TngConsent.record() holds: -->
{ "categories": { "necessary": true, "analytics": false }, "version": 1, "date": "2026-12-13T09:30:00.000Z" }
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCookieConsent (`tng-cookie-consent`)

Import: `import { TngCookieConsent } from 'tesserang';`

A cookie consent banner with a preferences dialog. It appears until the visitor chooses and then remembers the choice in localStorage (and optionally a cookie); change `version` to ask again. Designed without dark patterns: "Reject non-essential" and "Accept all" are the same size, weight and colour, the banner never blocks the page, nothing is pre-selected except what you mark `defaultOn`, and closing the preferences dialog without saving counts as no choice. The banner is non-modal and does not take focus; the preferences dialog is modal, traps focus, closes on Escape and returns focus to the button that opened it. Read the result through the `TngConsent` service.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `categories` | `TngConsentCategory[]` | `TNG_DEFAULT_CONSENT_CATEGORIES` | Categories shown in the preferences dialog. Mark strictly necessary ones `required`. Defaults to necessary, preferences, analytics and marketing. |
| `storageKey` | `string` | `'tng-consent'` | localStorage key the choice is saved under. |
| `storage` | `TngConsentStorage` | `null` | Your own place to keep the choice (see {@link tngPlainConsentStorage}); replaces localStorage and the cookie. |
| `cookieName` | `string` | `''` | Also write the choice to a cookie with this name (for servers that read it). Empty (default) writes none. |
| `cookieDays` | `number` | `180` | Lifetime of the optional cookie in days. |
| `version` | `string \| number` | `1` | Consent version; raising it discards an older saved choice and asks again. |
| `position` | `TngConsentPosition` | `'bar'` | Where the banner sits: bar (full width at the bottom), card (bottom-left) or center. |
| `inline` | `boolean` | `false` | Render in the page flow instead of fixed to the viewport, for demos and previews. |
| `title` | `string` | `'We value your privacy'` | Banner heading. |
| `description` | `unknown` | `DEFAULT_DESCRIPTION` | Banner text. |
| `policyUrl` | `string` | `''` | Address of the privacy or cookie policy; the link is hidden when empty. Only http, https, mailto, tel and relative addresses are used. |
| `policyLabel` | `string` | `'Read our cookie policy'` | Text of the policy link. |
| `rejectLabel` | `string` | `'Reject non-essential'` | Label of the button that refuses everything except required categories. |
| `acceptLabel` | `string` | `'Accept all'` | Label of the button that allows every category. |
| `customiseLabel` | `string` | `'Customise'` | Label of the button that opens the preferences dialog. |
| `saveLabel` | `string` | `'Save choices'` | Label of the button that saves the switches in the preferences dialog. |
| `preferencesTitle` | `string` | `'Cookie preferences'` | Title of the preferences dialog. |
| `preferencesDescription` | `unknown` | `DEFAULT_PREFS_DESCRIPTION` | Intro text of the preferences dialog. |
| `requiredLabel` | `string` | `'Always active'` | Text beside the switch of a required category. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the dialog close button. |
| `savedMessage` | `unknown` | `DEFAULT_SAVED_MESSAGE` | Screen reader message announced after a choice is saved. |
| `renderOnServer` | `boolean` | `false` | Draws the bar on the server (and in the first browser render, so hydration matches) before the visitor's choice is known, so a bar that is part of the first paint does not shift the layout later. The browser then closes it when a valid choice exists. Hide it before first paint with an inline script that sets the attribute named by `answeredAttribute` on `<html>` when the choice is already stored. |
| `answeredAttribute` | `string` | `'data-tng-consent-answered'` | Name of the attribute on `<html>` that hides a server-drawn bar while it is present (default `data-tng-consent-answered`). The component sets it once a choice exists and removes it on reset. For another name add `:root[name] .tng-consent--ssr { display: none }` to your styles. |
| `showDeclinedNotice` | `boolean` | `false` | After a refusal, keeps a small notice with an Accept button on screen (so the visitor can change their mind in one click). |
| `declinedText` | `unknown` | `DEFAULT_DECLINED` | Text of the notice shown after a refusal. |
| `declinedActionLabel` | `string` | `'Accept'` | Label of the button in the notice shown after a refusal. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(open)]` | `boolean` | `false` | Whether the banner is showing. It opens by itself when there is no valid saved choice and closes after a choice. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(consentChange)` | `TngConsentRecord` | Emits the saved choice after the visitor accepts, rejects or saves. |
| `(accepted)` | `TngConsentRecord` | Emits the saved choice when the visitor allows at least one optional category (accept all, or saved switches). |
| `(declined)` | `TngConsentRecord` | Emits the saved choice when the visitor allows no optional category (reject, or all switches off). Use it to clear storage you own. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `openPreferences` | `(): void` | Opens the preferences dialog (the Customise button does the same). |
| `acceptAll` | `(): void` | Allows every category and saves. |
| `rejectNonEssential` | `(): void` | Allows only the required categories and saves. |
| `saveChoices` | `(): void` | Saves the switches as set in the preferences dialog. |

## Accessibility and keyboard

- TngCookieConsent: The banner is non-modal and does not take focus; the preferences dialog is modal, traps focus, closes on Escape and returns focus to the button that opened it.

## Related

- [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md): Tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button.

---

Source of truth: https://tesserang.dev/cookie-consent (this file is generated by `tools/gen-llm.mjs`).
