# Scheduler

> Month, week and day calendar views with events.

- Docs page: https://tesserang.dev/scheduler
- Category: Data
- Selectors: `tng-scheduler`
- Classes: `TngScheduler`
- Import from: `tesserang/planning`

## Overview

A calendar with month, week, day and agenda views. Events stack, overlap side by side, span days, and can be dragged and resized with mouse, touch or keyboard. All times are local to the browser; there is no time zone conversion.

## When to use

Use scheduler when you need this: month, week and day calendar views with events.

## When not to use

If this is not quite what you need, look at: [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Calendar heatmap](https://tesserang.dev/components/calendar-heatmap.md) (a year of daily values as a grid of coloured squares); [Saved views](https://tesserang.dev/components/saved-views.md) (save, name, share and restore grid filters, sorts and columns); [Tree](https://tesserang.dev/components/tree.md) (expandable hierarchy with single, multiple and checkbox selection).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngScheduler } from 'tesserang/planning';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-scheduler [events]="events()" [date]="day" view="day" [slotMinutes]="15" [hourStart]="8" [hourEnd]="18" [views]="['day', 'agenda']" />
```

```ts
import { Component } from '@angular/core';
import { TngScheduler } from 'tesserang/planning';

@Component({
  selector: 'app-example',
  imports: [TngScheduler],
  template: `
    <tng-scheduler [events]="events()" [date]="day" view="day" [slotMinutes]="15" [hourStart]="8" [hourEnd]="18" [views]="['day', 'agenda']" />
  `,
})
export class Example {
  protected readonly day = []; // your data
}
```

## More examples

### Basic month

```html
<tng-scheduler
  [events]="events()"
  [(date)]="date"
  (eventClick)="open($event)"
  (slotSelect)="create($event)" />
```

```ts
import { TngScheduler, TngSchedulerEvent, TngSchedulerSlot } from 'tesserang/planning';

date = signal(new Date());
events = signal<TngSchedulerEvent[]>([
  { id: 1, title: 'Sprint planning', start: new Date(2026, 11, 14, 9), end: new Date(2026, 11, 14, 10, 30), color: '#0ea5e9' },
  { id: 2, title: 'Release freeze', start: new Date(2026, 11, 16), end: new Date(2026, 11, 18), allDay: true, color: '#dc2626' },
]);
open(e: TngSchedulerEvent) { /* show details */ }
create(s: TngSchedulerSlot) { /* s.start, s.end, s.allDay */ }
```

### Week with editable events

```html
<tng-scheduler
  [events]="events()"
  view="week"
  [editable]="true"
  [slotMinutes]="30"
  [hourStart]="7"
  [hourEnd]="20"
  [firstDayOfWeek]="1"
  (eventChange)="onChange($event)"
  (slotSelect)="onSlot($event)" />
```

```ts
onChange(c: TngSchedulerEventChange) {
  // the input array is never mutated: replace it
  this.events.update(list => list.map(e => (e.id === c.event.id ? { ...e, start: c.start, end: c.end } : e)));
}
```

### Agenda

```html
<tng-scheduler [events]="events()" view="agenda" [agendaDays]="21" [views]="['agenda', 'month']" emptyLabel="Nothing planned" />
```

```ts
events = signal<TngSchedulerEvent[]>([...]);
```

### Custom colours and more than fits

```html
<tng-scheduler [events]="events()" [maxEventsPerDay]="2" [resourceColors]="colors" />
```

```ts
// a colour per event ...
{ id: 1, title: 'Vendor call', start, end, color: '#f59e0b' }
// ... or per resource
colors = { Design: '#8b5cf6', Support: '#16a34a' };
{ id: 2, title: 'Support rota', start, end, resource: 'Support' }
```

### Translated labels and locale

```html
<tng-scheduler [events]="events()" locale="de" [firstDayOfWeek]="1"
  todayLabel="Heute" monthLabel="Monat" weekLabel="Woche" dayLabel="Tag" agendaLabel="Liste"
  previousLabel="Zurück" nextLabel="Weiter" allDayLabel="Ganztägig" moreLabel="weitere" viewsLabel="Ansicht" />
```

```ts
events = signal<TngSchedulerEvent[]>([...]);
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngScheduler (`tng-scheduler`)

Import: `import { TngScheduler } from 'tesserang/planning';`

A calendar with month, week, day and agenda views. Events are placed from the `events` input and are never changed: edits (drag, resize, Alt+arrow keys) are reported through `eventChange` and the host applies them. All dates are local time of the browser; no time zone conversion is done. Keyboard: arrows move between cells, Home and End jump along the row or day, PageUp and PageDown change the period, Enter selects a cell, Alt+arrows move a focused event and Alt+Shift+Up or Down resize it.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `events` | `TngSchedulerEvent[]` | `[]` | Events to show. The array and its events are never changed by the component. |
| `views` | `TngSchedulerView[]` | `['month', 'week', 'day', 'agenda']` | Views offered in the view switcher, in order. |
| `firstDayOfWeek` | `number` | `0` | First day of the week, 0 for Sunday to 6 for Saturday. |
| `locale` | `string` |  | BCP 47 locale for names and times; defaults to the `lang` of the page. |
| `hourStart` | `number` | `0` | First hour (0 to 23) shown in the week and day views. |
| `hourEnd` | `number` | `24` | Hour (1 to 24) where the week and day views end. |
| `slotMinutes` | `number` | `30` | Length of one time slot in minutes; drags snap to it. |
| `editable` | `boolean` | `false` | Lets users drag events to move them and drag the bottom edge to resize them. |
| `selectable` | `boolean` | `true` | Lets users click or drag over empty cells to pick a range (`slotSelect`). |
| `nowIndicator` | `boolean` | `true` | Shows a line at the current time in the week and day views. |
| `maxEventsPerDay` | `number` | `3` | Most event rows shown in one month cell before "+N more". |
| `agendaDays` | `number` | `30` | Number of days the agenda view lists, starting at the focus date. |
| `resourceColors` | `Record<string, string>` | `{}` | Colours by `resource` key, used when an event has no colour of its own. |
| `ariaLabel` | `string` | `'Calendar'` | Accessible name of the toolbar. |
| `todayLabel` | `string` | `'Today'` | Label of the button that jumps to today. |
| `monthLabel` | `string` | `'Month'` | Label of the month view button. |
| `weekLabel` | `string` | `'Week'` | Label of the week view button. |
| `dayLabel` | `string` | `'Day'` | Label of the day view button. |
| `agendaLabel` | `string` | `'Agenda'` | Label of the agenda view button. |
| `previousLabel` | `string` | `'Previous'` | Accessible name of the previous period button. |
| `nextLabel` | `string` | `'Next'` | Accessible name of the next period button. |
| `allDayLabel` | `string` | `'All day'` | Label of the all-day row and all-day events. |
| `moreLabel` | `string` | `'more'` | Word after the count in the "+N more" button. |
| `emptyLabel` | `string` | `'No events in this period'` | Text of the agenda when no event is in the period. |
| `viewsLabel` | `string` | `'View'` | Accessible name of the view switcher group. |
| `closeLabel` | `string` | `'Close'` | Accessible name of the button that closes the "more" popover. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(date)]` | `Date` | `new Date()` | Focus date; the visible period is the one containing it. |
| `[(view)]` | `TngSchedulerView` | `'month'` | Current view: month, week, day or agenda. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(eventClick)` | `TngSchedulerEvent` | Emits the event the user clicked, pressed Enter on, or picked in the "more" popover. |
| `(slotSelect)` | `TngSchedulerSlot` | Emits the range picked by clicking or dragging over empty cells, or by pressing Enter on a cell. |
| `(eventChange)` | `TngSchedulerEventChange` | Emits the new start and end after an event was dragged, resized or moved by keyboard. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `goToday` | `(): void` | Moves the focus date to today. |
| `step` | `(dir: number): void` | Moves the visible period one step back (-1) or forward (1). |

