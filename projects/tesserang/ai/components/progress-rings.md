# Goal progress rings

> Concentric rings that show progress towards several goals.

- Docs page: https://tesserang.dev/progress-rings
- Category: Data
- Selectors: `tng-progress-rings`
- Classes: `TngProgressRings`
- Import from: `tesserang/viz`

## Overview

Concentric rings that show progress towards several goals, like an activity tracker. Rings fill with an animation, go on for a second lap past 100 percent, and every figure is repeated as text in the legend.

## When to use

Use goal progress rings when you need this: concentric rings that show progress towards several goals.

## When not to use

If this is not quite what you need, look at: [Gantt chart](https://tesserang.dev/components/gantt.md) (drag to plan: dependencies, progress, milestones and three zoom scales); [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md) (reorder lists, move items between two lists, chips, spinners and avatar groups).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngProgressRings } from 'tesserang/viz';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-progress-rings [rings]="goals" [size]="240" ariaLabel="Today's goals" />
```

```ts
import { Component } from '@angular/core';
import { TngProgressRings } from 'tesserang/viz';

@Component({
  selector: 'app-example',
  imports: [TngProgressRings],
  template: `
    <tng-progress-rings [rings]="goals" [size]="240" ariaLabel="Today's goals" />
  `,
})
export class Example {
  protected readonly goals = []; // your data
}
```

## More examples

### Three daily goals, one of them beaten

```html
<tng-progress-rings [rings]="goals()" ariaLabel="Today's goals" (ringSelect)="open($event)" />
```

```ts
import { TngProgressRings, TngRingGoal } from 'tesserang/viz';

goals = signal<TngRingGoal[]>([
  { label: 'Move', value: 450, target: 600, unit: 'kcal' },
  { label: 'Exercise', value: 45, target: 30, unit: 'min' }, // 150%: a second lap
  { label: 'Stand', value: 8, target: 12, unit: 'h', color: '#0d9488' },
]);
```

### A custom centre and compact numbers

```html
<tng-progress-rings [rings]="funds" [compact]="true" [size]="220">
  <ng-template #center let-text="text">
    <strong>{{ text }}</strong> <span>funded</span>
  </ng-template>
</tng-progress-rings>
```

```ts
// The slot context: $implicit (overall percent), text ("62%") and rings.
funds: TngRingGoal[] = [{ label: 'Hardware', value: 86_000, target: 120_000, unit: 'USD' }];
```

### From one to six rings

```html
<tng-progress-rings [rings]="sample(4)" [size]="170" [showLegend]="false" />
```

```ts
// Rings share the 240 unit chart: the more rings, the thinner each one (3 units at the least).
sample(n: number): TngRingGoal[] {
  return Array.from({ length: n }, (_, i) => ({ label: 'Goal ' + (i + 1), value: 30 + ((i * 23) % 80), target: 100 }));
}
```

### Invalid goals do not break the chart

```html
<tng-progress-rings [rings]="edge" />
```

```ts
edge: TngRingGoal[] = [
  { label: 'Zero progress', value: 0, target: 10 },
  { label: 'No target', value: 5, target: 0 },      // shown as "no valid value or target"
  { label: 'Not a number', value: NaN, target: 10 },
  { label: 'Huge', value: 1e12, target: 4e11, unit: 'bytes' },
];
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngProgressRings (`tng-progress-rings`)

Import: `import { TngProgressRings } from 'tesserang/viz';`

Concentric progress rings for several goals, like an activity tracker. Each ring fills towards its target with an animation (none when the visitor prefers reduced motion); going past the target draws a darker second lap and a tick at the start. A legend repeats every figure as text, hovering or focusing a ring or a legend row highlights both. Keyboard: Tab into the chart, the arrow keys move between rings, Enter or Space selects a ring.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `rings` | `readonly TngRingGoal[]` | `[]` | The goals, outermost ring first. |
| `size` | `number` | `240` | Largest width of the chart in pixels (it shrinks to fit its container). |
| `maxStroke` | `number` | `16` | Widest a ring may be, in chart units out of 240 (rings get thinner as more are added). |
| `gap` | `number` | `4` | Space between rings in chart units out of 240. |
| `animate` | `boolean` | `true` | Fills the rings with an animation when they appear and when values change. |
| `showLegend` | `boolean` | `true` | Shows the legend with every figure as text; when off it stays available to screen readers. |
| `compact` | `boolean` | `false` | Writes figures in short form (1.2K, 3.4M). |
| `locale` | `string` | `''` | BCP 47 locale for numbers; empty uses the browser's. |
| `valueFormat` | `((value: number) => string)` | `null` | Formats a figure as text; replaces the built-in number format. |
| `ariaLabel` | `string` | `'Goal progress'` | Accessible name of the chart. |
| `texts` | `Partial<TngRingsTexts>` | `{}` | Replaces any of the visible or spoken texts (for translation). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(ringSelect)` | `TngRingGoal` | Emits the goal when a ring is clicked or chosen with the keyboard. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#center` | `ng-template` | Template for the centre; context: `$implicit` (overall percent), `text`, `rings`. |

## Accessibility and keyboard

- Tab enters the chart and the arrow keys move between rings (outermost first); Enter or Space emits `ringSelect`. Every ring has a text name such as Move: 450 of 600 kcal, 75%, with over target added when the goal is beaten.
- The legend lists every goal with its figures and percentage, so no information lives only in the drawing. With `[showLegend]="false"` it stays available to screen readers.
- Past 100 percent the ring draws a darker second lap and a tick at the start, and the legend marks the figure with a star. Colour is not the only cue: each legend row carries the number of its ring, counted from the outside.
- Hovering or focusing a ring or its legend row highlights both and shows a tooltip. The fill animation is skipped when the visitor prefers reduced motion or `[animate]="false"`.
- The chart scales down to its container (a phone included) and stacks the legend under it on narrow containers. Rings get thinner as more are added; six fit comfortably.
- TngProgressRings: Keyboard: Tab into the chart, the arrow keys move between rings, Enter or Space selects a ring.

## Related

- [Gantt chart](https://tesserang.dev/components/gantt.md): Drag to plan: dependencies, progress, milestones and three zoom scales.
- [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md): Reorder lists, move items between two lists, chips, spinners and avatar groups.

---

Source of truth: https://tesserang.dev/progress-rings (this file is generated by `tools/gen-llm.mjs`).
