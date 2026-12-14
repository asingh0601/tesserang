# Date picker

> Single dates and ranges with limits, locales and inline mode.

- Docs page: https://tesserang.dev/datepicker
- Category: Form
- Selectors: `tng-datepicker`
- Classes: `TngDatepicker`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use it for a date, a date range, a time, or a date with time.

## When not to use

If this is not quite what you need, look at: [Input helpers](https://tesserang.dev/components/input-helpers.md) (key filter, text case, secret mask, number range, time, select labels and strict phone); [Range calendar](https://tesserang.dev/components/range-calendar.md) (pick a date range over several months, with day rules and a price in each day); [Color picker](https://tesserang.dev/components/color-picker.md) (inline or popup picker with hue and saturation area, hex and RGB); [Range slider](https://tesserang.dev/components/date-range-slider.md) (pick a number or date range by dragging two handles).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngDatepicker } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-datepicker [(ngModel)]="d" [min]="min" [max]="max"
  [disabledDays]="[0, 6]" [weekStart]="1" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngDatepicker } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngDatepicker],
  template: `
    <tng-datepicker [(ngModel)]="d" [min]="min" [max]="max"
    [disabledDays]="[0, 6]" [weekStart]="1" />
  `,
})
export class Example {
  protected readonly d = signal<any>(null); // set the initial value
  protected readonly min = []; // your data
  protected readonly max = []; // your data
}
```

## More examples

### datepicker.demos.single

```html
<tng-datepicker [(ngModel)]="date" placeholder="mm/dd/yyyy" />
```

### datepicker.demos.range

```html
<tng-datepicker selectionMode="range" [(ngModel)]="range" />
```

### datepicker.demos.inline

```html
<tng-datepicker [inline]="true" locale="de-DE" [(ngModel)]="d" />
```

### datepicker.demos.time24

```html
<tng-datepicker showTime [(ngModel)]="stamp" />
```

### datepicker.demos.time12

```html
<tng-datepicker showTime showSeconds [hourFormat]="12"
  [stepMinute]="5" [(ngModel)]="stamp" />
```

### datepicker.demos.timeOnly

```html
<tng-datepicker timeOnly [hourFormat]="12" [(ngModel)]="clock" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngDatepicker (`tng-datepicker`)

Import: `import { TngDatepicker } from 'tesserang';`

