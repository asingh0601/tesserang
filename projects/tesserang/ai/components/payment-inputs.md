# Card, IBAN and VAT inputs

> Inputs that format and validate card numbers, IBANs and VAT ids.

- Docs page: https://tesserang.dev/payment-inputs
- Category: Form
- Selectors: `tng-card-input`, `tng-iban-input`, `tng-vat-input`
- Classes: `TngCardInput`, `TngIbanInput`, `TngVatInput`
- Import from: `tesserang/payments`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use card, IBAN and VAT inputs when you need this: inputs that format and validate card numbers, IBANs and VAT ids.

## When not to use

If this is not quite what you need, look at: [File picking and card extras](https://tesserang.dev/components/file-picking.md) (upload variants, picker and drop directives, rules, plus card input extras); [Advanced inputs](https://tesserang.dev/components/input-number.md) (formatted number entry, input masks, one time codes and a strength meter); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Code editor](https://tesserang.dev/components/code-editor.md) (a light code editor with line numbers and syntax highlighting, no external dependency).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCardInput, TngIbanInput, TngVatInput } from 'tesserang/payments';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-card-input [(ngModel)]="card" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngCardInput } from 'tesserang/payments';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngCardInput],
  template: `
    <tng-card-input [(ngModel)]="card" />
  `,
})
export class Example {
  protected readonly card = signal<any>(null); // set the initial value
}
```

## More examples

### payment-inputs.card.demo

```html
<tng-card-input [(value)]="card" (brandChange)="brand.set($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngCardBrand, TngCardInput, TngCardValue, tngCardNumberCheck, tngLuhn } from 'tesserang/payments';

@Component({
  imports: [TngCardInput],
  template: `<tng-card-input [(value)]="card" (brandChange)="brand.set($event)" />`,
})
export class Pay {
  card = signal<TngCardValue>({ number: '', expiry: '', cvc: '' });
  brand = signal<TngCardBrand>('unknown');
}

// The validators are plain functions:
tngLuhn('4242424242424242');                    // true
tngCardNumberCheck('4242 4242 4242 4242');      // { valid: true, brand: 'visa' }
tngCardNumberCheck('4242424242424241').problem; // 'luhn'
// Send the card to your payment provider's hosted fields or SDK; do not post it to your own server.
```

### payment-inputs.card.accepted.title

```html
<tng-card-input [(value)]="accepted" [acceptedBrands]="['visa', 'mastercard', 'amex']" />
```

### payment-inputs.iban.demo

```html
<tng-iban-input [(value)]="iban" label="IBAN" [required]="true" />
```

```ts
import { tngIbanCheck, tngIbanFormat, tngIbanValid } from 'tesserang/payments';

tngIbanValid('gb82 west 1234 5698 7654 32');          // true
tngIbanCheck('DE89370400440532013001');              // { valid: false, problem: 'checksum', ... }
tngIbanFormat('de89370400440532013000');             // 'DE89 3704 0044 0532 0130 00'
```

### payment-inputs.iban.countries

```html
<tng-iban-input [(value)]="ibanEu" label="SEPA account" [countries]="['DE', 'FR', 'NL', 'ES', 'IT']" />
```

### payment-inputs.vat.demo

```html
<tng-vat-input [(value)]="vat" label="VAT id" />
```

```ts
import { tngVatCheck, tngVatFormat, tngVatValid } from 'tesserang/payments';

tngVatValid('DE 136 695 976');        // true (format and check digit)
tngVatCheck('DE136695977').problem;   // 'checksum'
tngVatFormat('de136695976');          // 'DE 136695976'
// A passing id is well formed, not proven registered: check it with VIES before zero rating a sale.
```

### payment-inputs.vat.fixed

```html
<tng-vat-input [(value)]="gstin" country="IN" label="GSTIN (India)" />
<tng-vat-input [(value)]="abn" country="AU" label="ABN (Australia)" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCardInput (`tng-card-input`)

Import: `import { TngCardInput } from 'tesserang/payments';`

