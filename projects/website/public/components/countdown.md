# Countdown

> Count down to a date, or time a task, with callbacks.

- Docs page: https://tesserang.dev/countdown
- Category: Display
- Selectors: `tng-countdown`
- Classes: `TngCountdown`
- Import from: `tesserang`

## Overview

Count down to a date or run a timer. The time left is always computed from the clock, so the display never drifts, and rendering stops while the tab is hidden. Show it as boxes, as text or as a progress ring.

## When to use

Use countdown when you need this: count down to a date, or time a task, with callbacks.

## When not to use

If this is not quite what you need, look at: [Poll](https://tesserang.dev/components/poll.md) (a poll with single or multiple choice, results bars and a closing time); [Rating summary](https://tesserang.dev/components/rating-summary.md) (average, count and a histogram of star ratings).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCountdown } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-countdown [target]="launch" ariaLabel="Time until launch" />
```

```ts
import { Component } from '@angular/core';
import { TngCountdown } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngCountdown],
  template: `
    <tng-countdown [target]="launch" ariaLabel="Time until launch" />
  `,
})
export class Example {
  protected readonly launch = []; // your data
}
```

## More examples

### Segments to a date

```html
<tng-countdown [target]="launch" ariaLabel="Time until launch" />
<tng-countdown [target]="launch" [units]="['hours', 'minutes', 'seconds']" [showLabels]="false" />
```

```ts
launch = new Date('2027-01-15T09:00:00');   // a Date, an ISO string or epoch milliseconds
```

### Labels and plurals in another language

```html
<tng-countdown [target]="launch" locale="ru" [labels]="labels" />
```

```ts
labels = {
  days: { one: 'день', few: 'дня', many: 'дней', other: 'дня' },
  hours: { one: 'час', few: 'часа', many: 'часов', other: 'часа' },
  minutes: { one: 'минута', few: 'минуты', many: 'минут', other: 'минуты' },
  seconds: { one: 'секунда', few: 'секунды', many: 'секунд', other: 'секунды' },
};
```

### Inline text and format

```html
<p>Sale ends in <tng-countdown mode="inline" [target]="launch" /></p>
<tng-countdown mode="inline" [target]="launch" format="{d} days {h}h {m}m {s}s" />
<tng-countdown mode="inline" [duration]="90" format="{mm}:{ss}" [autoStart]="false" />
```

### Circle

```html
<tng-countdown mode="circle" [target]="soon" [total]="120" ariaLabel="Time left" />
<tng-countdown mode="circle" [target]="soon" [total]="120" [size]="96" [strokeWidth]="12" format="{m}:{ss}" />
```

### Timer with controls

```html
<tng-countdown #timer mode="circle" [duration]="20" [autoStart]="false"
  finishedText="Time is up" (tick)="last.set($event.remainingMs)" (finished)="done.set(done() + 1)" />
<button (click)="timer.start()">Start</button>
<button (click)="timer.pause()">Pause</button>
<button (click)="timer.resume()">Resume</button>
<button (click)="timer.reset()">Reset</button>
<button (click)="timer.restart()">Restart</button>
```

```ts
last = signal(0);
done = signal(0);

// tick fires about once per tickInterval seconds with { remainingMs, parts }.
```

### Finished state, finished template and count up

```html
<tng-countdown [duration]="4" finishedText="Doors are open" />
<tng-countdown [duration]="3">
  <ng-template #finished><b>Go!</b> The window is closed.</ng-template>
</tng-countdown>
<tng-countdown [target]="past" [countUp]="true" mode="inline" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCountdown (`tng-countdown`)

Import: `import { TngCountdown } from 'tesserang';`

A countdown to a date (`target`) or a timer (`duration` in seconds). It always computes the time left from the clock, so it never drifts, and it skips render work while the tab is hidden. Shown as segment boxes, inline text or a progress ring. Methods: `start`, `pause`, `resume`, `reset`, `restart`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `target` | `Date \| string \| number` | `null` | The moment to count down to: a Date, an ISO string or epoch milliseconds. |
| `duration` | `number, unknown` | `null` | Length of a timer in seconds, used when no `target` is set. |
| `mode` | `'segments' \| 'inline' \| 'circle'` | `'segments'` | Layout: segment boxes, inline text or a progress ring. |
| `format` | `string` | `''` | Text pattern for inline and circle modes, with tokens `{d} {dd} {h} {hh} {m} {mm} {s} {ss}`. Empty picks one by the time left. |
| `units` | `CountdownUnit[]` | `COUNTDOWN_UNITS` | Units shown as boxes in segments mode (the largest one absorbs the rest). |
| `labels` | `Partial<CountdownLabels>` | `null` | Unit labels by plural category, e.g. `{ days: { one: 'jour', other: 'jours' } }`. |
| `locale` | `string` | `undefined` | Locale for plural rules, such as `fr`. |
| `showLabels` | `boolean` | `true` | Shows the unit labels under the numbers in segments mode. |
| `autoStart` | `boolean` | `true` | Starts ticking as soon as the component is created. |
| `countUp` | `boolean` | `false` | After the target keeps counting up (elapsed time) instead of stopping at zero. |
| `finishedText` | `string` | `''` | Text shown when the countdown finishes (empty keeps showing zeros). |
| `finishedAnnouncement` | `string` | `'Countdown finished'` | Spoken to assistive technology when the countdown finishes. |
| `remainingLabel` | `string` | `'{time} remaining'` | Spoken every minute during the last ten minutes; `{time}` is replaced by the time left. |
| `ariaLabel` | `string` | `''` | Accessible name of the timer. |
| `tickInterval` | `number` | `1` | Seconds between `tick` events (1 or more). |
| `total` | `number, unknown` | `null` | Total seconds the ring represents (defaults to the duration, or the time left when it started). |
| `size` | `number` | `140` | Diameter of the ring in pixels. |
| `strokeWidth` | `number` | `8` | Thickness of the ring in viewBox units (out of 100). |
| `calendarDays` | `boolean` | `true` | Use local calendar days (true) or fixed 24-hour days; only matters across daylight-saving changes. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(tick)` | `TngCountdownTick` | Fires about once per `tickInterval` seconds with the time left. |
| `(finished)` | `void` | Fires once when the time reaches zero (also when the target is already past). |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#finished` | `ng-template` | Template shown instead of `finishedText` once finished: `<ng-template #finished>`. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `start` | `(): void` | Starts a timer that is idle (a `duration` timer, or when `autoStart` is off). |
| `pause` | `(): void` | Stops the clock and holds the displayed time. |
| `resume` | `(): void` | Continues after `pause`. |
| `reset` | `(): void` | Back to the starting time, stopped. |
| `restart` | `(): void` | Reset and start again. |

## Accessibility and keyboard

- The host has `role="timer"` and `aria-live="off"`, so the changing digits are never announced second by second.
- A separate polite live region speaks only at key moments: every minute during the last ten minutes ("5 minutes remaining") and when the countdown finishes. Both texts are inputs (`remainingLabel`, `finishedAnnouncement`) for translation.
- Give the timer a name with `ariaLabel`. The ring's progress animation is switched off when the user prefers reduced motion.
- On the server the first value is rendered statically; ticking starts in the browser.

## Related

- [Poll](https://tesserang.dev/components/poll.md): A poll with single or multiple choice, results bars and a closing time.
- [Rating summary](https://tesserang.dev/components/rating-summary.md): Average, count and a histogram of star ratings.

---

Source of truth: https://tesserang.dev/countdown (this file is generated by `tools/gen-llm.mjs`).
