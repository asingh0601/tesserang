# Dashboard grid

> A grid of widgets you drag and resize, with layout save and restore.

- Docs page: https://tesserang.dev/dashboard-grid
- Category: Layout
- Selectors: `tng-dashboard-grid`
- Classes: `TngDashboardGrid`
- Import from: `tesserang`

## Overview

A grid of widgets you drag and resize. Bind `[(layout)]` to a list of `{{ '{ id, x, y, w, h }' }}` cells, give each widget a template with `tngDashboardWidget` and switch `[(editing)]` on to rearrange. Widgets snap to cells, push each other down or float up, and the whole thing works from the keyboard. The layout maths is a set of pure functions you can use without the component.

## When to use

Use dashboard grid when you need this: a grid of widgets you drag and resize, with layout save and restore.

## When not to use

If this is not quite what you need, look at: [Masonry](https://tesserang.dev/components/masonry.md) (a column layout that packs items of different heights); [Page blocks](https://tesserang.dev/components/site-blocks.md) (hero, feature grid, FAQ, testimonials, footer and a docs layout); [KPI grid](https://tesserang.dev/components/kpi-grid.md) (a grid of KPI cards you reorder by drag or keyboard); [Resource timeline](https://tesserang.dev/components/resource-timeline.md) (rooms or staff as rows and time across, with bookings you drag and resize).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngDashboardGrid } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-dashboard-grid [(layout)]="layout" [(editing)]="editing" [rowHeight]="72">
  <ng-template tngDashboardWidget="sales" let-item>Sales</ng-template>
  <ng-template tngDashboardWidget="orders">Orders</ng-template>
</tng-dashboard-grid>
```

```ts
import { Component, signal } from '@angular/core';
import { TngDashboardGrid, TngDashboardWidgetDef } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngDashboardGrid, TngDashboardWidgetDef],
  template: `
    <tng-dashboard-grid [(layout)]="layout" [(editing)]="editing" [rowHeight]="72">
    <ng-template tngDashboardWidget="sales" let-item>Sales</ng-template>
    <ng-template tngDashboardWidget="orders">Orders</ng-template>
    </tng-dashboard-grid>
  `,
})
export class Example {
  protected readonly layout = signal<any>(null); // set the initial value
  protected readonly editing = signal<any>(null); // set the initial value
}
```

## More examples

### Editable dashboard with add, remove and save

```html
<button tng-button (click)="editing.set(!editing())">Edit layout</button>
<button tng-button (click)="grid.addWidget({ id: 'note1', title: 'Note', w: 3, h: 2 })">Add widget</button>
<button tng-button (click)="saved.set(grid.serialize())">Save</button>
<button tng-button (click)="grid.restore(saved())">Restore</button>

<tng-dashboard-grid #grid [(layout)]="layout" [(editing)]="editing" [rowHeight]="64">
  <ng-template tngDashboardWidget="revenue">
    <small>Revenue</small> <strong>$48,210</strong>
  </ng-template>
  <ng-template tngDashboardWidget="orders">Orders: 1,284</ng-template>
  <!-- the id * is the template for every widget without its own -->
  <ng-template tngDashboardWidget="*" let-item>{{ item.title }}</ng-template>
</tng-dashboard-grid>
```

```ts
import { Component, signal } from '@angular/core';
import { TngDashboardGrid, TngDashboardItem, TngDashboardWidgetDef } from 'tesserang';

@Component({
  imports: [TngDashboardGrid, TngDashboardWidgetDef],
  template: `<!-- the HTML tab -->`,
})
export class Dashboard {
  editing = signal(false);
  saved = signal('');
  layout = signal<TngDashboardItem[]>([
    { id: 'revenue', x: 0, y: 0, w: 3, h: 2, title: 'Revenue' },
    { id: 'orders', x: 3, y: 0, w: 3, h: 2, title: 'Orders' },
    { id: 'activity', x: 9, y: 0, w: 3, h: 4, minW: 3, minH: 3, title: 'Recent activity' },
  ]);
}
```

### Locked widget, no compaction and size limits

```html
<tng-dashboard-grid [(layout)]="pinned" [editing]="true" [compact]="false" [columns]="8" [rowHeight]="56" [removable]="false">
  <ng-template tngDashboardWidget="header">Pinned header (locked)</ng-template>
  <ng-template tngDashboardWidget="a" let-item>{{ item.w }} x {{ item.h }}</ng-template>
  <ng-template tngDashboardWidget="b">Stays where you drop it</ng-template>
</tng-dashboard-grid>
```

```ts
pinned = signal<TngDashboardItem[]>([
  { id: 'header', x: 0, y: 0, w: 8, h: 1, locked: true },
  { id: 'a', x: 0, y: 1, w: 3, h: 2, minW: 2, minH: 1, maxW: 4, maxH: 3 },
  { id: 'b', x: 4, y: 3, w: 4, h: 2 },
]);
```

### Restoring bad saved data

```html
<tng-dashboard-grid [layout]="repaired" [rowHeight]="44">
  <ng-template tngDashboardWidget="*" let-item>{{ item.id }} at {{ item.x }},{{ item.y }}</ng-template>
</tng-dashboard-grid>
```

```ts
import { tngGridRestore } from 'tesserang';

