# Availability grid

> Mark weekly available hours by painting cells in a day by time grid.

- Docs page: https://tesserang.dev/availability-grid
- Category: Form
- Selectors: `tng-availability-grid`
- Classes: `TngAvailabilityGrid`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

A week of days by time where people paint the hours they are available. The value is a short list of ranges per weekday, easy to store and send, and the grid copes with touch, mouse, pen and keyboard.

## When to use

Use availability grid when you need this: mark weekly available hours by painting cells in a day by time grid.

## When not to use

If this is not quite what you need, look at: [Time slot picker](https://tesserang.dev/components/slot-picker.md) (pick a day and a free time slot, with time zone display and disabled slots); [Time picker](https://tesserang.dev/components/time-picker.md) (hours, minutes and optional seconds, 12 or 24 hour); [Date picker](https://tesserang.dev/components/datepicker.md) (single dates and ranges with limits, locales and inline mode); [Advanced inputs](https://tesserang.dev/components/input-number.md) (formatted number entry, input masks, one time codes and a strength meter).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngAvailabilityGrid } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-availability-grid [(value)]="hours" [step]="30" dayStart="07:00" dayEnd="21:00" [weekStart]="1" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngAvailabilityGrid } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngAvailabilityGrid],
  template: `
    <tng-availability-grid [(value)]="hours" [step]="30" dayStart="07:00" dayEnd="21:00" [weekStart]="1" />
  `,
})
export class Example {
  protected readonly hours = signal<any>(null); // set the initial value
}
```

## More examples

### Paint with the pointer, 30 minute steps

```html
<tng-availability-grid [(value)]="hours" dayStart="07:00" dayEnd="21:00" />
```

```ts
import { TngAvailabilityGrid, TngAvailRange } from 'tesserang';

// day: 0 = Sunday ... 6 = Saturday, times as HH:mm ('24:00' ends the day)
hours = signal<TngAvailRange[]>([
  { day: 1, from: '09:00', to: '12:00' },
  { day: 1, from: '13:00', to: '17:00' },
  { day: 2, from: '09:00', to: '17:00' },
]);
```

### 15 minute steps, week starting on Sunday, 24 hour labels, locked hours

```html
<tng-availability-grid [(value)]="shifts" [step]="15" [weekStart]="0"
  [locked]="meetings" [hourFormat]="24" dayStart="08:00" dayEnd="18:00" />
```

```ts
// Locked cells cannot be painted, erased or copied over.
meetings: TngAvailRange[] = [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, from: '12:00', to: '13:00' }));
```

### Hourly cells without the toolbar

```html
<tng-availability-grid [(value)]="hourly" [step]="60" [showToolbar]="false"
  dayStart="06:00" dayEnd="22:00" />
```

### Read only and disabled

```html
<tng-availability-grid [value]="hours()" [readonly]="true" dayStart="08:00" dayEnd="18:00" />
<!-- or [disabled]="true" to grey it out -->
```

### Cells and ranges

```html
// The pure helpers behind the grid are exported:
// tngAvailRangesToCells, tngAvailCellsToRanges, tngAvailMergeRanges, tngAvailPaint,
// tngAvailCopyDay, tngAvailTotalMinutes, tngAvailSummary
```

```ts
import { tngAvailCellsToRanges, tngAvailRangesToCells } from 'tesserang';

const cells = tngAvailRangesToCells([{ day: 1, from: '09:00', to: '10:30' }], 30); // boolean[7][48]
const ranges = tngAvailCellsToRanges(cells, 30);
// [{ day: 1, from: '09:00', to: '10:30' }]   neighbouring cells are merged
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngAvailabilityGrid (`tng-availability-grid`)

Import: `import { TngAvailabilityGrid } from 'tesserang';`

