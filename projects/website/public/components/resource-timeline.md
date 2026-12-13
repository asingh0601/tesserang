# Resource timeline

> Rooms or staff as rows and time across, with bookings you drag and resize.

- Docs page: https://tesserang.dev/resource-timeline
- Category: Data
- Selectors: `tng-resource-timeline`
- Classes: `TngResourceTimeline`
- Import from: `tesserang/planning`

## Overview

Rooms, people or machines as rows and time across. Bookings are bars you drag to another time or resource, resize by their edges or create by dragging on empty space. Overlaps are refused with clear feedback, and only the rows and bars in view are rendered, so hundreds of resources stay quick.

## When to use

Use resource timeline when you need this: rooms or staff as rows and time across, with bookings you drag and resize.

## When not to use

If this is not quite what you need, look at: [Gantt chart](https://tesserang.dev/components/gantt.md) (drag to plan: dependencies, progress, milestones and three zoom scales); [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export); [Kanban board](https://tesserang.dev/components/kanban.md) (columns of cards you drag between lists); [KPI grid](https://tesserang.dev/components/kpi-grid.md) (a grid of KPI cards you reorder by drag or keyboard).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngResourceTimeline } from 'tesserang/planning';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-resource-timeline [resources]="rooms" [(bookings)]="bookings" zoom="hour" (slotCreate)="add($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngResourceTimeline } from 'tesserang/planning';

@Component({
  selector: 'app-example',
  imports: [TngResourceTimeline],
  template: `
    <tng-resource-timeline [resources]="rooms" [(bookings)]="bookings" zoom="hour" (slotCreate)="add($event)" />
  `,
})
export class Example {
  protected readonly bookings = signal<any>(null); // set the initial value
  protected readonly rooms = []; // your data
  protected add(): void {
    // your code
  }
}
```

## More examples

### Rooms by hour, grouped by floor

```html
<tng-resource-timeline [resources]="rooms" [(bookings)]="bookings" zoom="hour" [rangeDays]="5"
  (bookingMove)="log('Moved', $event)" (bookingResize)="log('Resized', $event)"
  (slotCreate)="create($event)" (invalidDrop)="refused($event)">
  <ng-template #booking let-b><strong>{{ b.title }}</strong></ng-template>
</tng-resource-timeline>
```

```ts
import { TngResourceTimeline, TngRtBooking, TngRtResource, TngRtSlot } from 'tesserang/planning';

rooms: TngRtResource[] = [
  { id: 'a1', name: 'Atlas', group: 'Floor 1' },
  { id: 'b2', name: 'Elm (closed)', group: 'Floor 2', disabled: true },
];
bookings = signal<TngRtBooking[]>([
  { id: 1, resourceId: 'a1', start: '2026-12-14T09:00:00', end: '2026-12-14T11:00:00', title: 'Sprint planning' },
]);

create(slot: TngRtSlot) {
  // { resourceId, start: Date, end: Date }: add the booking yourself, asking for a title first if you like
  this.bookings.update((l) => [...l, { id: crypto.randomUUID(), resourceId: slot.resourceId, start: slot.start, end: slot.end, title: 'New' }]);
}
```

### Staff by day with overlapping, locked and custom bars

```html
<tng-resource-timeline [resources]="staff" [(bookings)]="bookings" zoom="day" [rangeDays]="45" [allowOverlap]="true">
  <ng-template #resource let-r><i [style.background]="r.data"></i>{{ r.name }}</ng-template>
  <ng-template #booking let-b>{{ b.title }} @if (b.locked) { locked }</ng-template>
</tng-resource-timeline>
```

```ts
// A locked booking cannot be moved, resized or deleted. Overlaps stack in lanes with allowOverlap.
{ id: 'p3', resourceId: 2, start: d(0), end: d(3), title: 'On leave', locked: true, color: '#64748b' }
```

### 200 resources, 5,000 bookings

```html
<tng-resource-timeline [resources]="resources" [(bookings)]="bookings" zoom="day" [rangeDays]="90" />
```

```ts
// 200 resources in 8 groups and 5,000 bookings. Rows and bars are windowed by scroll position, and the
// per-resource lookups are computed once per change, so scrolling and dragging stay smooth.
resources = Array.from({ length: 200 }, (_, i) => ({ id: i, name: 'Machine ' + (i + 1), group: 'Line ' + (Math.floor(i / 25) + 1) }));
```

### Read only

```html
<tng-resource-timeline [resources]="rooms" [bookings]="bookings()" [readonly]="true" [showToolbar]="false" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngResourceTimeline (`tng-resource-timeline`)

Import: `import { TngResourceTimeline } from 'tesserang/planning';`

A resource timeline (a booking board): rows are rooms, people or machines, columns are time at hour, day or week zoom. Bookings are bars you drag between resources and times, resize by their edges, or create by dragging on empty space; overlaps are refused unless `allowOverlap` is set. Only the rows and bars in view are rendered, so 200 resources and thousands of bookings stay light. Keyboard: Tab to a booking, arrows move between bookings, Enter picks it up, then arrows move it, Shift+arrows resize, Enter drops, Escape cancels, Delete removes.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `resources` | `readonly TngRtResource[]` | `[]` | The rows: rooms, people or machines. Give them a `group` to list them under collapsible headings. |
| `rangeStart` | `TngRtTime` | `null` | First instant of the timeline; defaults to the start of today. |
| `rangeDays` | `number` | `28` | Length of the timeline in days. |
| `columnWidth` | `number, unknown` | `null` | Width of one unit (an hour, a day or a week by zoom) in pixels; empty uses the zoom's default. |
| `snapMinutes` | `number, unknown` | `null` | Snap size in minutes for moves, resizes and new bookings; empty uses 15 minutes (hour), 1 hour (day) or 1 day (week). |
| `rowHeight` | `number` | `44` | Height of a resource row in pixels. |
| `groupHeight` | `number` | `32` | Height of a group heading row in pixels. |
| `resourceColumnWidth` | `number` | `190` | Width of the sticky resource column in pixels on wide screens (it narrows on a phone). |
| `height` | `string` | `'30rem'` | CSS height of the timeline viewport; the rows scroll inside it. |
| `allowOverlap` | `boolean` | `false` | Allows bookings of one resource to overlap (they stack in lanes). |
| `allowCreate` | `boolean` | `true` | Allows creating bookings by dragging on empty space. |
| `allowDelete` | `boolean` | `true` | Allows deleting the focused booking with the Delete key. |
| `readonly` | `boolean` | `false` | Shows the bookings without allowing changes. |
| `disabled` | `boolean` | `false` | Disables the timeline. |
| `showNow` | `boolean` | `true` | Shows a line at the current time. |
| `now` | `TngRtTime` | `null` | The current moment; set it to freeze the line. Defaults to the clock, refreshed each half minute. |
| `showToolbar` | `boolean` | `true` | Shows the zoom buttons and the Today button. |
| `textAlternative` | `boolean` | `false` | Renders a visually hidden table of the bookings for screen readers (best for small data sets). |
| `weekStart` | `number` | `1` | First day of the week for the week zoom, 0 = Sunday ... 6 = Saturday. |
| `hourFormat` | `12 \| 24 \| 'auto'` | `'auto'` | Clock style of the hour labels: 12, 24, or `auto` to follow the locale. |
| `locale` | `string` |  | Locale for dates and times; defaults to the application locale. |
| `ariaLabel` | `string` | `'Resource timeline'` | Accessible name of the timeline. |
| `resourceHeading` | `string` | `'Resources'` | Heading of the resource column. |
| `timeHeading` | `string` | `'Time'` | Accessible name of the time header. |
| `zoomLabel` | `string` | `'Zoom'` | Accessible name of the zoom button group. |
| `zoomTexts` | `Record<TngRtZoom, string>` | `{ hour: 'Hour', day: 'Day', week: 'Week' }` | Texts of the three zoom buttons. |
| `todayLabel` | `string` | `'Today'` | Text of the button that scrolls to the current time. |
| `emptyText` | `string` | `'No resources to show.'` | Shown when there are no resources. |
| `instructions` | `string` | `'Move between bookings with the arrow keys. Press Enter to pick one up, then arrows move it, Shift with Left or Right resizes the end, Control and Shift with Left or Right resizes the start, Enter drops it and Escape cancels. Delete removes it.'` | Keyboard help read with the grid. |
| `summaryText` | `(resources: number, bookings: number, range: string) => string` | `(r, b, range) => `${r} resources, ${b} bookings, ${range}.`` | Describes the grid for screen readers; receives the number of resources and bookings and the range text. |
| `bookingLabel` | `(title: string, resource: string, range: string) => string` | `(t, r, range) => `${t \|\| 'Booking'}, ${r}, ${range}`` | Names a booking for screen readers; receives the title, the resource name and the time range. |
| `invalidTexts` | `Record<TngRtInvalidReason, string>` | `{ overlap: 'Overlaps another booking', range: 'Outside the timeline', locked: 'This booking is locked', 'resource-disabled': 'This resource is not available', 'unknown-resource': 'Unknown resource', 'zero-length': 'A booking needs a length', }` | Why a drop is refused, by reason. |
| `pickedUpText` | `(name: string) => string` | `(n) => `${n} picked up`` | Spoken when a booking is picked up; receives the booking name. |
| `droppedText` | `(name: string, where: string) => string` | `(n, w) => `${n} moved to ${w}`` | Spoken when a booking is dropped; receives the name and the new position. |
| `deletedText` | `(name: string) => string` | `(n) => `${n} deleted`` | Spoken when a booking is deleted; receives the booking name. |
| `cancelledText` | `string` | `'Cancelled'` | Spoken when a move is cancelled. |
| `altBooking` | `string` | `'Booking'` | Header of the booking column of the text alternative table. |
| `altStart` | `string` | `'Start'` | Header of the start column of the text alternative table. |
| `altEnd` | `string` | `'End'` | Header of the end column of the text alternative table. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(bookings)]` | `TngRtBooking[]` | `[]` | The bookings (bars). Two-way bindable: moves, resizes and deletes update it. |
| `[(zoom)]` | `TngRtZoom` | `'day'` | Zoom level of the time axis: `hour`, `day` or `week`. Two-way bindable. |
| `[(selected)]` | `string \| number` | `null` | Id of the selected booking. Two-way bindable. |
| `[(collapsedGroups)]` | `string[]` | `[]` | Names of the collapsed groups. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(bookingClick)` | `TngRtBooking` | Emits when a booking is clicked or tapped, or selected with the keyboard. |
| `(bookingDblClick)` | `TngRtBooking` | Emits when a booking is double clicked or F2 is pressed on it. |
| `(bookingMove)` | `TngRtChange` | Emits after a booking was moved to another time or resource. |
| `(bookingResize)` | `TngRtChange` | Emits after a booking was resized by an edge. |
| `(bookingDelete)` | `TngRtBooking` | Emits after a booking was deleted with the keyboard. |
| `(slotCreate)` | `TngRtSlot` | Emits when the user dragged out a new slot on empty space; add the booking yourself. |
| `(slotClick)` | `TngRtSlot` | Emits when empty space is clicked or tapped. |
| `(invalidDrop)` | `TngRtInvalid` | Emits when a drop or a new booking was refused, with the reason. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#booking` | `ng-template` | Template of a bar's content; context: `$implicit` (booking), `resource`, `selected`. |
| `#resource` | `ng-template` | Template of a resource's name in the left column; context: `$implicit` (resource). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `scrollToTime` | `(time: TngRtTime): void` | Scrolls so the given time is near the left of the plot; `smooth` is ignored when the user prefers reduced motion. |
| `scrollToNow` | `(initial = false): void` | Scrolls to the current time (or the start when it is outside the range). |
| `setZoom` | `(z: TngRtZoom): void` | Changes the zoom and keeps the time in the middle of the view where it was. |
| `toggleGroup` | `(name: string): void` | Expands or collapses a group by name. |

