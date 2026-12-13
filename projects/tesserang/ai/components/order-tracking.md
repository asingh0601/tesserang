# Order tracking

> A shipment timeline with status, dates and carrier events.

- Docs page: https://tesserang.dev/order-tracking
- Category: Display
- Selectors: `tng-order-tracking`
- Classes: `TngOrderTracking`
- Import from: `tesserang`

## Overview

A shipment timeline: ordered, packed, shipped, out for delivery and delivered, or a delivery exception or return, with the estimated delivery and the carrier's events with time and place. It is horizontal in wide spaces, vertical below 36rem of width, and announces status changes to screen readers.

## When to use

Use order tracking when you need this: a shipment timeline with status, dates and carrier events.

## When not to use

If this is not quite what you need, look at: [Activity feed](https://tesserang.dev/components/activity-feed.md) (a step by step history of what happened and who did it); [Badge and divider](https://tesserang.dev/components/badge.md) (counts, status dots and section dividers); [Changelog](https://tesserang.dev/components/changelog.md) (a release notes timeline with versions, change types and filters); [Status banner](https://tesserang.dev/components/status-banner.md) (a site wide banner for incidents, maintenance and news).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngOrderTracking } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-order-tracking status="shipped" [events]="events" estimatedDelivery="2026-12-18" carrier="DHL" trackingNumber="JD0146000030" />
```

```ts
import { Component } from '@angular/core';
import { TngOrderTracking } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngOrderTracking],
  template: `
    <tng-order-tracking status="shipped" [events]="events" estimatedDelivery="2026-12-18" carrier="DHL" trackingNumber="JD0146000030" />
  `,
})
export class Example {
  protected readonly events = []; // your data
}
```

## More examples

### In transit

```html
<tng-order-tracking
  [status]="status()"
  [events]="events"
  estimatedDelivery="2026-12-18"
  carrier="DHL Express"
  trackingNumber="JD014600003018"
  timeZone="UTC" />
```

```ts
import { Component, computed, signal } from '@angular/core';
import { TngOrderStatus, TngOrderTracking, TngTrackingEvent } from 'tesserang';

@Component({
  imports: [TngOrderTracking],
  template: `<tng-order-tracking [status]="status()" [events]="shown()" estimatedDelivery="2026-12-18" carrier="DHL Express" />`,
})
export class Shipment {
  status = signal<TngOrderStatus>('shipped');
  events: TngTrackingEvent[] = [
    { time: '2026-12-10T09:02:00Z', title: 'Order placed', status: 'ordered' },
    { time: '2026-12-11T08:10:00Z', title: 'Picked up by the carrier', status: 'shipped', location: 'Leipzig, DE' },
    // an event without a status only appears in the history
    { time: '2026-12-12T11:45:00Z', title: 'Arrived at the sorting hub', location: 'Cologne, DE' },
  ];
}
```

### Delivery exception

```html
<tng-order-tracking status="exception" [events]="exceptionEvents" estimatedDelivery="2026-12-19" carrier="Parcel Co" />
```

### Delivered, steps only, with translated labels

```html
<tng-order-tracking status="delivered" [events]="events" [showEvents]="false" locale="de-DE"
  ariaLabel="Sendungsverlauf"
  [labels]="{ ordered: 'Bestellt', packed: 'Verpackt', shipped: 'Versendet', outForDelivery: 'In Zustellung', delivered: 'Zugestellt' }" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngOrderTracking (`tng-order-tracking`)

Import: `import { TngOrderTracking } from 'tesserang';`

A shipment timeline: the steps ordered, packed, shipped, out for delivery and delivered (or a delivery exception or return), the estimated delivery and the carrier's events with time and place. It is horizontal in wide spaces and vertical below 36rem of width, and a live region announces status changes.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `status` | `TngOrderStatus` | `'ordered'` | The current shipment status. |
| `events` | `readonly TngTrackingEvent[]` | `[]` | Carrier events (any order); they give each step its date and fill the history. |
| `estimatedDelivery` | `Date \| string \| number` |  | The expected delivery day: a `Date`, a timestamp or an ISO string. |
| `carrier` | `string` |  | Name of the carrier. |
| `trackingNumber` | `string` |  | The carrier's tracking number. |
| `showMeta` | `boolean` | `true` | Shows the estimated delivery, carrier and tracking number above the steps. |
| `showEvents` | `boolean` | `true` | Shows the history of carrier events below the steps. |
| `newestFirst` | `boolean` | `true` | Lists the newest event first. |
| `locale` | `string` |  | Locale tag for dates. Defaults to the `lang` of the page, then `en-US`. |
| `timeZone` | `string` |  | IANA time zone for the dates (`Europe/Berlin`); defaults to the viewer's. |
| `ariaLabel` | `string` | `'Shipment progress'` | Accessible name of the list of steps. |
| `labels` | `Partial<TngOrderTrackingLabels>` | `{}` | Replaces some of the texts (partial object). |

## Accessibility and keyboard

- The steps are an ordered list; the current one has `aria-current="step"` and every step carries a visually hidden state (completed, current step, not yet reached), so state is never shown by colour alone.
- When `status` changes after the first render, a polite live region announces it (`labels.changed`).
- Each step shows the date of its first event with that `status`. Events without a status only appear in the history. Dates are real `` elements and use `locale` and `timeZone`.
- For an exception or a return the path stops at the last step reached and the problem is drawn in the danger colour with an icon, not just a colour.
- Layout follows the width of the container, not the screen. Colours come from `--tng-*` tokens, so dark mode follows the theme; the pulse animation stops with reduced motion.
- TngOrderTracking: It is horizontal in wide spaces and vertical below 36rem of width, and a live region announces status changes.

## Related

- [Activity feed](https://tesserang.dev/components/activity-feed.md): A step by step history of what happened and who did it.
- [Badge and divider](https://tesserang.dev/components/badge.md): Counts, status dots and section dividers.
- [Changelog](https://tesserang.dev/components/changelog.md): A release notes timeline with versions, change types and filters.
- [Status banner](https://tesserang.dev/components/status-banner.md): A site wide banner for incidents, maintenance and news.

---

Source of truth: https://tesserang.dev/order-tracking (this file is generated by `tools/gen-llm.mjs`).
