# Compare table

> Feature matrix of plans: ticks, text, prices, a highlighted plan, cards on a phone.

- Docs page: https://tesserang.dev/compare-table
- Category: Data
- Selectors: `tng-compare-table`
- Classes: `TngCompareTable`
- Import from: `tesserang`

## When to use

Use compare table when you need this: feature matrix of plans: ticks, text, prices, a highlighted plan, cards on a phone.

## When not to use

If this is not quite what you need, look at: [Pricing table](https://tesserang.dev/components/pricing-table.md) (plan cards with a billing toggle and a feature list); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Export dialog](https://tesserang.dev/components/export-dialog.md) (choose a format and columns, then export rows as CSV, JSON or a printable table); [Gantt chart](https://tesserang.dev/components/gantt.md) (drag to plan: dependencies, progress, milestones and three zoom scales).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCompareTable } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-compare-table
  label="Plans compared"
  highlight="pro"
  [plans]="[{ id: 'free', name: 'Free' }, { id: 'pro', name: 'Pro', badge: 'Popular' }]"
  [groups]="[{ label: 'Cases', rows: [{ label: 'Divorce', cells: { free: false, pro: { price: 99 } } }] }]" />
```

```ts
import { Component } from '@angular/core';
import { TngCompareTable } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngCompareTable],
  template: `
    <tng-compare-table
    label="Plans compared"
    highlight="pro"
    [plans]="[{ id: 'free', name: 'Free' }, { id: 'pro', name: 'Pro', badge: 'Popular' }]"
    [groups]="[{ label: 'Cases', rows: [{ label: 'Divorce', cells: { free: false, pro: { price: 99 } } }] }]" />
  `,
})
export class Example {}
```

## More examples

### compare-table.basic.demo

```html
<tng-compare-table
  label="Plans compared"
  highlight="pro"
  [plans]="plans"
  [groups]="groups" />
```

### compare-table.stack.demo

```html
<!-- below 640px each row becomes a card; prices use the currency and locale -->
<tng-compare-table [stackBelow]="640" currency="EUR" locale="de-DE" [plans]="plans" [groups]="groups" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCompareTable (`tng-compare-table`)

Import: `import { TngCompareTable } from 'tesserang';`

A feature comparison matrix: plans as columns, services or features as rows in labelled groups. Cells can be a tick, a cross, text, a price or "Free". One plan can be highlighted as the recommended column; the first column stays in place while a narrow table scrolls sideways, and below `stackBelow` pixels each row becomes a small card that lists the plans one under another.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `plans` | `readonly TngComparePlan[]` | `[]` | The columns, in order. A `TngPlan` of the pricing table can be passed as it is. |
| `groups` | `readonly TngCompareGroup[]` | `[]` | The rows, in labelled groups. |
| `highlight` | `string` | `''` | The `id` of the recommended plan: its column is tinted. It wins over `highlighted` on the plans; empty (default) uses those. |
| `label` | `string` | `''` | Accessible name of the table (also its hidden caption). |
| `currency` | `string` | `'USD'` | ISO 4217 currency code that numeric prices are formatted with. Defaults to USD. |
| `locale` | `string` | `''` | Locale of the number formats, for example en-GB; empty (default) uses the browser's. |
| `stackBelow` | `number` | `0` | Viewport width in pixels below which each row becomes a card listing the plans one under another; 0 (default) keeps the table and scrolls it sideways. |
| `featureLabel` | `string` | `'Feature'` | Screen reader text of the empty top-left heading. |
| `includedLabel` | `string` | `'Included'` | Screen reader text of a tick. |
| `notIncludedLabel` | `string` | `'Not included'` | Screen reader text of a cross or an empty cell. |
| `freeLabel` | `string` | `'Free'` | Text of a cell that is free. |

## Related

- [Pricing table](https://tesserang.dev/components/pricing-table.md): Plan cards with a billing toggle and a feature list.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Export dialog](https://tesserang.dev/components/export-dialog.md): Choose a format and columns, then export rows as CSV, JSON or a printable table.
- [Gantt chart](https://tesserang.dev/components/gantt.md): Drag to plan: dependencies, progress, milestones and three zoom scales.

---

Source of truth: https://tesserang.dev/compare-table (this file is generated by `tools/gen-llm.mjs`).