A card form control: number (grouped by scheme, scheme badge, Luhn check), expiry (MM/YY, rejects past dates) and security code (length by scheme), with the browser autofill hints `cc-number`, `cc-exp` and `cc-csc`. The value is `{ number, expiry, cvc }`; it is never logged, stored or sent by the component. Use the published test numbers (for example `4242 4242 4242 4242`) while developing.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `required` | `boolean` | `false` | Treats an empty field as an error (validation) and sets `aria-required`. |
| `messages` | `Partial<TngPaymentMessages>` | `{}` | Replaces some of the texts (partial object). |
| `showLabels` | `boolean` | `true` | Shows the visible labels above the fields; when off, the labels become accessible names only. |
| `numberLabel` | `string` | `'Card number'` | Label of the card number field. |
| `expiryLabel` | `string` | `'Expiry'` | Label of the expiry field. |
| `cvcLabel` | `string` | `'CVC'` | Label of the security code field. |
| `numberPlaceholder` | `string` | `'1234 1234 1234 1234'` | Placeholder of the card number field. |
| `expiryPlaceholder` | `string` | `'MM/YY'` | Placeholder of the expiry field. Left at its default it follows `expiryFormat` (`MM/YY` or `MM/YYYY`). |
| `expiryFormat` | `TngExpiryFormat` | `'MM/YY'` | How the expiry is written and stored: `MM/YY` (default) or `MM/YYYY`, for gateways that want the four digit year. With `MM/YYYY` the date is only complete with four year digits, and a stored `MM/YY` value is widened to `20YY` when written to the control. |
| `showHolder` | `boolean` | `false` | Adds a cardholder name field after the card number (value `holder`, browser hint `cc-name`). It must be filled for the control to be valid. |
| `holderLabel` | `string` | `'Name on card'` | Label of the cardholder name field. |
| `holderPlaceholder` | `string` | `''` | Placeholder of the cardholder name field. |
| `showBillingZip` | `boolean` | `false` | Adds a billing postal code field after the security code (value `zip`, browser hint `billing postal-code`). It must be filled and well formed for the control to be valid. |
| `zipLabel` | `string` | `'Billing postal code'` | Label of the billing postal code field. |
| `zipPlaceholder` | `string` | `''` | Placeholder of the billing postal code field. |
| `zipFormat` | `TngPostalFormat` | `'any'` | How the billing postal code is cleaned and checked: `any` (default, loose) or `us` (five digits or ZIP+4). |
| `autoAdvance` | `boolean` | `true` | Moves focus to the next field when the current one is complete while typing: card number (a valid number of its usual length) to the holder or expiry, expiry to the security code, security code to the postal code. Off with `[autoAdvance]="false"`. |
| `cvcPlaceholder` | `string` | `''` | Placeholder of the security code field. |
| `name` | `string` |  | Prefix of the name attributes of the three inputs. Leave empty for the standard autofill names. |
| `readonly` | `boolean` | `false` | Shows the values without letting the user change them. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks all three fields as invalid. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `acceptedBrands` | `readonly TngCardBrand[]` | `null` | Restricts the accepted card brands. Shows a row of the accepted marks under the number, dims the others, and flags a detected brand that is not listed. |
| `acceptedLabel` | `string` | `'Accepted cards'` | Label of the accepted brands row (screen readers). |
| `now` | `Date` | `null` | Reference date for the expiry check; defaults to today. Useful for tests. |
| `label` | `string` | `''` | Visible label above the field; leave empty for none and set `ariaLabel`. |
| `ariaLabel` | `string` | `'IBAN'` | Accessible name used when there is no visible label. |
| `inputId` | `string` |  | The id of the inner input, so an external label can point at it. |
| `countries` | `readonly string[]` | `null` | Limits the accepted countries to this list of codes (for example the SEPA countries); other countries are rejected. |
| `required` | `boolean` | `false` | Treats an empty field as an error (validation) and sets `aria-required`. |
| `messages` | `Partial<TngPaymentMessages>` | `{}` | Replaces some of the texts (partial object). |
| `placeholder` | `string` | `'DE89 3704 0044 0532 0130 00'` | Hint text shown while the field is empty. |
| `name` | `string` |  | The name attribute of the input. |
| `readonly` | `boolean` | `false` | Shows the IBAN without letting the user change it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `country` | `string` |  | Fixes the country: `DE` (or `GR` for Greece) lets users type the number without the prefix; needed for India and Australia, which have none. |
| `label` | `string` | `''` | Visible label above the field; leave empty for none and set `ariaLabel`. |
| `ariaLabel` | `string` | `'VAT id'` | Accessible name used when there is no visible label. |
| `inputId` | `string` |  | The id of the inner input, so an external label can point at it. |
| `hint` | `string` | `'Format check only; it does not confirm the number is registered.'` | A note under the field; the default reminds users that the check covers the format only. Empty text hides it. |
| `required` | `boolean` | `false` | Treats an empty field as an error (validation) and sets `aria-required`. |
| `messages` | `Partial<TngPaymentMessages>` | `{}` | Replaces some of the texts (partial object). |
| `placeholder` | `string` |  | Hint text shown while the field is empty; defaults to an example of the chosen country. |
| `name` | `string` |  | The name attribute of the input. |
| `readonly` | `boolean` | `false` | Shows the id without letting the user change it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `TngCardValue` | `{ ...EMPTY_CARD }` | The card details (two-way): `{ number, expiry, cvc }`. Held in memory only. |
| `[(value)]` | `string` | `''` | The IBAN without spaces, upper case (two-way). |
| `[(value)]` | `string` | `''` | The id without spaces, upper case, with its country prefix (two-way). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(brandChange)` | `TngCardBrand` | Emits the recognised card scheme whenever it changes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `registerOnValidatorChange` | `(fn: () => void): void` |  |
| `validate` | `(control: AbstractControl): ValidationErrors \| null` | Reports `card` errors per field: `{ card: { number?, expiry?, cvc? } }` with the reason codes. An untouched empty control is valid unless `required`. |
| `focusNumber` | `(): void` | Moves focus to the card number. |
| `registerOnValidatorChange` | `(fn: () => void): void` |  |
| `validate` | `(control: AbstractControl): ValidationErrors \| null` | Reports an `iban` error with the reason (`country`, `length`, `chars` or `checksum`); an empty value is valid unless `required`. |
| `focus` | `(): void` | Moves focus to the input. |
| `registerOnValidatorChange` | `(fn: () => void): void` |  |
| `validate` | `(control: AbstractControl): ValidationErrors \| null` | Reports a `vat` error with the reason (`country`, `format` or `checksum`); an empty value is valid unless `required`. |
| `focus` | `(): void` | Moves focus to the input. |

### TngIbanInput (`tng-iban-input`)

Import: `import { TngIbanInput } from 'tesserang/payments';`

An IBAN field. Typing or pasting (with or without spaces, in any case) shows the IBAN in blocks of four and the model holds the compact upper case IBAN. It checks the country, its length and the mod 97 check digits; it does not prove that the account exists.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Visible label above the field; leave empty for none and set `ariaLabel`. |
| `ariaLabel` | `string` | `'IBAN'` | Accessible name used when there is no visible label. |
| `inputId` | `string` |  | The id of the inner input, so an external label can point at it. |
| `countries` | `readonly string[]` | `null` | Limits the accepted countries to this list of codes (for example the SEPA countries); other countries are rejected. |
| `required` | `boolean` | `false` | Treats an empty field as an error (validation) and sets `aria-required`. |
| `messages` | `Partial<TngPaymentMessages>` | `{}` | Replaces some of the texts (partial object). |
| `placeholder` | `string` | `'DE89 3704 0044 0532 0130 00'` | Hint text shown while the field is empty. |
| `name` | `string` |  | The name attribute of the input. |
| `readonly` | `boolean` | `false` | Shows the IBAN without letting the user change it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `country` | `string` |  | Fixes the country: `DE` (or `GR` for Greece) lets users type the number without the prefix; needed for India and Australia, which have none. |
| `label` | `string` | `''` | Visible label above the field; leave empty for none and set `ariaLabel`. |
| `ariaLabel` | `string` | `'VAT id'` | Accessible name used when there is no visible label. |
| `inputId` | `string` |  | The id of the inner input, so an external label can point at it. |
| `hint` | `string` | `'Format check only; it does not confirm the number is registered.'` | A note under the field; the default reminds users that the check covers the format only. Empty text hides it. |
| `required` | `boolean` | `false` | Treats an empty field as an error (validation) and sets `aria-required`. |
| `messages` | `Partial<TngPaymentMessages>` | `{}` | Replaces some of the texts (partial object). |
| `placeholder` | `string` |  | Hint text shown while the field is empty; defaults to an example of the chosen country. |
| `name` | `string` |  | The name attribute of the input. |
| `readonly` | `boolean` | `false` | Shows the id without letting the user change it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string` | `''` | The IBAN without spaces, upper case (two-way). |
| `[(value)]` | `string` | `''` | The id without spaces, upper case, with its country prefix (two-way). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `registerOnValidatorChange` | `(fn: () => void): void` |  |
| `validate` | `(control: AbstractControl): ValidationErrors \| null` | Reports an `iban` error with the reason (`country`, `length`, `chars` or `checksum`); an empty value is valid unless `required`. |
| `focus` | `(): void` | Moves focus to the input. |
| `registerOnValidatorChange` | `(fn: () => void): void` |  |
| `validate` | `(control: AbstractControl): ValidationErrors \| null` | Reports a `vat` error with the reason (`country`, `format` or `checksum`); an empty value is valid unless `required`. |
| `focus` | `(): void` | Moves focus to the input. |

