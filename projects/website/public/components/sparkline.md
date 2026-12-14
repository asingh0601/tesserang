# Sparkline and gauge

> Tiny trend lines and dial gauges drawn as SVG.

- Docs page: https://tesserang.dev/sparkline
- Category: Data
- Selectors: `tng-sparkline`, `tng-gauge`
- Classes: `TngSparkline`, `TngGauge`
- Import from: `tesserang`

## When to use

Use sparkline and gauge when you need this: tiny trend lines and dial gauges drawn as SVG.

## When not to use

If this is not quite what you need, look at: [Meters and rank bars](https://tesserang.dev/components/meters.md) (ranked bars, progress bars with colour bands, multi-value meters and dial gauges); [Cartesian chart](https://tesserang.dev/components/cartesian-chart.md) (bars, stacked bars, horizontal bars, lines, areas and mixed charts as SVG, with legend toggle, tooltips and keyboard access); [Waterfall, candlestick, bullet and radar](https://tesserang.dev/components/charts-extra.md) (four more chart types drawn as SVG); [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md) (four more chart types drawn as SVG without a chart library).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSparkline, TngGauge } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-sparkline [data]="visits" type="area" tone="auto" [smooth]="true" [showLast]="true" />
```

```ts
import { Component } from '@angular/core';
import { TngSparkline } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngSparkline],
  template: `
    <tng-sparkline [data]="visits" type="area" tone="auto" [smooth]="true" [showLast]="true" />
  `,
})
export class Example {
  protected readonly visits = []; // your data
}
```

## More examples

### sparkline.sparkline.types

```html
<tng-sparkline [data]="visits" />
<tng-sparkline [data]="visits" type="area" />
<tng-sparkline [data]="visits" type="bar" />
<tng-sparkline [data]="results" type="winloss" />
```

```ts
import { TngSparkline } from 'tesserang';

@Component({ imports: [TngSparkline], /* ... */ })
export class Demo {
  visits = [4, 6, 5, 9, 8, 12, 10, 14, 13, 17, 15, 19];
  falling = [19, 17, 18, 14, 15, 11, 12, 9, 10, 7, 8, 5];
  results = [1, 1, -1, 1, 0, -1, -1, 1, 1, 1, -1, 1]; // win, loss, draw
  gaps = [3, 5, 4, NaN, 7, 6, null, 9, 8];
}
```

### sparkline.sparkline.tone

```html
<tng-sparkline [data]="visits" type="area" tone="auto" [smooth]="true" [showLast]="true" />
<tng-sparkline [data]="falling" type="area" tone="auto" [smooth]="true" [showLast]="true" />
<tng-sparkline [data]="visits" [showMinMax]="true" [showLast]="true" [height]="44" />
<tng-sparkline [data]="visits" type="bar" stroke="#8b5cf6" [showLast]="true" />
```

```ts
import { TngSparkline } from 'tesserang';

@Component({ imports: [TngSparkline], /* ... */ })
export class Demo {
  visits = [4, 6, 5, 9, 8, 12, 10, 14, 13, 17, 15, 19];
  falling = [19, 17, 18, 14, 15, 11, 12, 9, 10, 7, 8, 5];
  results = [1, 1, -1, 1, 0, -1, -1, 1, 1, 1, -1, 1]; // win, loss, draw
  gaps = [3, 5, 4, NaN, 7, 6, null, 9, 8];
}
```

### sparkline.sparkline.table

```html
<table>
  <thead><tr><th>Metric</th><th>Now</th><th class="spark">Last 12 weeks</th></tr></thead>
  <tbody>
    @for (r of rows; track r.name) {
      <tr>
        <td>{{ r.name }}</td>
        <td>{{ r.value }}</td>
        <!-- a fluid sparkline fills its cell, so give the column a width -->
        <td class="spark"><tng-sparkline [data]="r.data" [tone]="r.tone" type="area" [height]="26" [smooth]="true" /></td>
      </tr>
    }
  </tbody>
