# Select

> Single select, multi-select with chips, and autocomplete.

- Docs page: https://tesserang.dev/select
- Category: Form
- Selectors: `tng-select`, `tng-multi-select`, `tng-autocomplete`
- Classes: `TngSelect`, `TngMultiSelect`, `TngAutocomplete`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use `tng-select` for one choice from a list that is too long for radio buttons, `tng-multi-select` for several, `tng-autocomplete` when options come from a search.

## When not to use

For three or four options use `tng-select-button` or radio buttons; for a tree of options use tree select; for typed free text use `tngInputText`.

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSelect, TngMultiSelect, TngAutocomplete } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-select [options]="cities" optionLabel="name" optionValue="code" [filter]="true" [(ngModel)]="code" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngSelect } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngSelect],
  template: `
    <tng-select [options]="cities" optionLabel="name" optionValue="code" [filter]="true" [(ngModel)]="code" />
  `,
})
export class Example {
  protected readonly code = signal<any>(null); // set the initial value
  protected readonly cities = []; // your data
}
```

## More examples

### select.demos.select.title

```html
<tng-select
  [options]="cities"
  optionLabel="name"
  [(ngModel)]="city"
  placeholder="Pick a city"
  [showClear]="true" />

<tng-select [options]="cities" optionLabel="name" optionValue="code" [filter]="true" [(ngModel)]="code" />
```

### select.demos.grouped.title

```html
<tng-select [options]="groups" [group]="true" optionLabel="name" [(ngModel)]="grouped" />

<tng-select [options]="cities" optionLabel="name" [(ngModel)]="custom">
  <ng-template #item let-c><b>{{ c.code }}</b> {{ c.name }}</ng-template>
</tng-select>
```

### select.demos.multi.title

```html
<tng-multi-select
  [options]="cities"
  optionLabel="name"
  [(ngModel)]="many"
  [filter]="true"
  [maxChips]="3" />
```

### select.large.title

```html
<tng-select [options]="options" optionLabel="name" optionValue="id" virtualScroll [filter]="true" [(ngModel)]="id" />
<tng-multi-select [options]="options" optionLabel="name" optionValue="id" virtualScroll [filter]="true" [(ngModel)]="ids" />
```

```ts
options = Array.from({ length: 100_000 }, (_, i) => ({ id: i + 1, name: 'Item ' + String(i + 1).padStart(6, '0') }));
// itemSize (default 36) must match the real row height; use scrollHeight to change how tall the list is.
```

### select.server.title

```html
<tng-select
  [options]="options()" optionLabel="name" optionValue="id"
  [filter]="true" [filterLocal]="false"
  (filterChange)="search($event)" />
```

```ts
search(text: string) {
  this.api.customers({ q: text, take: 50 }).subscribe((rows) => this.options.set(rows));
}
```

### select.demos.autocomplete.title

```html
<tng-autocomplete
  [suggestions]="hits()"
  field="name"
  [(ngModel)]="picked"
  (search)="onSearch($event)"
  [dropdown]="true"
  [forceSelection]="true" />

