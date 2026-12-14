# Choice controls

> Binary and grouped choices that work with forms.

- Docs page: https://tesserang.dev/choice
- Category: Form
- Selectors: `tng-checkbox`, `tng-radio-button`, `tng-toggle-switch`
- Classes: `TngCheckbox`, `TngRadioButton`, `TngToggleSwitch`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use the checkbox for a yes/no or a multi pick, the radio button for exactly one of a few, the toggle switch for an immediately applied on/off setting.

## When not to use

If this is not quite what you need, look at: [Select button](https://tesserang.dev/components/select-button.md) (a segmented choice for a few options); [Slider, rating, knob, toggle](https://tesserang.dev/components/slider.md) (range sliders, star ratings, a circular knob and pressable toggle buttons); [Button](https://tesserang.dev/components/button.md) (variants, sizes and a loading state for buttons and links); [File picking and card extras](https://tesserang.dev/components/file-picking.md) (upload variants, picker and drop directives, rules, plus card input extras).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCheckbox, TngRadioButton, TngToggleSwitch } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-checkbox [binary]="true" [formField]="f.agree" />
```

```ts
import { Component } from '@angular/core';
import { TngCheckbox } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngCheckbox],
  template: `
    <tng-checkbox [binary]="true" [formField]="f.agree" />
  `,
})
export class Example {}
```

## More examples

### choice.bool.title

```html
<tng-checkbox [binary]="true" [(ngModel)]="agree" />
```

### choice.group.title

```html
<tng-checkbox [value]="city" [(ngModel)]="picked" />
```

### choice.radio.title

```html
<tng-radio-button name="size" value="Small" [(ngModel)]="size" />
```

### choice.switch.title

```html
<tng-toggle-switch [(ngModel)]="on" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCheckbox (`tng-checkbox`)

Import: `import { TngCheckbox } from 'tesserang';`

`<tng-checkbox [binary]="true">` binds a boolean (or trueValue / falseValue). `<tng-checkbox [value]="x">` adds or removes x in an array model.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `binary` | `boolean` | `false` | Toggles a single true/false value instead of adding to a group array. |
| `value` | `unknown` |  | Value added to the group array when checked in group mode. |
| `name` | `string` |  | The name attribute of the native checkbox. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |
| `tabindex` | `number` |  | Tab order of the control. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Size of the box: sm (1rem), md (1.25rem, default) or lg (1.6rem). |
| `tone` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'info'` |  | Colour of the checked box: primary (default), success, warning, danger or info. |
| `trueValue` | `unknown` | `true` | Model value when checked in binary mode. |
| `falseValue` | `unknown` | `false` | Model value when unchecked in binary mode. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngCheckboxChange` | Emits when the user toggles the checkbox. |
| `(focused)` | `FocusEvent` | Emits when the checkbox receives focus. |
| `(blurred)` | `FocusEvent` | Emits when the checkbox loses focus. |

### TngRadioButton (`tng-radio-button`)

Import: `import { TngRadioButton } from 'tesserang';`

`<tng-radio-button name="g" [value]="x" [(ngModel)]="picked">`; radios in a group share the model.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `unknown` |  | Value this radio button stands for within its group. |
| `name` | `string` |  | Name attribute of the inner input, shared by the radios of a group. |
| `inputId` | `string` |  | Id for the inner input, so an external label can point to it. |
| `ariaLabel` | `string` |  | Accessible name of the radio button. |
| `disabled` | `boolean` | `false` | Disables the radio button when true. |
| `invalid` | `boolean` | `false` | Marks the radio button as invalid when true. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngRadioButtonChange` | Emits the event and this radio button's value when the user picks it. |
| `(focused)` | `FocusEvent` | Emits the focus event when the radio button gains focus. |
| `(blurred)` | `FocusEvent` | Emits the blur event when the radio button loses focus. |

### TngToggleSwitch (`tng-toggle-switch`)

Import: `import { TngToggleSwitch } from 'tesserang';`

`<tng-toggle-switch [(ngModel)]="on" />` binds a boolean.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `inputId` | `string` |  | The id applied to the inner input so an external label can point at it. |
| `label` | `string` | `''` | Title text drawn beside the switch; clicking it flips the switch, and it names the switch for screen readers. |
| `hint` | `string` | `''` | A smaller helper line under the label (what turning it on does). |
| `ariaLabel` | `string` |  | Accessible name announced by screen readers. |
| `disabled` | `boolean` | `false` | Disables the control and blocks user interaction. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngSwitchChange` | Emits the new state when the user flips the switch. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-checkbox [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-checkbox formControlName="field" />` or `<tng-checkbox [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-checkbox [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).
- **Checkbox:** with `binary` the model is a boolean (or `trueValue`/`falseValue`); without it the model must be an array and the checkbox adds or removes its `value`.

## Gotchas

- `tng-checkbox` has two modes. With `[binary]="true"` the model is a boolean (or `trueValue`/`falseValue`). Without `binary` it is a group checkbox: the model must be an array and the box adds or removes its `[value]`. A non-binary checkbox bound to a boolean never shows as checked.
- The inner element is a native `<input>`; give each control an `ariaLabel` or an external `<label>` through `inputId`.

## Related

- [Select button](https://tesserang.dev/components/select-button.md): A segmented choice for a few options.
- [Slider, rating, knob, toggle](https://tesserang.dev/components/slider.md): Range sliders, star ratings, a circular knob and pressable toggle buttons.
- [Button](https://tesserang.dev/components/button.md): Variants, sizes and a loading state for buttons and links.
- [File picking and card extras](https://tesserang.dev/components/file-picking.md): Upload variants, picker and drop directives, rules, plus card input extras.

---

Source of truth: https://tesserang.dev/choice (this file is generated by `tools/gen-llm.mjs`).
