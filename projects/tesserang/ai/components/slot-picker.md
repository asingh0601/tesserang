# Time slot picker

> Pick a day and a free time slot, with time zone display and disabled slots.

- Docs page: https://tesserang.dev/slot-picker
- Category: Form
- Selectors: `tng-slot-picker`
- Classes: `TngSlotPicker`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use time slot picker when you need this: pick a day and a free time slot, with time zone display and disabled slots.

## When not to use

If this is not quite what you need, look at: [Availability grid](https://tesserang.dev/components/availability-grid.md) (mark weekly available hours by painting cells in a day by time grid); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Date picker](https://tesserang.dev/components/datepicker.md) (single dates and ranges with limits, locales and inline mode); [File picking and card extras](https://tesserang.dev/components/file-picking.md) (upload variants, picker and drop directives, rules, plus card input extras).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSlotPicker } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-slot-picker [generator]="hours" timeZone="America/New_York" [(value)]="chosen" (slotSelect)="book($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngSlotPicker } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngSlotPicker],
  template: `
    <tng-slot-picker [generator]="hours" timeZone="America/New_York" [(value)]="chosen" (slotSelect)="book($event)" />
  `,
})
export class Example {
  protected readonly chosen = signal<any>(null); // set the initial value
  protected readonly hours = []; // your data
  protected book(): void {
    // your code
  }
}
```

## More examples

### slot-picker.gen.title

```html
<tng-slot-picker [generator]="generator" [timeZone]="zone"
  [(value)]="chosen" (slotSelect)="picked.set($event)" />
```

```ts
import { TngSlotGenerator, TngSlotPicker, TngSlotSelection } from 'tesserang';

generator: TngSlotGenerator = {
  from: '2026-12-14',                          // first day, in the generator zone
  days: 21,
  workingHours: [
    { from: '09:00', to: '17:00' },            // Monday to Friday by default
    { from: '10:00', to: '13:00', days: [6] }, // Saturday mornings
  ],
  durationMin: 30,
  bufferMin: 0,                                // kept free after each slot
  stepMin: 30,                                 // defaults to duration + buffer
  breaks: [{ from: '12:00', to: '13:00' }],    // removed every day
  exclusions: [{ start: '2026-12-24T14:00:00-05:00', end: '2026-12-24T18:00:00-05:00', reason: 'Office party' }],
  timeZone: 'America/New_York',
};
zone = 'America/New_York';
chosen = signal<string | null>(null);          // ISO string, UTC
picked = signal<TngSlotSelection | null>(null);
```

### slot-picker.month.title

```html
<tng-slot-picker view="month" [slots]="slots" [disabledDates]="blocked"
  [disabledSlots]="held" [showEnd]="true" [hourFormat]="24" />
```

```ts
import { TngSlot } from 'tesserang';

slots: TngSlot[] = [
  { start: '2026-12-15T14:00:00Z', end: '2026-12-15T14:45:00Z' },
  { start: '2026-12-15T16:30:00Z', end: '2026-12-15T17:15:00Z', available: false, reason: 'Already booked' },
  { start: '2026-12-16T14:00:00Z', end: '2026-12-16T14:45:00Z', capacity: 0 },   // full
  { start: '2026-12-16T16:30:00Z', end: '2026-12-16T17:15:00Z', capacity: 2 },   // "2 left"
];
blocked = [{ date: '2026-12-25', reason: 'Public holiday' }];
held = [{ start: '2026-12-15T14:00:00Z', reason: 'Held for a walk-in' }];
```

### slot-picker.zone.title

```html
<tng-slot-picker [generator]="generator" [(timeZone)]="zone"
  [timeZoneOptions]="zones" [hourFormat]="24" />
```

```ts
zone = signal('America/New_York');
zones = ['America/New_York', 'Europe/London', 'Asia/Kolkata', 'Australia/Sydney'];
```

### slot-picker.dst.title

```html
<tng-slot-picker [generator]="dstGenerator" timeZone="America/New_York"
  now="2027-03-10T00:00:00Z" [(value)]="dstValue" />
```

```ts
dstGenerator: TngSlotGenerator = {
  from: '2027-03-12',
  days: 5,
  workingHours: [{ from: '00:00', to: '06:00', days: [0, 1, 2, 3, 4, 5, 6] }],
  durationMin: 60,
  timeZone: 'America/New_York',
};
// 13 March: six slots. 14 March (clocks 02:00 -> 03:00): five slots, no 2 AM.
```

### slot-picker.disabled.title

```html
<tng-slot-picker [generator]="generator" [disabled]="true" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSlotPicker (`tng-slot-picker`)

Import: `import { TngSlotPicker } from 'tesserang';`

