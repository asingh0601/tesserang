# Currency input

> An amount with a currency symbol, grouping and locale rules.

- Docs page: https://tesserang.dev/currency-input
- Category: Form
- Selectors: `tng-currency-input`
- Classes: `TngCurrencyInput`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

An amount field that follows the locale while you type: grouping and decimal separators, the currency symbol where the locale puts it, and the number of decimals of the currency (yen 0, dollars 2, Kuwaiti dinars 3). All arithmetic uses decimal digits and integer minor units, so there is no floating point error. It works with `ngModel`, reactive forms and Signal Forms.

## When to use

Use currency input when you need this: an amount with a currency symbol, grouping and locale rules.

## When not to use

If this is not quite what you need, look at: [Advanced inputs](https://tesserang.dev/components/input-number.md) (formatted number entry, input masks, one time codes and a strength meter); [Range slider](https://tesserang.dev/components/date-range-slider.md) (pick a number or date range by dragging two handles); [Phone input](https://tesserang.dev/components/phone-input.md) (a phone number with a country picker, formatting and validation); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCurrencyInput } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-currency-input [ngModel]="amount" currency="EUR" locale="de-DE" />
```

```ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngCurrencyInput } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngCurrencyInput],
  template: `
    <tng-currency-input [ngModel]="amount" currency="EUR" locale="de-DE" />
  `,
})
export class Example {
  protected readonly amount = []; // your data
}
```

## More examples

### ngModel with min, max and arrow keys

```html
<tng-currency-input
  [(ngModel)]="price"
  currency="USD"
  locale="en-US"
  [min]="5"
  [max]="2500"
  [step]="0.5"
  ariaLabel="Price" />
```

```ts
import { TngCurrencyInput } from 'tesserang';

@Component({ imports: [TngCurrencyInput, FormsModule], templateUrl: './checkout.html' })
export class Checkout {
  price: number | null = 1234.5; // major units, no floating point error is added
}
```

### Locales and currencies

```html
<tng-currency-input [ngModel]="amount" currency="EUR" locale="de-DE" />  <!-- 1.234.567,89 € -->
<tng-currency-input [ngModel]="amount" currency="INR" locale="en-IN" />  <!-- ₹12,34,567.89 -->
<tng-currency-input [ngModel]="amount" currency="JPY" locale="ja-JP" />  <!-- ￥1,234,567 -->
<tng-currency-input [ngModel]="amount" currency="KWD" />                 <!-- 3 decimals -->
<tng-currency-input [ngModel]="amount" currency="USD" currencyDisplay="code" />
```

### Currency selector and minor units (reactive form)

```html
<tng-currency-input
  [formControl]="total"
  [(currency)]="currency"
  [currencies]="['USD', 'EUR', 'JPY', 'KWD']"
  valueType="minor"
  [min]="100" />
```

```ts
total = new FormControl<number | null>(129900); // 1,299.00 USD in cents
currency = signal('USD');
// total.errors -> { min: { min: 100, actual: 50 } }
```

### Negative amounts, validation and helpers

```html
<tng-currency-input [formControl]="balance" currency="EUR" locale="de-DE" [allowNegative]="true" />

import { tngFormatCurrency, tngParseCurrency, tngToMinorUnits } from 'tesserang';
tngFormatCurrency(1234.5, { currency: 'USD' });                              // '$1,234.50'
tngParseCurrency('1.234,56 €', { currency: 'EUR', locale: 'de-DE' });        // 1234.56
tngToMinorUnits(12.345, 2);                                                  // 1235n (half away from zero)
```

### States and sizes

```html
<tng-currency-input [ngModel]="amount" tngSize="small" />
<tng-currency-input [ngModel]="amount" invalid />
<tng-currency-input [ngModel]="amount" disabled />
<tng-currency-input [ngModel]="amount" readonly />
<tng-currency-input [ngModel]="amount" fluid />

<!-- Signal Forms -->
<tng-currency-input [formField]="f.amount" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCurrencyInput (`tng-currency-input`)

Import: `import { TngCurrencyInput } from 'tesserang';`

A money field. The amount is formatted as you type with the locale's grouping and decimal separator, the symbol of the currency sits beside the number, and all arithmetic is done on decimal digits and integer minor units, so there is no floating point error. The model is a `number | null` (major units), or an integer of minor units with `valueType="minor"`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `currencies` | `readonly string[]` | `[]` | Currency codes offered in a selector next to the amount. Leave empty (or one entry) for no selector. |
| `locale` | `string` |  | Locale tag for separators and symbol placement. Defaults to the `lang` of the page, then `en-US`. |
| `currencyDisplay` | `'symbol' \| 'narrowSymbol' \| 'code' \| 'name'` | `'symbol'` | How the currency is written beside the number: its symbol, narrow symbol, ISO code or full name. |
| `valueType` | `'number' \| 'minor'` | `'number'` | What the model holds: the amount (`number`, major units) or an integer of minor units (cents). |
| `decimals` | `number, unknown` | `null` | Number of decimals; the default comes from the currency (JPY 0, USD 2, KWD 3). |
| `min` | `number, unknown` | `null` | Smallest allowed amount in major units; applied when the field is left and reported as a `min` error. |
| `max` | `number, unknown` | `null` | Largest allowed amount in major units; applied when the field is left and reported as a `max` error. |
| `step` | `number` | `1` | Amount added by the arrow keys, in major units (Shift or Page keys use ten times as much). |
| `allowNegative` | `boolean` | `false` | Allows negative amounts. |
| `placeholder` | `string` |  | Hint text shown while the field is empty. |
| `currencyLabel` | `string` | `'Currency'` | Accessible name of the currency selector and prefix of the currency announcement. |
| `name` | `string` |  | The name attribute of the input. |
| `readonly` | `boolean` | `false` | Shows the amount without letting the user change it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `fluid` | `boolean` | `false` | Makes the control fill the width of its container. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(currency)]` | `string` | `'USD'` | ISO 4217 currency code (two-way). Sets the symbol and the default number of decimals. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `registerOnValidatorChange` | `(fn: () => void): void` |  |
| `validate` | `(control: AbstractControl): ValidationErrors \| null` | Adds `min` or `max` errors (with the limit and the actual amount) when the value is outside the range. |
| `focus` | `(): void` | Moves focus to the input. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-currency-input [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-currency-input formControlName="field" />` or `<tng-currency-input [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-currency-input [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- A text box with a decimal keypad on phones. `↑` `↓` step by `step`; `Shift` with an arrow, `PgUp` and `PgDn` step ten times as much; `Enter` or leaving the field applies min, max and pads the decimals.
- The symbol is decorative; the currency code is attached to the field as a description, and the optional selector is a native select with its own label (`currencyLabel`). Give the field a visible label or `ariaLabel`.

## Related

- [Advanced inputs](https://tesserang.dev/components/input-number.md): Formatted number entry, input masks, one time codes and a strength meter.
- [Range slider](https://tesserang.dev/components/date-range-slider.md): Pick a number or date range by dragging two handles.
- [Phone input](https://tesserang.dev/components/phone-input.md): A phone number with a country picker, formatting and validation.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.

---

Source of truth: https://tesserang.dev/currency-input (this file is generated by `tools/gen-llm.mjs`).