### TngVatInput (`tng-vat-input`)

Import: `import { TngVatInput } from 'tesserang/payments';`

A VAT or tax id field for EU countries, Northern Ireland, the UK, Norway, Switzerland, India (GSTIN) and Australia (ABN). It formats the id and checks its format and, where the country has a simple rule, its check digit. A passing id is only well formed: it may still be unregistered, so confirm business customers with the tax authority (VIES for the EU).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `country` | `string` |  | Fixes the country: `DE` (or `GR` for Greece) lets users type the number without the prefix; needed for India and Australia, which have none. |
| `label` | `string` | `''` | Visible label above the field; leave empty for none and set `ariaLabel`. |
| `ariaLabel` | `string` | `'VAT id'` | Accessible name used when there is no visible label. |
| `inputId` | `string` |  | The id of the inner input, so an external label can point at it. |
| `hint` | `string` | `'Format check only; it does not confirm the number is registered.'` | A note under the field; the default reminds users that the check covers the format only. Empty text hides it. |
| `required` | `boolean` | `false` | Treats an empty field as an error (validation) and sets `aria-required`. |
| `messages` | `Partial<TngPaymentMessages>` | `{}` | Replaces some of the texts (partial object). |
| `placeholder` | `string` |  | Hint text shown while the field is empty; defaults to an example of the chosen country. |
| `name` | `string` |  | The name attribute of the input. |
| `readonly` | `boolean` | `false` | Shows the id without letting the user change it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string` | `''` | The id without spaces, upper case, with its country prefix (two-way). |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `registerOnValidatorChange` | `(fn: () => void): void` |  |
| `validate` | `(control: AbstractControl): ValidationErrors \| null` | Reports a `vat` error with the reason (`country`, `format` or `checksum`); an empty value is valid unless `required`. |
| `focus` | `(): void` | Moves focus to the input. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-card-input [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-card-input formControlName="field" />` or `<tng-card-input [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-card-input [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Related

- [File picking and card extras](https://tesserang.dev/components/file-picking.md): Upload variants, picker and drop directives, rules, plus card input extras.
- [Advanced inputs](https://tesserang.dev/components/input-number.md): Formatted number entry, input masks, one time codes and a strength meter.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Code editor](https://tesserang.dev/components/code-editor.md): A light code editor with line numbers and syntax highlighting, no external dependency.

---

Source of truth: https://tesserang.dev/payment-inputs (this file is generated by `tools/gen-llm.mjs`).
