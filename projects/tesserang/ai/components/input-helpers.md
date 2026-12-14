# Input helpers

> Key filter, text case, secret mask, number range, time, select labels and strict phone.

- Docs page: https://tesserang.dev/input-helpers
- Category: Form
- Selectors: `input[tngKeyFilter]`, `textarea[tngKeyFilter]`, `input[tngTextCase]`, `textarea[tngTextCase]`, `tng-input-mask`, `tng-input-number`, `tng-time-picker`, `tng-select`, `tng-phone-input`
- Classes: `TngKeyFilter`, `TngTextCase`, `TngInputMask`, `TngInputNumber`, `TngTimePicker`, `TngSelect`, `TngPhoneInput`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use input helpers when you need this: key filter, text case, secret mask, number range, time, select labels and strict phone.

## When not to use

If this is not quite what you need, look at: [Terminal, editor, helpers](https://tesserang.dev/components/extras.md) (terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more); [Advanced inputs](https://tesserang.dev/components/input-number.md) (formatted number entry, input masks, one time codes and a strength meter); [Phone input](https://tesserang.dev/components/phone-input.md) (a phone number with a country picker, formatting and validation); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngKeyFilter, TngTextCase, TngInputMask, TngInputNumber, TngTimePicker, TngSelect, TngPhoneInput } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<input tngInputText tngKeyFilter="int" />
```

```ts
import { Component } from '@angular/core';
import { TngInputText, TngKeyFilter } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngInputText, TngKeyFilter],
  template: `
    <input tngInputText tngKeyFilter="int" />
  `,
})
export class Example {}
```

## More examples

### input-helpers.keyFilter.demo

```html
<input tngInputText inputmode="numeric" tngKeyFilter="digits" [(ngModel)]="digits" />

<!-- capped at 5, also for paste and drop; sanitised on every input event -->
<input tngInputText inputmode="numeric" tngKeyFilter="digits"
       [tngKeyFilterMax]="5" tngKeyFilterSanitize autocomplete="postal-code" [(ngModel)]="zip" />

<!-- your own pattern, tested per character -->
<input tngInputText [tngKeyFilter]="/[a-fA-F]/" [(ngModel)]="letters" />
```

### input-helpers.textCase.demo

```html
<input tngInputText tngTextCase="title" [(ngModel)]="name" />
<input tngInputText tngTextCase="upper" tngTextCaseOn="input" autocapitalize="characters" [(ngModel)]="code" />
<input tngInputText tngTextCase="sentence" [(ngModel)]="note" />
```

### input-helpers.mask.demo

```html
<tng-input-mask mask="999-99-9999" [secret]="true" [unmask]="true"
                [(ngModel)]="ssn" [(revealed)]="revealed"
                showLabel="Show value" hideLabel="Hide value" />
```

### input-helpers.number.range

```html
<!-- clamp (default): 15 becomes 10 -->
<tng-input-number [min]="1" [max]="10" [(ngModel)]="clamped" />

<!-- invalid: 15 stays, the control gets a max error and aria-invalid -->
<tng-form-field label="Invalid, 1 to 10" [control]="ctl" showErrorOn="always">
  <tng-input-number [min]="1" [max]="10" outOfRange="invalid" [formControl]="ctl" />
</tng-form-field>
```

### input-helpers.number.decimals

```html
<tng-input-number [(ngModel)]="rounded" />                      <!-- 1.23456 shows 1.235 -->
<tng-input-number [keepDecimals]="true" [(ngModel)]="kept" />   <!-- 1.23456 stays -->
```

### input-helpers.time.demo

```html
<tng-time-picker valueType="string" emptyValue="" [(ngModel)]="a" />  <!-- cleared: '' -->
<tng-time-picker valueType="string" [(ngModel)]="b" />                <!-- cleared: null -->
```

### input-helpers.select.demo

```html
<tng-select [options]="dials" [optionLabelFn]="dialLabel" [selectedLabelFn]="dialShort" [(ngModel)]="dial" />

// dialLabel = (o: unknown) => o.dial + ' (' + o.name + ')';   // list and search
// dialShort = (o: unknown) => o.dial;                         // the closed field

<!-- codes translated through TngI18n: looks up 'countries.US' for the option 'US' -->
<tng-select [options]="['US', 'GB']" optionLabelPrefix="countries." [(ngModel)]="country" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngKeyFilter (`input[tngKeyFilter]`)

Import: `import { TngKeyFilter } from 'tesserang';`

Blocks characters that do not match a pattern, both when typing and when pasting or dropping text (pasted text keeps only its allowed characters). The pattern is tested per character. This is a typing aid, not validation: keep a validator on the form control. <input tngInputText tngKeyFilter="int" /> <input tngInputText [tngKeyFilter]="/[a-z]/" /> <input tngInputText tngKeyFilter="digits" [tngKeyFilterMax]="9" tngKeyFilterSanitize /> `digits` allows 0-9 only (`int` also allows a minus sign). `tngKeyFilterMax` caps the length, also for paste and drop. `tngKeyFilterSanitize` cleans the value on every `input` event too, so autofill, voice input and scripts that write dashes or spaces into the field are reduced to the allowed characters.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `tngKeyFilter` (required) | `TngKeyFilterPreset \| RegExp \| ''` |  | Preset name or regular expression of the characters allowed in the field. |
| `tngKeyFilterMax` | `number, unknown` | `null` | Longest value the field may hold, counted in characters. Applies to typing, paste, drop and sanitising. Empty or 0 means no cap. |
| `tngKeyFilterSanitize` | `boolean` | `false` | Also cleans the value on every `input` event (autofill, IME, programmatic writes that fire `input`), not only on typing, paste and drop. |

### TngTextCase (`input[tngTextCase]`)

