# Status banner

> A site wide banner for incidents, maintenance and news.

- Docs page: https://tesserang.dev/status-banner
- Category: Display
- Selectors: `tng-status-banner`
- Classes: `TngStatusBanner`
- Import from: `tesserang`

## When to use

Use status banner when you need this: a site wide banner for incidents, maintenance and news.

## When not to use

If this is not quite what you need, look at: [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md) (inline notices, anchored confirmations and a blocking cover with a spinner); [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md) (tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button); [Badge and divider](https://tesserang.dev/components/badge.md) (counts, status dots and section dividers); [Order tracking](https://tesserang.dev/components/order-tracking.md) (a shipment timeline with status, dates and carrier events).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngStatusBanner } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-status-banner severity="info" title="New:">Invoices can now be exported as PDF.</tng-status-banner>
```

```ts
import { Component } from '@angular/core';
import { TngStatusBanner } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngStatusBanner],
  template: `
    <tng-status-banner severity="info" title="New:">Invoices can now be exported as PDF.</tng-status-banner>
  `,
})
export class Example {}
```

## More examples

### status-banner.severities.demo

```html
<tng-status-banner severity="info" title="New:">Invoices can now be exported as PDF.</tng-status-banner>
<tng-status-banner severity="success" title="Resolved:">Payments are working normally again.</tng-status-banner>
<tng-status-banner severity="warning" title="Degraded:">Searches are slower than usual.</tng-status-banner>
<tng-status-banner severity="danger" title="Outage:">Sign-in is failing for some customers.</tng-status-banner>
<tng-status-banner severity="maintenance" title="Maintenance:">Read-only between 02:00 and 02:30 UTC.</tng-status-banner>
```

### status-banner.action.demo

```html
<tng-status-banner severity="warning" title="Degraded:">
  Searches are slower than usual.
  <a tngAction href="/status">View status page</a>
</tng-status-banner>
```

### status-banner.dismiss.demo

```html
<tng-status-banner
  severity="info"
  title="Heads up:"
  dismissible
  id="office-closed-2026-12"
  [version]="1"
  (dismissed)="analytics.track('banner dismissed')"
>
  Our office is closed on Monday.
</tng-status-banner>
```

### status-banner.countdown.demo

```html
<tng-status-banner
  severity="maintenance"
  title="Planned maintenance."
  [until]="start"
  countdownText="Starts in {time}."
  endedText="Maintenance has started."
>
  The app will be read-only for about 30 minutes.
</tng-status-banner>
```

```ts
start = new Date('2026-12-20T02:00:00Z');   // a Date, a timestamp or an ISO string
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngStatusBanner (`tng-status-banner`)

Import: `import { TngStatusBanner } from 'tesserang';`

A site-wide banner for status messages such as an outage or planned maintenance. Project the message as content, and an optional action (a link or button) with the `tngAction` attribute. Danger and warning use `role="alert"`, the others `role="status"`. `dismissible` plus a stable `id` and `version` remembers the dismissal in localStorage; a new `version` shows the banner again. `until` adds a live countdown whose text comes from `countdownText`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `severity` | `TngStatusSeverity` | `'info'` | Colour, icon and role: info, success, warning, danger or maintenance. |
| `icon` | `string` | `''` | Name of a `tng-icon` to show instead of the built-in icon of the severity (for example `lucide:flask-conical`). |
| `title` | `string` | `''` | Bold lead-in text before the message. |
| `dismissible` | `boolean` | `false` | Shows a close button. The dismissal is remembered in localStorage unless `remember` is false. |
| `remember` | `boolean` | `true` | Whether a dismissal is stored. False hides the banner for this visit only and writes nothing to storage. |
| `snoozeDays` | `number` | `0` | Days a dismissal lasts; the banner comes back afterwards. 0 (default) means until `version` changes. |
| `storageKey` | `string` | `'tng-status-banner'` | localStorage key that holds the dismissed banners. |
| `id` | `string` | `'default'` | Identifies this banner in storage; use a different id for each announcement. |
| `version` | `string \| number` | `1` | Raise it to show a dismissed banner again, for example when the message changes. |
| `sticky` | `boolean` | `false` | Stay at the top of the viewport while the page scrolls. |
| `inline` | `boolean` | `false` | Draw as a bordered card in the page flow (for demos and previews); overrides `sticky`. |
| `until` | `Date \| string \| number` | `null` | Date to count down to: a Date, a timestamp in ms or an ISO string. |
| `countdownText` | `string` | `'Starts in {time}'` | Text of the countdown; `{time}` is replaced by the remaining time, for example `Starts in {time}`. |
| `endedText` | `string` | `''` | Text shown once the countdown has reached zero; nothing when empty. |
| `locale` | `string` | `''` | Language for the numbers and units of the countdown. The browser language when empty. |
| `dismissLabel` | `string` | `'Dismiss'` | Accessible label of the close button. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(dismissed)` | `void` | Emits when the visitor dismisses the banner. |
| `(countdownEnded)` | `void` | Emits once when the countdown given by `until` reaches zero. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `dismiss` | `(): void` | Hides the banner and, when `dismissible`, remembers it for this id and version. |

## Related

- [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md): Inline notices, anchored confirmations and a blocking cover with a spinner.
- [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md): Tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button.
- [Badge and divider](https://tesserang.dev/components/badge.md): Counts, status dots and section dividers.
- [Order tracking](https://tesserang.dev/components/order-tracking.md): A shipment timeline with status, dates and carrier events.

---

Source of truth: https://tesserang.dev/status-banner (this file is generated by `tools/gen-llm.mjs`).