// Broken JSON gives []. Bad entries are dropped or repaired; overlaps are resolved.
const repaired = tngGridRestore(localStorage.getItem('dashboard'), 12);
```

### The pure layout engine

```html
<!-- no component needed -->
```

```ts
import { tngGridCompact, tngGridMove, tngGridPlace, tngGridResize } from 'tesserang';

const layout = [
  { id: 'revenue', x: 0, y: 0, w: 3, h: 2 },
  { id: 'orders', x: 3, y: 0, w: 3, h: 2 },
];
const moved = tngGridMove(layout, 'revenue', 3, 0, 12);       // orders is pushed down
const bigger = tngGridResize(layout, 'orders', { w: 6, h: 3 }, 12);
const added = tngGridPlace(layout, { id: 'new', w: 4, h: 2 }, 12); // first free spot
const clean = tngGridCompact(layout, 12);                      // resolves overlaps and floats up
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngDashboardGrid (`tng-dashboard-grid`)

Import: `import { TngDashboardGrid } from 'tesserang';`

A grid of widgets you can drag and resize. Bind `[(layout)]` to a list of `{ id, x, y, w, h }` cells (12 columns by default), give each widget a template with `tngDashboardWidget`, and switch `[(editing)]` on to arrange them. Widgets snap to cells, push others down (or compact upwards), and work by keyboard: focus a widget, press Space or Enter, move with the arrow keys, resize with Shift and the arrows, drop with Space or Enter, cancel with Escape. Narrow containers show a single column in reading order. The layout maths is exported as pure functions (`tngGridMove` and friends). <tng-dashboard-grid [(layout)]="layout" [editing]="true"><ng-template tngDashboardWidget="a">A</ng-template></tng-dashboard-grid>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `number` | `12` | Number of columns. |
| `rowHeight` | `number` | `80` | Height of one row in px. |
| `gap` | `number` | `12` | Space between cells in px. |
| `compact` | `boolean` | `true` | Let widgets float up into free space (on) or stay where they are put and only get pushed down (off). |
| `breakpoint` | `number` | `560` | Container width in px below which the grid becomes one column in reading order (edit mode is off there). Use 0 to never stack. |
| `removable` | `boolean` | `true` | Show a remove button on each widget in edit mode. |
| `storageKey` | `string` | `''` | localStorage key to save the layout under after every change and restore it on load. Leave empty to not persist. |
| `texts` | `Partial<TngDashboardTexts>` | `{}` | Overrides for every text (labels and announcements). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(layout)]` | `TngDashboardItem[]` | `[]` | The widgets and where they are. Updated when a drag, resize, add or remove finishes. |
| `[(editing)]` | `boolean` | `false` | Edit mode: widgets can be dragged, resized and removed. Off means read-only. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(widgetRemoved)` | `string \| number` | Emits the id of a widget after it was removed. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `addWidget` | `(item: Partial<TngDashboardItem> & { id: string \| number }): boolean` | Adds a widget in the first free spot (or at its `x` and `y`). Returns false when the id is already used or empty. |
| `removeWidget` | `(id: string \| number): boolean` | Removes a widget by id. Returns false when there is no such widget. |
| `serialize` | `(): string` | The layout as a JSON string for saving. |
| `restore` | `(data: unknown): void` | Loads a saved layout (JSON string or array); bad data is repaired or dropped. |

## Accessibility and keyboard

- In edit mode every unlocked widget is a tab stop. Press Space or Enter to pick it up, the arrow keys move it one cell, Shift with the arrows resizes it, Space or Enter drops it and Escape cancels. Leaving the widget cancels too. The model changes only on drop.
- A live region announces each step (for example "Revenue at column 3, row 1") and says when a key press can go no further. With compaction on, Up and Down jump past a neighbour when a single row would be undone at once. Every sentence is overridable through `texts`.
- Drag by the grip, resize from any edge or corner. The grip and handles use `touch-action: none` so touch drags never scroll the page, while the widget bodies scroll normally. Handles grow on coarse pointers.
- Below the `breakpoint` width (container, not window) the grid becomes one column in reading order and edit mode is off, because a drag grid is not usable there. Use `[breakpoint]="0"` to never stack.
- Locked widgets cannot be dragged or resized and nothing can be dropped onto them. The grid is read-only until `editing` is on. The layout is mirrored in right-to-left pages.
- Not included: auto-scroll of the page while dragging near an edge, and keyboard reordering while stacked.
- TngDashboardGrid: Widgets snap to cells, push others down (or compact upwards), and work by keyboard: focus a widget, press Space or Enter, move with the arrow keys, resize with Shift and the arrows, drop with Space or Enter, cancel with Escape.

## Related

- [Masonry](https://tesserang.dev/components/masonry.md): A column layout that packs items of different heights.
- [Page blocks](https://tesserang.dev/components/site-blocks.md): Hero, feature grid, FAQ, testimonials, footer and a docs layout.
- [KPI grid](https://tesserang.dev/components/kpi-grid.md): A grid of KPI cards you reorder by drag or keyboard.
- [Resource timeline](https://tesserang.dev/components/resource-timeline.md): Rooms or staff as rows and time across, with bookings you drag and resize.

---

Source of truth: https://tesserang.dev/dashboard-grid (this file is generated by `tools/gen-llm.mjs`).
