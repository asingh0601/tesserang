# Waterfall, candlestick, bullet and radar

> Four more chart types drawn as SVG.

- Docs page: https://tesserang.dev/charts-extra
- Category: Data
- Selectors: `tng-waterfall`, `tng-candlestick`, `tng-bullet`, `tng-radar`
- Classes: `TngWaterfall`, `TngCandlestick`, `TngBullet`, `TngRadar`
- Import from: `tesserang/viz`

## Overview

Four more chart types drawn as plain SVG, with no chart library. They fit their container (check them at phone width), follow the theme and dark mode, show tooltips, can be used with the keyboard, and every one has a text alternative and a hidden data table.

## When to use

Use waterfall, candlestick, bullet and radar when you need this: four more chart types drawn as SVG.

## When not to use

If this is not quite what you need, look at: [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md) (four more chart types drawn as SVG without a chart library); [Sparkline and gauge](https://tesserang.dev/components/sparkline.md) (tiny trend lines and dial gauges drawn as SVG); [Chart](https://tesserang.dev/components/chart.md) (bar, line, area, pie, doughnut and radar charts that follow your theme); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngWaterfall, TngCandlestick, TngBullet, TngRadar } from 'tesserang/viz';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-waterfall [steps]="bridge" [format]="money" label="Profit bridge, 2026" (stepClick)="step.set($event)" />
```

```ts
import { Component } from '@angular/core';
import { TngWaterfall } from 'tesserang/viz';

@Component({
  selector: 'app-example',
  imports: [TngWaterfall],
  template: `
    <tng-waterfall [steps]="bridge" [format]="money" label="Profit bridge, 2026" (stepClick)="step.set($event)" />
  `,
})
export class Example {
  protected readonly bridge = []; // your data
  protected readonly money = []; // your data
}
```

## More examples

### Horizontal, negative totals

```html
<!-- totals restart the running total; a total without value uses the running total -->
<tng-waterfall [steps]="cash" orientation="horizontal" [format]="money" [rowHeight]="32" />
```

```ts
import { TngWaterfall, TngWaterfallStep } from 'tesserang/viz';

export class Demo {
  readonly bridge: TngWaterfallStep[] = [
    { label: 'Revenue', value: 1200, type: 'total' },
    { label: 'Cost of sales', value: -450 },
    { label: 'Gross profit', type: 'subtotal' },   // running total so far
    { label: 'Payroll', value: -380 },
    { label: 'Net profit', type: 'total' },
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}
```

### Candles with volume and moving averages

```html
<tng-candlestick [data]="daily" [movingAverage]="[10, 30]" [format]="usd" label="ACME daily price" (rangeChange)="range.set($event)" />
```

```ts
import { TngCandle, TngCandlestick } from 'tesserang/viz';

export class Demo {
  // time: Date, ISO string or milliseconds; volume is optional
  readonly daily: TngCandle[] = [
    { time: '2026-01-05', open: 112, high: 114.2, low: 110.8, close: 113.6, volume: 1_800_000 },
    { time: '2026-01-06', open: 113.6, high: 115, low: 112.1, close: 112.4, volume: 2_100_000 },
  ];
  usd = (v: number) => '$' + v.toFixed(2);
}
```

### OHLC bars, no volume

```html
<tng-candlestick [data]="daily" type="ohlc" [showVolume]="false" [height]="260" [format]="usd" />
```

```ts
import { TngCandle, TngCandlestick } from 'tesserang/viz';

export class Demo {
  // time: Date, ISO string or milliseconds; volume is optional
  readonly daily: TngCandle[] = [
    { time: '2026-01-05', open: 112, high: 114.2, low: 110.8, close: 113.6, volume: 1_800_000 },
    { time: '2026-01-06', open: 113.6, high: 115, low: 112.1, close: 112.4, volume: 2_100_000 },
  ];
  usd = (v: number) => '$' + v.toFixed(2);
}
```

### Intraday (hourly) and 6,000 candles

```html
<tng-candlestick [data]="hourly" [height]="240" [format]="usd" />
<!-- more candles than fit are aggregated (open of the first, close of the last, high, low, summed volume) -->
<tng-candlestick [data]="decades" [height]="240" [movingAverage]="[200]" [maxBars]="300" />
```

```ts
import { TngCandle, TngCandlestick } from 'tesserang/viz';

export class Demo {
  // time: Date, ISO string or milliseconds; volume is optional
  readonly daily: TngCandle[] = [
    { time: '2026-01-05', open: 112, high: 114.2, low: 110.8, close: 113.6, volume: 1_800_000 },
    { time: '2026-01-06', open: 113.6, high: 115, low: 112.1, close: 112.4, volume: 2_100_000 },
  ];
  usd = (v: number) => '$' + v.toFixed(2);
}
```

### Single and several rows

```html
<tng-bullet [rows]="[kpis[0]]" [ranges]="ranges" [format]="usd0" label="Revenue" />
<tng-bullet [rows]="kpis" [ranges]="ranges" [format]="percent" label="Quarter scorecard" (rowClick)="kpi.set($event)" />
```

```ts
import { TngBullet, TngBulletRange, TngBulletRow } from 'tesserang/viz';

export class Demo {
  readonly ranges: TngBulletRange[] = [{ to: 60 }, { to: 85 }, { to: 120 }];   // poor, satisfactory, good
  readonly kpis: TngBulletRow[] = [
    { label: 'Revenue', sublabel: '% of plan', actual: 104, target: 100 },
    { label: 'Profit', sublabel: '% of plan', actual: 72, target: 90 },
  ];
}
```

### Vertical, and lower is better

```html
<tng-bullet [rows]="kpis" [ranges]="ranges" orientation="vertical" [format]="percent" [height]="220" />
<!-- bands run from poor to good; with higherIsBetter false the target is met at or below it -->
<tng-bullet [rows]="costs" [ranges]="costRanges" [higherIsBetter]="false" [format]="hours" />
```

```ts
import { TngBullet, TngBulletRange, TngBulletRow } from 'tesserang/viz';

export class Demo {
  readonly ranges: TngBulletRange[] = [{ to: 60 }, { to: 85 }, { to: 120 }];   // poor, satisfactory, good
  readonly kpis: TngBulletRow[] = [
    { label: 'Revenue', sublabel: '% of plan', actual: 104, target: 100 },
    { label: 'Profit', sublabel: '% of plan', actual: 72, target: 90 },
  ];
}
```

### Two series

```html
<tng-radar [axes]="skills" [series]="team" [max]="10" label="Skill profile" (activeChange)="hot.set($event)" />
```

```ts
import { TngRadar, TngRadarSeries } from 'tesserang/viz';

export class Demo {
  readonly skills = ['Speed', 'Quality', 'Cost', 'Support', 'Security', 'Reach'];
  readonly team: TngRadarSeries[] = [
    { name: 'Product A', values: [8, 6, 7, 5, 9, 4] },
    { name: 'Product B', values: [5, 8, 4, 9, 6, 7] },
  ];
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngWaterfall (`tng-waterfall`)

Import: `import { TngWaterfall } from 'tesserang/viz';`

A waterfall (bridge) chart drawn as SVG: a running total built from steps. Increases, decreases and totals differ by colour, by fill pattern (solid, hatched) and by a marker in the label, so colour is never the only signal. Totals and subtotals start at zero, negative totals hang below the zero line, and thin connectors join each bar to the next. Focus the chart and use the arrow keys to move between steps; the data is also available as a hidden table.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `steps` | `TngWaterfallStep[]` | `[]` | The steps: `{ label, value, type }` where `type` is `delta` (default), `total` or `subtotal`. |
| `orientation` | `TngWaterfallOrientation` | `'vertical'` | `vertical` puts the steps along the bottom; `horizontal` stacks them down the side. |
| `format` | `(value: number) => string` | `tngVizFormat` | Formats values in labels, the axis and the tooltip. |
| `height` | `number` | `300` | Height in pixels of a vertical waterfall (a horizontal one grows with the number of steps). |
| `rowHeight` | `number` | `34` | Height in pixels of one row of a horizontal waterfall. |
| `showLabels` | `boolean` | `true` | Writes the value on each bar. |
| `showConnectors` | `boolean` | `true` | Draws the thin lines that join the end of a bar to the start of the next. |
| `showLegend` | `boolean` | `true` | Shows the legend of increase, decrease and total. |
| `label` | `string` | `''` | Accessible name of the chart; the generated summary is used when empty. |
| `describe` | `((rows: TngWaterfallRow[], format: (v: number) => string) => string)` | `null` | Builds the text alternative from the computed steps; replace it to translate or reword the summary. |
| `increaseLabel` | `string` | `'Increase'` | Legend text and word for an increase. |
| `decreaseLabel` | `string` | `'Decrease'` | Legend text and word for a decrease. |
| `totalLabel` | `string` | `'Total'` | Legend text and word for a total. |
| `subtotalLabel` | `string` | `'Subtotal'` | Word for a subtotal in the text alternative. |
| `stepHeader` | `string` | `'Step'` | Header of the step column of the hidden table. |
| `typeHeader` | `string` | `'Type'` | Header of the type column of the hidden table. |
| `amountHeader` | `string` | `'Amount'` | Header of the amount column of the hidden table. |
| `totalHeader` | `string` | `'Running total'` | Header of the running total column of the hidden table. |
| `runningLabel` | `string` | `'Running total'` | Text of the tooltip line that gives the running total. |
| `emptyText` | `string` | `'No data to show.'` | Text shown when there are no steps. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(stepClick)` | `TngWaterfallRow` | Fires when a step is clicked. |
| `(activeChange)` | `number \| null` | Fires with the index of the step under the pointer or the keyboard focus, or null when it leaves. |

### TngCandlestick (`tng-candlestick`)

Import: `import { TngCandlestick } from 'tesserang/viz';`

A price chart drawn as SVG: candlesticks or OHLC bars with a volume sub-chart, a crosshair readout, calendar-aware time ticks, optional moving averages, and pan and zoom (drag, pinch, buttons, keyboard; the wheel with Ctrl or Cmd). A rising period is drawn hollow and a falling one filled, so colour is never the only cue. Large data sets are aggregated into at most one bar per few pixels while zoomed out. Focus the chart: Left and Right move the crosshair, Plus and Minus zoom, Page Up and Page Down pan, Home and End jump, 0 resets, Escape clears.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `TngCandle[]` | `[]` | The candles: `{ time, open, high, low, close, volume? }`; time is a Date, an ISO string or milliseconds. Unsorted or invalid entries are repaired or dropped. |
| `type` | `TngCandlestickType` | `'candles'` | `candles` (bodies and wicks) or `ohlc` (bars with open and close ticks). |
| `height` | `number` | `300` | Height in pixels of the price panel. |
| `volumeHeight` | `number` | `64` | Height in pixels of the volume panel. |
| `showVolume` | `boolean` | `true` | Shows the volume sub-chart when the candles carry volumes. |
| `movingAverage` | `number[]` | `[]` | Periods of simple moving averages drawn over the price (for example `[20, 50]`), computed on the closing prices of the full data. |
| `maxBars` | `number` | `300` | The most bars drawn at once; when more candles are in view, neighbours are aggregated (open of the first, close of the last, highest high, lowest low, summed volume). |
| `format` | `(value: number) => string` | `tngVizFormat` | Formats prices in the axis, the readout and the table. |
| `volumeFormat` | `(value: number) => string` | `tngCompactNumber` | Formats volumes. |
| `locale` | `string` | `'en-US'` | Locale of the dates on the time axis and in the readout. |
| `showControls` | `boolean` | `true` | Shows the buttons for pan, zoom and reset. |
| `showLegend` | `boolean` | `true` | Shows the legend of rising and falling periods and the moving averages. |
| `wheelZoom` | `TngCandlestickWheelZoom` | `'modifier'` | Whether the mouse wheel zooms: `modifier` (Ctrl or Cmd held, also a trackpad pinch), `always` or `off`. Pinch on touch screens and the buttons always work. |
| `label` | `string` | `''` | Accessible name of the chart; the generated summary is used when empty. |
| `describe` | `((bars: TngCandleBar[], format: (v: number) => string) => string)` | `null` | Builds the text alternative from the candles; replace it to translate or reword the summary. |
| `openLabel` | `string` | `'Open'` | Word for the opening price. |
| `highLabel` | `string` | `'High'` | Word for the highest price. |
| `lowLabel` | `string` | `'Low'` | Word for the lowest price. |
| `closeLabel` | `string` | `'Close'` | Word for the closing price. |
| `volumeLabel` | `string` | `'Volume'` | Word for the traded volume. |
| `upLabel` | `string` | `'Up (hollow)'` | Legend text for a rising period (close above open). |
| `downLabel` | `string` | `'Down (filled)'` | Legend text for a falling period (close below open). |
| `maLabel` | `string` | `'MA'` | Legend prefix of a moving average, followed by its period. |
| `timeHeader` | `string` | `'Time'` | Header of the time column of the hidden table. |
| `toolbarLabel` | `string` | `'Chart view'` | Accessible name of the toolbar with the pan and zoom buttons. |
| `panLeftLabel` | `string` | `'Earlier'` | Accessible name of the button that pans left (back in time). |
| `panRightLabel` | `string` | `'Later'` | Accessible name of the button that pans right (forward in time). |
| `zoomInLabel` | `string` | `'Zoom in'` | Accessible name of the zoom in button. |
| `zoomOutLabel` | `string` | `'Zoom out'` | Accessible name of the zoom out button. |
| `resetLabel` | `string` | `'Reset'` | Text of the button that shows all candles again. |
| `emptyText` | `string` | `'No data to show.'` | Text shown when there is no valid candle. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(candleClick)` | `TngCandleBar` | Fires when a candle (or an aggregated bar) is clicked or tapped. |
| `(activeChange)` | `TngCandleBar \| null` | Fires with the bar under the pointer or the keyboard crosshair, or null when it leaves. |
| `(rangeChange)` | `{ from: number; to: number }` | Fires after pan or zoom with the index of the first and the index after the last candle in view. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `pan` | `(fraction: number): void` | Moves the view by a fraction of what is visible (negative goes back in time). |
| `zoom` | `(factor: number, anchor = 0.5): void` | Scales the visible span by `factor` (below 1 zooms in) around `anchor`, a position from 0 (left) to 1 (right) in the plot. |
| `reset` | `(): void` | Shows all candles again. |

### TngBullet (`tng-bullet`)

Import: `import { TngBullet } from 'tesserang/viz';`

A bullet chart drawn as SVG: a measure as a bar over qualitative bands (poor, satisfactory, good), with a target line. One row or many, horizontal or vertical. The bands differ by lightness, the bar is the darkest element and the target is a line, so nothing depends on colour alone. Every row has a text alternative such as "Revenue: 275 against a target of 250, 110% of target, target met, in the good range", and the focusable chart steps through rows with the arrow keys.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` | `TngBulletRow[]` | `[]` | The measures: `{ label, actual, target?, ranges?, sublabel? }`; one entry draws a single bullet, several draw one row (or column) each. |
| `ranges` | `TngBulletRange[]` | `[]` | Bands shared by all rows, from the lowest to the highest: `{ to, label? }`; a band starts where the previous one ends (the first at `min`). Three bands give poor, satisfactory and good. |
| `rangeLabels` | `string[]` | `['Poor', 'Satisfactory', 'Good']` | Names of the bands from poor to good, for bands without their own label (reversed when `higherIsBetter` is false). |
| `orientation` | `TngBulletOrientation` | `'horizontal'` | `horizontal` rows run left to right; `vertical` draws upright bars side by side. |
| `min` | `number` | `null` | Lowest value of the scale; defaults to 0, or the lowest value in the data when that is negative. |
| `max` | `number` | `null` | Highest value of the scale; defaults to the highest band, target or value. |
| `higherIsBetter` | `boolean` | `true` | When true (default) a higher value is better and the target is met at or above it; set false for measures like cost or delay. |
| `format` | `(value: number) => string` | `tngVizFormat` | Formats values in labels, the axis and the tooltip. |
| `rowHeight` | `number` | `44` | Height in pixels of one row of a horizontal chart. |
| `height` | `number` | `240` | Height in pixels of the plot of a vertical chart. |
| `showValues` | `boolean` | `true` | Writes the value next to each bar. |
| `showLegend` | `boolean` | `true` | Shows the legend of bar, target and bands. |
| `label` | `string` | `''` | Accessible name of the chart, put before the generated text of the rows. |
| `describe` | `((facts: TngBulletFacts, format: (v: number) => string) => string)` | `null` | Builds the text alternative of one row; replace it to translate or reword it. |
| `actualLabel` | `string` | `'Actual'` | Legend text of the bar. |
| `targetLabel` | `string` | `'Target'` | Legend text of the target line. |
| `measureHeader` | `string` | `'Measure'` | Header of the measure column of the hidden table. |
| `rangeHeader` | `string` | `'Range'` | Header of the band column of the hidden table. |
| `emptyText` | `string` | `'No data to show.'` | Text shown when there are no rows. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(rowClick)` | `TngBulletRow` | Fires when a row is clicked. |
| `(activeChange)` | `number \| null` | Fires with the index of the row under the pointer or the keyboard focus, or null when it leaves. |

### TngRadar (`tng-radar`)

Import: `import { TngRadar } from 'tesserang/viz';`

A radar (spider) chart drawn as SVG: three to twenty axes and one or more series as polygons, with rings and ring labels, a fill with adjustable opacity, a legend whose buttons hide and show series, and a highlight that dims the others. Series differ by colour and by marker shape (circle, square, triangle, diamond). Axis labels are kept from overlapping. Hover a polygon or a marker, or focus the chart: Left and Right choose a series, Up and Down walk the axes, Escape clears.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `axes` | `string[]` | `[]` | Names of the axes, clockwise from the top; three to twenty are drawn (extra names are ignored). |
| `series` | `TngRadarSeries[]` | `[]` | The series: `{ name, values, color? }` with one value per axis in the order of `axes`. |
| `min` | `number` | `0` | Value at the centre. |
| `max` | `number` | `null` | Value at the outer ring; defaults to a round number above the highest value. |
| `rings` | `number` | `4` | Number of rings when `max` is set; with an automatic `max` the rings follow the round steps of the scale. |
| `showRingLabels` | `boolean` | `true` | Writes the value of each ring along the top axis. |
| `filled` | `boolean` | `true` | Fills the polygons; when false only the outline is drawn. |
| `fillOpacity` | `number` | `0.18` | Opacity of the fill of a polygon, from 0 to 1. |
| `showLegend` | `boolean` | `true` | Shows the legend, whose buttons hide and show a series. |
| `height` | `number` | `360` | Height in pixels of the chart; it never exceeds what the width needs. |
| `format` | `(value: number) => string` | `tngVizFormat` | Formats values in ring labels, the tooltip and the table. |
| `label` | `string` | `''` | Accessible name of the chart; the generated summary is used when empty. |
| `describe` | `((axes: string[], series: TngRadarSeries[], format: (v: number) => string) => string)` | `null` | Builds the text alternative; replace it to translate or reword the summary. |
| `axisHeader` | `string` | `'Axis'` | Header of the axis column of the hidden table. |
| `emptyText` | `string` | `'No data to show.'` | Text shown when there are no axes or no series. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(seriesClick)` | `number` | Fires when a polygon is clicked, with the index of its series. |
| `(activeChange)` | `number \| null` | Fires with the index of the highlighted series (hover, legend or keyboard), or null when none is. |
| `(visibilityChange)` | `{ index: number; visible: boolean }` | Fires when the legend hides or shows a series, with its index and whether it is now visible. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `markShape` | `(i: number): string` | Name of the marker shape of series `i`, for documentation and tests. |
| `highlightSeries` | `(i: number \| null): void` | Highlights a series (others dim), or clears the highlight with null. |
| `toggle` | `(i: number): void` | Hides a series, or shows it again. |

## Accessibility and keyboard

- **Waterfall**: the chart is one tab stop with a generated summary as its name (largest increase and decrease, final total). Arrow keys (Up and Down when horizontal) move between steps, Home and End jump, Escape clears; the focused step is announced in a live region. A hidden table lists step, type, amount and running total.
- **Candlestick**: one tab stop. Left and Right move the crosshair, Home and End jump, Page Up and Page Down pan, + and - zoom, 0 resets, Escape clears; the readout above the chart shows open, high, low, close, change and volume and the focused candle is announced. Pan and zoom buttons are real buttons. The name is a summary (range, open, close, high, low, direction). A hidden table lists the candles in view.
- **Bullet**: Up and Down (Left and Right when vertical) step through rows; each row reads like "Revenue: 275 against a target of 250, 110% of target, target met, in the good range".
- **Radar**: Left and Right choose a series, Up and Down walk the axes and announce the value; legend chips are toggle buttons (`aria-pressed`). The summary names the highest and lowest axis of each series; a hidden table has every value.
- Colour is never the only carrier: hollow and filled candles, hatched decreases, marker shapes, lightness-ranked bands, arrows in labels. Animation stops under `prefers-reduced-motion`. Every text (words in tooltips, legend, buttons, summaries) is an input with an English default, and `describe` replaces the summary builder.
- TngWaterfall: Focus the chart and use the arrow keys to move between steps; the data is also available as a hidden table.
- TngCandlestick: A price chart drawn as SVG: candlesticks or OHLC bars with a volume sub-chart, a crosshair readout, calendar-aware time ticks, optional moving averages, and pan and zoom (drag, pinch, buttons, keyboard; the wheel with Ctrl or Cmd).
- TngCandlestick: Focus the chart: Left and Right move the crosshair, Plus and Minus zoom, Page Up and Page Down pan, Home and End jump, 0 resets, Escape clears.
- TngBullet: Every row has a text alternative such as "Revenue: 275 against a target of 250, 110% of target, target met, in the good range", and the focusable chart steps through rows with the arrow keys.
- TngRadar: Hover a polygon or a marker, or focus the chart: Left and Right choose a series, Up and Down walk the axes, Escape clears.

## Related

- [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md): Four more chart types drawn as SVG without a chart library.
- [Sparkline and gauge](https://tesserang.dev/components/sparkline.md): Tiny trend lines and dial gauges drawn as SVG.
- [Chart](https://tesserang.dev/components/chart.md): Bar, line, area, pie, doughnut and radar charts that follow your theme.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.

---

Source of truth: https://tesserang.dev/charts-extra (this file is generated by `tools/gen-llm.mjs`).
