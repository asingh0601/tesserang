# Selection toolbar

> A bulk action bar that appears when rows are selected.

- Docs page: https://tesserang.dev/selection-toolbar
- Category: Data
- Selectors: `tng-selection-toolbar`
- Classes: `TngSelectionToolbar`
- Import from: `tesserang`

## Overview

A bulk action bar that slides in when something is selected: "3 selected", your own action buttons, "Select all N" and "Clear". It is not tied to a particular list: bind `count` to however many items you have selected and react to `(selectAll)` and `(clear)`. The demos below share one selection, so ticking a message in any of them updates every bar.

## When to use

Use selection toolbar when you need this: a bulk action bar that appears when rows are selected.

## When not to use

If this is not quite what you need, look at: [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export); [Chart](https://tesserang.dev/components/chart.md) (bar, line, area, pie, doughnut and radar charts that follow your theme); [Export dialog](https://tesserang.dev/components/export-dialog.md) (choose a format and columns, then export rows as CSV, JSON or a printable table); [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md) (reorder lists, move items between two lists, chips, spinners and avatar groups).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSelectionToolbar } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-selection-toolbar position="top" [count]="selected().size" [total]="total" (clear)="clear()">
  <button tng-button size="sm" variant="outline">Archive</button>
</tng-selection-toolbar>
```

```ts
import { Component } from '@angular/core';
import { TngButton, TngSelectionToolbar } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngButton, TngSelectionToolbar],
  template: `
    <tng-selection-toolbar position="top" [count]="selected().size" [total]="total" (clear)="clear()">
    <button tng-button size="sm" variant="outline">Archive</button>
    </tng-selection-toolbar>
  `,
})
export class Example {
  protected readonly total = []; // your data
  protected clear(): void {
    // your code
  }
}
```

## More examples

### Sticky at the bottom

```html
<div class="inbox">
  @for (m of mails(); track m.id) {
    <label><input type="checkbox" [checked]="isOn(m.id)" (change)="toggle(m.id)" /> {{ m.subject }}</label>
  }
  <tng-selection-toolbar
    [count]="selected().size" [total]="mails().length"
    (selectAll)="selectAll()" (clear)="clear()">
    <button tng-button size="sm" variant="outline" (click)="archive()">Archive</button>
    <button tng-button size="sm" variant="danger" (click)="remove()">Delete</button>
  </tng-selection-toolbar>
</div>
```

```ts
selected = signal<ReadonlySet<number>>(new Set());

toggle(id: number) {
  this.selected.update((s) => {
    const next = new Set(s);
    if (!next.delete(id)) next.add(id);
    return next;
  });
}
selectAll() { this.selected.set(new Set(this.mails().map((m) => m.id))); }
clear() { this.selected.set(new Set()); }
```

### Sticky at the top

```html
<div class="inbox">
  <tng-selection-toolbar position="top" [count]="selected().size" [total]="total" (clear)="clear()">
    <button tng-button size="sm" variant="outline">Archive</button>
  </tng-selection-toolbar>
  <!-- rows -->
</div>
```

### Inline, in the page flow

```html
<tng-selection-toolbar inline [count]="selected().size" [total]="total" (clear)="clear()">
  <button tng-button size="sm" variant="outline">Archive</button>
</tng-selection-toolbar>
```

### Translated texts

```html
<tng-selection-toolbar
  [count]="n" [total]="total"
  selectedLabel="{count} seleccionados"
  selectAllLabel="Seleccionar los {total}"
  clearLabel="Borrar selección"
  ariaLabel="Acciones en bloque" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSelectionToolbar (`tng-selection-toolbar`)

Import: `import { TngSelectionToolbar } from 'tesserang';`

A bulk action bar for lists and grids. It slides in when `count` is above zero ("3 selected"), shows the actions you project into it, a "Select all N" button (when `total` is larger than `count`) and a "Clear" button, and announces the selection to screen readers. Place it after the list for `position="bottom"` and before it for `position="top"` (it sticks to the edge of the scrolling area), or use `inline` to keep it in the page flow. Escape clears the selection while focus is inside the bar.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `count` | `number` | `0` | Number of selected items; the bar is shown while it is above zero. |
| `total` | `number` | `null` | Total number of items that could be selected; "Select all N" is offered while it is larger than `count`. |
| `position` | `'top' \| 'bottom'` | `'bottom'` | Edge the bar sticks to: top or bottom (default bottom). Ignored with `inline`. |
| `inline` | `boolean` | `false` | Keeps the bar in the page flow instead of sticking it to an edge. |
| `selectedLabel` | `string` | `'{count} selected'` | Text for the selection count; `{count}` is replaced by the number. |
| `selectAllLabel` | `string` | `'Select all {total}'` | Text of the select-all button; `{total}` is replaced by the total and `{count}` by the current count. |
| `clearLabel` | `string` | `'Clear'` | Text of the clear button. |
| `ariaLabel` | `string` | `'Bulk actions'` | Accessible name of the bar. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(selectAll)` | `void` | Emits when the user presses the "Select all N" button. |
| `(clear)` | `void` | Emits when the user presses Clear, or Escape while focus is inside the bar. |

## Accessibility and keyboard

- The bar is a labelled region (`ariaLabel`). While nothing is selected it is hidden and `inert`, so it takes no tab stop.
- A polite live region reads "3 selected" whenever the count changes.
- Escape clears the selection while focus is inside the bar. Tab moves through your actions, then Select all and Clear.
- The slide animation is switched off for visitors who prefer reduced motion. All texts are inputs with `{{ '{count}' }}` and `{{ '{total}' }}` placeholders.
- Place the bar after the list for `position="bottom"` and before it for `position="top"`: it sticks to the edge of the scrolling area it sits in.
- TngSelectionToolbar: It slides in when `count` is above zero ("3 selected"), shows the actions you project into it, a "Select all N" button (when `total` is larger than `count`) and a "Clear" button, and announces the selection to screen readers.

## Related

- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.
- [Chart](https://tesserang.dev/components/chart.md): Bar, line, area, pie, doughnut and radar charts that follow your theme.
- [Export dialog](https://tesserang.dev/components/export-dialog.md): Choose a format and columns, then export rows as CSV, JSON or a printable table.
- [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md): Reorder lists, move items between two lists, chips, spinners and avatar groups.

---

Source of truth: https://tesserang.dev/selection-toolbar (this file is generated by `tools/gen-llm.mjs`).
