# Meters and rank bars

> Ranked bars, progress bars with colour bands, multi-value meters and dial gauges.

- Docs page: https://tesserang.dev/meters
- Category: Data
- Selectors: `tng-rank-bars`, `tng-progress-bar`, `tng-meter-group`, `tng-gauge`
- Classes: `TngRankBars`, `TngProgressBar`, `TngMeterGroup`, `TngGauge`
- Import from: `tesserang/viz`, `tesserang`

## When to use

Use meters and rank bars when you need this: ranked bars, progress bars with colour bands, multi-value meters and dial gauges.

## When not to use

If this is not quite what you need, look at: [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md) (reorder lists, move items between two lists, chips, spinners and avatar groups); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Sparkline and gauge](https://tesserang.dev/components/sparkline.md) (tiny trend lines and dial gauges drawn as SVG); [List row and filter bar](https://tesserang.dev/components/list-filter.md) (a record as a row with a status stripe, and filters with chips, collapse and URL sync).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngRankBars } from 'tesserang/viz';
import { TngProgressBar, TngMeterGroup, TngGauge } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-rank-bars [items]="sources" sort="desc" [limit]="6" [format]="money" label="Revenue by source" />
```

```ts
import { Component } from '@angular/core';
import { TngRankBars } from 'tesserang/viz';

@Component({
  selector: 'app-example',
  imports: [TngRankBars],
  template: `
    <tng-rank-bars [items]="sources" sort="desc" [limit]="6" [format]="money" label="Revenue by source" />
  `,
})
export class Example {
  protected readonly sources = []; // your data
  protected readonly money = []; // your data
}
```

## More examples

### meters.rank.basic

```html
<tng-rank-bars [items]="sources" sort="desc" [limit]="5" [showRank]="true" [format]="money" label="Revenue by source" />
```

```ts
import { TngRankBars, TngRankItem } from 'tesserang/viz';

export class Demo {
  readonly sources: TngRankItem[] = [
    { label: 'Direct', value: 840 },
    { label: 'Search', value: 1260 },
    { label: 'Referrals', value: 410, color: 'success' },   // tone name or any CSS colour
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}
```

### meters.rank.interactive

```html
<!-- interactive rows are buttons; the value is always printed -->
<tng-rank-bars [items]="sources" sort="desc" size="sm" [interactive]="true" color="info" (itemClick)="picked.set($event)" />
```

```ts
import { TngRankBars, TngRankItem } from 'tesserang/viz';

export class Demo {
  readonly sources: TngRankItem[] = [
    { label: 'Direct', value: 840 },
    { label: 'Search', value: 1260 },
    { label: 'Referrals', value: 410, color: 'success' },   // tone name or any CSS colour
  ];
  money = (v: number) => '$' + v.toLocaleString('en-US') + 'k';
}
```

### meters.progress.thresholds

```html
<!-- the first band whose upTo is at or above the percentage colours the fill -->
<tng-progress-bar [value]="72" [thresholds]="bands" [showValue]="true" height="1.25rem" ariaLabel="Disk usage" />
```

```ts
import { TngProgressBar, TngProgressThreshold } from 'tesserang';

readonly bands: TngProgressThreshold[] = [
  { upTo: 60, color: 'var(--tng-success)' },
  { upTo: 85, color: 'var(--tng-warning)' },
  { upTo: 100, color: 'var(--tng-danger)' },
];
```

### meters.progress.sizes

```html
<tng-progress-bar [value]="60" />
<tng-progress-bar [value]="60" size="sm" />
<tng-progress-bar [value]="60" size="xs" [thresholds]="bands" />   <!-- hairline, no inner label -->
```

### meters.progress.label

```html
<tng-progress-bar [value]="4.1" [max]="10" height="1.4rem" valueText="4.1 of 10 GB" />

<tng-progress-bar [value]="3" [max]="5" height="1.4rem">
  <ng-template #label let-value let-max="max"><b>{{ value }}</b>/{{ max }} steps</ng-template>
</tng-progress-bar>
```

### meters.group.demo

```html
<tng-meter-group [value]="storage" [showPercent]="true" />
<tng-meter-group [value]="storage" size="sm" />
<tng-meter-group [value]="storage" size="xs" [showLegend]="false" />   <!-- a bare share strip -->
```

### meters.gauge.center

```html
<tng-gauge [value]="73" type="circle" label="Storage" [thresholds]="bands">
  <ng-template #center let-text="text"><b>{{ text }}</b> GB</ng-template>
</tng-gauge>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngRankBars (`tng-rank-bars`)

Import: `import { TngRankBars } from 'tesserang/viz';`

A ranked list of horizontal bars: a name on the left, a bar sized by its share of the largest value, and the amount on the right. Use it for "top sources", usage by agency or any list where the order and the amounts matter. The value is always printed, so colour and length are never the only signal. With `interactive` the rows are buttons and fire `itemClick`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly TngRankItem[]` | `[]` | The rows: `{ label, value, valueText?, color?, data? }`. |
| `sort` | `'none' \| 'desc' \| 'asc'` | `'none'` | Order of the rows: `none` keeps the given order (default), `desc` puts the largest first, `asc` the smallest. |
| `limit` | `number` | `0` | Show only the first N rows after sorting; 0 shows all. |
| `max` | `number` | `0` | Value of a full bar; 0 (default) uses the largest value as the full bar. |
| `format` | `(value: number) => string` | `tngVizFormat` | Formats the amount printed on the right when a row has no `valueText`. |
| `color` | `string` | `'primary'` | Default bar colour: a tone name or any CSS colour (a row can set its own `color`). |
| `size` | `'xs' \| 'sm' \| 'md'` | `'md'` | Bar thickness: `md` (default), `sm` or `xs`. |
| `showRank` | `boolean` | `false` | Print the position (1, 2, 3 ...) before each name. |
| `interactive` | `boolean` | `false` | Make the rows buttons that fire `itemClick`. |
| `label` | `string` | `''` | Accessible name of the list. |
| `emptyText` | `string` | `'No data to show.'` | Text shown when there are no rows. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(itemClick)` | `TngRankItem` | Fires with the row's item when an interactive row is clicked. |

### TngProgressBar (`tng-progress-bar`)

Import: `import { TngProgressBar } from 'tesserang';`

A horizontal progress bar, determinate (0 to max) or indeterminate. `thresholds` colour the fill by how full it is, `size="xs"` makes a hairline meter, and a `#label` template (or the `valueText` input) replaces the percentage printed inside the fill.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | `0` | Current progress, from 0 to max. |
| `max` | `number` | `100` | Value that represents a full bar (default 100). |
| `indeterminate` | `boolean` | `false` | Shows an animated bar without a known value when true. |
| `showValue` | `boolean` | `false` | Print the percentage inside the bar. |
| `severity` | `'primary' \| 'success' \| 'warning' \| 'danger'` | `'primary'` | Color tone of the bar: primary (default), success, warning or danger. |
| `height` | `string` | `'0.75rem'` | Any CSS length. A `size` of `xs` or `sm` sets a thinner default. |
| `size` | `'xs' \| 'sm' \| 'md'` | `'md'` | Thickness preset: `md` (default), `sm` (0.5rem) or `xs` (0.25rem, a hairline meter without inner label). An explicit `height` wins. |
| `thresholds` | `readonly TngProgressThreshold[]` | `[]` | Colour bands by percentage: the first band whose `upTo` is at or above the percentage colours the fill (wins over `severity`). Empty uses `severity`. |
| `valueText` | `string` | `''` | Text printed inside the fill and read as the value by screen readers, for example `4.1 of 10 GB`; empty prints the percentage when `showValue` is on. |
| `ariaLabel` | `string` |  | Accessible name of the progress bar. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#label` | `ng-template` | Template printed inside the fill instead of the percentage; context: `$implicit`/`value`, `max`, `percent`. |

### TngMeterGroup (`tng-meter-group`)

Import: `import { TngMeterGroup } from 'tesserang';`

A multi-value meter: one bar split into coloured segments, plus a legend.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `TngMeterItem[]` | `[]` | Meter segments, each with a label, value and optional color. |
| `max` | `number` | `100` | Value that represents a full bar; segment values are measured against it. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Direction of the bar: horizontal (default) or vertical. |
| `showLegend` | `boolean` | `true` | Shows the legend of segments when true (default). |
| `legendPosition` | `'start' \| 'end'` | `'end'` | Where the legend sits relative to the bar: start or end (default). |
| `showPercent` | `boolean` | `false` | Shows each segment's percentage in the legend when true. |
| `ariaLabel` | `string` | `'Meter'` | Accessible name of the meter group. |
| `size` | `'xs' \| 'sm' \| 'md'` | `'md'` | Thickness of the bar: `md` (default), `sm` or `xs` for a thin hairline bar (combine with `[showLegend]="false"` for a bare share strip). |

### TngGauge (`tng-gauge`)

Import: `import { TngGauge } from 'tesserang';`

A dial gauge drawn as SVG: a semi-circle (`arc`), a 270 degree dial (`circle`) or a horizontal `meter`. It exposes `role="meter"` with the current, minimum and maximum values and a text alternative, and the value is always printed, so colour is never the only signal. The fill animates unless reduced motion is requested. Put an `<ng-template #center let-value let-text="text">` inside it to draw your own content in the middle (an icon, two lines, a status word); it replaces the printed value, `centerText` and the unit, while `label` and `subLabel` still print under it.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `number` | `0` | Current value; it is clamped to `min` and `max` for drawing. |
| `ariaLabel` | `string` | `''` | Accessible name when it should differ from the visible `label`, for example "Storage". |
| `valueText` | `string` | `''` | Spoken value when it should differ from the printed one, for example "73% used, 4.1 GB free". Empty builds it from value, unit and labels. |
| `tone` | `TngGaugeTone` | `undefined` | Fill colour by name (thresholds, when given, win). |
| `showValue` | `boolean` | `true` | Print the value and labels (default). Off draws only the dial or bar; name it with `ariaLabel`. |
| `arc` | `270 \| 360, unknown` | `270` | Sweep of the `circle` dial: 270 (default, open at the bottom) or 360 (a full ring starting at the top). |
| `min` | `number` | `0` | Value at the start of the scale. |
| `max` | `number` | `100` | Value at the end of the scale. |
| `type` | `TngGaugeType` | `'arc'` | Dial style: `arc` (semi-circle), `circle` (270 degrees) or `meter` (horizontal bar). |
| `thresholds` | `readonly TngGaugeThreshold[]` | `[]` | Colour bands: the first band whose `upTo` is at or above the value colours the fill. Without bands the theme colour is used. |
| `label` | `string` | `''` | Caption under the value, also the accessible name. |
| `unit` | `string` | `''` | Unit printed after the value, for example `%` or `km/h`. |
| `centerText` | `string` | `''` | Text printed in the centre instead of the value and unit, for example "Good"; empty (default) prints the value. |
| `subLabel` | `string` | `''` | A second, smaller line under the caption, for example "of 4 GB"; empty (default) shows none. |
| `format` | `(value: number) => string` | `defaultFormat` | Formats the printed value. |
| `size` | `number` | `160` | Width of the gauge in pixels. |
| `width` | `string` | `''` | Width as any CSS length (`96px`, `6rem`, `100%`); the dial scales with it, so a media query can resize it. Without it the width is `--tng-gauge-size` when that variable is set (for example `.gauge { --tng-gauge-size: 72px }` on a phone), else `size` pixels. `size` still sets the drawing's proportions. |
| `thickness` | `number` | `12` | Stroke width of the dial in pixels. |
| `animated` | `boolean` | `true` | Animate the fill when it appears and when the value changes (skipped for reduced motion). |
| `showTicks` | `boolean` | `false` | Draw tick marks with the scale ends labelled. |
| `tickCount` | `number` | `5` | Number of tick marks along the scale, ends included. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#center` | `ng-template` | Content drawn in the middle of the dial, in place of the printed value; context: `$implicit`/`value`, `fraction`, `text`, `color`. |

## Related

- [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md): Reorder lists, move items between two lists, chips, spinners and avatar groups.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Sparkline and gauge](https://tesserang.dev/components/sparkline.md): Tiny trend lines and dial gauges drawn as SVG.
- [List row and filter bar](https://tesserang.dev/components/list-filter.md): A record as a row with a status stripe, and filters with chips, collapse and URL sync.

---

Source of truth: https://tesserang.dev/meters (this file is generated by `tools/gen-llm.mjs`).
