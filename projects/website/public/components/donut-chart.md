# Drillable donut chart

> A donut chart with a legend that drills into a slice.

- Docs page: https://tesserang.dev/donut-chart
- Category: Data
- Selectors: `tng-donut-chart`
- Classes: `TngDonutChart`
- Import from: `tesserang/viz`

## Overview

A donut chart with a legend that switches slices on and off, a total in the centre and drill-down: click a slice with `children` to see its parts, then use the breadcrumb or Back to return. Small slices are grouped into "Other", and a negative value is rejected with a clear message.

## When to use

Use drillable donut chart when you need this: a donut chart with a legend that drills into a slice.

## When not to use

If this is not quite what you need, look at: [Chart](https://tesserang.dev/components/chart.md) (bar, line, area, pie, doughnut and radar charts that follow your theme); [Waterfall, candlestick, bullet and radar](https://tesserang.dev/components/charts-extra.md) (four more chart types drawn as SVG); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Gantt chart](https://tesserang.dev/components/gantt.md) (drag to plan: dependencies, progress, milestones and three zoom scales).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngDonutChart } from 'tesserang/viz';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-donut-chart [data]="regions" (sliceClick)="open($event)" ariaLabel="Sales by region" />
```

```ts
import { Component } from '@angular/core';
import { TngDonutChart } from 'tesserang/viz';

@Component({
  selector: 'app-example',
  imports: [TngDonutChart],
  template: `
    <tng-donut-chart [data]="regions" (sliceClick)="open($event)" ariaLabel="Sales by region" />
  `,
})
export class Example {
  protected readonly regions = []; // your data
  protected open(): void {
    // your code
  }
}
```

## More examples

### Patterns, a custom centre and a value formatter

```html
<tng-donut-chart [data]="browsers" [patterns]="true" [thickness]="0.3" [valueFormat]="money">
  <ng-template #center let-total="text" let-depth="depth">
    <strong>{{ total }}</strong> <span>{{ depth ? 'in this group' : 'revenue' }}</span>
  </ng-template>
</tng-donut-chart>
```

```ts
money = (v: number) => '$' + v.toLocaleString('en-US');
```

### Minimum slice angle: tiny slices become Other

```html
<tng-donut-chart [data]="tail" [minAngle]="8" [compact]="true" />
```

```ts
// Slices under 8 degrees (about 2.2%) are merged into "Other"; click or open it to see its members.
// Rename the group with [texts]="{ other: 'Autres' }".
```

### Empty, all zero and invalid data

```html
<tng-donut-chart [data]="[]" />
<tng-donut-chart [data]="zeros" />
<tng-donut-chart [data]="negative" (invalid)="show($event)" />
```

```ts
zeros = [{ label: 'A', value: 0 }, { label: 'B', value: 0 }];
negative = [{ label: 'Refunds', value: -120 }, { label: 'Sales', value: 480 }];
```

### 200 slices

```html
<tng-donut-chart [data]="many" [minAngle]="0" [patterns]="true" />
```

```ts
many = Array.from({ length: 200 }, (_, i) => ({ label: 'Segment ' + (i + 1), value: 1 + ((i * 37) % 23) }));
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngDonutChart (`tng-donut-chart`)

Import: `import { TngDonutChart } from 'tesserang/viz';`

A donut chart with a legend that drills into a slice.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `TngDonutSlice[]` | `[]` | The slices; a slice with `children` can be drilled into. |
| `size` | `number` | `260` | Largest width of the chart in pixels (it shrinks to fit its container). |
| `thickness` | `number` | `0.38` | Width of the ring as a share of the radius, 0.1 to 0.9. |
| `minAngle` | `number` | `4` | Slices smaller than this angle in degrees are grouped into "Other"; 0 turns grouping off. |
| `gap` | `number` | `1.2` | Degrees of space between neighbouring slices. |
| `patterns` | `boolean` | `false` | Overlays each slice with a pattern so colour is not the only cue. |
| `showLegend` | `boolean` | `true` | Shows the legend. |
| `showValues` | `boolean` | `true` | Shows the value of each slice in the legend. |
| `showPercent` | `boolean` | `true` | Shows the percentage of each slice in the legend. |
| `drillable` | `boolean` | `true` | Lets the user drill into slices that have children. |
| `compact` | `boolean` | `false` | Writes values in short form (1.2K, 3.4M). |
| `locale` | `string` | `''` | BCP 47 locale for numbers; empty uses the browser's. |
| `valueFormat` | `((value: number) => string)` | `null` | Formats a value as text; replaces the built-in number format. |
| `ariaLabel` | `string` | `'Donut chart'` | Accessible name of the chart. |
| `texts` | `Partial<TngDonutTexts>` | `{}` | Replaces any of the visible or spoken texts (for translation). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(sliceClick)` | `TngDonutSliceEvent` | Emits when a slice is clicked or chosen with the keyboard. |
| `(levelChange)` | `string[]` | Emits the names from the top down whenever the drill level changes. |
| `(invalid)` | `string` | Emits the message when the data has a negative value and the chart refuses to draw. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#center` | `ng-template` | Template for the centre; context: `$implicit` (total), `text`, `label`, `depth`. |

## Accessibility and keyboard

- Tab enters the chart (one stop, roving tabindex). Left, Up, Right and Down move between slices, Home and End jump to the ends, Enter or Space opens a slice that has parts, Backspace goes up one level. Focus returns to the slice you came from.
- Every slice has a text name with its value and share, and the same figures are in a hidden data table. Opening a level, hiding or showing a slice is announced in a live region.
- Colour is never the only cue: the legend markers have a different shape for each of the eight palette slots, and `patterns` overlays the slices with matching patterns. Hovering or focusing a slice or its legend row pops the slice out and dims the others.
- Switching a slice off keeps its legend row (struck through, marked hidden) and the centre shows the total of what is left. Level changes animate unless the visitor prefers reduced motion. Every text can be replaced through `texts`.
- NaN and infinite values count as zero. Negative values stop the chart and raise `invalid`, since they cannot be drawn as a share.

## Related

- [Chart](https://tesserang.dev/components/chart.md): Bar, line, area, pie, doughnut and radar charts that follow your theme.
- [Waterfall, candlestick, bullet and radar](https://tesserang.dev/components/charts-extra.md): Four more chart types drawn as SVG.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Gantt chart](https://tesserang.dev/components/gantt.md): Drag to plan: dependencies, progress, milestones and three zoom scales.

---

Source of truth: https://tesserang.dev/donut-chart (this file is generated by `tools/gen-llm.mjs`).