A booking time picker: choose a day (week strip or month calendar), then a free slot. Slots come from an array or from a generator configuration, are shown in a time zone you choose (Intl only, daylight saving safe) and the choice is an ISO string. Keyboard: arrows move between days or slots (roving tabindex), Enter or Space picks, Page Up and Page Down change week or month.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `naive` | `boolean` | `false` | Works in plain local clock time with no time zone (default `false`): slots, `value` and `slotSelect` use `yyyy-mm-ddTHH:mm` with no offset, a Date counts as its local clock time, and the zone line is hidden. |
| `showDayCount` | `boolean` | `false` | Shows the number of free times on each day button instead of the dot (default `false`). |
| `groupByPeriod` | `boolean` | `false` | Splits the times of a day into a morning and an afternoon group (default `false`). |
| `amLabel` | `string` | `'Morning'` | Heading of the morning group. |
| `pmLabel` | `string` | `'Afternoon'` | Heading of the afternoon group. |
| `slots` | `readonly TngSlot[]` | `[]` | The slots to offer, when you list them yourself (each `start` and `end` as ISO string, Date or milliseconds). |
| `generator` | `TngSlotGenerator` | `null` | Generates the slots from working hours, duration, buffer, step, breaks and exclusions instead of `slots`. |
| `view` | `'week' \| 'month'` | `'week'` | How days are chosen: a seven day strip or a month calendar. |
| `weekStart` | `number` | `1` | First day of the week, 0 = Sunday ... 6 = Saturday. |
| `hourFormat` | `12 \| 24 \| 'auto'` | `'auto'` | Clock style: 12, 24, or `auto` to follow the locale. |
| `timeZoneOptions` | `readonly string[]` | `[]` | Zones offered in a selector under the picker; with fewer than two the zone is only displayed. |
| `showTimeZone` | `boolean` | `true` | Shows the time zone line. |
| `locale` | `string` |  | Locale for dates and times; defaults to the application locale. |
| `disabledDates` | `readonly (string \| Date \| TngSlotDisabledDate)[]` | `[]` | Days that cannot be chosen, as `yyyy-mm-dd`, Dates, or objects with a reason. |
| `disabledSlots` | `readonly TngSlotDisabledSlot[]` | `[]` | Slots that cannot be chosen, by start instant, with an optional reason. |
| `disablePast` | `boolean` | `true` | Hides slots that already started and disables earlier days. |
| `now` | `string \| number \| Date` | `null` | The current moment; set it in tests or to freeze the picker. Defaults to the clock. |
| `minDate` | `string \| Date` | `null` | First selectable day (`yyyy-mm-dd` or Date). |
| `maxDate` | `string \| Date` | `null` | Last selectable day (`yyyy-mm-dd` or Date). |
| `showEnd` | `boolean` | `false` | Shows the end time next to each start. |
| `disabled` | `boolean` | `false` | Disables the whole picker. |
| `ariaLabel` | `string` | `'Choose a day'` | Accessible name of the day chooser. |
| `zoneLabel` | `string` | `'Times shown in'` | Text before the time zone ("Times shown in"). |
| `prevLabel` | `string` | `'Previous'` | Accessible name of the previous week or month button. |
| `nextLabel` | `string` | `'Next'` | Accessible name of the next week or month button. |
| `slotsLabel` | `string` | `'Available times'` | Accessible name of the list of times. |
| `daysLabel` | `string` | `'Days'` | Accessible name of the group of day buttons. |
| `emptyText` | `string` | `'No times available on this day.'` | Shown when the chosen day has no slots. |
| `dayDisabledText` | `string` | `'This day is not available.'` | Shown when the chosen day is disabled and has no reason of its own. |
| `fullText` | `string` | `'Full'` | Label of a slot that has no places left. |
| `spotsText` | `(places: number) => string` | `DEFAULT_SPOTS` | Describes a slot's remaining places, for example "3 left". |
| `unavailableText` | `string` | `'unavailable'` | Words added to a slot's accessible name when it cannot be chosen. |
| `dayAnnounce` | `(date: string, count: number) => string` | `DEFAULT_DAY_ANNOUNCE` | Spoken and used as a day button's name when it has slots; receives the date text and the number of times. |
| `loading` | `boolean` | `false` | Shows a loading message instead of the times of the chosen day and marks the picker busy; set it while you fetch slots. |
| `loadingText` | `string` | `'Loading times...'` | Text shown while `loading` is set. |
| `error` | `string \| boolean` | `false` | A failure to load slots: `true` or a message. Shows the message with a Retry button instead of the times; falsy hides it. |
| `errorText` | `string` | `'Could not load times.'` | Text of the default error message when `error` is `true`. |
| `retryLabel` | `string` | `'Try again'` | Label of the Retry button. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string` | `null` | The chosen slot start as an ISO string (UTC), or `yyyy-mm-ddTHH:mm` with no offset when `naive` is on; null when none. Two-way bindable. |
| `[(timeZone)]` | `string` | `''` | IANA time zone times are shown in; empty uses the browser's. Two-way bindable so a zone selector can change it. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(slotSelect)` | `TngSlotSelection` | Emits the chosen slot (start, end, capacity, time zone) when the user picks one. |
| `(daySelect)` | `string` | Emits the day (`yyyy-mm-dd` in the displayed zone) when the user picks one. |
| `(visibleRangeChange)` | `TngSlotVisibleRange` | Emits the first and last visible day when the picker first renders and whenever the visible week or month changes (arrows, keyboard, a picked day in another month, a time zone change). Load the slots of that range in the handler and set `loading` meanwhile. |
| `(retry)` | `void` | Emits when the Retry button of the default error display is pressed (or `retry()` of the `#error` template is called). |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#error` | `ng-template` | Template (`#error`) that replaces the default error display. Context: `$implicit` is the `error` value, `retry()` emits `retry`. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `shift` | `(dir: number): void` | Moves the visible week or month by `dir` (-1 or 1) without changing the chosen day. |
| `setZone` | `(zone: string): void` | Sets the displayed time zone (ignored when it is not a valid IANA name). |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-slot-picker [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-slot-picker formControlName="field" />` or `<tng-slot-picker [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-slot-picker [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).

## Accessibility and keyboard

- TngSlotPicker: Keyboard: arrows move between days or slots (roving tabindex), Enter or Space picks, Page Up and Page Down change week or month.

## Related

- [Availability grid](https://tesserang.dev/components/availability-grid.md): Mark weekly available hours by painting cells in a day by time grid.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Date picker](https://tesserang.dev/components/datepicker.md): Single dates and ranges with limits, locales and inline mode.
- [File picking and card extras](https://tesserang.dev/components/file-picking.md): Upload variants, picker and drop directives, rules, plus card input extras.

---

Source of truth: https://tesserang.dev/slot-picker (this file is generated by `tools/gen-llm.mjs`).
