# Heatmap, treemap, funnel and Sankey

> Four more chart types drawn as SVG without a chart library.

- Docs page: https://tesserang.dev/viz
- Category: Data
- Selectors: `tng-heatmap`, `tng-treemap`, `tng-funnel`, `tng-sankey`
- Classes: `TngHeatmap`, `TngTreemap`, `TngFunnel`, `TngSankey`
- Import from: `tesserang/viz`

## Overview

Four more chart types drawn as plain SVG, with no chart library. They fit their container (check them at phone width), follow the theme and dark mode, show tooltips, and can be used with the keyboard.

## When to use

Use heatmap, treemap, funnel and Sankey when you need this: four more chart types drawn as SVG without a chart library.

## When not to use

If this is not quite what you need, look at: [Waterfall, candlestick, bullet and radar](https://tesserang.dev/components/charts-extra.md) (four more chart types drawn as SVG); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Mind map](https://tesserang.dev/components/mind-map.md) (a branching map of ideas you can expand, collapse and edit); [Sparkline and gauge](https://tesserang.dev/components/sparkline.md) (tiny trend lines and dial gauges drawn as SVG).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngHeatmap, TngTreemap, TngFunnel, TngSankey } from 'tesserang/viz';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-heatmap type="calendar" [data]="activity" end="2026-12-12" label="Commits per day in the last year" />
```

```ts
import { Component } from '@angular/core';
import { TngHeatmap } from 'tesserang/viz';

@Component({
  selector: 'app-example',
  imports: [TngHeatmap],
  template: `
    <tng-heatmap type="calendar" [data]="activity" end="2026-12-12" label="Commits per day in the last year" />
  `,
})
export class Example {
  protected readonly activity = []; // your data
}
```

## More examples

### Matrix

```html
<tng-heatmap
  [data]="traffic"
  [rowLabels]="days"
  [columnLabels]="hours"
  [showValues]="true"
  label="Support tickets by weekday and hour"
  (cellClick)="cell.set($event)" />
```

```ts
import { TngHeatmap, TngHeatmapCell } from 'tesserang/viz';

@Component({ imports: [TngHeatmap], /* ... */ })
export class Demo {
  days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  hours = ['8', '9', '10', '11', '12', '13', '14', '15', '16', '17'];
  // rows by columns; null or NaN leaves a cell empty
  traffic: (number | null)[][] = [
    [4, 12, 28, 41, 22, 19, 33, 38, 26, 9],
    /* ... */
  ];
  cell = signal<TngHeatmapCell | null>(null);
}
```

### Calendar (weeks like a contribution graph)

```html
<tng-heatmap type="calendar" [data]="activity" end="2026-12-12" label="Commits per day in the last year" />

<!-- data: [{ date: '2026-12-11', value: 5 }, ...]  weekStart="1" starts weeks on Monday -->
```

```ts
import { TngHeatmap, TngHeatmapDay } from 'tesserang/viz';

export class Demo {
  activity: TngHeatmapDay[] = [
    { date: '2026-12-11', value: 5 },
    { date: '2026-12-10', value: 0 },
    /* days without an item are drawn as empty cells */
  ];
}
```

### Custom colours, range and format

```html
<tng-heatmap
  [data]="traffic" [rowLabels]="days" [columnLabels]="hours"
  [colors]="['#fef3c7', '#fcd34d', '#f59e0b', '#dc2626']"
  [min]="0" [max]="60"
  [format]="tickets" />
```

```ts
import { TngHeatmap, TngHeatmapCell } from 'tesserang/viz';

@Component({ imports: [TngHeatmap], /* ... */ })
export class Demo {
  days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  hours = ['8', '9', '10', '11', '12', '13', '14', '15', '16', '17'];
  // rows by columns; null or NaN leaves a cell empty
  traffic: (number | null)[][] = [
    [4, 12, 28, 41, 22, 19, 33, 38, 26, 9],
    /* ... */
  ];
  cell = signal<TngHeatmapCell | null>(null);
}
```

### Drill down with breadcrumb

```html
<tng-treemap [data]="spend" rootLabel="Company spend" [height]="340"
  [format]="money" label="Annual spend by department"
  (tileClick)="picked.set($event)" />
```

```ts
import { TngTreemap, TngTreemapNode } from 'tesserang/viz';

export class Demo {
  spend: TngTreemapNode = {
    name: 'Company',
    children: [
      { name: 'Engineering', children: [{ name: 'Platform', value: 820000 }, { name: 'Mobile', value: 540000 }] },
      { name: 'Support', value: 420000 },
      /* a parent's size is the sum of its children */
    ],
  };
  money = (v: number) => '$' + Math.round(v / 1000) + 'k';
}
```

### Colour by a field

```html
<!-- colorBy="branch" (default), "depth", or the name of a field on the nodes -->
<tng-treemap [data]="files" colorBy="kind" [format]="size" />
```

```ts
import { TngTreemap, TngTreemapNode } from 'tesserang/viz';

export class Demo {
  spend: TngTreemapNode = {
    name: 'Company',
    children: [
      { name: 'Engineering', children: [{ name: 'Platform', value: 820000 }, { name: 'Mobile', value: 540000 }] },
      { name: 'Support', value: 420000 },
      /* a parent's size is the sum of its children */
    ],
  };
  money = (v: number) => '$' + Math.round(v / 1000) + 'k';
}
```

### Funnel, vertical

```html
<tng-funnel [stages]="stages" label="Sign-up funnel" />
```

```ts
import { TngFunnel, TngFunnelStage } from 'tesserang/viz';

export class Demo {
  stages: TngFunnelStage[] = [
    { label: 'Visitors', value: 48200 },
    { label: 'Sign-ups', value: 12650 },
    { label: 'Paid', value: 1140 },
  ];
}
```

### Horizontal and as bars

```html
<tng-funnel [stages]="stages" orientation="horizontal" [height]="260" />
<tng-funnel [stages]="stages" variant="bars" />
```

```ts
import { TngFunnel, TngFunnelStage } from 'tesserang/viz';

export class Demo {
  stages: TngFunnelStage[] = [
    { label: 'Visitors', value: 48200 },
    { label: 'Sign-ups', value: 12650 },
    { label: 'Paid', value: 1140 },
  ];
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngHeatmap (`tng-heatmap`)

Import: `import { TngHeatmap } from 'tesserang/viz';`

A heatmap drawn as SVG, either a matrix of rows by columns or a calendar of weeks (like a contribution graph). The colour of a cell comes from a stepped scale built on the theme colour, or from `colors`. Cells show a tooltip and can be moved between with the arrow keys; Enter or Space (or a click) emits `cellClick`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `(number)[][] \| TngHeatmapDay[]` | `[]` | The values: rows of numbers (null or NaN leaves a cell empty) for `matrix`, or `{ date, value }` items for `calendar`. |
| `type` | `TngHeatmapType` | `'matrix'` | Matrix of rows by columns, or a calendar of weeks. |
| `rowLabels` | `string[]` | `[]` | Labels down the left side of a matrix. |
| `columnLabels` | `string[]` | `[]` | Labels along the top of a matrix. |
| `colors` | `string[]` | `null` | Colours of the scale from lowest to highest; replaces the theme-based steps. |
| `steps` | `number` | `5` | Number of colour steps when `colors` is not set. |
| `min` | `number` | `null` | Value of the lowest colour; defaults to the smallest value in the data. |
| `max` | `number` | `null` | Value of the highest colour; defaults to the largest value in the data. |
| `format` | `(value: number) => string` | `tngVizFormat` | Formats values in the tooltip, legend and cells. |
| `showValues` | `boolean` | `false` | Writes the value in each matrix cell that is large enough. |
| `showLegend` | `boolean` | `true` | Shows the gradient legend. |
| `cellHeight` | `number` | `30` | Height of a matrix cell in pixels. |
| `minCellWidth` | `number` | `26` | Smallest width of a matrix cell; below it the heatmap scrolls sideways. |
| `gap` | `number` | `3` | Space between cells in pixels. |
| `start` | `string \| Date` | `null` | First day of a calendar; defaults to 52 weeks before `end`. |
| `end` | `string \| Date` | `null` | Last day of a calendar; defaults to the latest date in the data, or today. |
| `weekStart` | `0 \| 1` | `0` | First day of the week in calendar mode: 0 for Sunday, 1 for Monday. |
| `locale` | `string` | `'en-US'` | Locale for month and weekday names in calendar mode. |
| `label` | `string` | `''` | Accessible name of the heatmap. |
| `emptyText` | `string` | `'No data to show.'` | Text shown when there is nothing to draw. |
| `noDataText` | `string` | `'no data'` | Tooltip text of a cell without a value. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(cellClick)` | `TngHeatmapCell` | Fires when a cell is clicked or activated with Enter or Space. |

### TngTreemap (`tng-treemap`)

Import: `import { TngTreemap } from 'tesserang/viz';`

A squarified treemap drawn as SVG. Tiles are sized by value; click (or Enter) drills into a tile with children, a breadcrumb and a Back button lead out again. Labels are shown only where they fit; every tile has a full text name for assistive technology and a tooltip. Arrow keys move between tiles, Escape or Backspace goes back.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `TngTreemapNode \| TngTreemapNode[]` | `[]` | The data: one root node, or an array of top-level nodes that is wrapped in a root named `rootLabel`. |
| `rootLabel` | `string` | `'All'` | Name of the root crumb when `data` is an array. |
| `height` | `number` | `360` | Chart height in pixels. |
| `colorBy` | `string` | `'branch'` | Colouring: `branch` (one colour per top-level branch), `depth` (darker the deeper) or the name of a field on the nodes. |
| `format` | `(value: number) => string` | `tngVizFormat` | Formats values for labels and tooltips. |
| `showValues` | `boolean` | `true` | Shows the value under the name when the tile is tall enough. |
| `label` | `string` | `''` | Accessible name of the chart; defaults to the current path. |
| `backLabel` | `string` | `'Back'` | Text of the Back button. |
| `pathLabel` | `string` | `'Treemap path'` | Accessible name of the breadcrumb. |
| `emptyText` | `string` | `'No data to show.'` | Text shown when there is nothing to draw. |
| `drillHint` | `string` | `'press Enter to open'` | Text added to the name of a tile that can be opened. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(tileClick)` | `TngTreemapClick` | Fires when a tile is clicked or activated by keyboard. |
| `(pathChange)` | `string[]` | Fires with the names from the root to the current level after drilling or going back. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `back` | `(): void` | Goes up one level. |
| `drillTo` | `(level: number): void` | Goes to a level of the breadcrumb; 0 is the root. |
| `reset` | `(): void` | Returns to the root level. |

### TngFunnel (`tng-funnel`)

Import: `import { TngFunnel } from 'tesserang/viz';`

A conversion funnel drawn as SVG: stages as trapezoids or bars, vertical or horizontal, with the conversion percentage between stages and a tooltip. The picture is hidden from assistive technology; a text list with the same numbers takes its place.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `stages` | `TngFunnelStage[]` | `[]` | The stages, from the widest to the narrowest. |
| `variant` | `TngFunnelVariant` | `'funnel'` | Trapezoids or plain bars. |
| `orientation` | `TngFunnelOrientation` | `'vertical'` | Stack the stages top to bottom or run them left to right. |
| `stageHeight` | `number` | `54` | Height of one stage in pixels when the orientation is vertical. |
| `height` | `number` | `300` | Height of the drawing in pixels when the orientation is horizontal. |
| `minRatio` | `number` | `0.22` | Smallest width of a stage as a share of the widest, so that labels stay inside narrow stages. |
| `showConversion` | `boolean` | `true` | Shows the percentage of the previous stage between stages. |
| `format` | `(value: number) => string` | `tngVizFormat` | Formats values. |
| `percentFormat` | `(percent: number) => string` | `defaultPercent` | Formats a percentage; the default gives one decimal, such as `42.5%`. |
| `label` | `string` | `''` | Accessible name of the funnel. |
| `ofFirstText` | `string` | `'{p} of the first stage'` | Words used in the text list and the tooltip, with `{p}` for the percentage. |
| `ofPreviousText` | `string` | `'{p} of the previous stage'` | Words for the conversion, with `{p}` for the percentage. |

### TngSankey (`tng-sankey`)

Import: `import { TngSankey } from 'tesserang/viz';`

A Sankey diagram drawn as SVG. Columns are computed from the links (a link that would close a cycle is ignored), links are curved bands whose thickness is their value, and hovering or focusing a node or link highlights what it connects. Nodes can be focused: Up and Down move within a column, Left and Right follow the flow.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `TngSankeyNode[]` | `[]` | The nodes. Nodes that only appear in `links` are created with their id as label. |
| `links` | `TngSankeyLink[]` | `[]` | The flows between nodes. |
| `nodeWidth` | `number` | `14` | Width of the node bars in pixels. |
| `nodePadding` | `number` | `14` | Vertical gap between nodes of a column in pixels. |
| `height` | `number` | `360` | Height of the diagram in pixels. |
| `linkColor` | `TngSankeyLinkColor` | `'gradient'` | Colour of links: that of the source node, the target node, or a gradient between them. |
| `format` | `(value: number) => string` | `tngVizFormat` | Formats values in labels and tooltips. |
| `label` | `string` | `''` | Accessible name of the diagram. |
| `arrowText` | `string` | `'→'` | Text between source and target in a link tooltip. |
| `outText` | `string` | `'to'` | Words before the outgoing list in a node's accessible name. |
| `inText` | `string` | `'from'` | Words before the incoming list in a node's accessible name. |

## Accessibility and keyboard

- **Heatmap**: an ARIA grid. One cell is in the tab order; arrows move between cells, Home and End jump along a row, Ctrl+Home and Ctrl+End go to the first and last cell, Enter or Space emits `cellClick`. Every cell has a name such as "Tue, 14: 42".
- **Treemap**: tiles are buttons in one tab stop. Arrows, Home and End move, Enter or Space opens a tile or reports a click, Escape and Backspace go back. The breadcrumb is a real `nav`, and a status region announces the new path. Labels that do not fit are hidden, but the name stays available.
- **Funnel**: the picture is hidden from assistive technology and replaced by a text list with value, share of the first stage and conversion from the previous stage.
- **Sankey**: nodes are focusable (one tab stop); Up and Down move within a column, Left and Right follow the largest flow. Focus highlights connected links like hover does, and each node's name lists what flows in and out.
- Colour is never the only carrier of information: values are in tooltips, cell names and labels. Animation stops under `prefers-reduced-motion`. Every text (empty message, hints, words in the tooltips) is an input.
- TngHeatmap: Cells show a tooltip and can be moved between with the arrow keys; Enter or Space (or a click) emits `cellClick`.
- TngTreemap: Labels are shown only where they fit; every tile has a full text name for assistive technology and a tooltip.
- TngTreemap: Arrow keys move between tiles, Escape or Backspace goes back.
- TngFunnel: The picture is hidden from assistive technology; a text list with the same numbers takes its place.

## Related

- [Waterfall, candlestick, bullet and radar](https://tesserang.dev/components/charts-extra.md): Four more chart types drawn as SVG.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Mind map](https://tesserang.dev/components/mind-map.md): A branching map of ideas you can expand, collapse and edit.
- [Sparkline and gauge](https://tesserang.dev/components/sparkline.md): Tiny trend lines and dial gauges drawn as SVG.

---

Source of truth: https://tesserang.dev/viz (this file is generated by `tools/gen-llm.mjs`).
