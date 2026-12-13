# Color picker

> Inline or popup picker with hue and saturation area, hex and RGB.

- Docs page: https://tesserang.dev/color-picker
- Category: Form
- Selectors: `tng-color-picker`
- Classes: `TngColorPicker`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

Pick a colour from a saturation and brightness area, a hue slider, or by typing hex or RGB values. The model is a hex string (`#rrggbb`), so it works with `ngModel` and reactive forms.

Keyboard: arrows move the thumb in the area (Shift for bigger steps); arrows, Home and End move the hue slider; Escape closes the popup.

## When to use

Use color picker when you need this: inline or popup picker with hue and saturation area, hex and RGB.

## When not to use

If this is not quite what you need, look at: [Header tools](https://tesserang.dev/components/header-tools.md) (language switcher, colour mode, theme colour, text size and notification bell); [Date picker](https://tesserang.dev/components/datepicker.md) (single dates and ranges with limits, locales and inline mode); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Contrast checker](https://tesserang.dev/components/contrast-checker.md) (check the WCAG contrast of a text and background colour pair and suggest fixes).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngColorPicker } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-color-picker [(ngModel)]="color" [swatches]="presets" ariaLabel="Brand colour" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngColorPicker } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngColorPicker],
  template: `
    <tng-color-picker [(ngModel)]="color" [swatches]="presets" ariaLabel="Brand colour" />
  `,
})
export class Example {
  protected readonly color = signal<any>(null); // set the initial value
  protected readonly presets = []; // your data
}
```

## More examples

### Popup

```html
<tng-color-picker [(ngModel)]="color" [swatches]="presets" ariaLabel="Brand colour" />
<tng-color-picker [(ngModel)]="color" [showValue]="false" />
```

### Inline

```html
<tng-color-picker [(ngModel)]="color" [inline]="true" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngColorPicker (`tng-color-picker`)

Import: `import { TngColorPicker } from 'tesserang';`

A colour picker with a saturation and brightness area, a hue slider and hex / RGB inputs. The model is a hex string such as `#0369a1`. Use `inline` to show the picker in the page, otherwise a swatch button opens a popup.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `inline` | `boolean` | `false` | Show the picker in the page instead of a popup. |
| `showValue` | `boolean` | `true` | Show the hex text beside the swatch on the trigger. |
| `showInputs` | `boolean` | `true` | Show the hex and RGB inputs. |
| `swatches` | `readonly string[]` | `[]` | Preset colours as hex strings. |
| `disabled` | `boolean` | `false` | Disables the control so the user cannot interact with it. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `inputId` | `string` |  | The id set on the inner input, so an external label can point at it. |
| `ariaLabel` | `string` |  | Accessible name for assistive technology when there is no visible label. |
| `panelLabel` | `string` | `'Colour picker'` | Accessible name of the picker panel. |
| `areaLabel` | `string` | `'Saturation and brightness'` | Accessible name of the saturation and brightness area. |
| `hueLabel` | `string` | `'Hue'` | Accessible name of the hue slider. |
| `swatchesLabel` | `string` | `'Preset colours'` | Accessible name of the preset colour group. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngColorChange` | Emits the new colour when the user picks one. |
| `(opened)` | `void` | Emits when the overlay panel opens. |
| `(closed)` | `void` | Emits when the overlay panel closes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `show` | `(): void` |  |
| `hide` | `(refocus = true): void` |  |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-color-picker [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-color-picker formControlName="field" />` or `<tng-color-picker [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-color-picker [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Related

- [Header tools](https://tesserang.dev/components/header-tools.md): Language switcher, colour mode, theme colour, text size and notification bell.
- [Date picker](https://tesserang.dev/components/datepicker.md): Single dates and ranges with limits, locales and inline mode.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Contrast checker](https://tesserang.dev/components/contrast-checker.md): Check the WCAG contrast of a text and background colour pair and suggest fixes.

---

Source of truth: https://tesserang.dev/color-picker (this file is generated by `tools/gen-llm.mjs`).
