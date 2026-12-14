# Advanced inputs

> Formatted number entry, input masks, one time codes and a strength meter.

- Docs page: https://tesserang.dev/input-number
- Category: Form
- Selectors: `tng-input-number`, `tng-input-mask`, `tng-input-otp`, `tng-password`
- Classes: `TngInputNumber`, `TngInputMask`, `TngInputOtp`, `TngPassword`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use advanced inputs when you need this: formatted number entry, input masks, one time codes and a strength meter.

## When not to use

If this is not quite what you need, look at: [Input helpers](https://tesserang.dev/components/input-helpers.md) (key filter, text case, secret mask, number range, time, select labels and strict phone); [Phone input](https://tesserang.dev/components/phone-input.md) (a phone number with a country picker, formatting and validation); [Currency input](https://tesserang.dev/components/currency-input.md) (an amount with a currency symbol, grouping and locale rules); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngInputNumber, TngInputMask, TngInputOtp, TngPassword } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-input-number [(ngModel)]="price" mode="currency" currency="USD" locale="en-US" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngInputNumber } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngInputNumber],
  template: `
    <tng-input-number [(ngModel)]="price" mode="currency" currency="USD" locale="en-US" />
  `,
})
export class Example {
  protected readonly price = signal<any>(null); // set the initial value
}
```

## More examples

### input-number.number.basic

```html
<tng-input-number [(ngModel)]="qty" [min]="0" [max]="100" />
<tng-input-number [(ngModel)]="price" mode="currency" currency="USD" locale="en-US" />
```

### input-number.number.buttons

```html
<tng-input-number [(ngModel)]="a" [showButtons]="true" [min]="0" [max]="20" />
<tng-input-number [(ngModel)]="b" [showButtons]="true" buttonLayout="horizontal" [step]="0.25" [maxFractionDigits]="2" />
<tng-input-number [(ngModel)]="c" [showButtons]="true" buttonLayout="vertical" [min]="0" suffix=" kg" />
```

### input-number.mask.demo

```html
<tng-input-mask [(ngModel)]="phone" mask="(999) 999-9999" placeholder="(555) 123-4567" />
<tng-input-mask [(ngModel)]="plate" mask="aaa-9999" [unmask]="true" />
```

### input-number.otp.demo

```html
<tng-input-otp [(ngModel)]="otp" [length]="6" [integerOnly]="true" />
```

### input-number.password.demo

```html
<tng-password [(ngModel)]="pw" [toggleMask]="true" placeholder="Password" />
<tng-password [(ngModel)]="pw2" [feedback]="false" [toggleMask]="true" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngInputNumber (`tng-input-number`)

Import: `import { TngInputNumber } from 'tesserang';`

