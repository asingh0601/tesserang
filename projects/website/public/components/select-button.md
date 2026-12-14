# Select button

> A segmented choice for a few options.

- Docs page: https://tesserang.dev/select-button
- Category: Form
- Selectors: `tng-select-button`
- Classes: `TngSelectButton`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use select button when you need this: a segmented choice for a few options.

## When not to use

If this is not quite what you need, look at: [Choice controls](https://tesserang.dev/components/choice.md) (binary and grouped choices that work with forms); [Slider, rating, knob, toggle](https://tesserang.dev/components/slider.md) (range sliders, star ratings, a circular knob and pressable toggle buttons); [Button](https://tesserang.dev/components/button.md) (variants, sizes and a loading state for buttons and links); [Listbox and tree select](https://tesserang.dev/components/list-pickers.md) (always-visible lists, a dropdown showing a tree, and nested cascading options).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSelectButton } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-select-button [(ngModel)]="view" [options]="views"
  optionLabel="label" optionValue="value" [allowEmpty]="false" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngSelectButton } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngSelectButton],
  template: `
    <tng-select-button [(ngModel)]="view" [options]="views"
    optionLabel="label" optionValue="value" [allowEmpty]="false" />
  `,
})
export class Example {
  protected readonly view = signal<any>(null); // set the initial value
  protected readonly views = []; // your data
}
```

## More examples

### select-button.demos.multiple

```html
<tng-select-button [(ngModel)]="days" [options]="dayOptions" [multiple]="true" />
```

### select-button.demos.custom

```html
<tng-select-button [(ngModel)]="plan" [options]="plans"
  optionLabel="name" optionValue="id" optionDisabled="soon">
  <ng-template #item let-o>
    <strong>{{ o.name }}</strong>
    <small>{{ o.price }}</small>
  </ng-template>
</tng-select-button>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSelectButton (`tng-select-button`)

Import: `import { TngSelectButton } from 'tesserang';`

A row of toggle buttons bound to one value (or an array with `multiple`). Provide `<ng-template #item let-option let-index="index">` to draw each button's content.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `readonly unknown[]` |  | List of options to show as buttons. |
| `optionLabel` | `string` |  | Property of an option object used as its label; plain values are shown as they are. |
| `optionValue` | `string` |  | Property of an option object used as its value; the whole option is used when unset. |
| `optionDisabled` | `string` |  | Property of an option object that marks it as disabled. |
| `allowEmpty` | `boolean` | `true` | When false the last selected option cannot be switched off. |
| `multiple` | `boolean` | `false` | Allows several options to be selected at once when true. |
| `disabled` | `boolean` | `false` | Disables the whole control when true. |
| `invalid` | `boolean` | `false` | Marks the control as invalid when true. |
| `optionBadge` | `string` |  | Property of an option object holding a count or short text shown as a small badge after the label. It is added to the button's accessible name. |
| `optionIcon` | `string` |  | Property of an option object holding a `tng-icon` name shown before the label. |
| `overflow` | `'none' \| 'scroll' \| 'wrap'` | `'none'` | What happens when there are more buttons than room: `none` (default, one row), `scroll` (the row scrolls sideways) or `wrap` (buttons flow onto more lines). |
| `dataKey` | `string` |  | Property that uniquely identifies an option object, used to compare values. |
| `ariaLabelledBy` | `string` |  | Id of the element that labels the group. |
| `ariaLabel` | `string` |  | Accessible name of the group when there is no visible label. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngSelectButtonChange` | Emits the new value when the user changes the selection. |
| `(optionClicked)` | `TngSelectButtonOptionClick` | Emits the clicked option and the originating event when the user clicks an option. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template for each option. Context: `$implicit` is the option, `index` its position. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-select-button [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-select-button formControlName="field" />` or `<tng-select-button [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-select-button [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Related

- [Choice controls](https://tesserang.dev/components/choice.md): Binary and grouped choices that work with forms.
- [Slider, rating, knob, toggle](https://tesserang.dev/components/slider.md): Range sliders, star ratings, a circular knob and pressable toggle buttons.
- [Button](https://tesserang.dev/components/button.md): Variants, sizes and a loading state for buttons and links.
- [Listbox and tree select](https://tesserang.dev/components/list-pickers.md): Always-visible lists, a dropdown showing a tree, and nested cascading options.

---

Source of truth: https://tesserang.dev/select-button (this file is generated by `tools/gen-llm.mjs`).
