# Skeleton, progress

> Loading placeholders and progress bars.

- Docs page: https://tesserang.dev/skeleton
- Category: Display
- Selectors: `tng-skeleton`, `tng-progress-bar`
- Classes: `TngSkeleton`, `TngProgressBar`
- Import from: `tesserang`

## When to use

Use skeleton, progress when you need this: loading placeholders and progress bars.

## When not to use

If this is not quite what you need, look at: [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md) (reorder lists, move items between two lists, chips, spinners and avatar groups); [Meters and rank bars](https://tesserang.dev/components/meters.md) (ranked bars, progress bars with colour bands, multi-value meters and dial gauges); [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md) (inline notices, anchored confirmations and a blocking cover with a spinner); [Poll](https://tesserang.dev/components/poll.md) (a poll with single or multiple choice, results bars and a closing time).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSkeleton, TngProgressBar } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-skeleton shape="circle" size="3rem" />
```

```ts
import { Component } from '@angular/core';
import { TngSkeleton } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngSkeleton],
  template: `
    <tng-skeleton shape="circle" size="3rem" />
  `,
})
export class Example {}
```

## More examples

### skeleton.skeleton.card

```html
<tng-skeleton shape="circle" size="3rem" />
<tng-skeleton width="60%" />
<tng-skeleton width="90%" height="0.75rem" />
```

### skeleton.progress.determinate

```html
<tng-progress-bar [value]="35" [showValue]="true" height="1.25rem" />
<tng-progress-bar [value]="80" severity="success" />
<tng-progress-bar [value]="20" severity="danger" />
```

### skeleton.progress.indeterminate

```html
<tng-progress-bar [indeterminate]="true" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSkeleton (`tng-skeleton`)

Import: `import { TngSkeleton } from 'tesserang';`

A grey placeholder block that pulses while content loads.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `shape` | `'rectangle' \| 'circle'` | `'rectangle'` | Shape of the placeholder: rectangle (default) or circle. |
| `animation` | `'pulse' \| 'none'` | `'pulse'` | Loading animation: pulse (default) or none. |
| `width` | `string` | `'100%'` | Any CSS length. |
| `height` | `string` | `'1rem'` | Any CSS length for the height. |
| `size` | `string` |  | For a circle: diameter, overrides width and height. |
| `borderRadius` | `string` |  | CSS border radius; overrides the shape default. |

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

## Related

- [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md): Reorder lists, move items between two lists, chips, spinners and avatar groups.
- [Meters and rank bars](https://tesserang.dev/components/meters.md): Ranked bars, progress bars with colour bands, multi-value meters and dial gauges.
- [Message, confirm popup, block UI](https://tesserang.dev/components/messages.md): Inline notices, anchored confirmations and a blocking cover with a spinner.
- [Poll](https://tesserang.dev/components/poll.md): A poll with single or multiple choice, results bars and a closing time.

---

Source of truth: https://tesserang.dev/skeleton (this file is generated by `tools/gen-llm.mjs`).
