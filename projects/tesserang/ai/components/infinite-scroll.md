# Infinite scroll

> Load more rows when the user nears the end of a list.

- Docs page: https://tesserang.dev/infinite-scroll
- Category: Data
- Selectors: `[tngInfiniteScroll]`
- Classes: `TngInfiniteScroll`
- Import from: `tesserang`

## Overview

`tngInfiniteScroll` emits `loadMore` when the end of a scroll container is within `threshold` pixels. Bind `loading` while your request runs and `disabled` when everything is loaded. It watches a 1px sentinel with an `IntersectionObserver` and uses scroll events where that is missing.

## When to use

Use infinite scroll when you need this: load more rows when the user nears the end of a list.

## When not to use

If this is not quite what you need, look at: [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngInfiniteScroll } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<div tngInfiniteScroll style="height: 320px; overflow: auto" [loading]="loading()" [disabled]="done()" (loadMore)="loadNext()">...rows...</div>
```

```ts
import { Component } from '@angular/core';
import { TngInfiniteScroll } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngInfiniteScroll],
  template: `
    <div tngInfiniteScroll style="height: 320px; overflow: auto" [loading]="loading()" [disabled]="done()" (loadMore)="loadNext()">...rows...</div>
  `,
})
export class Example {
  protected loadNext(): void {
    // your code
  }
}
```

## More examples

### A scroll container with a fake async loader

```html
<div class="scroller" tabindex="0" role="region" aria-label="Orders"
  tngInfiniteScroll
  [threshold]="120"
  [loading]="loading()"
  [disabled]="done()"
  (loadMore)="loadOrders()">
  @for (o of orders(); track o.id) {
    <div class="row">#{{o.id}} {{o.customer}}</div>
  }
  @if (loading()) { <div>Loading more orders...</div> }
</div>
```

```ts
async loadOrders() {
  this.loading.set(true);
  const page = await this.api.orders(this.next++);   // your request
  this.orders.update((l) => [...l, ...page.items]);
  this.loading.set(false);
  if (!page.hasMore) this.done.set(true);
}
// .scroller { height: 16rem; overflow-y: auto; }   (the container must have a fixed height)
```

### direction up keeps the scroll position

```html
<div #chat class="scroller" tabindex="0" role="log" aria-label="Conversation"
  tngInfiniteScroll direction="up" [threshold]="80"
  [loading]="loading()" [disabled]="done()" (loadMore)="loadOlder()">
  @for (m of messages(); track m.id) { <div class="msg">{{m.text}}</div> }
</div>
```

```ts
async loadOlder() {
  this.loading.set(true);
  const older = await this.api.messagesBefore(this.messages()[0].id);
  this.messages.update((l) => [...older, ...l]);   // prepend: the directive restores the scroll position
  this.loading.set(false);
}
// start at the newest message
afterNextRender(() => { const el = this.chat().nativeElement; el.scrollTop = el.scrollHeight; });
```

### target window

```html
<div class="feed" tngInfiniteScroll target="window" [threshold]="150"
  [loading]="loading()" [disabled]="done()" (loadMore)="next()">
  @for (p of posts(); track p) { <article>Post {{ p }}</article> }
</div>
@if (loading()) { <p role="status">Loading 5 more posts...</p> }
<footer>...</footer>
```

```ts
// the page scrolls; the footer below the list does not delay loading
async next() {
  this.loading.set(true);
  const more = await this.api.posts(this.page() + 1);
  this.posts.update((p) => [...p, ...more.items]);
  this.page.update((n) => n + 1);
  this.loading.set(false);
  if (!more.hasMore) this.done.set(true);
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngInfiniteScroll (`[tngInfiniteScroll]`)

Import: `import { TngInfiniteScroll } from 'tesserang';`

Emits `loadMore` when the user scrolls within `threshold` px of the end of a scroll container (or of the page with `target="window"`). It watches a 1px sentinel with an `IntersectionObserver` and falls back to scroll events where that is missing. Bind `loading` while your request runs: no second event is sent until it ends. Set `disabled` when there is nothing more to load. With `direction="up"` (chat style) the scroll position is kept when older items are added above.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `threshold` | `number` | `200` | Distance in px from the end at which `loadMore` fires. |
| `loading` | `boolean` | `false` | Set while the next page loads; no event is sent until it is false again. |
| `disabled` | `boolean` | `false` | Stops all events, for example when the last page has loaded. |
| `direction` | `TngInfiniteDirection` | `'down'` | `down` loads when the bottom is near; `up` when the top is near and keeps the scroll position when items are prepended. |
| `target` | `TngInfiniteTarget` | `'self'` | `self` watches the element as a scroll container; `window` watches the page scroll with this element as the list. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(loadMore)` | `void` | Emits when the end is near and nothing is loading. |

## Accessibility and keyboard

- A scroll container must be reachable with the keyboard: give it `tabindex="0"`, a role and a name (as in the demos) so `Tab` focuses it and `↑` `↓` `PgUp` `PgDn` `Home` `End` scroll it and trigger loading.
- Say what is happening: a visible "Loading more" line (the spinner is decorative) and a final "All loaded" line. A polite live region reports the count.
- Endless lists are hard to leave and to find things in. Offer a search or a "load more" button next to it for keyboard and screen reader users when the list is long; the button can call the same loader.
- The sentinel is hidden from assistive technology (`aria-hidden`).

## Gotchas

- `TngInfiniteScroll` is a directive: put `[tngInfiniteScroll]` on an element, it is not a tag of its own.

## Related

- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.

---

Source of truth: https://tesserang.dev/infinite-scroll (this file is generated by `tools/gen-llm.mjs`).