</table>
```

```ts
import { TngSparkline } from 'tesserang';

@Component({ imports: [TngSparkline], styles: '.spark { width: 160px; }', /* ... */ })
export class Demo {
  rows = [
    { name: 'Sign-ups', value: '1,284', data: [30, 34, 33, 40, 44, 41, 52, 58, 61, 66, 70, 79], tone: 'auto' },
    { name: 'Churn', value: '2.1%', data: [3.4, 3.1, 3.3, 3.0, 2.9, 2.8, 2.6, 2.7, 2.4, 2.3, 2.2, 2.1], tone: 'auto' },
  ];
}
```

### sparkline.sparkline.tooltip

```html
<tng-sparkline
  [data]="monthly" type="area" [height]="64"
  [interactive]="true" [showLast]="true"
  [format]="money" label="Monthly revenue, 2026"
  (activeChange)="active.set($event)" />
```

```ts
import { TngSparkline, TngSparkPoint } from 'tesserang';

@Component({ imports: [TngSparkline], /* ... */ })
export class Demo {
  monthly: TngSparkPoint[] = [
    { label: 'Jan', value: 41200 }, { label: 'Feb', value: 39800 }, { label: 'Mar', value: 45100 },
    /* ... */
  ];
  active = signal<number | null>(null);
  money = (v: number) => '$' + v.toLocaleString('en-US');
}
```

### sparkline.sparkline.edge

```html
<tng-sparkline [data]="[]" />
<tng-sparkline [data]="[7]" [showLast]="true" />
<tng-sparkline [data]="gaps" [showLast]="true" />
<tng-sparkline [data]="[5, 5, 5, 5, 5]" />
<tng-sparkline [data]="visits" [width]="80" />
<tng-sparkline [data]="[20, 30, 25]" [min]="0" [max]="100" />
```

```ts
import { TngSparkline } from 'tesserang';

@Component({ imports: [TngSparkline], /* ... */ })
export class Demo {
  visits = [4, 6, 5, 9, 8, 12, 10, 14, 13, 17, 15, 19];
  falling = [19, 17, 18, 14, 15, 11, 12, 9, 10, 7, 8, 5];
  results = [1, 1, -1, 1, 0, -1, -1, 1, 1, 1, -1, 1]; // win, loss, draw
  gaps = [3, 5, 4, NaN, 7, 6, null, 9, 8];
}
```

### sparkline.gauge.arc

```html
<tng-gauge [value]="load()" label="CPU load" unit="%" [thresholds]="bands" />
<tng-gauge type="circle" [value]="load()" label="CPU load" unit="%" [thresholds]="bands" [size]="170" />
<tng-gauge type="meter" [value]="load()" label="CPU load" unit="%" [thresholds]="bands" [size]="220" [thickness]="10" />
```

```ts
import { TngGauge, TngGaugeThreshold } from 'tesserang';

@Component({ imports: [TngGauge], /* ... */ })
export class Demo {
  load = signal(64);
  bands: TngGaugeThreshold[] = [
    { upTo: 60, color: 'var(--tng-success)' },
    { upTo: 85, color: 'var(--tng-warning)' },
    { upTo: 100, color: 'var(--tng-danger)' },
  ];
  oneDecimal = (v: number) => v.toFixed(1);
}
```

### sparkline.gauge.ticks

```html
<tng-gauge [value]="62" [min]="0" [max]="120" unit="km/h" label="Speed" [showTicks]="true" [tickCount]="5" [size]="200" />
<tng-gauge type="circle" [value]="3.7" [min]="0" [max]="5" label="Rating" [format]="oneDecimal" [showTicks]="true" [tickCount]="6" [size]="190" />
<tng-gauge type="meter" [value]="18" [min]="0" [max]="25" unit="GB" label="Storage used" [showTicks]="true" [size]="240" [animated]="false" />
```

```ts
import { TngGauge, TngGaugeThreshold } from 'tesserang';