onSearch(e: TngAutocompleteSearch) {
  this.hits.set(cities.filter(c => c.name.toLowerCase().includes(e.query.toLowerCase())));
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSelect (`tng-select`)

Import: `import { TngSelect } from 'tesserang';`

A dropdown that picks one value. Options are plain values or objects; `optionLabel` and `optionValue` name the fields. Use `<ng-template #item let-option>` and `<ng-template #selectedItem let-option>` to customise how options are drawn.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `readonly unknown[]` |  | List of options to choose from. |
| `optionLabel` | `string` |  | Property of an option object used as its label; plain values are shown as they are. |
| `optionLabelFn` | `TngOptionLabelFn` |  | Function that returns the label of an option (list, search and selected value), for labels that are built from several fields. Wins over `optionLabel` and `optionLabelPrefix`. |
| `optionLabelPrefix` | `string` |  | Translation prefix: the label of an option is looked up as `<prefix><label>` in `TngI18n` (the plain label when no text exists), so a list of codes shows translated names. |
| `selectedLabelFn` | `TngOptionLabelFn` |  | Function that returns the text shown in the closed field for the selected option, when it should differ from the list label (for example `+1` for `+1 (United States)`). Ignored when a `#selectedItem` template is given. |
| `optionValue` | `string` |  | Property of an option object used as its value; the whole option is used when unset. |
| `optionDisabled` | `string` |  | Property of an option object that marks it as disabled. |
| `optionGroupLabel` | `string` | `'label'` | Property of a group that holds its label (default label). |
| `optionGroupChildren` | `string` | `'items'` | Property of a group that holds its options (default items). |
| `group` | `boolean` | `false` | Options are groups: `{ label, items: [...] }`. |
| `placeholder` | `string` |  | Text shown when nothing is selected. |
| `showClear` | `boolean` | `false` | Shows a button that clears the selection when true. |
| `autocomplete` | `string` | `'off'` | The `autocomplete` attribute of the text field, for example `address-level1`. Only an `editable` select has a text field; a plain select is not an input, so the browser cannot fill it. Default `off`. |
| `emptyValue` | `unknown` | `null` | What clearing writes to the form: `null` (default) or, for forms whose "nothing chosen" is empty text, `''`. |
| `resetAfterSelect` | `boolean` | `false` | For a select used as an action ("add item"): the pick is announced and written, then the field shows nothing again. |
| `filter` | `boolean` | `false` | Shows a search box at the top of the list. |
| `filterBy` | `string` |  | Comma separated fields to match the search text against; defaults to the label. |
| `filterPlaceholder` | `string` | `'Search'` | Placeholder of the search box. |
| `emptyMessage` | `string` | `'No options available'` | Text shown when there are no options. |
| `emptyFilterMessage` | `string` | `'No results found'` | Text shown when the search matches no option. |
| `disabled` | `boolean` | `false` | Disables the control when true. |
| `invalid` | `boolean` | `false` | Marks the control as invalid when true. |
| `valid` | `boolean` | `false` | Shows the success look (green border) when true. Like `invalid`, it only draws: bind it yourself. `invalid` wins when both are set. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container when true. |
| `dataKey` | `string` |  | Property that uniquely identifies an option object, used to compare values. |
| `inputId` | `string` |  | Id for the focusable element, so an external label can point to it. |
| `ariaLabel` | `string` |  | Accessible name of the control. |
| `tabindex` | `number` | `0` | Tab order of the control (default 0). |
| `scrollHeight` | `string` | `'14rem'` | Maximum height of the option list as a CSS length (default 14rem). |
| `virtualScroll` | `boolean` | `false` | Renders only the options in view (fixed row height `itemSize`), so lists of 100,000 options stay fast. |
| `itemSize` | `number` | `36` | Height of one option row in pixels while `virtualScroll` is on. |
| `filterLocal` | `boolean` | `true` | Filters the options by the search text (default). Turn off to filter on your side from `filterChange`, for example on a server. |
| `size` | `'small' \| 'large'` |  | Visual size of the control: small, large, or medium when unset. |
| `loading` | `boolean` | `false` | Shows a spinner and marks the control busy while options load (default false). |
| `loadingMessage` | `string` | `'Loading...'` | Text shown in the empty list while `loading` is on. |
| `editable` | `boolean` | `false` | Lets the user type a custom value that is not in the list (default false). A typed value is emitted as a string, even when the options are numbers; `TngSelectChange.value` is typed `unknown`, so narrow it (`typeof v === 'string'`) before use. |
| `checkmark` | `boolean` | `true` | Shows a check mark on the selected option (default true). |
| `ariaLabelledBy` | `string` |  | Id of the element that labels the control, for `aria-labelledby`. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngSelectChange` | Emits the new value and the originating event when the user selects an option. |
| `(cleared)` | `Event` | Emits the event when the user clears the selection. |
| `(opened)` | `void` | Emits when the option list opens. |
| `(closed)` | `void` | Emits when the option list closes. |
| `(focused)` | `Event` |  |
| `(blurred)` | `Event` | Emits the event when the control loses focus. |
| `(filtered)` | `string` | Emits the search text when the user types in the search box. |
| `(filterChange)` | `string` | Emits the search text when it changes (same as `filtered`); use it to load matching options from a server. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template for each option in the list. Context: `$implicit` is the option, `index` its position. |
| `#selectedItem` | `ng-template` | Template for the selected value shown in the field. Context: `$implicit` is the option. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` |  |
| `show` | `(): void` |  |
| `hide` | `(refocus = true): void` |  |

### TngMultiSelect (`tng-multi-select`)

Import: `import { TngMultiSelect } from 'tesserang';`

A dropdown that picks several values; the model is an array. Selected values show as chips.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `options` | `readonly unknown[]` |  | List of options to choose from. |
| `optionLabel` | `string` |  | Property of an option object used as its label; plain values are shown as they are. |
| `optionLabelFn` | `TngOptionLabelFn` |  | Function that returns the label of an option (list, search and chips). Wins over `optionLabel` and `optionLabelPrefix`. |
| `optionLabelPrefix` | `string` |  | Translation prefix: the label of an option is looked up as `<prefix><label>` in `TngI18n` (the plain label when no text exists). |
| `optionValue` | `string` |  | Property of an option object used as its value; the whole option is used when unset. |
| `optionDisabled` | `string` |  | Property of an option object that marks it as disabled. |
| `placeholder` | `string` |  | Text shown when nothing is selected. |
| `display` | `'chip' \| 'comma'` | `'chip'` | How selected values are shown in the field: chip (default) or comma. |
| `maxChips` | `number` | `0` | Chips shown before collapsing the rest into "+n". 0 shows all. |
| `showClear` | `boolean` | `false` | Shows a button that clears the selection when true. |
| `filter` | `boolean` | `false` | Shows a search box at the top of the list when true. |
| `filterBy` | `string` |  | Comma separated option fields the search text is matched against; defaults to the label. |
| `filterPlaceholder` | `string` | `'Search'` | Placeholder of the search box. |
| `showToggleAll` | `boolean` | `true` | Shows the select-all checkbox in the list header when true (default). |
| `emptyMessage` | `string` | `'No options available'` | Text shown when there are no options. |
| `emptyFilterMessage` | `string` | `'No results found'` | Text shown when the search matches no option. |
| `disabled` | `boolean` | `false` | Disables the control when true. |
| `invalid` | `boolean` | `false` | Marks the control as invalid when true. |
| `valid` | `boolean` | `false` | Shows the success look (green border) when true. Like `invalid`, it only draws: bind it yourself. `invalid` wins when both are set. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container when true. |
| `dataKey` | `string` |  | Property that uniquely identifies an option object, used to compare values. |
| `inputId` | `string` |  | Id for the focusable element, so an external label can point to it. |
| `ariaLabel` | `string` |  | Accessible name of the control. |
| `tabindex` | `number` | `0` | Tab order of the control (default 0). |
| `scrollHeight` | `string` | `'14rem'` | Maximum height of the option list as a CSS length (default 14rem). |
| `virtualScroll` | `boolean` | `false` | Renders only the options in view (fixed row height `itemSize`), so lists of 100,000 options stay fast. |
| `itemSize` | `number` | `36` | Height of one option row in pixels while `virtualScroll` is on. |
| `filterLocal` | `boolean` | `true` | Filters the options by the search text (default). Turn off to filter on your side from `filterChange`, for example on a server. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngMultiSelectChange` | Emits the new selection and the originating event when the user changes the selection. |
| `(filterChange)` | `string` | Emits the search text when it changes; use it to load matching options from a server (with `filterLocal` off). |
| `(opened)` | `void` | Emits when the option list opens. |
| `(closed)` | `void` | Emits when the option list closes. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template for each option. Context: `$implicit` is the option, `index` its position. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` |  |
| `show` | `(): void` |  |
| `hide` | `(refocus = true): void` |  |

### TngAutocomplete (`tng-autocomplete`)

Import: `import { TngAutocomplete } from 'tesserang';`

A text box that suggests values as you type. The component does not filter: on each pause in typing it emits `search` with the query, and you set `suggestions` (from a list or a server). The model is the picked suggestion, or the typed text when `forceSelection` is off.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `suggestions` | `readonly T[]` |  | The suggestions to list, set in response to the search output. |
| `field` | `string` |  | Field to show for object suggestions (dotted path allowed). |
| `placeholder` | `string` |  | Hint text shown while the field is empty. |
| `minLength` | `number` | `1` | Minimum number of typed characters before a search is emitted. |
| `delay` | `number` | `250` | Wait this many ms after the last keystroke before searching. |
| `dropdown` | `boolean` | `false` | Show a button that lists every suggestion. |
| `forceSelection` | `boolean` | `false` | Clears the text on blur unless a suggestion was picked. |
| `loading` | `boolean` | `false` | Shows a spinner while suggestions are being fetched. |
| `group` | `boolean` | `false` | Suggestions are groups: `{ label, items: [...] }` (default false). |
| `optionGroupLabel` | `string` | `'label'` | Property of a group that holds its label (default label). |
| `optionGroupChildren` | `string` | `'items'` | Property of a group that holds its suggestions (default items). |
| `optionDisabled` | `string` |  | Property of a suggestion object that marks it as disabled (cannot be picked). |
| `emptyMessage` | `string` | `'No results found'` | Text shown when there is nothing to list. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Makes the control fill the width of its container. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |
| `scrollHeight` | `string` | `'14rem'` | Maximum height of the suggestion list as a CSS length. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(search)` | `TngAutocompleteSearch` | Asks for suggestions for a query. An empty query comes from the dropdown button. |
| `(selected)` | `T` | Emits the suggestion when the user picks one. |
| `(cleared)` | `void` | Emits when the user clears the text. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#item` | `ng-template` | Template for each suggestion. Context: `$implicit` is the option, `index` its position. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` |  |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-select [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-select formControlName="field" />` or `<tng-select [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-select [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Gotchas

- `options` is an array. With objects set `optionLabel` (and `optionValue` to store only that field; otherwise the whole object is the model).
- Turn on `[filter]="true"` for a search box in the panel and `virtualScroll` for very long lists.
- The panel is attached to the page body so scrolling cards do not clip it.

## Related

- [Listbox and tree select](https://tesserang.dev/components/list-pickers.md): Always-visible lists, a dropdown showing a tree, and nested cascading options.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Date picker](https://tesserang.dev/components/datepicker.md): Single dates and ranges with limits, locales and inline mode.
- [File picking and card extras](https://tesserang.dev/components/file-picking.md): Upload variants, picker and drop directives, rules, plus card input extras.

---

Source of truth: https://tesserang.dev/select (this file is generated by `tools/gen-llm.mjs`).
