# Cartesian chart

> Bars, stacked bars, horizontal bars, lines, areas and mixed charts as SVG, with legend toggle, tooltips and keyboard access.

- Docs page: https://tesserang.dev/cartesian-chart
- Category: Data
- Selectors: `tng-cartesian-chart`
- Classes: `TngCartesianChart`
- Import from: `tesserang/viz`

## When to use

Use cartesian chart when you need this: bars, stacked bars, horizontal bars, lines, areas and mixed charts as SVG, with legend toggle, tooltips and keyboard access.

## When not to use

If this is not quite what you need, look at: [Chart](https://tesserang.dev/components/chart.md) (bar, line, area, pie, doughnut and radar charts that follow your theme); [Sparkline and gauge](https://tesserang.dev/components/sparkline.md) (tiny trend lines and dial gauges drawn as SVG); [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md) (four more chart types drawn as SVG without a chart library); [Waterfall, candlestick, bullet and radar](https://tesserang.dev/components/charts-extra.md) (four more chart types drawn as SVG).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCartesianChart } from 'tesserang/viz';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-cartesian-chart [categories]="months" [series]="series" [stacked]="true" [format]="money" label="Revenue by month" (pointClick)="open($event)" />
```

```ts
import { Component } from '@angular/core';
import { TngCartesianChart } from 'tesserang/viz';

@Component({
  selector: 'app-example',
  imports: [TngCartesianChart],
  template: `
    <tng-cartesian-chart [categories]="months" [series]="series" [stacked]="true" [format]="money" label="Revenue by month" (pointClick)="open($event)" />
  `,
})
export class Example {
  protected readonly months = []; // your data
  protected readonly series = []; // your data
  protected readonly money = []; // your data
  protected open(): void {
    // your code
  }
}
```

## More examples

### cartesian-chart.bars.grouped

```html
<tng-cartesian-chart [categories]="months" [series]="revenue" [format]="money" label="Revenue by quarter" />
```

```ts
import { TngCartesianChart, TngCartesianSeries } from 'tesserang/viz';

export class Demo {
  readonly months = ['Q1', 'Q2', 'Q3', 'Q4'];
  // one value per category; null leaves a gap
  readonly revenue: TngCartesianSeries[] = [
    { key: 'new', label: 'New business', data: [120, 150, 180, 210] },
    { key: 'renewals', label: 'Renewals', data: [200, 210, 190, 240] },
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}
```

### cartesian-chart.bars.stacked

```html
<!-- stacked puts every bar series on one stack; a series can also name its own stack -->
<tng-cartesian-chart [categories]="months" [series]="revenue" [stacked]="true" [format]="money" />
```

```ts
import { TngCartesianChart, TngCartesianSeries } from 'tesserang/viz';

export class Demo {
  readonly months = ['Q1', 'Q2', 'Q3', 'Q4'];
  // one value per category; null leaves a gap
  readonly revenue: TngCartesianSeries[] = [
    { key: 'new', label: 'New business', data: [120, 150, 180, 210] },
    { key: 'renewals', label: 'Renewals', data: [200, 210, 190, 240] },
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}
```

### cartesian-chart.bars.horizontal

```html
<!-- categories run down the left; all series are drawn as bars, the chart grows with the number of categories -->
<tng-cartesian-chart [categories]="regions" [series]="regionSeries" [horizontal]="true" [rowHeight]="38" [format]="money" />
```

```ts
import { TngCartesianChart, TngCartesianSeries } from 'tesserang/viz';

export class Demo {
  readonly months = ['Q1', 'Q2', 'Q3', 'Q4'];
  // one value per category; null leaves a gap
  readonly revenue: TngCartesianSeries[] = [
    { key: 'new', label: 'New business', data: [120, 150, 180, 210] },
    { key: 'renewals', label: 'Renewals', data: [200, 210, 190, 240] },
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}
```

### cartesian-chart.lines.line

```html
<tng-cartesian-chart [categories]="days" [series]="traffic" type="line" [beginAtZero]="false" [height]="260" />
```

```ts
import { TngCartesianChart, TngCartesianSeries } from 'tesserang/viz';

export class Demo {
  readonly months = ['Q1', 'Q2', 'Q3', 'Q4'];
  // one value per category; null leaves a gap
  readonly revenue: TngCartesianSeries[] = [
    { key: 'new', label: 'New business', data: [120, 150, 180, 210] },
    { key: 'renewals', label: 'Renewals', data: [200, 210, 190, 240] },
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}
```

### cartesian-chart.lines.area

```html
<tng-cartesian-chart [categories]="days" [series]="trafficAreas" type="area" [stacked]="true" [height]="260" />
```

```ts
import { TngCartesianChart, TngCartesianSeries } from 'tesserang/viz';

export class Demo {
  readonly months = ['Q1', 'Q2', 'Q3', 'Q4'];
  // one value per category; null leaves a gap
  readonly revenue: TngCartesianSeries[] = [
    { key: 'new', label: 'New business', data: [120, 150, 180, 210] },
    { key: 'renewals', label: 'Renewals', data: [200, 210, 190, 240] },
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}
```

### cartesian-chart.lines.mixed

```html
<!-- each series sets its own type -->
<tng-cartesian-chart [categories]="months" [series]="mixed" [format]="money" />
```

```ts
import { TngCartesianSeries } from 'tesserang/viz';

readonly mixed: TngCartesianSeries[] = [
  { key: 'rev', label: 'Revenue', data: [380, 405, 450, 545], type: 'bar' },
  { key: 'profit', label: 'Profit', data: [70, 85, 110, 165], type: 'line', color: 'success' },   // tone name or any CSS colour
];
```

### cartesian-chart.interact.select

```html
<tng-cartesian-chart
  [categories]="months" [series]="revenue" [stacked]="true"
  [selectable]="true" [(selection)]="selection" [(hidden)]="hidden"
  (pointClick)="clicked.set($event)" />
```

```ts
import { TngCartesianChart, TngCartesianSeries } from 'tesserang/viz';

export class Demo {
  readonly months = ['Q1', 'Q2', 'Q3', 'Q4'];
  // one value per category; null leaves a gap
  readonly revenue: TngCartesianSeries[] = [
    { key: 'new', label: 'New business', data: [120, 150, 180, 210] },
    { key: 'renewals', label: 'Renewals', data: [200, 210, 190, 240] },
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCartesianChart (`tng-cartesian-chart`)

Import: `import { TngCartesianChart } from 'tesserang/viz';`

A cartesian chart drawn as SVG with no chart library: bars, stacked bars, horizontal bars, lines, areas and any mix of them on one value axis. Series with the same `stack` name stack, and signed values grow in both directions. The chart has gridlines, formatted tick labels, a legend that can hide series, a tooltip, click and hover outputs, an empty and a loading state, and it follows the width of its container. Colours come from the theme tokens and switch in dark mode. It is keyboard operable (arrow keys move between categories, up and down between series, Enter selects) and the data is available to screen readers as a hidden table.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `categories` | `readonly string[]` | `[]` | Category labels along the category axis, one per position. |
| `series` | `readonly TngCartesianSeries[]` | `[]` | The series: `{ key, label, data, type?, stack?, color? }`. `data` has one value per category (null leaves a gap). |
| `type` | `TngCartesianType` | `'bar'` | Default drawing style of a series (a series can set its own `type` to mix bars, lines and areas). |
| `stacked` | `boolean` | `false` | Stack every bar (and every area) series on one shared stack; a series can also name its own `stack`. |
| `horizontal` | `boolean` | `false` | Lay the categories along the vertical axis. All series are then drawn as bars. |
| `format` | `(value: number) => string` | `tngVizFormat` | Formats values in the tooltip and the data table. |
| `axisFormat` | `((value: number) => string)` | `null` | Formats the ticks of the value axis; the `format` input is used when not set. |
| `categoryFormat` | `((category: string, index: number) => string)` | `null` | Formats the category labels; receives the text and the position. |
| `axisStep` | `number, unknown` | `null` | Fixed distance between value ticks; empty chooses a nice step. |
| `axisMin` | `number, unknown` | `null` | Fixed lowest value of the value axis; empty follows the data. |
| `axisMax` | `number, unknown` | `null` | Fixed highest value of the value axis; empty follows the data. |
| `beginAtZero` | `boolean` | `true` | Keep zero on the value axis (default). Turn off for a line chart that should zoom in on its range. |
| `height` | `number` | `300` | Height in pixels of a vertical chart (a horizontal one grows with the number of categories). |
| `rowHeight` | `number` | `36` | Height in pixels of one category of a horizontal chart. |
| `legend` | `boolean` | `true` | Show the legend under the chart. |
| `legendToggle` | `boolean` | `true` | Let the legend entries hide and show their series. |
| `tooltips` | `boolean` | `true` | Show a tooltip with the values of the category under the pointer or the keyboard focus. |
| `selectable` | `boolean` | `false` | Keep the clicked value highlighted (two-way) and emit it as `selection`. |
| `barRadius` | `number` | `3` | Corner radius of bars in pixels (not used when stacked). |
| `barThickness` | `number` | `0` | Largest width of one bar in pixels; 0 lets the bar fill its share of the category. |
| `fillOpacity` | `number` | `0.25` | Opacity of the fill under an area series, 0 to 1. |
| `pointRadius` | `number` | `3` | Radius of the dots on line and area series; 0 hides them. |
| `lineWidth` | `number` | `2` | Width of line and area strokes in pixels. |
| `tension` | `number` | `0.25` | Curve of lines and areas: 0 is straight, 1 is fully smoothed. |
| `loading` | `boolean` | `false` | Shows a loading placeholder instead of the chart. |
| `label` | `string` | `''` | Accessible name of the chart; a generated summary of the data is used when empty. |
| `loadingText` | `string` | `'Loading chart...'` | Text shown while loading. |
| `emptyText` | `string` | `'No data to show.'` | Text shown when there is no data. |
| `categoryHeader` | `string` | `'Category'` | Header of the category column of the hidden data table. |
| `totalLabel` | `string` | `'Total'` | Label of the total line of a stacked tooltip. |
| `legendLabel` | `string` | `'Series'` | Accessible name of the legend. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(hidden)]` | `readonly string[]` | `[]` | Keys of the series that are hidden (two-way); the legend entries edit it. |
| `[(selection)]` | `TngCartesianSelection` | `null` | The selected value when `selectable` is on (two-way). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(pointClick)` | `TngCartesianPoint` | Fires when a bar or a point is clicked, or Enter is pressed on the focused chart. |
| `(activeChange)` | `number \| null` | Fires with the position of the category under the pointer or the keyboard focus, or null when it leaves. |

## Accessibility and keyboard

- TngCartesianChart: It is keyboard operable (arrow keys move between categories, up and down between series, Enter selects) and the data is available to screen readers as a hidden table.

## Related

- [Chart](https://tesserang.dev/components/chart.md): Bar, line, area, pie, doughnut and radar charts that follow your theme.
- [Sparkline and gauge](https://tesserang.dev/components/sparkline.md): Tiny trend lines and dial gauges drawn as SVG.
- [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md): Four more chart types drawn as SVG without a chart library.
- [Waterfall, candlestick, bullet and radar](https://tesserang.dev/components/charts-extra.md): Four more chart types drawn as SVG.

---

Source of truth: https://tesserang.dev/cartesian-chart (this file is generated by `tools/gen-llm.mjs`).
