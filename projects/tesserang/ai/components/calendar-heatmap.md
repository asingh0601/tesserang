# Calendar heatmap

> A year of daily values as a grid of coloured squares.

- Docs page: https://tesserang.dev/calendar-heatmap
- Category: Data
- Selectors: `tng-calendar-heatmap`
- Classes: `TngCalendarHeatmap`
- Import from: `tesserang/viz`

## Overview

A year, or any range of up to ten years, of daily values as week columns and weekday rows, like a contribution graph. Pick the colour levels by quantiles or thresholds, tell days without data from days with zero, choose the first weekday and the locale, and select a day with the mouse or the keyboard.

## When to use

Use calendar heatmap when you need this: a year of daily values as a grid of coloured squares.

## When not to use

If this is not quite what you need, look at: [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md) (four more chart types drawn as SVG without a chart library); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Filter builder](https://tesserang.dev/components/filter-builder.md) (an and/or rule editor that builds a query for a grid or an API); [Map and location picker](https://tesserang.dev/components/geo.md) (a coloured region map and a latitude and longitude picker).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCalendarHeatmap } from 'tesserang/viz';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-calendar-heatmap [data]="commits" [(selected)]="day" [weekStart]="1" (dayClick)="open($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngCalendarHeatmap } from 'tesserang/viz';

@Component({
  selector: 'app-example',
  imports: [TngCalendarHeatmap],
  template: `
    <tng-calendar-heatmap [data]="commits" [(selected)]="day" [weekStart]="1" (dayClick)="open($event)" />
  `,
})
export class Example {
  protected readonly day = signal<any>(null); // set the initial value
  protected readonly commits = []; // your data
  protected open(): void {
    // your code
  }
}
```

## More examples

### The last 12 months

```html
<tng-calendar-heatmap [data]="commits" [(selected)]="day"
  (dayClick)="clicked.set($event)" label="Commits per day" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngCalendarHeatmap, TngCalHeatDay, TngCalHeatItem } from 'tesserang/viz';

@Component({
  imports: [TngCalendarHeatmap],
  template: `<!-- the HTML tab -->`,
})
export class Activity {
  day = signal<Date | null>(null);
  clicked = signal<TngCalHeatDay | null>(null);

  // One item per day (several on one day are added up). The calendar ends on the newest day.
  commits: TngCalHeatItem[] = [
    { date: '2026-12-10', value: 4 },
    { date: '2026-12-11', value: 0 },   // a day with zero
    { date: '2026-12-12', value: 7 },   // days not listed have no data
  ];
}
```

### Monday first, German names and your own colour levels

```html
<tng-calendar-heatmap [data]="commits" [weekStart]="1" locale="de-DE"
  [scale]="[1, 5, 10, 20]" [format]="euro" label="Commits pro Tag"
  [texts]="{ less: 'Weniger', more: 'Mehr', noData: 'keine Daten' }" />
```

```ts
// scale: 'quantile' (default), 'linear', or the lower bounds of level 2 and up.
// [1, 5, 10, 20] gives the levels 0, 1-4, 5-9, 10-19 and 20+.
euro = (v: number) => v.toLocaleString('de-DE');
```

### Several years with a year selector

```html
<tng-calendar-heatmap [data]="long" [showYearSelect]="true" [(year)]="year" />

<!-- or any range, up to ten years; smaller cells keep it compact -->
<tng-calendar-heatmap [data]="long" start="2023-01-01" end="2025-12-31" [cellSize]="9" [gap]="2" />
```

```ts
// year selects a whole calendar year; null shows the last 12 months (or start to end).
year = signal<number | null>(null);
```

### Days without data and days with zero

```html
<tng-calendar-heatmap [data]="sparse" start="2026-09-01" end="2026-12-12"
  [missingAsZero]="asZero" [cellSize]="16" [gap]="4" weekdayLabels="all" />
```

```ts
// A day listed with value 0 is a zero day (filled, level 0).
// A day that is not listed has no data (an empty dotted outline) unless missingAsZero is true.
```

### Custom colours and tooltip

```html
<tng-calendar-heatmap [data]="commits" [colors]="greens" [tooltip]="tip" />
```

```ts
// colors lists level 0 and up; their number decides the number of levels.
greens = ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'];
tip = (d: TngCalHeatDay) => d.value === null ? d.key + ': nothing logged' : d.key + ': ' + d.value + ' commits';
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCalendarHeatmap (`tng-calendar-heatmap`)

