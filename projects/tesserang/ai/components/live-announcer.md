# Live announcer

> Announce messages to screen readers through a shared live region.

- Docs page: https://tesserang.dev/live-announcer
- Category: Display
- Usage: `inject(TngLiveAnnouncer)`
- Classes: `TngLiveAnnouncer`
- Import from: `tesserang`

## Overview

Tell screen reader users what changed without moving focus. `TngLiveAnnouncer` keeps one visually hidden live region (created the first time it is needed), queues messages so none is lost, repeats the same text when asked to, and clears itself.

## When to use

Use live announcer when you need this: announce messages to screen readers through a shared live region.

## When not to use

Prefer a native element when the browser already gives you the control and you need no styling or behaviour beyond it.

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngLiveAnnouncer } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<button tng-button (click)="save()">Save draft</button>
<button tng-button variant="danger" (click)="lost()">Connection lost</button>

<!-- show what was announced to sighted users too -->
<ol>
  @for (h of announcer.history(); track h.id) {
    <li>{{ h.politeness }}: {{ h.message }}</li>
  }
</ol>
```

```ts
import { Component } from '@angular/core';
import { TngButton } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngButton],
  template: `
    <button tng-button (click)="save()">Save draft</button>
    <button tng-button variant="danger" (click)="lost()">Connection lost</button>

    <!-- show what was announced to sighted users too -->
    <ol>
    @for (h of announcer.history(); track h.id) {
      <li>{{ h.politeness }}: {{ h.message }}</li>
    }
    </ol>
  `,
})
export class Example {
  protected save(): void {
    // your code
  }
  protected lost(): void {
    // your code
  }
}
```

## More examples

### The tngAnnounce directive

```html
<button tng-button (click)="add()">Add to cart</button>
<span [tngAnnounce]="status()">{{ status() || 'Cart is empty' }}</span>

<!-- assertive, and also announce the value it starts with -->
<p [tngAnnounce]="error()" tngAnnouncePoliteness="assertive" tngAnnounceInitial>{{ error() }}</p>
```

```ts
status = signal('');

add() {
  this.count++;
  this.status.set(this.count === 1 ? '1 item in your cart' : this.count + ' items in your cart');
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngLiveAnnouncer

Import: `import { TngLiveAnnouncer } from 'tesserang';`

Speaks messages to screen readers through one shared, visually hidden live region that is created on first use. Messages queue (each stays alone in the region for a moment so none is lost), the same text twice in a row is still announced, the region is emptied again after a delay, and nothing touches the document on the server.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `message` | `string` | `''` | The text to announce. Each change to a non-empty value is announced. |
| `politeness` | `TngAnnouncePoliteness` | `'polite'` | `polite` (default) or `assertive`. |
| `announceInitial` | `boolean` | `false` | Also announce the value the directive starts with. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `polite` | `(message: string, options: Omit<TngAnnounceOptions, 'politeness'> = {}): void` | Announces a message politely: it is spoken after what the screen reader is saying now. |
| `assertive` | `(message: string, options: Omit<TngAnnounceOptions, 'politeness'> = {}): void` | Announces a message assertively: it interrupts the screen reader. Use it for errors only. |
| `announce` | `(message: string, options: TngAnnounceOptions = {}): void` | Queues a message for the live region. Empty or blank messages are ignored. |
| `prepare` | `(): void` | Creates the live region now, so the first real message is not the one that adds it to the page. |
| `clear` | `(): void` | Empties the live regions and drops every message still waiting. |
| `clearHistory` | `(): void` | Forgets the messages listed in `history`. |

## Accessibility and keyboard

- A `role="status"` (polite) and a `role="alert"` (assertive) region are added to `body` on first use. They are clipped to one pixel instead of hidden with `display:none`, so assistive technology still reads them.
- A message stays alone in its region for 150 ms before the next queued one replaces it, so a burst is heard in order. Pass `replace: true` to drop what is still waiting (the sortable list does this for rapid keyboard moves).
- The region is emptied four seconds after the last message. The delays, the history size and the queue size come from `TNG_LIVE_ANNOUNCER_CONFIG`.
- TngLiveAnnouncer: Speaks messages to screen readers through one shared, visually hidden live region that is created on first use.
- TngLiveAnnouncer: Messages queue (each stays alone in the region for a moment so none is lost), the same text twice in a row is still announced, the region is emptied again after a delay, and nothing touches the document on the server.

## Gotchas

- `TngLiveAnnouncer` is a service provided in root: use `inject(TngLiveAnnouncer)`, do not add it to `providers`.

---

Source of truth: https://tesserang.dev/live-announcer (this file is generated by `tools/gen-llm.mjs`).
