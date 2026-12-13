# Listbox and tree select

> Always-visible lists, a dropdown showing a tree, and nested cascading options.

- Docs page: https://tesserang.dev/list-pickers
- Category: Form
- Selectors: `tng-listbox`, `tng-tree-select`, `tng-cascade-select`
- Classes: `TngListbox`, `TngTreeSelect`, `TngCascadeSelect`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

Three more ways to choose from structured data. The dropdowns open a panel attached to the page body and are fully keyboard operable.

## When to use

Use listbox and tree select when you need this: always-visible lists, a dropdown showing a tree, and nested cascading options.

## When not to use

If this is not quite what you need, look at: [Select](https://tesserang.dev/components/select.md) (single select, multi-select with chips, and autocomplete); [Select button](https://tesserang.dev/components/select-button.md) (a segmented choice for a few options); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Color picker](https://tesserang.dev/components/color-picker.md) (inline or popup picker with hue and saturation area, hex and RGB).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngListbox, TngTreeSelect, TngCascadeSelect } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-listbox [options]="cities" optionLabel="name" optionValue="code" [(ngModel)]="one" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngListbox } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngListbox],
  template: `
    <tng-listbox [options]="cities" optionLabel="name" optionValue="code" [(ngModel)]="one" />
  `,
})
export class Example {
  protected readonly one = signal<any>(null); // set the initial value
  protected readonly cities = []; // your data
}
```

## More examples

### Listbox

```html
<tng-listbox [options]="cities" optionLabel="name" optionValue="code" [(ngModel)]="one" />

<tng-listbox
  [options]="cities" optionLabel="name" optionValue="code"
  [multiple]="true" [checkbox]="true" [filter]="true"
  [(ngModel)]="many" />
```

### Tree select

```html
<tng-tree-select [nodes]="nodes" [(ngModel)]="node" placeholder="Pick a file" [showClear]="true" />

<tng-tree-select [nodes]="nodes" selectionMode="checkbox" [(ngModel)]="checked" display="chip" />
```

### Cascade select

```html
<tng-cascade-select
  [options]="countries"
  optionLabel="name"
  optionValue="code"
  [(ngModel)]="place" />

countries = [{ name: 'Germany', code: 'DE', children: [{ name: 'Berlin', code: 'BER' }] }];
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngListbox (`tng-listbox`)

Import: `import { TngListbox } from 'tesserang';`

An always visible list that picks one value, or several with `multiple`. Options are plain values or objects (`optionLabel`, `optionValue`). Keyboard: arrows, Home, End, Enter or Space, Ctrl+A selects all, Shift+arrows extends a selection. Use `<ng-template #item let-option>` to draw options.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `readonly unknown[]` |  | Options to list: plain values or objects, or groups when group is set. |
| `optionLabel` | `string` |  | Property name that holds the option text. |
| `optionValue` | `string` |  | Property name that holds the option value; the whole option is used when empty. |
| `optionDisabled` | `string` |  | Property name whose truthy value disables an option. |
| `optionGroupLabel` | `string` | `'label'` | Property name of a group heading. |
| `optionGroupChildren` | `string` | `'items'` | Property name of the options inside a group. |
| `group` | `boolean` | `false` | Treats the options as groups with headings. |
| `multiple` | `boolean` | `false` | The model is an array. Clicking toggles an option. |
| `checkbox` | `boolean` | `false` | With `multiple`, shows a check box before each option. |
| `filter` | `boolean` | `false` | Shows a search field above the list. |
| `filterBy` | `string` |  | Property name searched by the filter; defaults to the option label. |
| `filterPlaceholder` | `string` | `'Search'` | Placeholder text of the search field. |
| `emptyMessage` | `string` | `'No options available'` | Text shown when there are no options. |
| `emptyFilterMessage` | `string` | `'No results found'` | Text shown when the filter matches nothing. |
| `disabled` | `boolean` | `false` | Disables the control so it cannot be focused or changed. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container. |
| `dataKey` | `string` |  | Property name that identifies an option, used to compare values. |
| `inputId` | `string` |  | Id set on the inner input element, so an external label can point to it. |
| `ariaLabel` | `string` |  | Accessible name announced by screen readers. |
| `tabindex` | `number` | `0` | Tab order index of the list. |
| `scrollHeight` | `string` | `'14rem'` | Largest CSS height of the list before it scrolls. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngListboxChange` | Emits the new selection when the user changes it. |
| `(filtered)` | `string` | Emits the search text when the user types in the filter. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template for each option. Context: `$implicit` is the option, `index` its position. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` |  |

