# Time picker

> Hours, minutes and optional seconds, 12 or 24 hour.

- Docs page: https://tesserang.dev/time-picker
- Category: Form
- Selectors: `tng-time-picker`
- Classes: `TngTimePicker`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use time picker when you need this: hours, minutes and optional seconds, 12 or 24 hour.

## When not to use

If this is not quite what you need, look at: [Availability grid](https://tesserang.dev/components/availability-grid.md) (mark weekly available hours by painting cells in a day by time grid); [Date picker](https://tesserang.dev/components/datepicker.md) (single dates and ranges with limits, locales and inline mode); [Input helpers](https://tesserang.dev/components/input-helpers.md) (key filter, text case, secret mask, number range, time, select labels and strict phone); [Time slot picker](https://tesserang.dev/components/slot-picker.md) (pick a day and a free time slot, with time zone display and disabled slots).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTimePicker } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-time-picker [(ngModel)]="start" valueType="string"
  [stepMinute]="15" min="09:00" max="17:30" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngTimePicker } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngTimePicker],
  template: `
    <tng-time-picker [(ngModel)]="start" valueType="string"
    [stepMinute]="15" min="09:00" max="17:30" />
  `,
})
export class Example {
  protected readonly start = signal<any>(null); // set the initial value
}
```

## More examples

### time-picker.basic.title

```html
<tng-time-picker [(ngModel)]="time" placeholder="Pick a time" />
```

### time-picker.twelve.title

```html
<tng-time-picker [(ngModel)]="time" [hourFormat]="12" showSeconds />
```

### time-picker.inline.title

```html
<tng-time-picker inline [hourFormat]="12" [(ngModel)]="time" />
```

### time-picker.states.title

```html
<tng-time-picker size="small" />
<tng-time-picker />
<tng-time-picker size="large" />
<tng-time-picker invalid />
<tng-time-picker disabled />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngTimePicker (`tng-time-picker`)

Import: `import { TngTimePicker } from 'tesserang';`

A time of day: a typed field plus spinner columns for hours, minutes, optional seconds and AM/PM, in a popup or inline. Value: with `valueType="date"` (default) a `Date` whose date part is ignored (on write the picker keeps the date part of the last `Date` it was given, otherwise today's); with `valueType="string"` a 24 hour string `'HH:mm'` (`'HH:mm:ss'` when `showSeconds`). Works with `ngModel`, reactive forms and Signal Forms. Typing parses leniently (`14:05`, `9:30 pm`, `930pm`, `9`). In the spinner: ArrowUp and ArrowDown step, PageUp and PageDown take a bigger step, Home and End jump to the limits, digits type a value, A and P set AM and PM.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `valueType` | `TngTimeValueType` | `'date'` | What the model holds: a `Date` (only the time is used) or a 24 hour string `'HH:mm'` / `'HH:mm:ss'`. |
| `emptyValue` | `''` | `null` | With `valueType="string"`, what clearing the picker emits: `''` (like a native time input) or `null` (default). Dates always use `null`. |
| `hourFormat` | `12 \| 24 \| 'auto', unknown` | `24` | 12 or 24 hour clock, or `auto` to follow the locale (`locale`, else the app's locale). |
| `locale` | `string` | `undefined` | Locale used by `hourFormat="auto"`. |
| `showSeconds` | `boolean` | `false` | Includes seconds. |
| `stepHour` | `number` | `1` | Hour step of the spinner buttons and arrow keys. |
| `stepMinute` | `number` | `1` | Minute step of the spinner buttons and arrow keys. |
| `stepSecond` | `number` | `1` | Second step of the spinner buttons and arrow keys. |
| `min` | `Date \| string` | `null` | Earliest time: a `Date` (its time is used) or an `'HH:mm'` string. |
| `max` | `Date \| string` | `null` | Latest time: a `Date` (its time is used) or an `'HH:mm'` string. |
| `placeholder` | `string` | `''` | Hint text shown while no time is chosen. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Makes the control fill the width of its container. |
| `inline` | `boolean` | `false` | Shows the spinner in the page, always open, instead of a popup from an input. |
| `size` | `'small' \| 'large'` |  | Size of the control: small, medium (default) or large. |
| `showNow` | `boolean` | `true` | Shows a button that sets the current time. |
| `showClear` | `boolean` | `true` | Shows a button that clears the value. |
| `nowLabel` | `string` | `'Now'` | Text of the now button. |
| `clearLabel` | `string` | `'Clear'` | Text of the clear button. |
| `toggleLabel` | `string` | `'Choose time'` | Accessible text of the button that opens the spinner. |
| `hourLabel` | `string` | `'Hours'` | Accessible name of the hours column. |
| `minuteLabel` | `string` | `'Minutes'` | Accessible name of the minutes column. |
| `secondLabel` | `string` | `'Seconds'` | Accessible name of the seconds column. |
| `meridiemLabel` | `string` | `'AM or PM'` | Accessible name of the AM/PM column. |
| `amLabel` | `string` | `'AM'` | Text for AM. |
| `pmLabel` | `string` | `'PM'` | Text for PM. |
| `incrementLabel` | `string` | `'Increase'` | Accessible prefix of the spinner's up buttons. |
| `decrementLabel` | `string` | `'Decrease'` | Accessible prefix of the spinner's down buttons. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngTimeValue` | Emits the new value (in the `valueType`) when the user picks, types or clears a time. |
| `(opened)` | `void` | Emits when the popup opens. |
| `(closed)` | `void` | Emits when the popup closes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `open` | `(): void` | Opens the popup (not in inline mode). |
| `toggleOpen` | `(): void` | Opens the popup when closed and closes it when open. |
| `close` | `(focusInput: boolean): void` | Closes the popup; with `focusInput` the typed field gets focus back. |
| `clear` | `(): void` | Clears the value. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-time-picker [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-time-picker formControlName="field" />` or `<tng-time-picker [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-time-picker [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Related

- [Availability grid](https://tesserang.dev/components/availability-grid.md): Mark weekly available hours by painting cells in a day by time grid.
- [Date picker](https://tesserang.dev/components/datepicker.md): Single dates and ranges with limits, locales and inline mode.
- [Input helpers](https://tesserang.dev/components/input-helpers.md): Key filter, text case, secret mask, number range, time, select labels and strict phone.
- [Time slot picker](https://tesserang.dev/components/slot-picker.md): Pick a day and a free time slot, with time zone display and disabled slots.

---

Source of truth: https://tesserang.dev/time-picker (this file is generated by `tools/gen-llm.mjs`).
