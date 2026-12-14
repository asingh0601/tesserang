# Chart

> Bar, line, area, pie, doughnut and radar charts that follow your theme.

- Docs page: https://tesserang.dev/chart
- Category: Data
- Selectors: `tng-chart`
- Classes: `TngChart`
- Import from: `tesserang/chart`
- Requires: `npm install @angx/ngx-chart-kit chart.js`

## When to use

Use `tng-chart` for bar, line, area, pie, doughnut and radar charts that follow the theme and include a screen reader table.

## When not to use

If this is not quite what you need, look at: [Cartesian chart](https://tesserang.dev/components/cartesian-chart.md) (bars, stacked bars, horizontal bars, lines, areas and mixed charts as SVG, with legend toggle, tooltips and keyboard access); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Waterfall, candlestick, bullet and radar](https://tesserang.dev/components/charts-extra.md) (four more chart types drawn as SVG); [Drillable donut chart](https://tesserang.dev/components/donut-chart.md) (a donut chart with a legend that drills into a slice).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngChart } from 'tesserang/chart';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-chart title="Revenue by month" [data]="revenue" height="280" />
```

```ts
import { Component } from '@angular/core';
import { TngChart } from 'tesserang/chart';

@Component({
  selector: 'app-example',
  imports: [TngChart],
  template: `
    <tng-chart title="Revenue by month" [data]="revenue" height="280" />
  `,
})
export class Example {
  protected readonly revenue = []; // your data
}
```

## More examples

### chart.demos.bar

```html
<tng-chart title="Revenue by month" [data]="revenue" height="280" />

revenue = {
  labels: ['Jan', 'Feb', 'Mar'],
  series: [
    { label: '2026', data: [32, 36, 41] },
    { label: '2025', data: [24, 27, 29] },
  ],
};
```

### chart.demos.hbar

```html
<tng-chart type="hbar" title="Top regions" [data]="regions" [legend]="false" />
```

### chart.demos.stacked

```html
<tng-chart title="Orders by channel" [data]="channels" [stacked]="true" />

channels = {
  labels: ['Mon', 'Tue', 'Wed'],
  series: [
    { label: 'Web', data: [40, 52, 48], stack: 'a' },
    { label: 'Mobile', data: [22, 30, 28], stack: 'a' },
  ],
};
```

### chart.demos.line

```html
<tng-chart type="line" title="Visitors" [data]="traffic" />
```

### chart.demos.area

```html
<tng-chart type="area" title="Signups" [data]="signups" />
```

### chart.demos.pie

```html
<tng-chart type="pie" title="Plans" [data]="plans" />

plans = { labels: ['Free', 'Team', 'Business'], series: [{ label: 'Accounts', data: [520, 310, 140] }] };
```

### chart.demos.doughnut

```html
<tng-chart type="doughnut" title="Traffic sources" [data]="sources" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngChart (`tng-chart`)

Import: `import { TngChart } from 'tesserang/chart';` (also needs: `@angx/ngx-chart-kit`, `chart.js`)

A themed chart. Wraps `@angx/ngx-chart-kit` (bar, horizontal bar, line, area, pie, doughnut and radar, each with a hidden accessible data table) and paints it from the TesseraNG tokens, so the series colours, text, grid and tooltip follow the brand colour and light or dark mode. Needs the optional peers `@angx/ngx-chart-kit` and `chart.js`. Import it from `tesserang/chart`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `data` (required) | `ChartKitData` |  | The series and categories to plot. |
| `type` | `ChartKitType` | `'bar'` | Chart kind: bar, line, area, pie and so on. |
| `caption` | `string` | `''` | The chart's accessible name and table caption. Defaults to the title. |
| `title` | `string` | `''` | Heading shown above the chart. |
| `subtitle` | `string` | `''` | Secondary line shown under the title. |
| `description` | `string` | `''` | A longer description for screen readers. |
| `height` | `number \| string` | `320` | Chart height in pixels, or any CSS length. |
| `stacked` | `boolean` | `false` | Stack series on top of each other instead of side by side. |
| `legend` | `boolean` | `true` | Show the series legend. |
| `axes` | `ChartKitAxes` | `'both'` | Which axes to draw. |
| `dataTable` | `ChartKitTableMode` | `'hidden'` | Show the data table under the chart instead of hiding it visually. |
| `selectable` | `boolean` | `false` | Makes the table cells buttons that emit `pointSelect`. |
| `valueFormat` | `ChartKitValueFormat` | `undefined` | Formats values in tooltips and the data table. |
| `axisFormat` | `ChartKitAxisFormat` | `undefined` | Formats axis tick labels. |
| `categoryHeader` | `string` | `'Category'` | Column heading of the category column in the data table (default "Category"). |
| `aspectRatio` | `string \| number` | `undefined` | Fixed width to height ratio (for example `16/9` or `1.6`). When set it replaces `height`. |
| `legendPosition` | `ChartKitLegendPosition` | `'bottom'` | Where the legend sits: top, bottom, left or right (default bottom). |
| `tooltips` | `boolean` | `true` | Shows tooltips on hover and focus (default true). |
| `animate` | `boolean` | `true` | Animates drawing and updates; reduced-motion settings still win (default true). |
| `beginAtZero` | `boolean` | `true` | Starts the value axis at zero (default true). |
| `axisMin` | `number` | `undefined` | Fixed minimum of the value axis. |
| `axisMax` | `number` | `undefined` | Fixed maximum of the value axis. |
| `axisStep` | `number` | `undefined` | Distance between value axis ticks. |
| `palette` | `readonly string[]` | `undefined` | Series colours from code; the `--chart-kit-series-*` custom properties are the better route because they follow dark mode. |
| `locale` | `string` | `undefined` | BCP 47 locale used to format numbers and dates (default: the page language). |
| `categoryFormat` | `ChartKitCategoryFormat` | `undefined` | Formats category labels, for example to shorten dates. |
| `seriesStyle` | `ChartKitSeriesStyle` | `undefined` | Bar radius and thickness, line width, point radius, tension and fill opacity for all series; a series can override it with its own `style`. |
| `cutout` | `string \| number` | `undefined` | Hole size of a doughnut (for example `'70%'`) or pie. |
| `showShare` | `boolean` | `false` | Adds each value's share of the total to tooltips and the data table. |
| `loading` | `boolean` | `false` | Shows the loading state instead of the chart while data loads. |
| `loadingText` | `string` | `'Loading chart…'` | Text of the loading state (default "Loading chart…"). |
| `emptyText` | `string` | `'No data to display'` | Text shown when there is no data (default "No data to display"). |
| `errorText` | `string` | `'This chart could not be displayed'` | Text shown when the chart cannot be drawn (default "This chart could not be displayed"). |
| `emptyValueText` | `string` | `'No data'` | Text for a cell without a value in the data table (default "No data"). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(pointSelect)` | `ChartKitPoint` | Fires with the data point when a table cell button is activated. |
| `(chartCreate)` | `unknown` | Fires with the chart.js instance after it is created, for plugins or direct tweaks. |
| `(renderError)` | `unknown` | Fires with the error when the chart could not be drawn. |

## Gotchas

- Import it from `tesserang/chart`, not `tesserang`, and install `@angx/ngx-chart-kit` and `chart.js` (needs Angular 21 or newer). chart.js loads lazily on the first chart.
- For heatmaps, treemaps, funnels, Sankey, waterfall, candlestick, bullet and radar SVG charts there are separate components that need no chart library.
- `TngChart` has required inputs: `data`.
- `TngChart` needs `@angx/ngx-chart-kit chart.js` installed in the app; it is imported from `tesserang/chart`, not from `tesserang`.

## Related

- [Cartesian chart](https://tesserang.dev/components/cartesian-chart.md): Bars, stacked bars, horizontal bars, lines, areas and mixed charts as SVG, with legend toggle, tooltips and keyboard access.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Waterfall, candlestick, bullet and radar](https://tesserang.dev/components/charts-extra.md): Four more chart types drawn as SVG.
- [Drillable donut chart](https://tesserang.dev/components/donut-chart.md): A donut chart with a legend that drills into a slice.

---

Source of truth: https://tesserang.dev/chart (this file is generated by `tools/gen-llm.mjs`).