Import: `import { TngCalendarHeatmap } from 'tesserang/viz';`

A calendar of daily values in the style of a contribution graph: one column per week, one row per weekday, with month and weekday labels, a legend, a tooltip and a hidden table of monthly totals. Show the last 12 months, a custom range of several years, or one calendar year with a year selector. Colours are chosen by quantiles, evenly, or by your own thresholds and differ in lightness, so they stay readable without colour vision. Days without data are drawn differently from days with a value of zero.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `TngCalHeatItem[]` | `[]` | The daily values as `{ date, value }`. Several items on one day are combined with `aggregate`. |
| `start` | `string \| Date \| number` | `null` | First day to draw; defaults to a year before `end`. Ignored when `year` is set. |
| `end` | `string \| Date \| number` | `null` | Last day to draw; defaults to the newest day with data, or today. Ignored when `year` is set. |
| `years` | `number[]` | `null` | Years offered by the year selector; defaults to every year that has data. |
| `showYearSelect` | `boolean` | `false` | Shows a selector for the year above the calendar. |
| `weekStart` | `TngCalHeatWeekStart` | `0` | First day of the week: 0 Sunday, 1 Monday ... 6 Saturday. |
| `locale` | `string` | `'en-US'` | Locale for month names, weekday names and dates. |
| `scale` | `TngCalHeatScale` | `'quantile'` | How the colour levels are chosen: `quantile`, `linear`, or a list of the lower bounds of level 2 and up. |
| `levels` | `number` | `4` | Number of colour levels above zero when the scale is `quantile` or `linear`. |
| `colors` | `string[]` | `null` | Your own colours for level 0 and up; the number of colours decides the number of levels. |
| `aggregate` | `'sum' \| 'max' \| 'last'` | `'sum'` | How several values on one day are combined. |
| `missingAsZero` | `boolean` | `false` | Draws days without data like days with a value of zero. |
| `cellSize` | `number` | `12` | Width and height of a day in pixels. |
| `gap` | `number` | `3` | Space between days in pixels. |
| `weekdayLabels` | `'alternate' \| 'all' \| 'none'` | `'alternate'` | Which weekday names are written at the left. |
| `showLegend` | `boolean` | `true` | Shows the legend of colour levels. |
| `format` | `(value: number) => string` | `tngVizFormat` | Formats a value in the tooltip, the legend and the table. |
| `tooltip` | `((day: TngCalHeatDay) => string)` | `null` | Builds the tooltip text of a day; the default is the date and the formatted value. |
| `label` | `string` | `''` | Accessible name of the calendar. |
| `texts` | `Partial<TngCalHeatTexts>` | `{}` | Overrides any of the texts, for translation. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(year)]` | `number` | `null` | Draws this whole calendar year (also set by the year selector); null draws `start` to `end`. |
| `[(selected)]` | `Date` | `null` | The selected day. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(dayClick)` | `TngCalHeatDay` | Fires when a day is clicked or chosen with Enter or Space. |

## Accessibility and keyboard

- The calendar is a grid with one tab stop (the newest day, or the day you last used). Left and Right move a week, Up and Down a day, Page Up and Page Down a month, Home and End to the first and last day of the week, Ctrl with Home or End to the first or last day of the range. Enter or Space selects a day, Escape clears the selection.
- Every day has a full spoken date and value (Sunday, March 10, 2024: 12, or no data), and a table of monthly totals with the busiest day is available to screen readers. Selecting a day is announced.
- The levels differ in lightness as well as in colour, and in dark mode higher levels get lighter, so they stay readable without colour vision. A day without data is an empty dotted outline, not another shade. The legend swatches carry the value ranges as a tooltip.
- The weekday names stay in place while the weeks scroll sideways, and the scroll starts at the newest day. Colours come from `--tng-*` tokens, so dark mode follows the theme. Every text is replaceable through the `texts` input.

## Related

- [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md): Four more chart types drawn as SVG without a chart library.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Filter builder](https://tesserang.dev/components/filter-builder.md): An and/or rule editor that builds a query for a grid or an API.
- [Map and location picker](https://tesserang.dev/components/geo.md): A coloured region map and a latitude and longitude picker.

---

Source of truth: https://tesserang.dev/calendar-heatmap (this file is generated by `tools/gen-llm.mjs`).