## Accessibility and keyboard

- The timeline is an ARIA grid: a header row, a row per resource (with the name as row header) and bars as buttons named with title, resource and time range. A description read with the grid gives the counts and the keys. Because rows outside the view are not in the DOM, `aria-rowcount` and `aria-rowindex` tell assistive technology where it is; turn on `textAlternative` for a hidden table of every booking (up to 500) when the data set is small.
- Tab enters the grid and lands on one booking (roving tab stop). Left and Right go to the previous or next booking of that resource, Up and Down to the nearest booking of the row above or below, Home and End to the first or last. Enter or Space selects it and picks it up.
- While picked up: Left and Right move it by one snap, Up and Down change resource, Shift with Left or Right moves the end, Control and Shift with Left or Right moves the start, Enter drops (a refused drop keeps it picked up so you can fix it), Escape cancels. Each step is announced. Delete removes the focused booking; F2 raises `bookingDblClick`.
- Mouse and pen start a drag after 3 px. On touch, press and hold a bar or empty space briefly, then drag; a normal swipe scrolls. The view scrolls on its own when you hold a bar near an edge.
- On a phone the resource column narrows to 96 px and stays fixed while the time header and bars scroll sideways. Dark mode follows the theme tokens.
- TngResourceTimeline: Keyboard: Tab to a booking, arrows move between bookings, Enter picks it up, then arrows move it, Shift+arrows resize, Enter drops, Escape cancels, Delete removes.

## Related

- [Gantt chart](https://tesserang.dev/components/gantt.md): Drag to plan: dependencies, progress, milestones and three zoom scales.
- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.
- [Kanban board](https://tesserang.dev/components/kanban.md): Columns of cards you drag between lists.
- [KPI grid](https://tesserang.dev/components/kpi-grid.md): A grid of KPI cards you reorder by drag or keyboard.

---

Source of truth: https://tesserang.dev/resource-timeline (this file is generated by `tools/gen-llm.mjs`).