A numeric text box with locale aware formatting (`Intl.NumberFormat`), min / max, step buttons and arrow key spinning. The model is a `number | null`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `mode` | `'decimal' \| 'currency'` | `'decimal'` | Number format: decimal (default) or currency. |
| `currency` | `string` |  | ISO 4217 currency code such as "USD"; needed in currency mode. |
| `currencyDisplay` | `'symbol' \| 'code' \| 'name' \| 'narrowSymbol'` | `'symbol'` | How the currency is shown: symbol (default), code, name or narrowSymbol. |
| `locale` | `string` |  | BCP 47 locale used for formatting, such as "en" or "de-DE". |
| `minFractionDigits` | `number, unknown` | `undefined` | Smallest number of fraction digits shown. |
| `maxFractionDigits` | `number, unknown` | `undefined` | Largest number of fraction digits kept. |
| `useGrouping` | `boolean` | `true` | Shows thousands separators. |
| `outOfRange` | `'clamp' \| 'invalid'` | `'clamp'` | What happens to a typed value outside `min` and `max`. `clamp` (default) replaces it with the nearest limit. `invalid` keeps what was typed, sets the `min` or `max` validator error on the form control and marks the field `aria-invalid`, so the form can say why. The step buttons stay inside the limits either way. |
| `keepDecimals` | `boolean` | `false` | Keeps every typed decimal: with no `maxFractionDigits` the locale default (3 digits, 2 for currency) no longer rounds. |
| `min` | `number, unknown` | `undefined` | Smallest allowed value; the input is clamped to it (see `outOfRange`). |
| `max` | `number, unknown` | `undefined` | Largest allowed value; the input is clamped to it (see `outOfRange`). |
| `step` | `number` | `1` | Amount added or removed per step. |
| `showButtons` | `boolean` | `false` | Shows the increment and decrement buttons. |
| `buttonLayout` | `TngInputNumberButtonLayout` | `'stacked'` | Placement of the buttons: stacked (default), horizontal or vertical. |
| `prefix` | `string` |  | Text shown before the number. |
| `suffix` | `string` |  | Text shown after the number. |
| `inputId` | `string` |  | Id set on the inner input element, so an external label can point to it. |
| `name` | `string` |  | Name set on the inner input element. |
| `placeholder` | `string` |  | Placeholder text shown while the control is empty. |
| `ariaLabel` | `string` |  | Accessible name announced by screen readers. |
| `incrementLabel` | `string` | `'Increase'` | Accessible label of the increment button. |
| `decrementLabel` | `string` | `'Decrease'` | Accessible label of the decrement button. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `readonly` | `boolean` | `false` | Makes the control read-only: the value shows but cannot be changed. |
| `disabled` | `boolean` | `false` | Disables the control so it cannot be focused or changed. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container. |
| `allowEmpty` | `boolean` | `true` | When false an emptied box becomes 0 on blur. |
| `format` | `boolean` | `true` | When false the box shows the plain number without grouping, prefix or suffix. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngInputNumberChange` | Emits the new value when the user changes it. |
| `(blurred)` | `Event` | Emits the blur event when the input loses focus. |
| `(focused)` | `Event` | Emits the focus event when the input gets focus. |
| `(keyDown)` | `KeyboardEvent` | Emits the keyboard event on each key press in the input. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `validate` | `(_control: AbstractControl): ValidationErrors \| null` |  |
| `registerOnValidatorChange` | `(fn: () => void): void` |  |
| `focus` | `(): void` |  |

### TngInputMask (`tng-input-mask`)

Import: `import { TngInputMask } from 'tesserang';`

A mask is a string of slots (`9` digit, `a` letter, `*` letter or digit) and literals, for example `(999) 999-9999`. The component keeps only the typed characters and renders them into the slots, so typing, backspace, delete, cut and paste are all "edit the typed text, render again, put the caret back".

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `mask` | `string` | `''` | Mask pattern, for example "(999) 999-9999". |
| `slotChar` | `string` | `'_'` | Character shown in place of an unfilled mask slot. |
| `autoClear` | `boolean` | `true` | Clears a partly typed value on blur. |
| `unmask` | `boolean` | `false` | Model holds only the typed characters, without the mask literals. |
| `secret` | `boolean` | `false` | Shows the typed characters as dots (a password field) with a show / hide button, for values such as a social security number. The mask format is kept while revealed. Style hook: `tng-input-mask--secret`. |
| `showLabel` | `string` | `'Show value'` | Accessible name of the reveal button while the value is hidden. |
| `hideLabel` | `string` | `'Hide value'` | Accessible name of the reveal button while the value is shown. |
| `placeholder` | `string` |  | Placeholder text shown while the control is empty. |
| `inputId` | `string` |  | Id set on the inner input element, so an external label can point to it. |
| `name` | `string` |  | Name set on the inner input element. |
| `ariaLabel` | `string` |  | Accessible name announced by screen readers. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `readonly` | `boolean` | `false` | Makes the control read-only: the value shows but cannot be changed. |
| `disabled` | `boolean` | `false` | Disables the control so it cannot be focused or changed. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(revealed)]` | `boolean` | `false` | Two-way: true while a secret field is showing its characters. Set it to reveal or hide the value from code. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(focused)` | `Event` | Emits the focus event when the input gets focus. |
| `(blurred)` | `Event` | Emits the blur event when the input loses focus. |
| `(completed)` | `void` | Every slot is filled. |
| `(changed)` | `Event` | Emits the change event when the user commits a new value. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` |  |

