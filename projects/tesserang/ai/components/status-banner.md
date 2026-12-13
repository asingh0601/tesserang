# Status banner

> A site wide banner for incidents, maintenance and news.

- Docs page: https://tesserang.dev/status-banner
- Category: Display
- Selectors: `tng-status-banner`
- Classes: `TngStatusBanner`
- Import from: `tesserang`

## Overview

A site-wide banner for incidents, maintenance and news. Five severities, optional action, dismissal that is remembered per announcement and a live countdown. The demos are drawn **inline** (`inline`) so nothing sticks to this page.

## When to use

Use status banner when you need this: a site wide banner for incidents, maintenance and news.

## When not to use

If this is not quite what you need, look at: [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md) (inline notices, anchored confirmations and a blocking cover with a spinner); [Badge and divider](https://tesserang.dev/components/badge.md) (counts, status dots and section dividers); [Order tracking](https://tesserang.dev/components/order-tracking.md) (a shipment timeline with status, dates and carrier events); [Skeleton, progress](https://tesserang.dev/components/skeleton.md) (loading placeholders and progress bars).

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

### Info, success, warning, danger, maintenance

```html
<tng-status-banner severity="info" title="New:">Invoices can now be exported as PDF.</tng-status-banner>
<tng-status-banner severity="success" title="Resolved:">Payments are working normally again.</tng-status-banner>
<tng-status-banner severity="warning" title="Degraded:">Searches are slower than usual.</tng-status-banner>
<tng-status-banner severity="danger" title="Outage:">Sign-in is failing for some customers.</tng-status-banner>
<tng-status-banner severity="maintenance" title="Maintenance:">Read-only between 02:00 and 02:30 UTC.</tng-status-banner>
```

### Action slot

```html
<tng-status-banner severity="warning" title="Degraded:">
  Searches are slower than usual.
  <a tngAction href="/status">View status page</a>
</tng-status-banner>
```

### Remembered per id and version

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

### Countdown to a date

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
| `title` | `string` | `''` | Bold lead-in text before the message. |
| `dismissible` | `boolean` | `false` | Shows a close button and remembers the dismissal. |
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

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `dismiss` | `(): void` | Hides the banner and, when `dismissible`, remembers it for this id and version. |

## Accessibility and keyboard

- `role="alert"` for danger and warning, `role="status"` otherwise; icons are decorative.
- The close button has an accessible name (`dismissLabel`). After dismissing, keyboard focus stays at the banner's place in the page rather than jumping to the start.
- Colours come from the theme tokens, so contrast follows the light and dark themes; the maintenance banner uses a dashed edge as well as grey.
- Text wraps on small screens and the action moves under the message.
- Danger and warning use `role="alert"`, which interrupts a screen reader; info, success and maintenance use `role="status"`, which waits politely. Colour is never the only signal: each severity has its own icon.
- With `dismissible` the close button remembers the dismissal in `localStorage` for this `id` and `version`. Publish a new announcement under a new `id`, or raise `version` to show the same banner again.
- The countdown has `role="timer"`, which is not announced on every tick; only the banner itself is.

## Related

- [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md): Inline notices, anchored confirmations and a blocking cover with a spinner.
- [Badge and divider](https://tesserang.dev/components/badge.md): Counts, status dots and section dividers.
- [Order tracking](https://tesserang.dev/components/order-tracking.md): A shipment timeline with status, dates and carrier events.
- [Skeleton, progress](https://tesserang.dev/components/skeleton.md): Loading placeholders and progress bars.

---

Source of truth: https://tesserang.dev/status-banner (this file is generated by `tools/gen-llm.mjs`).
