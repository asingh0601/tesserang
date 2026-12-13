# KPI grid

> A grid of KPI cards you reorder by drag or keyboard.

- Docs page: https://tesserang.dev/kpi-grid
- Category: Data
- Selectors: `tng-kpi-grid`
- Classes: `TngKpiGrid`
- Import from: `tesserang/viz`

## Overview

A responsive grid of KPI cards: title, value, change with good or bad colouring, trend chart, link, loading and error states. Users reorder the cards by dragging them or with the keyboard, and the order is a two-way `[(order)]` model you can save.

## When to use

Use kPI grid when you need this: a grid of KPI cards you reorder by drag or keyboard.

## When not to use

If this is not quite what you need, look at: [Kanban board](https://tesserang.dev/components/kanban.md) (columns of cards you drag between lists); [Sortable list](https://tesserang.dev/components/sortable-list.md) (reorder items by drag and drop or by keyboard); [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md) (reorder lists, move items between two lists, chips, spinners and avatar groups); [Permissions matrix](https://tesserang.dev/components/permissions-matrix.md) (a grid of roles against permissions with group toggles and keyboard support).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngKpiGrid } from 'tesserang/viz';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-kpi-grid [items]="kpis" [(order)]="savedOrder" [minCardWidth]="170" [compact]="true" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngKpiGrid } from 'tesserang/viz';

@Component({
  selector: 'app-example',
  imports: [TngKpiGrid],
  template: `
    <tng-kpi-grid [items]="kpis" [(order)]="savedOrder" [minCardWidth]="170" [compact]="true" />
  `,
})
export class Example {
  protected readonly savedOrder = signal<any>(null); // set the initial value
  protected readonly kpis = []; // your data
}
```

## More examples

### Cards from an items array, reorder by drag or keyboard

```html
<tng-kpi-grid [items]="kpis" [(order)]="order" (reordered)="log($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngKpiGrid, TngKpiItem, TngKpiReorder } from 'tesserang/viz';

@Component({ imports: [TngKpiGrid], template: `<!-- the HTML tab -->` })
export class Dashboard {
  order = signal<string[]>(JSON.parse(localStorage.getItem('kpi-order') ?? '[]'));
  kpis: TngKpiItem[] = [
    { id: 'revenue', title: 'Revenue', value: 48200, format: 'currency', currency: 'USD',
      delta: 12.4, deltaLabel: 'vs last month', spark: [31, 34, 33, 38, 41, 40, 46, 48] },
    // a fall is good news for churn:
    { id: 'churn', title: 'Churn rate', value: 2.1, unit: '%', delta: -0.4, goodWhen: 'down', deltaUnit: ' pts' },
  ];

  log(e: TngKpiReorder) {
    localStorage.setItem('kpi-order', JSON.stringify(e.order));
  }
}
```

### Compact numbers, a fixed locale and a card template

```html
<tng-kpi-grid [items]="big" [compact]="true" locale="de-DE" [minCardWidth]="200" [reorderable]="false">
  <ng-template #card let-item>
    <strong>{{ item.title }}</strong> {{ item.value }}
  </ng-template>
</tng-kpi-grid>
```

```ts
// Without the #card template the grid writes the value itself:
// compact notation (48.2M), the locale you set, currency or percent when item.format says so.
big: TngKpiItem[] = [{ title: 'Page views', value: 48_200_000 }];
```

### Loading, error and empty states

```html
<tng-kpi-grid [items]="states" (retry)="retry($event)" [columns]="3" />
<tng-kpi-grid [items]="[]" [loading]="true" [skeletonCount]="3" />
```

```ts
states: TngKpiItem[] = [
  { id: 's1', title: 'Revenue', value: 48200, format: 'currency', delta: 4.2 },
  { id: 's2', title: 'Conversion', value: null, loading: true },
  { id: 's3', title: 'Refunds', value: null, error: 'Could not load refunds' },
];
retry(item: TngKpiItem) { /* load it again */ }
```

### 200 cards

```html
<tng-kpi-grid [items]="many" [minCardWidth]="150" />
```

```ts
many: TngKpiItem[] = Array.from({ length: 200 }, (_, i) => ({
  id: 'k' + i, title: 'Metric ' + (i + 1), value: (i + 1) * 137, delta: ((i * 7) % 21) - 10, spark: [3, 5, 4, 7, 6, 9],
}));
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngKpiGrid (`tng-kpi-grid`)

Import: `import { TngKpiGrid } from 'tesserang/viz';`

A responsive grid of KPI cards (title, value, change with good/bad colouring, trend chart, link, loading and error states) that the user can reorder: drag a card with a mouse or pen, or the grip with a finger, or use the keyboard: Space picks a card up, the arrow keys move it, Space drops it and Escape cancels. The order is a two-way model of ids.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly TngKpiItem[]` | `[]` | The KPI cards to show. |
| `reorderable` | `boolean` | `true` | Lets the user reorder cards by drag or keyboard. |
| `minCardWidth` | `number` | `140` | Smallest width of a card in pixels; the column count follows from it. |
| `columns` | `number` | `0` | Fixed number of columns; 0 means automatic from the width. |
| `gap` | `number` | `12` | Space between cards in pixels. |
| `compact` | `boolean` | `false` | Writes values in short form (1.2K, 3.4M). |
| `locale` | `string` | `''` | BCP 47 locale for number formatting; empty uses the browser's. |
| `loading` | `boolean` | `false` | Shows skeleton cards while there are no items yet. |
| `skeletonCount` | `number` | `4` | Number of skeleton cards shown while loading without items. |
| `ariaLabel` | `string` | `'Key performance indicators'` | Accessible name of the grid. |
| `texts` | `Partial<TngKpiTexts>` | `{}` | Replaces any of the visible or spoken texts (for translation). |
| `messages` | `Partial<TngKpiMessages>` | `{}` | Replaces any of the sentences of the live region; `{title}`, `{position}` and `{total}` are filled in. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(order)]` | `string[]` | `[]` | Order of the cards as a list of card ids; two-way. Unknown ids are ignored and missing ones are appended. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(reordered)` | `TngKpiReorder` | Emits after a card was moved to a new position. |
| `(retry)` | `TngKpiItem` | Emits the item when the retry button of a card in error is pressed. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#card` | `ng-template` | Template of a card body; context: `$implicit` (the item) and `index`. |

## Accessibility and keyboard

- One card is a tab stop at a time (roving tabindex). With nothing picked up the arrow keys move focus between cards; Home and End jump to the first and last.
- Space picks the focused card up. The arrow keys then move it (Left and Right by one, Up and Down by a whole row), Space or Enter drops it, Escape or Tab cancels. The order changes only on drop.
- A live region announces every step, for example Revenue, position 3 of 8. All sentences are overridable through `messages`, and every other text through `texts`.
- Each change is written as text as well as colour and an arrow: up 12.4 vs last month, good. Whether a rise is good is set per card with `goodWhen`.
- With a mouse or pen a card is dragged from anywhere except links and buttons; with touch drag the grip in the corner, so a swipe still scrolls the page. A dragged card leaves a dashed placeholder and the grid shows the new order as you move.
- The column count follows the width and `minCardWidth` (two columns on a phone); `columns` fixes it. Dark mode follows the theme tokens, and animations stop with reduced motion.
- TngKpiGrid: A responsive grid of KPI cards (title, value, change with good/bad colouring, trend chart, link, loading and error states) that the user can reorder: drag a card with a mouse or pen, or the grip with a finger, or use the keyboard: Space picks a card up, the arrow keys move it, Space drops it and Escape cancels.

## Related

- [Kanban board](https://tesserang.dev/components/kanban.md): Columns of cards you drag between lists.
- [Sortable list](https://tesserang.dev/components/sortable-list.md): Reorder items by drag and drop or by keyboard.
- [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md): Reorder lists, move items between two lists, chips, spinners and avatar groups.
- [Permissions matrix](https://tesserang.dev/components/permissions-matrix.md): A grid of roles against permissions with group toggles and keyboard support.

---

Source of truth: https://tesserang.dev/kpi-grid (this file is generated by `tools/gen-llm.mjs`).
