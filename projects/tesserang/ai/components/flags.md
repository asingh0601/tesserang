# Flags

> Country flags as inline SVG, with a searchable gallery.

- Docs page: https://tesserang.dev/flags
- Category: Display
- Selectors: `tng-flag`, `ng-template[tngPhoneFlag]`
- Classes: `TngFlag`, `TngPhoneFlag`
- Import from: `tesserang`

## When to use

Use flags when you need this: country flags as inline SVG, with a searchable gallery.

## When not to use

If this is not quite what you need, look at: [Phone input](https://tesserang.dev/components/phone-input.md) (a phone number with a country picker, formatting and validation); [Own icon pack](https://tesserang.dev/components/icons-pack.md) (the TesseraNG icon pack: core, extra and solid line icons, brand marks, alias names and a searchable gallery, plus a migration note from bare Bootstrap names); [Account blocks](https://tesserang.dev/components/auth-blocks.md) (login card, code verification, profile menu, API keys and sessions); [Copy button](https://tesserang.dev/components/copy-button.md) (copy text to the clipboard with feedback).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngFlag, TngPhoneFlag } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-flag code="us" />
<tng-phone-input [(ngModel)]="phone"><ng-template tngPhoneFlag let-c><tng-flag [code]="c.iso2" /></ng-template></tng-phone-input>
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngFlag, TngPhoneFlag, TngPhoneInput } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngFlag, TngPhoneFlag, TngPhoneInput],
  template: `
    <tng-flag code="us" />
    <tng-phone-input [(ngModel)]="phone"><ng-template tngPhoneFlag let-c><tng-flag [code]="c.iso2" /></ng-template></tng-phone-input>
  `,
})
export class Example {
  protected readonly phone = signal<any>(null); // set the initial value
}
```

## More examples

### flags.basic.demo

```html
<tng-flag code="us" /> United States
<span style="font-size: 1.75rem"><tng-flag code="IN" /> India</span>
<tng-flag code="xx" /> <!-- unknown: a neutral box with the letters -->
```

### flags.sizes.sizes

```html
<tng-flag code="de" [size]="14" />
<tng-flag code="de" [size]="20" />
<tng-flag code="de" size="32" />
<tng-flag code="de" size="2.5rem" />
```

### flags.sizes.ratios

```html
<tng-flag code="fr" [size]="32" />
<tng-flag code="fr" [size]="32" ratio="1x1" />
<tng-flag code="fr" [size]="32" [rounded]="true" />
<tng-flag code="fr" [size]="32" ratio="1x1" [rounded]="true" />
```

### flags.gallery.heading

```html
<input tngInputText type="search" aria-label="Search flags" [(ngModel)]="query" />
@for (f of shown(); track f.code) {
  <button type="button" (click)="copy(f.code)">
    <tng-flag [code]="f.code" [size]="24" [label]="f.name" /> {{ f.code }}
  </button>
}

// import { tngFlagCodes } from 'tesserang';
// codes = tngFlagCodes();  // ['AC', 'AD', 'AE', ...]
```

### flags.phone.demo

```html
<tng-phone-input [(ngModel)]="phone" country="GB" ariaLabel="Phone number">
  <ng-template tngPhoneFlag let-c><tng-flag [code]="c.iso2" [size]="18" /></ng-template>
</tng-phone-input>
```

### flags.label.heading

```html
<tng-flag code="jp" [size]="28" label="Japan" />
<tng-flag code="br" [size]="28" label="Brazil" ratio="1x1" [rounded]="true" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngFlag (`tng-flag`)

Import: `import { TngFlag } from 'tesserang';`

A country or territory flag drawn as inline SVG from artwork that ships with the library (about 240 codes, simplified drawings that read well from 12 to 48 px). No file is fetched and no `img-src data:` policy is needed. Works in `tng-phone-input` through its `tngPhoneFlag` slot, and anywhere else a flag is wanted (language lists, country pickers, tables). An unknown code draws a neutral box with the two letters. The flag data is only included in an app that uses this component (or the `tngFlag*` helpers).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `code` | `string` |  | Two-letter ISO 3166-1 code, any case (`us`, `GB`). An unknown or empty code shows a neutral box with the letters. |
| `size` | `number \| string` | `'1em'` | Height of the flag: a number (or a plain number string such as `"24"`) is pixels, any other string is a CSS length (`1.25em`). Default `1em`, so the flag follows the text size. |
| `ratio` | `TngFlagRatio` | `'4x3'` | Shape: `4x3` (default) or `1x1`, the centre square of the flag. |
| `rounded` | `boolean` | `false` | Rounds the corners fully (a circle for `1x1`). |
| `label` | `string` | `''` | Accessible name, usually the country name. Empty (default) marks the flag as decoration for screen readers. |

### TngPhoneFlag (`ng-template[tngPhoneFlag]`)

Import: `import { TngPhoneFlag } from 'tesserang';`

Marks an `ng-template` as the flag of a country in the button and the list; the context's `$implicit` is the country.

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

## Gotchas

- `TngPhoneFlag` is a directive: put `ng-template[tngPhoneFlag]` on an element, it is not a tag of its own.

## Related

- [Phone input](https://tesserang.dev/components/phone-input.md): A phone number with a country picker, formatting and validation.
- [Own icon pack](https://tesserang.dev/components/icons-pack.md): The TesseraNG icon pack: core, extra and solid line icons, brand marks, alias names and a searchable gallery, plus a migration note from bare Bootstrap names.
- [Account blocks](https://tesserang.dev/components/auth-blocks.md): Login card, code verification, profile menu, API keys and sessions.
- [Copy button](https://tesserang.dev/components/copy-button.md): Copy text to the clipboard with feedback.

---

Source of truth: https://tesserang.dev/flags (this file is generated by `tools/gen-llm.mjs`).
