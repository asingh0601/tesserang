# Range slider

> Pick a number or date range by dragging two handles.

- Docs page: https://tesserang.dev/date-range-slider
- Category: Form
- Selectors: `tng-date-range-slider`
- Classes: `TngDateRangeSlider`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use range slider when you need this: pick a number or date range by dragging two handles.

## When not to use

If this is not quite what you need, look at: [Range calendar](https://tesserang.dev/components/range-calendar.md) (pick a date range over several months, with day rules and a price in each day); [Currency input](https://tesserang.dev/components/currency-input.md) (an amount with a currency symbol, grouping and locale rules); [Date picker](https://tesserang.dev/components/datepicker.md) (single dates and ranges with limits, locales and inline mode); [Input helpers](https://tesserang.dev/components/input-helpers.md) (key filter, text case, secret mask, number range, time, select labels and strict phone).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngDateRangeSlider } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-date-range-slider [(ngModel)]="model" [min]="0" [max]="100" ariaLabel="Score" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngDateRangeSlider } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngDateRangeSlider],
  template: `
    <tng-date-range-slider [(ngModel)]="model" [min]="0" [max]="100" ariaLabel="Score" />
  `,
})
export class Example {
  protected readonly model = signal<any>(null); // set the initial value
}
```

## More examples

### date-range-slider.numbers.title

```html
<tng-date-range-slider [(value)]="price" [min]="0" [max]="500" [step]="10"
  [histogram]="histogram" [format]="euro" [ticks]="6" ariaLabel="Price" />
```

```ts
price = signal<[number, number] | null>([120, 340]);
histogram = [2, 5, 9, 14, 22, 31, 38, 33, 27, 21, 15, 12, 8, 6, 4, 3, 2, 1, 1, 1, 0, 1, 0, 0, 1];
euro = (v: number | Date | string) => `€${v}`;
```

### date-range-slider.dates.title

```html
<tng-date-range-slider type="date" [(value)]="stay" min="2027-03-01" max="2027-03-31"
  [ticks]="['2027-03-01', '2027-03-15', '2027-03-31']" [minGap]="2"
  ariaLabel="Stay" fromLabel="check-in" toLabel="check-out" />
```

```ts
// Values may be Date objects or YYYY-MM-DD strings; the slider emits Dates (local midnight).
stay = signal<[Date | string, Date | string] | null>(['2027-03-08', '2027-03-14']);
```

### date-range-slider.time.title

```html
<tng-date-range-slider type="time" [(value)]="hours" min="06:00" max="22:00"
  [step]="15" [minGap]="30" [pushable]="true" [ticks]="5" ariaLabel="Opening hours" />
```

```ts
hours = signal<[string, string] | null>(['09:00', '17:30']);   // HH:mm, step is in minutes
```

### date-range-slider.forms.title

```html
<tng-date-range-slider [(ngModel)]="model" [min]="0" [max]="100" ariaLabel="Score" />
<tng-date-range-slider [ngModel]="[20, 60]" [disabled]="true" ariaLabel="Disabled" />
<tng-date-range-slider [ngModel]="[10, 90]" [invalid]="true" ariaLabel="Invalid" />
```

```ts
model: [number, number] | null = [30, 70];
```

### date-range-slider.rtl.title

```html
<div dir="rtl">
  <tng-date-range-slider [ngModel]="[25, 75]" [ticks]="3" ariaLabel="النطاق" />
</div>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngDateRangeSlider (`tng-date-range-slider`)

Import: `import { TngDateRangeSlider } from 'tesserang';`

A two-handle range slider for numbers, dates or times. The value is `[from, to]`: numbers, `Date`s (`type="date"`, `step` in days) or `HH:mm` strings (`type="time"`, `step` in minutes). Works with ngModel, reactive forms and `[(value)]`. Keyboard on each handle: arrows step, PageUp and PageDown step by ten, Home and End jump to the ends.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `RangeSliderType` | `'number'` | What the slider counts: numbers, dates (step in days) or times of day (step in minutes). |
| `min` | `RangeSliderValue` | `null` | Lowest value: a number, a Date or ISO date, or `HH:mm`. Defaults: 0, 30 days ago, 00:00. |
| `max` | `RangeSliderValue` | `null` | Highest value. Defaults: 100, today, 23:59. |
| `step` | `number` | `1` | Increment: units for numbers, days for dates, minutes for times. |
| `minGap` | `number` | `0` | Smallest distance between the handles, in the same unit as `step`. |
| `pushable` | `boolean` | `false` | A handle that meets the other pushes it along instead of stopping. |
| `ticks` | `number \| readonly RangeSliderValue[]` | `null` | Tick marks: a count of evenly spaced ticks (ends included) or a list of values. |
| `showTickLabels` | `boolean` | `true` | Writes the value under each tick mark. |
| `format` | `((value: RangeSliderValue) => string)` | `null` | Turns a value into its label, for tooltips, ticks and screen readers. Defaults to locale formatting. |
| `locale` | `string` | `undefined` | Locale for default number and date formatting, such as `de`. |
| `histogram` | `readonly number[]` | `null` | Bar heights drawn above the track (for example how many items fall into each slice of the range). |
| `tooltips` | `boolean` | `true` | Shows a tooltip with the value while a handle is dragged or focused. |
| `disabled` | `boolean` | `false` | Disables the control and blocks user interaction. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `ariaLabel` | `string` | `'Range'` | Accessible name of the slider. |
| `fromLabel` | `string` | `'start'` | Added to the name of the first handle for screen readers. |
| `toLabel` | `string` | `'end'` | Added to the name of the second handle for screen readers. |
| `pageSteps` | `number` | `10` | How many steps PageUp and PageDown move. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `TngRangeValue` | `null` | The `[from, to]` pair; two-way with `[(value)]`. Null means the full range. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngRangeValue` | Fires when a change is committed (pointer released or a key pressed) with the new `[from, to]`. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-date-range-slider [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-date-range-slider formControlName="field" />` or `<tng-date-range-slider [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-date-range-slider [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- TngDateRangeSlider: Keyboard on each handle: arrows step, PageUp and PageDown step by ten, Home and End jump to the ends.

## Related

- [Range calendar](https://tesserang.dev/components/range-calendar.md): Pick a date range over several months, with day rules and a price in each day.
- [Currency input](https://tesserang.dev/components/currency-input.md): An amount with a currency symbol, grouping and locale rules.
- [Date picker](https://tesserang.dev/components/datepicker.md): Single dates and ranges with limits, locales and inline mode.
- [Input helpers](https://tesserang.dev/components/input-helpers.md): Key filter, text case, secret mask, number range, time, select labels and strict phone.

---

Source of truth: https://tesserang.dev/date-range-slider (this file is generated by `tools/gen-llm.mjs`).