A calendar for picking a date or a date range, as an input with a popup or inline. Works with `ngModel` and reactive forms (value is a `Date`, or `[start, end]` in range mode). With `showTime` the `Date` carries a time of day picked with spinner columns under the calendar; with `timeOnly` only the spinner is shown. Time applies to single selection only. Keyboard: arrows move by day or week, Home and End by week, PageUp and PageDown by month (Shift: year), Enter or Space picks, Escape closes.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `selectionMode` | `TngDateSelectionMode` | `'single'` | What the user picks: single (default), multiple or range. |
| `inline` | `boolean` | `false` | Show the calendar in the page instead of a popup. |
| `min` | `Date \| string` | `null` | Earliest selectable date. |
| `max` | `Date \| string` | `null` | Latest selectable date. |
| `disabledDates` | `Date[]` | `[]` | Specific dates that cannot be picked. |
| `disabledDays` | `number[]` | `[]` | Weekdays that cannot be picked, 0 = Sunday. |
| `weekStart` | `number` | `undefined` | First day of the week, 0 = Sunday. Defaults to the locale's. |
| `locale` | `string` | `undefined` | Locale used for month and day names and formats. |
| `format` | `Intl.DateTimeFormatOptions` | `{ year: 'numeric', month: '2-digit', day: '2-digit' }` | How the value is shown in the input. |
| `dateFormat` | `string` |  | PrimeNG style pattern for the text in the input, for example `yy-mm-dd`, `dd/mm/yy` or `mm/dd/yy`; typed text is read with it too. Tokens: `d` `dd` day, `D` `DD` weekday name, `m` `mm` month number, `M` `MM` month name, `y` two digit year, `yy` four digit year, `o` `oo` day of the year; text in single quotes is kept as is. Unset (default) uses `format` and the locale. |
| `size` | `TngControlSize` |  | Visual size of the control: small, large, or medium when unset. |
| `placeholder` | `string` | `''` | Hint text shown while no date is chosen. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Makes the control fill the width of its container. |
| `showToday` | `boolean` | `true` | Shows a button that jumps to today. |
| `showClear` | `boolean` | `true` | Shows a button that clears the current value. |
| `todayLabel` | `string` | `'Today'` | Text of the today button. |
| `clearLabel` | `string` | `'Clear'` | Accessible text of the clear button. |
| `prevLabel` | `string` | `'Previous'` | Accessible text of the previous button. |
| `nextLabel` | `string` | `'Next'` | Accessible text of the next button. |
| `toggleLabel` | `string` | `'Choose date'` | Accessible text of the button that opens the calendar. |
| `showTime` | `boolean` | `false` | Adds spinner columns for a time of day under the calendar (single selection only). The value is a `Date` with that time. |
| `timeOnly` | `boolean` | `false` | Shows only the time spinner, no calendar (single selection only). The value is a `Date`; its date part is kept or today's. |
| `hourFormat` | `12 \| 24 \| 'auto', unknown` | `24` | 12 or 24 hour clock for the time, or `auto` to follow the locale. |
| `showSeconds` | `boolean` | `false` | Includes seconds in the time. |
| `stepHour` | `number` | `1` | Hour step of the time spinner. |
| `stepMinute` | `number` | `1` | Minute step of the time spinner. |
| `stepSecond` | `number` | `1` | Second step of the time spinner. |
| `timeLabel` | `string` | `'Time'` | Accessible name of the time spinner group. |
| `hourLabel` | `string` | `'Hours'` | Accessible name of the hours column. |
| `minuteLabel` | `string` | `'Minutes'` | Accessible name of the minutes column. |
| `secondLabel` | `string` | `'Seconds'` | Accessible name of the seconds column. |
| `meridiemLabel` | `string` | `'AM or PM'` | Accessible name of the AM/PM column. |
| `amLabel` | `string` | `'AM'` | Text for AM. |
| `pmLabel` | `string` | `'PM'` | Text for PM. |
| `doneLabel` | `string` | `'Done'` | Text of the button that closes the popup when a time is shown. |
| `valueType` | `'date' \| 'string'` | `'date'` | What the value is. `date` (default) writes `Date` objects. `string` writes local ISO text, like a native input: `yyyy-MM-dd`, with `showTime` `yyyy-MM-ddTHH:mm` (`:ss` with `showSeconds`), with `timeOnly` `HH:mm`. Strings are read as local time, never UTC. |
| `emptyValue` | `''` | `''` | The value of "nothing chosen" with `valueType="string"`: `''` (default, like a native input) or `null`. Dates always use `null`. |
| `defaultTime` | `'now' \| string` | `'now'` | With `showTime`, the time given to a day picked while there is no value yet: `now` (default, the current clock time), or a fixed `HH:mm` such as `00:00`. |
| `typedOutOfRange` | `'revert' \| 'accept'` | `'revert'` | What typing a date past `min` or `max` does: `revert` (default) puts the previous text back; `accept` keeps it as the value, like a native input, so your form validator can flag it. Disabled days and weekdays always revert. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngDatePickerValue` | Emits the new date value when the user picks or clears a date. |
| `(opened)` | `void` | Emits when the calendar popup opens. |
| `(closed)` | `void` | Emits when the calendar popup closes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `toggleOpen` | `(): void` | ---- popup ---- |
| `open` | `(): void` |  |
| `close` | `(focusInput = true): void` |  |
| `clear` | `(): void` |  |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-datepicker [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-datepicker formControlName="field" />` or `<tng-datepicker [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-datepicker [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- TngDatepicker: Keyboard: arrows move by day or week, Home and End by week, PageUp and PageDown by month (Shift: year), Enter or Space picks, Escape closes.

## Gotchas

- The model is a `Date` in `single` mode, and a `[Date | null, Date | null]` tuple in `selectionMode="range"`.
- `min`, `max`, `disabledDays` (0 is Sunday) and `disabledDates` limit what can be picked; set `locale` for month names and the first weekday.

## Related

- [Input helpers](https://tesserang.dev/components/input-helpers.md): Key filter, text case, secret mask, number range, time, select labels and strict phone.
- [Range calendar](https://tesserang.dev/components/range-calendar.md): Pick a date range over several months, with day rules and a price in each day.
- [Color picker](https://tesserang.dev/components/color-picker.md): Inline or popup picker with hue and saturation area, hex and RGB.
- [Range slider](https://tesserang.dev/components/date-range-slider.md): Pick a number or date range by dragging two handles.

---

Source of truth: https://tesserang.dev/datepicker (this file is generated by `tools/gen-llm.mjs`).
