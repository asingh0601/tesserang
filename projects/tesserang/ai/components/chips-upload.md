# Chips and file upload

> Free-text multi-value entry, and a drag and drop file picker with previews.

- Docs page: https://tesserang.dev/chips-upload
- Category: Form
- Selectors: `tng-chips`, `tng-file-upload`
- Classes: `TngChips`, `TngFileUpload`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use chips and file upload when you need this: free-text multi-value entry, and a drag and drop file picker with previews.

## When not to use

If this is not quite what you need, look at: [File picking and card extras](https://tesserang.dev/components/file-picking.md) (upload variants, picker and drop directives, rules, plus card input extras); [Tag and email input](https://tesserang.dev/components/tag-input.md) (type values that turn into removable, validated chips); [Select](https://tesserang.dev/components/select.md) (single select, multi-select with chips, and autocomplete); [Input helpers](https://tesserang.dev/components/input-helpers.md) (key filter, text case, secret mask, number range, time, select labels and strict phone).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngChips, TngFileUpload } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-chips [(ngModel)]="tags" placeholder="Add a tag and press Enter" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngChips } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngChips],
  template: `
    <tng-chips [(ngModel)]="tags" placeholder="Add a tag and press Enter" />
  `,
})
export class Example {
  protected readonly tags = signal<any>(null); // set the initial value
}
```

## More examples

### chips-upload.chips.title

```html
<tng-chips [(ngModel)]="tags" placeholder="Add a tag and press Enter" />
<tng-chips [(ngModel)]="limited" [max]="3" [addOnBlur]="true" [showClear]="true" />
```

### chips-upload.upload.title

```html
<tng-file-upload
  [(ngModel)]="files"
  [multiple]="true"
  accept="image/*,.pdf"
  [maxFileSize]="2000000"
  [maxFiles]="4"
  (rejected)="onRejected($event)" />
```

### chips-upload.handler.title

```html
uploadHandler = (files: File[]) => this.http.post('/api/files', toFormData(files));

<tng-file-upload [multiple]="true" [uploadHandler]="uploadHandler" (uploaded)="done($event)" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngChips (`tng-chips`)

Import: `import { TngChips } from 'tesserang';`

Free text multi value entry. Type and press Enter (or the `separator` character) to add a chip, Backspace on an empty box removes the last one, paste splits on the separator and line breaks. The model is a `string[]`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `separator` | `string` | `','` | Character that ends a chip while typing and splits pasted text. Empty for Enter only. |
| `max` | `number, unknown` | `null` | Maximum number of chips; entry stops when reached. |
| `allowDuplicate` | `boolean` | `false` | Allows the same text to be added more than once. |
| `addOnBlur` | `boolean` | `false` | Turns the text left in the box into a chip when focus leaves. |
| `placeholder` | `string` |  | Hint text shown while the field is empty. |
| `showClear` | `boolean` | `false` | Shows a button that clears the current value. |
| `clearLabel` | `string` | `'Clear all'` | Accessible text of the clear button. |
| `removeLabel` | `string` | `'Remove'` | Accessible text of the remove button. |
| `readonly` | `boolean` | `false` | Shows the chips without letting the user add or remove them. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Makes the control fill the width of its container. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngChipsChange` | Emits the new list of chips whenever it changes. |
| `(added)` | `string` | Emits the text of a chip when the user adds it. |
| `(removed)` | `string` | Emits the text of a chip when the user removes it. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` |  |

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

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-chips [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-chips formControlName="field" />` or `<tng-chips [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-chips [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Related

- [File picking and card extras](https://tesserang.dev/components/file-picking.md): Upload variants, picker and drop directives, rules, plus card input extras.
- [Tag and email input](https://tesserang.dev/components/tag-input.md): Type values that turn into removable, validated chips.
- [Select](https://tesserang.dev/components/select.md): Single select, multi-select with chips, and autocomplete.
- [Input helpers](https://tesserang.dev/components/input-helpers.md): Key filter, text case, secret mask, number range, time, select labels and strict phone.

---

Source of truth: https://tesserang.dev/chips-upload (this file is generated by `tools/gen-llm.mjs`).