### TngTreeSelect (`tng-tree-select`)

Import: `import { TngTreeSelect } from 'tesserang';`

A dropdown that shows a tree (the model of `tng-tree`). The model is the selected node object, or an array of nodes with `selectionMode="multiple"` or `"checkbox"`. A single selection closes the panel.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `TngTreeNode[]` | `[]` | The tree nodes offered for selection. |
| `selectionMode` | `TngTreeSelectionMode` | `'single'` | Selection behaviour: single (default), multiple or checkbox. |
| `placeholder` | `string` |  | Text shown while no value is selected. |
| `display` | `'comma' \| 'chip'` | `'comma'` | How multiple selections are shown in the field: comma (default) or chip. |
| `showClear` | `boolean` | `false` | Shows a button that clears the selection. |
| `expandAll` | `boolean` | `false` | Expands every node when the panel opens (otherwise only the path to the selection and `expanded` nodes). |
| `emptyMessage` | `string` | `'No items'` | Text shown when there is nothing to display. |
| `clearLabel` | `string` | `'Clear'` | Accessible name of the clear button. |
| `disabled` | `boolean` | `false` | Disables the control and blocks user interaction. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container. |
| `inputId` | `string` |  | The id applied to the inner input so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name announced by screen readers. |
| `tabindex` | `number` | `0` | Tab order index of the control. |
| `scrollHeight` | `string` | `'18rem'` | Maximum CSS height of the dropdown before it scrolls. |
| `size` | `'small' \| 'large'` |  | Size of the control: small, medium (default) or large. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngTreeSelectChange` | Emits the new selection when the user changes it. |
| `(opened)` | `void` | Emits when the dropdown opens. |
| `(closed)` | `void` | Emits when the dropdown closes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` |  |
| `show` | `(): void` |  |
| `hide` | `(refocus = true): void` |  |

### TngCascadeSelect (`tng-cascade-select`)

Import: `import { TngCascadeSelect } from 'tesserang';`

A dropdown of nested option columns: choosing a parent opens its children in the next column, and only leaf options can be selected. `optionChildren` names the field that holds the children (default `children`). Keyboard: arrows move, Right opens a branch, Left goes back, Enter selects, Escape closes.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `readonly unknown[]` |  | The option tree to choose from. |
| `optionLabel` | `string` |  | Field to show as the option text. |
| `optionValue` | `string` |  | Field to use as the option value. |
| `optionDisabled` | `string` |  | Field that marks an option as disabled. |
| `optionChildren` | `string` | `'children'` | Field holding an option's children. |
| `placeholder` | `string` |  | Hint text shown while the field is empty. |
| `showClear` | `boolean` | `false` | Shows a button that clears the current value. |
| `clearLabel` | `string` | `'Clear'` | Accessible text of the clear button. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Makes the control fill the width of its container. |
| `dataKey` | `string` |  | Field that identifies an option, used to match the selected value. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |
| `tabindex` | `number` | `0` | Tab order of the control. |
| `size` | `'small' \| 'large'` |  | Size of the control: small, large or the default. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngCascadeSelectChange` | Emits the new selection when the user picks an option. |
| `(opened)` | `void` | Emits when the overlay opens. |
| `(closed)` | `void` | Emits when the overlay closes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` |  |
| `show` | `(): void` |  |
| `hide` | `(refocus = true): void` |  |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-listbox [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-listbox formControlName="field" />` or `<tng-listbox [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-listbox [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- TngListbox: Keyboard: arrows, Home, End, Enter or Space, Ctrl+A selects all, Shift+arrows extends a selection.
- TngCascadeSelect: Keyboard: arrows move, Right opens a branch, Left goes back, Enter selects, Escape closes.

## Related

- [Select](https://tesserang.dev/components/select.md): Single select, multi-select with chips, and autocomplete.
- [Select button](https://tesserang.dev/components/select-button.md): A segmented choice for a few options.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Color picker](https://tesserang.dev/components/color-picker.md): Inline or popup picker with hue and saturation area, hex and RGB.

---

Source of truth: https://tesserang.dev/list-pickers (this file is generated by `tools/gen-llm.mjs`).
