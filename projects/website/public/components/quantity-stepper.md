# Quantity stepper

> A compact minus, number, plus control with limits and long press repeat.

- Docs page: https://tesserang.dev/quantity-stepper
- Category: Form
- Selectors: `tng-quantity-stepper`
- Classes: `TngQuantityStepper`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

A compact minus, number, plus control for quantities. Hold a button to repeat with acceleration, type a number (it is clamped when you leave the field) or use the keyboard. It works with `ngModel`, reactive forms and Signal Forms.

## When to use

Use quantity stepper when you need this: a compact minus, number, plus control with limits and long press repeat.

## When not to use

If this is not quite what you need, look at: [Advanced inputs](https://tesserang.dev/components/input-number.md) (formatted number entry, input masks, one time codes and a strength meter); [Currency input](https://tesserang.dev/components/currency-input.md) (an amount with a currency symbol, grouping and locale rules); [Range slider](https://tesserang.dev/components/date-range-slider.md) (pick a number or date range by dragging two handles); [Date picker](https://tesserang.dev/components/datepicker.md) (single dates and ranges with limits, locales and inline mode).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngQuantityStepper } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-quantity-stepper [(ngModel)]="qty" [min]="1" [max]="99" ariaLabel="Quantity" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngQuantityStepper } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngQuantityStepper],
  template: `
    <tng-quantity-stepper [(ngModel)]="qty" [min]="1" [max]="99" ariaLabel="Quantity" />
  `,
})
export class Example {
  protected readonly qty = signal<any>(null); // set the initial value
}
```

## More examples

### Decimal steps

```html
<tng-quantity-stepper [(ngModel)]="kg" [min]="0" [max]="5" [step]="0.1" [pageStep]="1" ariaLabel="Weight in kilograms" />
```

### Sizes, read-only, disabled and negative values

```html
<tng-quantity-stepper tngSize="small" [ngModel]="2" ariaLabel="Small" />
<tng-quantity-stepper tngSize="large" [ngModel]="2" ariaLabel="Large" />
<tng-quantity-stepper [ngModel]="3" [readonly]="true" ariaLabel="Read-only" />
<tng-quantity-stepper [ngModel]="3" [disabled]="true" ariaLabel="Disabled" />
<!-- a lower limit below zero allows negative quantities -->
<tng-quantity-stepper [(ngModel)]="adjust" [min]="-20" [max]="20" ariaLabel="Stock adjustment" />
```

### Empty allowed

```html
<tng-quantity-stepper [(ngModel)]="opt" [allowEmpty]="true" placeholder="none" ariaLabel="Optional quantity" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngQuantityStepper (`tng-quantity-stepper`)

Import: `import { TngQuantityStepper } from 'tesserang';`

A compact minus, number, plus control for quantities. Press and hold a button to repeat with acceleration, type a number (clamped when you leave the field) or use the keys: Up and Down step, Page Up and Page Down take a large step, Home and End jump to the limits. Works with `ngModel`, reactive forms and Signal Forms.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `min` | `number, unknown` | `0` | Smallest allowed quantity; `null` for no lower limit. Defaults to 0, so a quantity cannot go negative. |
| `max` | `number, unknown` | `null` | Largest allowed quantity; `null` for no upper limit. |
| `step` | `number` | `1` | Distance between two quantities for the buttons and the Up and Down keys. Decimals such as 0.1 are exact. |
| `pageStep` | `number, unknown` | `null` | Distance for Page Up and Page Down; defaults to ten steps. |
| `allowEmpty` | `boolean` | `false` | Lets the field stay empty (the value is `null`); otherwise an empty field returns to the lower limit when left. |
| `holdDelay` | `number` | `450` | Milliseconds a button is held before it starts to repeat. |
| `repeatInterval` | `number` | `180` | Milliseconds between the first repeats; the interval shortens while the button stays down. |
| `groupLabel` | `string` |  | Accessible name of the whole group. |
| `decrementLabel` | `string` | `'Decrease quantity'` | Accessible name of the minus button. |
| `incrementLabel` | `string` | `'Increase quantity'` | Accessible name of the plus button. |
| `placeholder` | `string` |  | Hint text shown while the field is empty. |
| `name` | `string` |  | The name attribute of the input. |
| `readonly` | `boolean` | `false` | Shows the quantity without letting the user change it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `ariaLabel` | `string` | `'Quantity'` | Accessible name of the number field when there is no visible label. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `number` | `null` | The quantity (two-way); `null` while the field is empty. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(quantityChange)` | `number \| null` | Emits the new quantity every time the user changes it. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` | Moves focus to the number field. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-quantity-stepper [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-quantity-stepper formControlName="field" />` or `<tng-quantity-stepper [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-quantity-stepper [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- The number field is a `spinbutton` with `aria-valuenow`, `aria-valuemin` and `aria-valuemax`. The two buttons are named by `decrementLabel` and `incrementLabel`, and a live region speaks the new value.
- Up and Down step, Page Up and Page Down take a large step (ten steps, or `pageStep`), Home and End jump to the limits, Enter applies typed text. Space and Enter on a button step once.
- Typed text is clamped to the limits when you leave the field. An empty field returns to the minimum, unless `allowEmpty` is set.
- A button at its limit is marked `aria-disabled` but keeps focus, so a keyboard user is not thrown out of the control.
- Holding a button repeats after `holdDelay` and speeds up; it stops on pointer up, pointer leave, cancel, blur and at the limit.
- The buttons are 44 px wide and tall (also the small size on touch screens). Colours come from the `--tng-*` tokens, so dark mode follows the theme.

## Related

- [Advanced inputs](https://tesserang.dev/components/input-number.md): Formatted number entry, input masks, one time codes and a strength meter.
- [Currency input](https://tesserang.dev/components/currency-input.md): An amount with a currency symbol, grouping and locale rules.
- [Range slider](https://tesserang.dev/components/date-range-slider.md): Pick a number or date range by dragging two handles.
- [Date picker](https://tesserang.dev/components/datepicker.md): Single dates and ranges with limits, locales and inline mode.

---

Source of truth: https://tesserang.dev/quantity-stepper (this file is generated by `tools/gen-llm.mjs`).
