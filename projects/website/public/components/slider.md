# Slider, rating, knob, toggle

> Range sliders, star ratings, a circular knob and pressable toggle buttons.

- Docs page: https://tesserang.dev/slider
- Category: Form
- Selectors: `tng-slider`, `tng-rating`, `tng-knob`, `tng-toggle-button`
- Classes: `TngSlider`, `TngRating`, `TngKnob`, `TngToggleButton`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

Value pickers that work with `ngModel` and reactive forms. All of them are keyboard operable and expose their value to assistive technology (`role="slider"` or `aria-pressed`).

The model is a `number` (slider, rating, knob), a `[number, number]` for a range slider and a `boolean` for the toggle button.

## When to use

Use slider, rating, knob, toggle when you need this: range sliders, star ratings, a circular knob and pressable toggle buttons.

## When not to use

If this is not quite what you need, look at: [Select button](https://tesserang.dev/components/select-button.md) (a segmented choice for a few options); [Rating summary](https://tesserang.dev/components/rating-summary.md) (average, count and a histogram of star ratings); [Button](https://tesserang.dev/components/button.md) (variants, sizes and a loading state for buttons and links); [Choice controls](https://tesserang.dev/components/choice.md) (binary and grouped choices that work with forms).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSlider, TngRating, TngKnob, TngToggleButton } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-slider [(ngModel)]="opacity" [min]="0" [max]="1" [step]="0.1" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngSlider } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngSlider],
  template: `
    <tng-slider [(ngModel)]="opacity" [min]="0" [max]="1" [step]="0.1" />
  `,
})
export class Example {
  protected readonly opacity = signal<any>(null); // set the initial value
}
```

## More examples

### Slider

```html
<tng-slider [(ngModel)]="volume" ariaLabel="Volume" [fluid]="true" />
<tng-slider [(ngModel)]="opacity" [min]="0" [max]="1" [step]="0.1" />
<tng-slider [(ngModel)]="span" [range]="true" />   <!-- span: [number, number] -->
<tng-slider [(ngModel)]="level" [vertical]="true" />
```

### Rating

```html
<tng-rating [(ngModel)]="stars" />
<tng-rating [(ngModel)]="score" [allowHalf]="true" [showClear]="true" />
<tng-rating [ngModel]="4" [readonly]="true" />
```

### Knob

```html
<tng-knob [(ngModel)]="level" />
<tng-knob [(ngModel)]="temp" [min]="-20" [max]="40" [size]="120" valueTemplate="{value}°C" />
```

### Toggle button

```html
<tng-toggle-button [(ngModel)]="on" onLabel="Subscribed" offLabel="Subscribe" onIcon="check" offIcon="bell" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSlider (`tng-slider`)

Import: `import { TngSlider } from 'tesserang';`

A slider. A number model for a single handle; with `range` the model is `[low, high]`. Keyboard: arrows step, PageUp/PageDown step by ten, Home and End jump to the ends.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `min` | `number` | `0` | Lowest selectable value. |
| `max` | `number` | `100` | Highest selectable value. |
| `step` | `number` | `1` | Increment between selectable values. |
| `range` | `boolean` | `false` | Two handles; the model is `[low, high]`. |
| `vertical` | `boolean` | `false` | Lays the slider out vertically instead of horizontally. |
| `disabled` | `boolean` | `false` | Disables the control and blocks user interaction. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container. |
| `ariaLabel` | `string` |  | Accessible name announced by screen readers. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(sliding)` | `TngSliderChange` | Fires while dragging or on key presses. |
| `(changed)` | `TngSliderChange` | Fires when a change is committed (pointer released, key pressed). |

### TngRating (`tng-rating`)

Import: `import { TngRating } from 'tesserang';`

A star rating. The model is a number from 0 to `stars` (halves with `allowHalf`). Keyboard: arrows change the value, Home and End jump, Delete or Backspace clears when `showClear` is set.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `stars` | `number` | `5` | Number of stars shown (default 5). |
| `allowHalf` | `boolean` | `false` | Lets a click on the left half of a star give a half value. |
| `readonly` | `boolean` | `false` | Shows the rating without allowing changes when true. |
| `disabled` | `boolean` | `false` | Disables the control when true. |
| `invalid` | `boolean` | `false` | Marks the control as invalid when true. |
| `showClear` | `boolean` | `false` | Shows a button that resets the value to 0. |
| `clearLabel` | `string` | `'Clear rating'` | Accessible label of the button that clears the rating. |
| `ariaLabel` | `string` |  | Accessible name of the rating. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngRatingChange` | Emits the new rating when the user changes it. |

### TngKnob (`tng-knob`)

Import: `import { TngKnob } from 'tesserang';`

A circular value dial. Drag around the ring (or use arrow keys) to change the value; the model is a number.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `min` | `number` | `0` | Smallest value of the knob. |
| `max` | `number` | `100` | Largest value of the knob. |
| `step` | `number` | `1` | Amount the value changes per keyboard step. |
| `size` | `number` | `100` | Diameter in px. |
| `strokeWidth` | `number` | `12` | Width of the arc in px. |
| `showValue` | `boolean` | `true` | Shows the value text in the centre. |
| `valueTemplate` | `string` | `'{value}'` | Text for the centre; `{value}` is replaced by the number. |
| `valueColor` | `string` |  | CSS colour for the value arc; defaults to the primary colour. |
| `readonly` | `boolean` | `false` | Makes the control read-only: the value shows but cannot be changed. |
| `disabled` | `boolean` | `false` | Disables the control so it cannot be focused or changed. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `ariaLabel` | `string` |  | Accessible name announced by screen readers. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngKnobChange` | Emits the new value when the user changes it. |

### TngToggleButton (`tng-toggle-button`)

Import: `import { TngToggleButton } from 'tesserang';`

A button that stays pressed. Labels and icons can differ between the on and off state; the model is a boolean.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `onLabel` | `string` | `''` | Text shown while the button is on. |
| `offLabel` | `string` | `''` | Text shown while the button is off. |
| `onIcon` | `string` |  | `tng-icon` names. |
| `offIcon` | `string` |  | `tng-icon` name shown while the button is off. |
| `size` | `'small' \| 'large'` |  | Size of the control: small, medium (default) or large. |
| `disabled` | `boolean` | `false` | Disables the control and blocks user interaction. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container. |
| `inputId` | `string` |  | The id applied to the inner input so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name announced by screen readers. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngToggleButtonChange` | Emits the new state when the user toggles the button. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-slider [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-slider formControlName="field" />` or `<tng-slider [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-slider [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- TngSlider: Keyboard: arrows step, PageUp/PageDown step by ten, Home and End jump to the ends.
- TngRating: Keyboard: arrows change the value, Home and End jump, Delete or Backspace clears when `showClear` is set.
- TngKnob: Drag around the ring (or use arrow keys) to change the value; the model is a number.

## Related

- [Select button](https://tesserang.dev/components/select-button.md): A segmented choice for a few options.
- [Rating summary](https://tesserang.dev/components/rating-summary.md): Average, count and a histogram of star ratings.
- [Button](https://tesserang.dev/components/button.md): Variants, sizes and a loading state for buttons and links.
- [Choice controls](https://tesserang.dev/components/choice.md): Binary and grouped choices that work with forms.

---

Source of truth: https://tesserang.dev/slider (this file is generated by `tools/gen-llm.mjs`).
