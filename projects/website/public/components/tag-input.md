# Tag and email input

> Type values that turn into removable, validated chips.

- Docs page: https://tesserang.dev/tag-input
- Category: Form
- Selectors: `tng-tag-input`
- Classes: `TngTagInput`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

Type values that turn into removable chips. Enter, Tab or a comma creates a chip, a pasted list is split and de-duplicated, and every chip can be checked as an email address, against a pattern or by your own function. It works with `ngModel`, reactive forms and Signal Forms; the model is a `string[]`.

## When to use

Use tag and email input when you need this: type values that turn into removable, validated chips.

## When not to use

If this is not quite what you need, look at: [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Input adornments](https://tesserang.dev/components/input-decor.md) (floating labels, icons inside fields and joined input groups); [Select](https://tesserang.dev/components/select.md) (single select, multi-select with chips, and autocomplete); [Currency input](https://tesserang.dev/components/currency-input.md) (an amount with a currency symbol, grouping and locale rules).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTagInput } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-tag-input [ngModel]="tags" [allowDuplicates]="true" fluid />
```

```ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngTagInput } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngTagInput],
  template: `
    <tng-tag-input [ngModel]="tags" [allowDuplicates]="true" fluid />
  `,
})
export class Example {
  protected readonly tags = []; // your data
}
```

## More examples

### Email recipients with ngModel

```html
<tng-tag-input
  [(ngModel)]="recipients"
  type="email"
  [max]="6"
  fluid
  placeholder="Add an email, press Enter"
  ariaLabel="Recipients"
  (tagRejected)="lastRejection.set($event)" />
```

```ts
import { TngTagInput, TngTagRejection } from 'tesserang';

@Component({ imports: [TngTagInput, FormsModule], templateUrl: './compose.html' })
export class Compose {
  recipients: string[] = ['team@example.com'];
  lastRejection = signal<TngTagRejection | null>(null); // { text, reason, message }
}
```

### Reactive form with pattern, custom rule and suggestions

```html
<tng-tag-input
  [formControl]="skills"
  [pattern]="slugPattern"
  [validate]="notReserved"
  [maxLength]="16"
  [suggestions]="allSkills"
  fluid />
```

```ts
skills = new FormControl<string[]>(['angular'], { nonNullable: true });
slugPattern = /^[a-z][a-z0-9-]*$/;
notReserved = (t: string) => (['admin', 'root'].includes(t) ? 'This name is reserved' : null);
allSkills = ['typescript', 'angular', 'accessibility', 'testing'];
```

### Validation with tngTagsValidator

```html
<tng-tag-input [formControl]="team" type="email" fluid />

// TypeScript
team = new FormControl<string[]>([], { nonNullable: true, validators: [tngTagsValidator({ type: 'email' })] });
// team.errors -> { tngTags: { invalid: ['oops'] } }
```

### States and sizes

```html
<tng-tag-input [ngModel]="tags" tngSize="small" />
<tng-tag-input [ngModel]="tags" invalid />
<tng-tag-input [ngModel]="tags" disabled />
<tng-tag-input [ngModel]="tags" readonly />
<tng-tag-input [ngModel]="tags" [allowDuplicates]="true" fluid />

<!-- Signal Forms -->
<tng-tag-input [formField]="f.tags" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngTagInput (`tng-tag-input`)

Import: `import { TngTagInput } from 'tesserang';`

Type values that turn into removable chips: Enter, Tab or a separator character creates a chip, pasted text is split and de-duplicated, Backspace moves into the last chip and removes it. Values can be checked as email addresses, against a pattern or with your own function; invalid chips are marked in the danger colour with their reason announced to screen readers. The model is a `string[]`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `type` | `'text' \| 'email'` | `'text'` | What the tags must be: any text, or an email address (built-in syntax check). |
| `pattern` | `RegExp \| string \| readonly (RegExp \| string)[]` |  | A pattern each tag must match: a RegExp, a string used as a regular expression, or a list of them that must all match. |
| `validate` | `((tag: string) => string)` |  | Your own check: return an error message to mark the tag invalid, or null when it is fine. |
| `max` | `number, unknown` | `null` | Maximum number of tags; entry stops when reached. |
| `maxLength` | `number, unknown` | `null` | Maximum length of a single tag in characters; longer text is refused. |
| `allowDuplicates` | `boolean` | `false` | Allows the same text to be added more than once. |
| `separators` | `readonly string[]` | `[',', ';']` | Characters that end a tag while typing and split pasted text (line breaks and tabs always do). Enter and Tab always add. |
| `keepInvalid` | `boolean` | `true` | When true (default) a tag that fails the type, pattern or validate check is added and shown as invalid; when false it is refused. |
| `addOnBlur` | `boolean` | `true` | Turns the text left in the box into a tag when focus leaves. |
| `suggestions` | `readonly string[]` |  | Optional list of values offered while typing. |
| `messages` | `Partial<TngTagMessages>` | `{}` | Texts of the refusals and errors; set only the ones you want to translate. |
| `placeholder` | `string` |  | Hint text shown while there are no tags. |
| `removeLabel` | `string` | `'Remove'` | Accessible text of each remove button (the tag text is appended). |
| `addedLabel` | `string` | `'Added'` | Announced to screen readers after a tag is added (the tag text is appended). |
| `removedLabel` | `string` | `'Removed'` | Announced to screen readers after a tag is removed (the tag text is appended). |
| `readonly` | `boolean` | `false` | Shows the tags without letting the user add or remove them. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `fluid` | `boolean` | `false` | Makes the control fill the width of its container. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(tagAdded)` | `string` | Emits the text of a tag after it was added. |
| `(tagRemoved)` | `string` | Emits the text of a tag after it was removed. |
| `(tagRejected)` | `TngTagRejection` | Emits when typed or pasted text was refused, with the reason. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` | Moves focus to the text box. |
| `commit` | `(): boolean` | Adds the text in the box (and any separators in it) as tags, as Enter does. Returns true when something was added. |
| `remove` | `(i: number): void` | Removes the tag at an index. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-tag-input [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-tag-input formControlName="field" />` or `<tng-tag-input [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-tag-input [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- Chips are a list and each chip is focusable. `Backspace` or `←` in the empty box moves to the last chip; `←` `→` `Home` `End` move between chips and back to the box; `Delete` or `Backspace` on a chip removes it. Each chip also has a remove button.
- An invalid chip has `aria-invalid` and `aria-describedby` pointing at its reason. Adding, removing and refusals are announced through a polite live region; all texts (`messages`, `addedLabel`, `removedLabel`, `removeLabel`) are inputs you can translate.
- With `suggestions` the box is a combobox (`aria-expanded`, `aria-controls`, `aria-activedescendant`); `↓` `↑` choose, `Enter` or `Tab` accept, `Esc` closes.
- TngTagInput: Values can be checked as email addresses, against a pattern or with your own function; invalid chips are marked in the danger colour with their reason announced to screen readers.

## Related

- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Input adornments](https://tesserang.dev/components/input-decor.md): Floating labels, icons inside fields and joined input groups.
- [Select](https://tesserang.dev/components/select.md): Single select, multi-select with chips, and autocomplete.
- [Currency input](https://tesserang.dev/components/currency-input.md): An amount with a currency symbol, grouping and locale rules.

---

Source of truth: https://tesserang.dev/tag-input (this file is generated by `tools/gen-llm.mjs`).