Import: `import { TngTextCase } from 'tesserang';`

Rewrites the text of an input or textarea to a letter case: names in title case, codes in upper case. Use `tngTextCaseOn="input"` to rewrite while typing (the caret stays where it was) or the default `blur` to rewrite when the user leaves the field. The new value reaches `ngModel`, reactive forms and Signal Forms through an `input` event.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `tngTextCase` (required) | `TngTextCaseMode \| ''` |  | Rule to apply: `title`, `upper`, `lower` or `sentence`. |
| `tngTextCaseOn` | `TngTextCaseTrigger` | `'blur'` | When to rewrite the text: `blur` (default, when the field loses focus) or `input` (on every keystroke). |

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

### TngTimePicker (`tng-time-picker`)

Import: `import { TngTimePicker } from 'tesserang';`

A time of day: a typed field plus spinner columns for hours, minutes, optional seconds and AM/PM, in a popup or inline. Value: with `valueType="date"` (default) a `Date` whose date part is ignored (on write the picker keeps the date part of the last `Date` it was given, otherwise today's); with `valueType="string"` a 24 hour string `'HH:mm'` (`'HH:mm:ss'` when `showSeconds`). Works with `ngModel`, reactive forms and Signal Forms. Typing parses leniently (`14:05`, `9:30 pm`, `930pm`, `9`). In the spinner: ArrowUp and ArrowDown step, PageUp and PageDown take a bigger step, Home and End jump to the limits, digits type a value, A and P set AM and PM.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `valueType` | `TngTimeValueType` | `'date'` | What the model holds: a `Date` (only the time is used) or a 24 hour string `'HH:mm'` / `'HH:mm:ss'`. |
| `emptyValue` | `''` | `null` | With `valueType="string"`, what clearing the picker emits: `''` (like a native time input) or `null` (default). Dates always use `null`. |
| `hourFormat` | `12 \| 24 \| 'auto', unknown` | `24` | 12 or 24 hour clock, or `auto` to follow the locale (`locale`, else the app's locale). |
| `locale` | `string` | `undefined` | Locale used by `hourFormat="auto"`. |
| `showSeconds` | `boolean` | `false` | Includes seconds. |
| `stepHour` | `number` | `1` | Hour step of the spinner buttons and arrow keys. |
| `stepMinute` | `number` | `1` | Minute step of the spinner buttons and arrow keys. |
| `stepSecond` | `number` | `1` | Second step of the spinner buttons and arrow keys. |
| `min` | `Date \| string` | `null` | Earliest time: a `Date` (its time is used) or an `'HH:mm'` string. |
| `max` | `Date \| string` | `null` | Latest time: a `Date` (its time is used) or an `'HH:mm'` string. |
| `placeholder` | `string` | `''` | Hint text shown while no time is chosen. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Makes the control fill the width of its container. |
| `inline` | `boolean` | `false` | Shows the spinner in the page, always open, instead of a popup from an input. |
| `size` | `'small' \| 'large'` |  | Size of the control: small, medium (default) or large. |
| `showNow` | `boolean` | `true` | Shows a button that sets the current time. |
| `showClear` | `boolean` | `true` | Shows a button that clears the value. |
| `nowLabel` | `string` | `'Now'` | Text of the now button. |
| `clearLabel` | `string` | `'Clear'` | Text of the clear button. |
| `toggleLabel` | `string` | `'Choose time'` | Accessible text of the button that opens the spinner. |
| `hourLabel` | `string` | `'Hours'` | Accessible name of the hours column. |
| `minuteLabel` | `string` | `'Minutes'` | Accessible name of the minutes column. |
| `secondLabel` | `string` | `'Seconds'` | Accessible name of the seconds column. |
| `meridiemLabel` | `string` | `'AM or PM'` | Accessible name of the AM/PM column. |
| `amLabel` | `string` | `'AM'` | Text for AM. |
| `pmLabel` | `string` | `'PM'` | Text for PM. |
| `incrementLabel` | `string` | `'Increase'` | Accessible prefix of the spinner's up buttons. |
| `decrementLabel` | `string` | `'Decrease'` | Accessible prefix of the spinner's down buttons. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngTimeValue` | Emits the new value (in the `valueType`) when the user picks, types or clears a time. |
| `(opened)` | `void` | Emits when the popup opens. |
| `(closed)` | `void` | Emits when the popup closes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `open` | `(): void` | Opens the popup (not in inline mode). |
| `toggleOpen` | `(): void` | Opens the popup when closed and closes it when open. |
| `close` | `(focusInput: boolean): void` | Closes the popup; with `focusInput` the typed field gets focus back. |
| `clear` | `(): void` | Clears the value. |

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

- **Template-driven:** import `FormsModule`, then `<tng-input-mask [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-input-mask formControlName="field" />` or `<tng-input-mask [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-input-mask [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Gotchas

- `TngKeyFilter` has required inputs: `tngKeyFilter`.
- `TngKeyFilter` is a directive: put `input[tngKeyFilter], textarea[tngKeyFilter]` on an element, it is not a tag of its own.
- `TngTextCase` has required inputs: `tngTextCase`.
- `TngTextCase` is a directive: put `input[tngTextCase], textarea[tngTextCase]` on an element, it is not a tag of its own.

## Related

- [Terminal, editor, helpers](https://tesserang.dev/components/extras.md): Terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more.
- [Advanced inputs](https://tesserang.dev/components/input-number.md): Formatted number entry, input masks, one time codes and a strength meter.
- [Phone input](https://tesserang.dev/components/phone-input.md): A phone number with a country picker, formatting and validation.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.

---

Source of truth: https://tesserang.dev/input-helpers (this file is generated by `tools/gen-llm.mjs`).
