# File picking and card extras

> Upload variants, picker and drop directives, rules, plus card input extras.

- Docs page: https://tesserang.dev/file-picking
- Category: Form
- Selectors: `tng-file-upload`, `[tngFilePicker]`, `[tngFileDrop]`, `tng-card-input`
- Classes: `TngFileUpload`, `TngFilePicker`, `TngFileDrop`, `TngCardInput`
- Import from: `tesserang`, `tesserang/payments`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use file picking and card extras when you need this: upload variants, picker and drop directives, rules, plus card input extras.

## When not to use

If this is not quite what you need, look at: [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Button](https://tesserang.dev/components/button.md) (variants, sizes and a loading state for buttons and links); [Color picker](https://tesserang.dev/components/color-picker.md) (inline or popup picker with hue and saturation area, hex and RGB); [Currency input](https://tesserang.dev/components/currency-input.md) (an amount with a currency symbol, grouping and locale rules).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngFileUpload, TngFilePicker, TngFileDrop } from 'tesserang';
import { TngCardInput } from 'tesserang/payments';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-file-upload [multiple]="true" [uploadHandler]="uploadHandler" (uploaded)="done($event)" />
```

```ts
import { Component } from '@angular/core';
import { TngFileUpload } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngFileUpload],
  template: `
    <tng-file-upload [multiple]="true" [uploadHandler]="uploadHandler" (uploaded)="done($event)" />
  `,
})
export class Example {
  protected readonly uploadHandler = []; // your data
  protected done(): void {
    // your code
  }
}
```

## More examples

### file-picking.upload.zone

```html
<tng-file-upload
  [multiple]="true"
  accept="image/*,.pdf"
  [maxFileSize]="2097152"
  [maxFiles]="3"
  [uploadHandler]="handler"
  ariaLabel="Images and PDFs"
  [(ngModel)]="files"
  (rejected)="onRejected($event)"
  (uploaded)="onUploaded($event)" />

// handler = (files: File[]) => api.upload(files);   // resolve when done, reject to mark failed
```

### file-picking.upload.button

```html
<tng-file-upload variant="button" accept=".pdf" ariaLabel="Attach a PDF" [(ngModel)]="files" />
```

### file-picking.upload.inline

```html
<tng-file-upload variant="inline" accept="image/*" ariaLabel="Photo" [(ngModel)]="files" />
```

### file-picking.picker.demo

```html
<button tng-button tngFilePicker accept=".pdf" [multiple]="true"
        (filesPicked)="attach($event)" (rejected)="onRejected($event)">Attach PDF</button>

<!-- opens the rear camera on phones -->
<button tng-button variant="outline" tngFilePicker accept="image/*" capture="environment"
        (filesPicked)="attach($event)">Take a photo</button>
```

### file-picking.drop.demo

```html
<div class="panel" tngFileDrop accept="image/*" dropOverlay="Drop images to attach"
     (filesDropped)="attach($event)">
  Drop images here or
  <button tng-button variant="text" tngFilePicker accept="image/*" [multiple]="true"
          (filesPicked)="attach($event)">browse</button>
</div>
```

### file-picking.rules.demo

```html
<div tngFileDrop accept="image/png,image/jpeg" [maxFileSize]="102400" [maxFiles]="2"
     (filesDropped)="ok($event)" (rejected)="no($event)">
  ...
</div>

// no = (list: TngPickedFileRejection[]) => list.map((r) => r.file.name + ': ' + r.reason);  // 'type' | 'size' | 'count'

import { tngFilterFiles } from 'tesserang';
const { accepted, rejected } = tngFilterFiles(files, { accept: '.pdf', maxFileSize: 1_000_000, maxFiles: 3 });
```

### file-picking.card.extras

```html
<tng-card-input [showHolder]="true" [showBillingZip]="true" zipFormat="us"
                holderLabel="Cardholder name" zipLabel="ZIP code" [(value)]="card" />

// card: { number, expiry, cvc, holder?, zip? }   (import from 'tesserang/payments')
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngFileUpload (`tng-file-upload`)

