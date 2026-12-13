# Masonry

> A column layout that packs items of different heights.

- Docs page: https://tesserang.dev/masonry
- Category: Layout
- Selectors: `tng-masonry`
- Classes: `TngMasonry`
- Import from: `tesserang`

## Overview

`tng-masonry` packs items of different heights into columns without gaps: each direct child goes into the shortest column, in DOM order. Heights are measured with a `ResizeObserver`, so text that wraps and images that finish loading move their neighbours without any code from you. Before the script runs, and on the server, the items simply stack in one column.

## When to use

Use masonry when you need this: a column layout that packs items of different heights.

## When not to use

If this is not quite what you need, look at: [Dashboard grid](https://tesserang.dev/components/dashboard-grid.md) (a grid of widgets you drag and resize, with layout save and restore); [Page blocks](https://tesserang.dev/components/site-blocks.md) (hero, feature grid, FAQ, testimonials, footer and a docs layout); [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export); [Print report](https://tesserang.dev/components/print-report.md) (a paged layout with headers, footers and page breaks for printing).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngMasonry } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-masonry />
```

```ts
import { Component } from '@angular/core';
import { TngMasonry } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngMasonry],
  template: `
    <tng-masonry />
  `,
})
export class Example {}
```

## More examples

### Fixed number of columns

```html
<tng-masonry [columns]="3" [gap]="14">
  @for (t of items(); track t.id) {
    <article class="tile">
      <h3>{{ t.title }}</h3>
      <p>{{ t.body }}</p>
    </article>
  }
</tng-masonry>
```

```ts
items = signal<Note[]>(notes);
// no margins on the items; the gap input spaces both rows and columns
```

### Responsive with a breakpoint map

```html
<tng-masonry [columns]="responsive" [gap]="12">
  @for (t of items(); track t.id) { <article class="tile">...</article> }
</tng-masonry>
```

```ts
// keys are the minimum width of the masonry element itself, in px
```

### Images without dimensions

```html
<tng-masonry [columns]="photoCols" [gap]="10">
  @for (p of photos; track p.id) {
    <figure>
      <img [src]="p.src" [alt]="p.label" />   <!-- no width or height needed -->
      <figcaption>{{ p.label }}</figcaption>
    </figure>
  }
</tng-masonry>
```

```ts
// img { display: block; width: 100%; height: auto; }
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngMasonry (`tng-masonry`)

Import: `import { TngMasonry } from 'tesserang';`

A column layout for items of different heights. Each direct child is placed into the shortest column, in DOM order, so the order of the DOM and of the tab key is not the same as the visual reading order (see the docs). On the server and before the script runs the items stack in one column. Items should not have their own margins; use `gap`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `TngMasonryColumns, TngMasonryColumns \| string` | `3` | Number of columns, or a map of minimum container width in px to columns, for example `{ 0: 1, 640: 2, 1024: 3 }`. |
| `gap` | `number` | `16` | Space between items and columns in px. |

## Accessibility and keyboard

- The items are placed by position (`transform`), not moved in the DOM. The Tab key and screen readers therefore follow the order of your markup, while the eye reads down each column. For a list of cards with links this means that Tab can jump from the top of one column to the second row of another. Keep it usable: put the items in a meaningful order in your data (newest first, most relevant first), keep only one focusable control per card, and when the order matters (a ranking, steps) use a list or a grid instead of masonry.

## Related

- [Dashboard grid](https://tesserang.dev/components/dashboard-grid.md): A grid of widgets you drag and resize, with layout save and restore.
- [Page blocks](https://tesserang.dev/components/site-blocks.md): Hero, feature grid, FAQ, testimonials, footer and a docs layout.
- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.
- [Print report](https://tesserang.dev/components/print-report.md): A paged layout with headers, footers and page breaks for printing.

---

Source of truth: https://tesserang.dev/masonry (this file is generated by `tools/gen-llm.mjs`).
