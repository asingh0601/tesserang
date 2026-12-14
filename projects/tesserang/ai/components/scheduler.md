# Scheduler

> Month, week and day calendar views with events.

- Docs page: https://tesserang.dev/scheduler
- Category: Data
- Selectors: `tng-scheduler`
- Classes: `TngScheduler`
- Import from: `tesserang/planning`

## When to use

Use scheduler when you need this: month, week and day calendar views with events.

## When not to use

If this is not quite what you need, look at: [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Scheduler, slot picker, lightbox and comments: extras](https://tesserang.dev/components/scheduler-extras.md) (#event template, resources, range-driven slot loading, embeds and comment extras); [Range calendar](https://tesserang.dev/components/range-calendar.md) (pick a date range over several months, with day rules and a price in each day); [Calendar heatmap](https://tesserang.dev/components/calendar-heatmap.md) (a year of daily values as a grid of coloured squares).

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

### scheduler.demos.month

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

### scheduler.demos.week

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

### scheduler.demos.agenda

```html
<tng-scheduler [events]="events()" view="agenda" [agendaDays]="21" [views]="['agenda', 'month']" emptyLabel="Nothing planned" />
```

```ts
events = signal<TngSchedulerEvent[]>([...]);
```

### scheduler.demos.colors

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

### scheduler.demos.i18n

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
| `resources` | `readonly string[]` | `null` | Only events with one of these `resource` keys are shown; null (default) shows all. An event without a resource is hidden when this list is set. |
| `scrollToHour` | `number` | `null` | Hour (0 to 24, fractions allowed) the week and day views scroll to when they open or the view changes, while the rest of the day stays reachable by scrolling. Unset scrolls to 8:00. |
| `dragPointer` | `'mouse' \| 'any'` | `'any'` | Which pointers may drag or resize events: `any` (default; touch needs a long press) or `mouse` (touch and pen never start a drag, so the page can offer its own "Move to..." action). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(date)]` | `Date` | `new Date()` | Focus date; the visible period is the one containing it. |
| `[(view)]` | `TngSchedulerView` | `'month'` | Current view: month, week, day or agenda. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(eventClick)` | `TngSchedulerEvent` | Emits the event the user clicked, pressed Enter on, or picked in the "more" popover. |
| `(eventPick)` | `TngSchedulerEventPick` | Like `eventClick`, with the chip's screen rectangle so you can anchor your own popover to it. |
| `(slotSelect)` | `TngSchedulerSlot` | Emits the range picked by clicking or dragging over empty cells, or by pressing Enter on a cell. |
| `(eventChange)` | `TngSchedulerEventChange` | Emits the new start and end after an event was dragged, resized or moved by keyboard. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#event` | `ng-template` | Template (`#event`) that replaces the content of every event chip. Context: `$implicit` is the event, `view` the current view, `compact` true where space is tight (month bars, short blocks). The chip itself (colour, position, `className`, `muted`, click, drag) stays the scheduler's. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `scrollToHourNow` | `(hour: number): void` | Scrolls the week or day view so `hour` (0 to 24, fractions allowed) is at the top of the time grid. Does nothing in other views or when the grid does not scroll. |
| `goToday` | `(): void` | Moves the focus date to today. |
| `step` | `(dir: number): void` | Moves the visible period one step back (-1) or forward (1). |

## Accessibility and keyboard

- TngScheduler: Events are placed from the `events` input and are never changed: edits (drag, resize, Alt+arrow keys) are reported through `eventChange` and the host applies them.
- TngScheduler: Keyboard: arrows move between cells, Home and End jump along the row or day, PageUp and PageDown change the period, Enter selects a cell, Alt+arrows move a focused event and Alt+Shift+Up or Down resize it.

## Related

- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Scheduler, slot picker, lightbox and comments: extras](https://tesserang.dev/components/scheduler-extras.md): #event template, resources, range-driven slot loading, embeds and comment extras.
- [Range calendar](https://tesserang.dev/components/range-calendar.md): Pick a date range over several months, with day rules and a price in each day.
- [Calendar heatmap](https://tesserang.dev/components/calendar-heatmap.md): A year of daily values as a grid of coloured squares.

---

Source of truth: https://tesserang.dev/scheduler (this file is generated by `tools/gen-llm.mjs`).