@Component({ imports: [TngGauge], /* ... */ })
export class Demo {
  load = signal(64);
  bands: TngGaugeThreshold[] = [
    { upTo: 60, color: 'var(--tng-success)' },
    { upTo: 85, color: 'var(--tng-warning)' },
    { upTo: 100, color: 'var(--tng-danger)' },
  ];
  oneDecimal = (v: number) => v.toFixed(1);
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSparkline (`tng-sparkline`)

Import: `import { TngSparkline } from 'tesserang';`

A tiny trend chart drawn as SVG: line, area, bar or win/loss. It is fluid by default (fills its container), reads as one image with an automatic text summary, and shows a tooltip on hover. Set `interactive` to let keyboard users step through the points with the arrow keys.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `readonly (number \| TngSparkPoint)[]` | `[]` | Numbers, or objects with `value` and an optional `label` shown in the tooltip. NaN and null leave a gap. |
| `type` | `TngSparklineType` | `'line'` | Chart style: `line`, `area`, `bar` or `winloss` (up bar for values above 0, down bar below 0). |
| `width` | `number, unknown` | `null` | Fixed width in pixels. Leave unset for a fluid chart that fills its container. |
| `height` | `number` | `32` | Height in pixels. |
| `stroke` | `string` | `null` | Line and bar colour (any CSS colour); overrides `tone`. |
| `fill` | `string` | `null` | Area fill colour; by default the stroke colour at low opacity. |
| `strokeWidth` | `number` | `1.5` | Line width in pixels. |
| `showLast` | `boolean` | `false` | Mark the last value with a dot (bars: the other bars are dimmed). |
| `showMinMax` | `boolean` | `false` | Mark the highest (green) and lowest (red) values. |
| `tone` | `TngSparklineTone` | `'brand'` | `brand` uses the theme colour; `auto` is green when the series ends above where it started and red when below. |
| `smooth` | `boolean` | `false` | Draw the line as a smooth curve that never overshoots the data. |
| `min` | `number, unknown` | `null` | Lowest value of the scale; by default the lowest value (bars start at 0). |
| `max` | `number, unknown` | `null` | Highest value of the scale; by default the highest value. |
| `label` | `string` | `''` | Assistive text. Leave empty for an automatic summary built by `describe`. |
| `describe` | `(summary: TngSparklineSummary) => string` | `tngDefaultSparklineSummary` | Builds the automatic assistive text; replace it to translate. |
| `emptyLabel` | `string` | `'No data'` | Assistive text when there is no usable value. |
| `format` | `(value: number) => string` | `defaultFormat` | Formats values in the tooltip and the summary. |
| `tooltip` | `boolean` | `true` | Show the value in a tooltip on hover and while a point is active. |
| `interactive` | `boolean` | `false` | Make the chart focusable so the arrow keys, Home and End step through the points and announce each value. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(activeChange)` | `number \| null` | Emits the index of the active point while hovering or stepping with the keyboard, and null when it ends. |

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

## Accessibility and keyboard

- TngSparkline: Set `interactive` to let keyboard users step through the points with the arrow keys.

## Related

- [Meters and rank bars](https://tesserang.dev/components/meters.md): Ranked bars, progress bars with colour bands, multi-value meters and dial gauges.
- [Cartesian chart](https://tesserang.dev/components/cartesian-chart.md): Bars, stacked bars, horizontal bars, lines, areas and mixed charts as SVG, with legend toggle, tooltips and keyboard access.
- [Waterfall, candlestick, bullet and radar](https://tesserang.dev/components/charts-extra.md): Four more chart types drawn as SVG.
- [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md): Four more chart types drawn as SVG without a chart library.

---

Source of truth: https://tesserang.dev/sparkline (this file is generated by `tools/gen-llm.mjs`).
