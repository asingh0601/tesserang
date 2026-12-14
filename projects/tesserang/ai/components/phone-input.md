# Phone input

> A phone number with a country picker, formatting and validation.

- Docs page: https://tesserang.dev/phone-input
- Category: Form
- Selectors: `tng-phone-input`
- Classes: `TngPhoneInput`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use phone input when you need this: a phone number with a country picker, formatting and validation.

## When not to use

If this is not quite what you need, look at: [Advanced inputs](https://tesserang.dev/components/input-number.md) (formatted number entry, input masks, one time codes and a strength meter); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Currency input](https://tesserang.dev/components/currency-input.md) (an amount with a currency symbol, grouping and locale rules); [Code editor](https://tesserang.dev/components/code-editor.md) (a light code editor with line numbers and syntax highlighting, no external dependency).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngPhoneInput } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-phone-input formControlName="mobile" valueType="object" country="GB" />
```

```ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngPhoneInput } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngPhoneInput],
  template: `
    <tng-phone-input formControlName="mobile" valueType="object" country="GB" />
  `,
})
export class Example {}
```

## More examples

### phone-input.demos.basic

```html
<tng-phone-input
  [(ngModel)]="phone"
  [(country)]="country"
  [preferredCountries]="['US', 'GB', 'IN']"
  autoDetect
  ariaLabel="Mobile number" />
```

```ts
import { TngPhoneInput } from 'tesserang';

@Component({ imports: [TngPhoneInput, FormsModule], templateUrl: './contact.html' })
export class Contact {
  phone: string | null = null;      // '+14155552671' or null
  country = signal<string | null>(null); // ISO2, for example 'US'
}
```

### phone-input.demos.reactive

```html
<form [formGroup]="profile" (ngSubmit)="save()">
  <tng-phone-input formControlName="mobile" valueType="object" country="GB" />
  <!-- errors: required, tngPhone: { reason: 'tooShort' | 'tooLong' } -->
</form>
```

```ts
profile = new FormGroup({
  mobile: new FormControl<TngPhoneValue | null>(null, { validators: [Validators.required] }),
});
// value: { e164: '+447911123456', country: 'GB', callingCode: '44', nationalNumber: '7911123456', valid: true }
```

### phone-input.demos.parse

```html
import { tngParsePhone } from 'tesserang';

tngParsePhone('+1 (415) 555-2671');
// { country: 'US', callingCode: '1', nationalNumber: '4155552671', e164: '+14155552671',
//   formatted: '(415) 555-2671', valid: true, reason: null }

tngParsePhone('07911 123456', 'GB').e164; // '+447911123456'
tngParsePhone('415 555', 'US').reason;     // 'tooShort'
```

### phone-input.demos.states

```html
<tng-phone-input tngSize="small" country="IN" />
<tng-phone-input [showFlags]="false" country="BR" />
<tng-phone-input [ngModel]="phone" invalid />
<tng-phone-input [ngModel]="phone" disabled />
<tng-phone-input country="US" fluid placeholder="Phone" />

<!-- Signal Forms -->
<tng-phone-input [formField]="f.phone" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngPhoneInput (`tng-phone-input`)

Import: `import { TngPhoneInput } from 'tesserang';`

A phone number field with a searchable country picker and a national number box that groups digits as you type. The model is the number in E.164 form (`+14155552671`) or an object, `null` while empty. Validation is a plausibility check on the digit count of the country; it cannot tell whether the number is assigned or reachable. Slot: put `<ng-template tngPhoneFlag let-country>` inside the element to draw the flag yourself (an `<img>`, an icon) in the button and the list; the template context's `$implicit` is the country. Without it flags are emoji, or a two-letter code where the system has no flag emoji.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `countries` | `readonly TngCountry[]` |  | Replaces the built-in country list. |
| `preferredCountries` | `readonly string[]` | `[]` | ISO2 codes shown first in the picker, in this order. |
| `valueType` | `'e164' \| 'object'` | `'e164'` | What the model holds: the E.164 string, or an object with the parts. |
| `autoDetect` | `boolean` | `false` | Picks the country from the browser language (`navigator.language`) when none is set. Does nothing during server rendering. |
| `showFlags` | `boolean` | `true` | Shows a flag beside each country. Emoji is used where the system can draw it, otherwise the ISO code in a small chip; when false the ISO code is shown as plain text. |
| `flagUrl` | `((iso2: string) => string)` |  | Returns the image address of a country flag from its ISO2 code (for example `iso => '/flags/' + iso + '.svg'`); replaces the emoji. |
| `showDialCode` | `boolean` | `true` | Shows the dial code (+1) in the country button; false gives a compact button. |
| `placeholder` | `string` |  | Hint text of the number box; the default is an example in the country's national format. |
| `countryLabel` | `string` | `'Country'` | Accessible name of the country button (the current country is appended) and of the country list. |
| `searchLabel` | `string` | `'Search countries'` | Placeholder and accessible name of the search box in the country list. |
| `emptyMessage` | `string` | `'No countries found'` | Text shown when no country matches the search. |
| `messages` | `{ tooShort: string; tooLong: string; noCountry: string; invalid?: string }` | `{ tooShort: 'Phone number is too short', tooLong: 'Phone number is too long', noCountry: 'Choose a country', invalid: 'Enter a valid phone number', }` | Text announced when the number is too short, too long or has no country. |
| `strict` | `boolean` | `false` | Strict validity on top of the length check: North American numbers must follow the NANP (area code and exchange start with 2-9 and are not N11), and countries with a known leading-digit rule (for example the United Kingdom has no numbers starting with 4 or 6) are held to it. Reports reason `invalid`. Still not a check that the number is assigned. |
| `validator` | `((value: TngPhoneValue) => boolean \| string)` |  | Your own rule, run after the built-in checks passed, with the parsed number. Return `true` (or nothing) when the number is fine, `false` to mark it invalid with the default message, or a text to mark it invalid with that message. |
| `name` | `string` |  | The name attribute of the number input. |
| `readonly` | `boolean` | `false` | Shows the number without letting the user change it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `fluid` | `boolean` | `false` | Makes the control fill the width of its container. |
| `inputId` | `string` |  | The id set on the number input, so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name for the number input when there is no visible label. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(country)]` | `string` | `null` | ISO2 code of the selected country (two-way). Picking a country or pasting a `+` number updates it. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(opened)` | `void` | Fires when the country list opens. |
| `(closed)` | `void` | Fires when the country list closes. |
| `(changed)` | `TngPhoneValue \| string \| null` | Fires with the same value the model receives (the E.164 string or the object, `null` while empty). |
| `(blurred)` | `void` | Fires only when focus really leaves the control, including its country list. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `registerOnValidatorChange` | `(fn: () => void): void` |  |
| `validate` | `(control: AbstractControl): ValidationErrors \| null` | Adds the error `tngPhone` (with a `reason`) when the number is not plausible for its country. |
| `focus` | `(): void` | Moves focus to the number box. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-phone-input [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-phone-input formControlName="field" />` or `<tng-phone-input [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-phone-input [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Related

- [Advanced inputs](https://tesserang.dev/components/input-number.md): Formatted number entry, input masks, one time codes and a strength meter.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Currency input](https://tesserang.dev/components/currency-input.md): An amount with a currency symbol, grouping and locale rules.
- [Code editor](https://tesserang.dev/components/code-editor.md): A light code editor with line numbers and syntax highlighting, no external dependency.

---

Source of truth: https://tesserang.dev/phone-input (this file is generated by `tools/gen-llm.mjs`).