Import: `import { TngFileUpload } from 'tesserang';`

A drag and drop zone with a file picker (or, with `variant="button"`, only a button). It only collects files (the model is a `File[]`); nothing is sent unless you pass an `uploadHandler`, which gets the pending files when the Upload button is pressed.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `variant` | `TngFileUploadVariant` | `'zone'` | Look of the control. `zone` (default) is the dashed drop zone with the prompt, hint and file list; `button` is only a button (the projected content is its label, no list, no zone); `inline` is the same button with the file list under it. Use the `tngFileDrop` directive on any element to add dropping to the button variants. |
| `loading` | `boolean` | `false` | Shows the button of the `button` and `inline` variants as busy while your own code works on the files (the built-in upload handler sets it by itself). |
| `multiple` | `boolean` | `false` | Allows choosing more than one file. |
| `accept` | `string` |  | Same syntax as the HTML attribute: `.pdf,image/*`. |
| `capture` | `'user' \| 'environment' \| boolean` | `false` | Opens the camera on phones instead of the file chooser: `'environment'` (rear camera), `'user'` (front camera) or `true` (the browser's choice). Combine with `accept="image/*"`. |
| `hint` | `string` | `null` | The line under the button. Empty (`hint=""`) hides it, any text replaces it; by default it lists the accepted types, size and file count. |
| `maxFileSize` | `number, unknown` | `null` | Largest file in bytes; bigger files are rejected. |
| `maxFiles` | `number, unknown` | `null` | Largest number of files accepted; empty means no limit. |
| `uploadHandler` | `TngUploadHandler` | `null` | Called with the pending files when Upload is pressed; the Upload button shows only when set. |
| `autoUpload` | `boolean` | `false` | Uploads as soon as files are added (needs `uploadHandler`); the list shows a busy bar until the handler finishes. |
| `pasteFiles` | `boolean` | `false` | Adds files pasted from the clipboard while the control has focus. |
| `showPreview` | `boolean` | `true` | Shows the list of selected files with their status. |
| `showClear` | `boolean` | `true` | Shows the Clear button that removes all selected files. |
| `name` | `string` |  | Name set on the inner input element. |
| `disabled` | `boolean` | `false` | Disables the control so it cannot be focused or changed. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container. |
| `ariaLabel` | `string` |  | Accessible name announced by screen readers. |
| `dropLabel` | `string` | `'Drag and drop files here, or'` | Text of the drop zone prompt. |
| `chooseLabel` | `string` | `'Choose files'` | Text of the button that opens the file picker. |
| `uploadLabel` | `string` | `'Upload'` | Text of the Upload button. |
| `clearLabel` | `string` | `'Clear'` | Text of the Clear button. |
| `removeLabel` | `string` | `'Remove'` | Accessible label of the button that removes one file. |
| `typeMessage` | `string` | `'{name}: file type not allowed'` | Message for a file of a disallowed type; {name} is replaced by the file name. |
| `sizeMessage` | `string` | `'{name}: larger than {max}'` | Message for a file over the size limit; {name} and {max} are replaced. |
| `countMessage` | `string` | `'{name}: too many files (maximum {max})'` | Message for files over the count limit; {name} and {max} are replaced. |
| `statusLabels` | `Record<TngFileStatus, string>` | `{ pending: 'Pending', uploading: 'Uploading', done: 'Uploaded', error: 'Failed' }` | Text shown for each upload status: pending, uploading, done and error. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(selected)` | `File[]` | Valid files that were just added. |
| `(rejected)` | `TngFileRejection[]` | Emits the rejected files with the reason, when files fail the type, size or count checks. |
| `(removed)` | `File` | Emits the file the user removed from the list. |
| `(uploaded)` | `File[]` | Emits the uploaded files after the upload handler succeeds. |
| `(uploadFailed)` | `{ files: File[]; error: unknown }` | Emits the files and the error when the upload handler fails. |
| `(extraChange)` | `{ file: File; value: unknown }` | Emits the file and its new extra value when an `#item` template calls `setExtra`. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Optional per-file template: `<ng-template #item let-file let-setExtra="setExtra">`, drawn in each row. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `setExtra` | `(file: File, value: unknown): void` | Attaches an extra value (such as a folder) to a selected file. |
| `getExtra` | `(file: File): unknown` | The extra value attached to a file, or undefined. |
| `clear` | `(): void` | Removes every selected file (not while an upload is running). |
| `upload` | `(): Promise<void>` | Runs the `uploadHandler` on the pending files. |

### TngFilePicker (`[tngFilePicker]`)

Import: `import { TngFilePicker } from 'tesserang';`

Turns any button or link into a file picker without a visible input or a drop zone: a click opens the system file chooser (created on demand, never in the template) and the chosen files come out of `filesPicked`. Files that fail `accept`, `maxFileSize` or `maxFiles` come out of `rejected` instead.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `accept` | `string` |  | Same syntax as the HTML attribute: `.pdf,image/*`. Files of other types are rejected. |
| `multiple` | `boolean` | `false` | Allows choosing more than one file. |
| `capture` | `'user' \| 'environment' \| boolean` | `false` | Opens the camera on phones: `'environment'` (rear), `'user'` (front) or `true`. Combine with `accept="image/*"`. |
| `maxFileSize` | `number, unknown` | `null` | Largest file in bytes; bigger files are rejected. |
| `maxFiles` | `number, unknown` | `null` | Largest number of files taken from one choice; empty means no limit. |
| `disabled` | `boolean` | `false` | Stops the button from opening the chooser. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(filesPicked)` | `File[]` | Emits the files that passed the rules, after the user closes the chooser with a choice. |
| `(rejected)` | `TngPickedFileRejection[]` | Emits the files that failed the type, size or count rules, with the reason. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `open` | `(e?: Event): void` | Opens the file chooser; call it from code when the click is not on the host. |

### TngFileDrop (`[tngFileDrop]`)

Import: `import { TngFileDrop } from 'tesserang';`

Makes any element a drop target for files: a card, a chat input row, a whole panel. While files are dragged over it the element gets the class `tng-file-drop--over` (dashed outline, plus the text of `dropOverlay` when set) and the dropped files come out of `filesDropped`. Files that fail `accept`, `maxFileSize` or `maxFiles` come out of `rejected`. Text and links dragged over the element are ignored.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `accept` | `string` |  | Same syntax as the HTML `accept` attribute: `.pdf,image/*`. Files of other types are rejected. |
| `multiple` | `boolean` | `true` | Takes every dropped file. Without it only the first valid file is kept. |
| `maxFileSize` | `number, unknown` | `null` | Largest file in bytes; bigger files are rejected. |
| `maxFiles` | `number, unknown` | `null` | Largest number of files taken from one drop; empty means no limit. |
| `disabled` | `boolean` | `false` | Ignores drops and shows no drag-over state. |
| `dropOverlay` | `string` | `''` | Text drawn over the element while files are dragged over it; empty draws only the outline. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(filesDropped)` | `File[]` | Emits the files that passed the rules when the user drops them. |
| `(rejected)` | `TngPickedFileRejection[]` | Emits the files that failed the type, size or count rules, with the reason. |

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

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-file-upload [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-file-upload formControlName="field" />` or `<tng-file-upload [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-file-upload [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Gotchas

- `TngFilePicker` is a directive: put `[tngFilePicker]` on an element, it is not a tag of its own.
- `TngFileDrop` is a directive: put `[tngFileDrop]` on an element, it is not a tag of its own.

## Related

- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Button](https://tesserang.dev/components/button.md): Variants, sizes and a loading state for buttons and links.
- [Color picker](https://tesserang.dev/components/color-picker.md): Inline or popup picker with hue and saturation area, hex and RGB.
- [Currency input](https://tesserang.dev/components/currency-input.md): An amount with a currency symbol, grouping and locale rules.

---

Source of truth: https://tesserang.dev/file-picking (this file is generated by `tools/gen-llm.mjs`).