## Accessibility and keyboard

- The calendar is a `grid` of `gridcell`s with a single tab stop; every event is a button labelled with its title, time and date. A live region announces the period when it changes.
- `Arrow keys` move between days (month) or days and time slots (week, day); the arrow up from the first slot reaches the all-day row.
- `Home` and `End` go to the start or end of the week row, or to the first and last slot of the day.
- `PageUp` and `PageDown` change the month, week, day or agenda period.
- `Enter` or `Space` on a cell emits `slotSelect`; `Enter` on an event emits `eventClick`.
- `Alt`+arrows move a focused event when `editable` is on; `Alt`+`Shift`+`Up` or `Down` change its length.
- `Esc` closes the "more" list (focus returns to its button) or cancels a drag.
- TngScheduler: Events are placed from the `events` input and are never changed: edits (drag, resize, Alt+arrow keys) are reported through `eventChange` and the host applies them.
- TngScheduler: Keyboard: arrows move between cells, Home and End jump along the row or day, PageUp and PageDown change the period, Enter selects a cell, Alt+arrows move a focused event and Alt+Shift+Up or Down resize it.

## Related

- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Calendar heatmap](https://tesserang.dev/components/calendar-heatmap.md): A year of daily values as a grid of coloured squares.
- [Saved views](https://tesserang.dev/components/saved-views.md): Save, name, share and restore grid filters, sorts and columns.
- [Tree](https://tesserang.dev/components/tree.md): Expandable hierarchy with single, multiple and checkbox selection.

---

Source of truth: https://tesserang.dev/scheduler (this file is generated by `tools/gen-llm.mjs`).