A weekly availability editor: a grid of weekdays by time where you paint the hours you are available. Drag to paint or erase (the first cell decides which), click to toggle, Shift+click for a range; on touch, press and hold briefly then drag so a normal swipe still scrolls the page. The value is a list of ranges per weekday. Keyboard: arrows move, Space toggles, Shift+arrows select a range and Space applies it, Escape cancels.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `step` | `number` | `30` | Minutes per cell: 15, 30 or 60 (any step that divides a day evenly works). |
| `weekStart` | `number` | `1` | First day column, 0 = Sunday ... 6 = Saturday. |
| `dayStart` | `string` | `'00:00'` | First time shown, as `HH:mm`. Ranges outside the shown window are kept untouched. |
| `dayEnd` | `string` | `'24:00'` | Last time shown, as `HH:mm` (`24:00` for the end of the day). |
| `locked` | `readonly TngAvailRange[]` | `[]` | Ranges that cannot be changed (locked cells are hatched and skipped by painting). |
| `hourFormat` | `12 \| 24 \| 'auto'` | `'auto'` | Clock style of the labels: 12, 24, or `auto` to follow the locale. |
| `locale` | `string` |  | Locale for the weekday and time names; defaults to the application locale. |
| `dayNames` | `readonly string[]` | `null` | Seven weekday names starting with Sunday, to replace the generated ones. |
| `showToolbar` | `boolean` | `true` | Shows the copy and clear toolbar. |
| `disabled` | `boolean` | `false` | Disables the grid. |
| `readonly` | `boolean` | `false` | Shows the hours without allowing changes. |
| `ariaLabel` | `string` | `'Weekly availability'` | Accessible name of the grid. |
| `toolbarLabel` | `string` | `'Availability tools'` | Accessible name of the toolbar. |
| `copyFromLabel` | `string` | `'Copy'` | Label before the day to copy from. |
| `copyToLabel` | `string` | `'to'` | Label between the source and the target days. |
| `copyLabel` | `string` | `'Copy day'` | Text of the copy button. |
| `clearLabel` | `string` | `'Clear all'` | Text of the button that clears every day. |
| `weekdaysText` | `string` | `'Weekdays'` | Name of the target option that selects Monday to Friday. |
| `weekendText` | `string` | `'Weekend'` | Name of the target option that selects Saturday and Sunday. |
| `allOtherText` | `string` | `'All other days'` | Name of the target option that selects every other day. |
| `emptySummary` | `string` | `'No availability set'` | Text of the summary when nothing is available. |
| `lockedText` | `string` | `'locked'` | Words added to a locked cell's name. |
| `timeHeading` | `string` | `'Time'` | Accessible name of the empty corner of the grid. |
| `toggleDayLabel` | `(day: string) => string` | `(d) => `Toggle ${d}`` | Accessible name of a day header button; receives the day name. |
| `totalText` | `(minutes: number) => string` | `(m) => `${+(m / 60).toFixed(2)} h per week`` | Describes the weekly total in the summary; receives minutes. |
| `changeText` | `(day: string, span: string, available: boolean) => string` | `(d, s, a) => `${d} ${s} ${a ? 'available' : 'not available'}`` | Spoken after a change; receives the day name, the time span and whether it is now available. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `TngAvailRange[]` | `[]` | The available hours as ranges per weekday (`day` 0 = Sunday, `from` and `to` as `HH:mm`). Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngAvailRange[]` | Emits the ranges after the user changes them (paint, toggle, copy, clear). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `copyDay` | `(from: number, to: readonly number[]): void` | Copies every hour of one weekday (0 = Sunday) onto the given weekdays; locked cells are skipped. |
| `clearAll` | `(): void` | Makes every weekday unavailable (locked cells keep their state). |
| `clearDay` | `(day: number): void` | Makes one weekday (0 = Sunday) unavailable. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-availability-grid [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-availability-grid formControlName="field" />` or `<tng-availability-grid [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-availability-grid [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).

## Accessibility and keyboard

- **Mouse and pen:** press on a cell and drag. The first cell decides: starting on an empty cell paints available, starting on a filled cell erases. The rectangle you cover is previewed and applied on release. Click toggles one cell. Shift+click applies the rectangle from the last clicked cell with that cell's state.
- **Touch:** a quick swipe scrolls the page as usual. Press and hold for a moment on a cell, then drag to paint; a short tap toggles one cell. Nothing outside the grid is blocked.
- **Keyboard:** Tab enters the grid (one tab stop), arrow keys move, Page Up and Page Down jump an hour, Home and End go to the first and last time. Space or Enter toggles the cell. Hold Shift with the arrows to select a rectangle, then Space applies it; Escape cancels.
- Click a day name to fill or empty that day's shown hours. The toolbar copies one day to others (weekdays, weekend, all) and clears everything. Locked cells are hatched, skipped by painting and read as locked.
- A range that does not line up with the step is rounded to the nearest step when it is shown; ranges outside `dayStart` and `dayEnd` are kept untouched.
- A live summary below the grid (for example "Mon–Fri 9 AM–5 PM") is announced to screen readers after every change. On a narrow screen the labels shrink and only whole hours are labelled.
- TngAvailabilityGrid: Keyboard: arrows move, Space toggles, Shift+arrows select a range and Space applies it, Escape cancels.

## Related

- [Time slot picker](https://tesserang.dev/components/slot-picker.md): Pick a day and a free time slot, with time zone display and disabled slots.
- [Time picker](https://tesserang.dev/components/time-picker.md): Hours, minutes and optional seconds, 12 or 24 hour.
- [Date picker](https://tesserang.dev/components/datepicker.md): Single dates and ranges with limits, locales and inline mode.
- [Advanced inputs](https://tesserang.dev/components/input-number.md): Formatted number entry, input masks, one time codes and a strength meter.

---

Source of truth: https://tesserang.dev/availability-grid (this file is generated by `tools/gen-llm.mjs`).
