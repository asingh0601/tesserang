# Range calendar

> Pick a date range over several months, with day rules and a price in each day.

- Docs page: https://tesserang.dev/range-calendar
- Category: Form
- Selectors: `tng-range-calendar`
- Classes: `TngRangeCalendar`
- Import from: `tesserang`

## When to use

Use range calendar when you need this: pick a date range over several months, with day rules and a price in each day.

## When not to use

If this is not quite what you need, look at: [Range slider](https://tesserang.dev/components/date-range-slider.md) (pick a number or date range by dragging two handles); [Date picker](https://tesserang.dev/components/datepicker.md) (single dates and ranges with limits, locales and inline mode); [Currency input](https://tesserang.dev/components/currency-input.md) (an amount with a currency symbol, grouping and locale rules); [Time slot picker](https://tesserang.dev/components/slot-picker.md) (pick a day and a free time slot, with time zone display and disabled slots).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngRangeCalendar } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-range-calendar [(value)]="stay" [months]="2" [minRange]="2" [maxRange]="14" [dayRules]="rules">
  <ng-template #day let-d let-ctx="ctx"><span>{{ ctx.day }}</span><small>{{ price(d) }}</small></ng-template>
</tng-range-calendar>
```

```ts
import { Component, signal } from '@angular/core';
import { TngRangeCalendar } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngRangeCalendar],
  template: `
    <tng-range-calendar [(value)]="stay" [months]="2" [minRange]="2" [maxRange]="14" [dayRules]="rules">
    <ng-template #day let-d let-ctx="ctx"><span>{{ ctx.day }}</span><small>{{ price(d) }}</small></ng-template>
    </tng-range-calendar>
  `,
})
export class Example {
  protected readonly stay = signal<any>(null); // set the initial value
  protected readonly rules = []; // your data
}
```

## More examples

### range-calendar.basic.demo

```html
<tng-range-calendar [(value)]="stay" [months]="2" [minRange]="2" [maxRange]="14"
  (rangeSelect)="onPick($event)" />
```

### range-calendar.rules.demo

```html
<tng-range-calendar [(value)]="stay" [months]="1" [dayRules]="rules" [min]="today">
  <ng-template #day let-d let-ctx="ctx">
    <span>{{ ctx.day }}</span>
    @if (!ctx.disabled) { <small>{{ price(d) }}</small> }
  </ng-template>
</tng-range-calendar>
```

```ts
import { Component, signal } from '@angular/core';
import { TngRangeCalendar, TngRangeCalendarValue, TngRangeDayRule } from 'tesserang';

@Component({ imports: [TngRangeCalendar], template: '...' })
export class Stay {
  stay = signal<TngRangeCalendarValue>([null, null]);
  today = new Date();
  rules = (d: Date): TngRangeDayRule | null =>
    d.getDate() % 7 === 0 ? { disabled: true, reason: 'Booked' } : d.getDate() % 5 === 0 ? { noStart: true } : null;
  price = (d: Date) => '$' + (d.getDay() > 4 ? 110 : 80);
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngRangeCalendar (`tng-range-calendar`)

Import: `import { TngRangeCalendar } from 'tesserang';`

A calendar for picking a date range, such as a stay (check-in and check-out), with several months on screen and your own content in every day. Click a start, then an end; a preview follows the pointer. Rules per day (`dayRules`) mark booked days, days that cannot start or end a range, and give each day a class; `minRange` and `maxRange` limit the length in days (nights). Use the `#day` template for a price or a status under the number. Keyboard: arrows move, Enter or Space picks, Page Up and Page Down change month, Escape drops a pending start.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `months` | `number` | `2` | How many months are shown (1 to 12, default 2). They sit side by side when there is room and stack on a phone. |
| `minRange` | `number` | `1` | Fewest days between start and end (nights for a stay). Default 1: the end must be after the start. 0 allows the same day. |
| `maxRange` | `number` | `0` | Most days between start and end; 0 (default) means no limit. |
| `min` | `Date` | `null` | Earliest day that can be picked. Days before it are disabled. |
| `max` | `Date` | `null` | Latest day that can be picked. |
| `disabledDates` | `readonly (Date \| { date: Date; reason?: string })[]` | `[]` | Days that cannot be picked, optionally with a reason. |
| `dayRules` | `((date: Date) => TngRangeDayRule)` | `null` | Decides per day: return a {@link TngRangeDayRule} (booked, cannot start, cannot end, extra class) or null. Runs for every visible day when the calendar renders; keep it cheap and replace the function (a new reference) when the data behind it changes. |
| `weekStart` | `number` | `0` | First day of the week, 0 = Sunday ... 6 = Saturday. Default 0. |
| `locale` | `string` |  | Locale for month and day names; defaults to the application locale. |
| `disabled` | `boolean` | `false` | Disables the whole calendar. |
| `prevLabel` | `string` | `'Previous months'` | Accessible name of the previous button. |
| `nextLabel` | `string` | `'Next months'` | Accessible name of the next button. |
| `startLabel` | `string` | `'start'` | Word added to the accessible name of the first day of the range. |
| `endLabel` | `string` | `'end'` | Word added to the accessible name of the last day of the range. |
| `insideLabel` | `string` | `'in range'` | Word added to the accessible name of a day inside the range. |
| `unavailableLabel` | `string` | `'unavailable'` | Word added to the accessible name of a day that cannot be picked. |
| `rangeLimitText` | `string` | `'Choose an end between {min} and {max} days after the start.'` | Spoken when the end is too close to or too far from the start; `{min}` and `{max}` are replaced. |
| `pickEndText` | `string` | `'Start selected. Now choose the end.'` | Spoken after a start was picked, asking for the end. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `TngRangeCalendarValue` | `[null, null]` | The chosen range `[start, end]`; `[date, null]` while the end is awaited. Two-way bindable. |
| `[(month)]` | `Date` | `null` | The first month shown, as any date in it. Two-way bindable; defaults to the month of the start, else this month. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(rangeSelect)` | `[Date, Date]` | Emits `[start, end]` when a complete range was picked. |
| `(startSelect)` | `Date` | Emits the day picked as a start, before the end is chosen. |
| `(visibleMonthChange)` | `Date` | Emits the first visible month (day 1) when the user changes the visible months (arrows, Page Up and Down). Also fires `monthChange` of the two-way `month` model. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#day` | `ng-template` | Template (`#day`) drawn inside every day button instead of the plain number, for a price or a status. Context: `$implicit` is the day (Date), `ctx` holds `day`, `position`, `disabled`, `today` and `rule`. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `shift` | `(dir: number): void` | Shows the previous (-1) or next (1) group of months. |

## Accessibility and keyboard

- TngRangeCalendar: Keyboard: arrows move, Enter or Space picks, Page Up and Page Down change month, Escape drops a pending start.

## Related

- [Range slider](https://tesserang.dev/components/date-range-slider.md): Pick a number or date range by dragging two handles.
- [Date picker](https://tesserang.dev/components/datepicker.md): Single dates and ranges with limits, locales and inline mode.
- [Currency input](https://tesserang.dev/components/currency-input.md): An amount with a currency symbol, grouping and locale rules.
- [Time slot picker](https://tesserang.dev/components/slot-picker.md): Pick a day and a free time slot, with time zone display and disabled slots.

---

Source of truth: https://tesserang.dev/range-calendar (this file is generated by `tools/gen-llm.mjs`).
