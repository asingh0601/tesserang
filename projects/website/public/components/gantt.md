# Gantt chart

> Drag to plan: dependencies, progress, milestones and three zoom scales.

- Docs page: https://tesserang.dev/gantt
- Category: Data
- Selectors: `tng-gantt`
- Classes: `TngGantt`
- Import from: `tesserang/planning`

## Overview

A task tree and a day, week or month timeline with progress, milestones, dependency arrows and a today line. Drag a bar to move it, drag its ends to resize it, or use the arrow keys on a focused bar.

## When to use

Use gantt chart when you need this: drag to plan: dependencies, progress, milestones and three zoom scales.

## When not to use

If this is not quite what you need, look at: [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md) (reorder lists, move items between two lists, chips, spinners and avatar groups); [Network graph](https://tesserang.dev/components/network-graph.md) (a force laid out graph of nodes and links with zoom, drag and selection); [Resource timeline](https://tesserang.dev/components/resource-timeline.md) (rooms or staff as rows and time across, with bookings you drag and resize).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngGantt } from 'tesserang/planning';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-gantt [tasks]="tasks()" scale="month" [readonly]="true" [toolbar]="false" />
```

```ts
import { Component } from '@angular/core';
import { TngGantt } from 'tesserang/planning';

@Component({
  selector: 'app-example',
  imports: [TngGantt],
  template: `
    <tng-gantt [tasks]="tasks()" scale="month" [readonly]="true" [toolbar]="false" />
  `,
})
export class Example {}
```

## More examples

### Project plan

```html
<tng-gantt [(tasks)]="tasks" (taskChange)="onChange($event)" height="26rem" />

tasks = signal<TngGanttTask[]>([
  { id: 'design', name: 'Design', start: '2026-12-01', end: '2026-12-12' },
  { id: 'brief', name: 'Brief', start: '2026-12-01', end: '2026-12-04', parent: 'design', progress: 100 },
  { id: 'ui', name: 'Interface', start: '2026-12-05', end: '2026-12-12', parent: 'design', dependsOn: ['brief'] },
  { id: 'launch', name: 'Launch', start: '2026-12-20', milestone: true, dependsOn: ['ui'] },
]);
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngGantt (`tng-gantt`)

Import: `import { TngGantt } from 'tesserang/planning';`

A Gantt chart: a task tree on the left, a day, week or month timeline on the right, progress fills, milestones, finish-to-start dependency arrows and a today line. Drag a bar to move it, drag its ends to resize it, or focus it and use the arrow keys (Shift+arrows change the end).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `rowHeight` | `number` | `40` | Height of one row in px. |
| `labelWidth` | `string` | `'14rem'` | CSS width of the task list. |
| `height` | `string` | `null` | Max height of the scroll area, e.g. "24rem". Leave empty to grow with the rows. |
| `toolbar` | `boolean` | `true` | Shows the toolbar with the scale switcher. |
| `readonly` | `boolean` | `false` | Turns off dragging and keyboard edits. |
| `locale` | `string` | `'en'` | BCP 47 locale used for dates and month names. |
| `labels` | `Partial<TngGanttLabels>` | `{}` | Overrides for the built-in texts. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(tasks)]` | `TngGanttTask[]` |  | Two-way list of tasks; updated when the user moves or resizes a bar. |
| `[(scale)]` | `TngGanttScale` | `'day'` | Two-way time scale of the timeline; day by default. |
| `[(selected)]` | `TngGanttId` | `null` | Two-way id of the selected task, or null for none. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(taskClick)` | `TngGanttTask` | Emits the task whose bar the user clicks. |
| `(taskChange)` | `TngGanttChange` | A bar was moved or resized. The `tasks` model is already updated. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `scrollToToday` | `(): void` | Scrolls the timeline so today is near the left edge (or the start, if today is outside the range). |

## Accessibility and keyboard

- TngGantt: Drag a bar to move it, drag its ends to resize it, or focus it and use the arrow keys (Shift+arrows change the end).

## Related

- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md): Reorder lists, move items between two lists, chips, spinners and avatar groups.
- [Network graph](https://tesserang.dev/components/network-graph.md): A force laid out graph of nodes and links with zoom, drag and selection.
- [Resource timeline](https://tesserang.dev/components/resource-timeline.md): Rooms or staff as rows and time across, with bookings you drag and resize.

---

Source of truth: https://tesserang.dev/gantt (this file is generated by `tools/gen-llm.mjs`).