### TngInputOtp (`tng-input-otp`)

Import: `import { TngInputOtp } from 'tesserang';`

A one time code field: one box per character, with paste, arrow key and backspace handling.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `length` | `number` | `4` | Number of characters in the code. |
| `integerOnly` | `boolean` | `false` | Accepts digits only. |
| `readonly` | `boolean` | `false` | Makes the control read-only: the value shows but cannot be changed. |
| `disabled` | `boolean` | `false` | Disables the control so it cannot be focused or changed. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `boxLabel` | `string` | `'Code'` | Accessible name prefix for each box ("Code 1 / 6"). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngInputOtpChange` | Emits the event and the current code when the user edits it. |
| `(focused)` | `Event` | Emits the focus event when a cell gets focus. |
| `(blurred)` | `Event` | Emits the blur event when a cell loses focus. |

### TngPassword (`tng-password`)

Import: `import { TngPassword } from 'tesserang';`

A password box with an optional show / hide toggle and a strength meter shown while it has focus.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `inputId` | `string` |  | Id for the inner input, so an external label can point to it. |
| `name` | `string` |  | Name attribute of the inner input. |
| `placeholder` | `string` |  | Placeholder text of the input. |
| `autocomplete` | `string` |  | Autocomplete hint for the browser, for example new-password or current-password. |
| `ariaLabel` | `string` |  | Accessible name of the input. |
| `maxLength` | `number` |  | Maximum number of characters the input accepts. |
| `toggleMask` | `boolean` | `false` | Shows a button that reveals or hides the password when true. |
| `feedback` | `boolean` | `true` | Show the strength meter while the box has focus. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container when true. |
| `disabled` | `boolean` | `false` | Disables the control when true. |
| `invalid` | `boolean` | `false` | Marks the control as invalid when true. |
| `tngSize` | `TngControlSize` |  | Size of the control: small, medium (default) or large. |
| `promptLabel` | `string` | `'Enter a password'` | Strength hint shown while the input is empty. |
| `weakLabel` | `string` | `'Weak'` | Strength hint shown for a weak password. |
| `mediumLabel` | `string` | `'Medium'` | Strength hint shown for a medium password. |
| `strongLabel` | `string` | `'Strong'` | Strength hint shown for a strong password. |
| `showLabel` | `string` | `'Show password'` | Accessible label of the reveal button while the password is hidden. |
| `hideLabel` | `string` | `'Hide password'` | Accessible label of the reveal button while the password is shown. |
| `mediumRegex` | `string \| RegExp` | `MEDIUM` | Pattern a password must match to count as medium strength. |
| `strongRegex` | `string \| RegExp` | `STRONG` | Pattern a password must match to count as strong strength. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(focused)` | `Event` | Emits the focus event when the input gains focus. |
| `(blurred)` | `Event` | Emits the blur event when the input loses focus. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` |  |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-input-number [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-input-number formControlName="field" />` or `<tng-input-number [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-input-number [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Related

- [Input helpers](https://tesserang.dev/components/input-helpers.md): Key filter, text case, secret mask, number range, time, select labels and strict phone.
- [Phone input](https://tesserang.dev/components/phone-input.md): A phone number with a country picker, formatting and validation.
- [Currency input](https://tesserang.dev/components/currency-input.md): An amount with a currency symbol, grouping and locale rules.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.

---

Source of truth: https://tesserang.dev/input-number (this file is generated by `tools/gen-llm.mjs`).
