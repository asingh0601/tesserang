# Signature pad

> Draw a signature with mouse, touch or pen.

- Docs page: https://tesserang.dev/signature-pad
- Category: Form
- Selectors: `tng-signature-pad`
- Classes: `TngSignaturePad`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

A canvas to sign with a mouse, a finger or a pen. The form value is a PNG data URL (an empty string while nothing is drawn), so it works with `ngModel`, reactive forms and Signal Forms. Ink is smoothed and a pen varies the width with the pressure.

## When to use

Use signature pad when you need this: draw a signature with mouse, touch or pen.

## When not to use

Prefer a native element when the browser already gives you the control and you need no styling or behaviour beyond it.

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSignaturePad } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-signature-pad #pad [showActions]="false" [height]="150" (changed)="refresh()" />
```

```ts
import { Component } from '@angular/core';
import { TngSignaturePad } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngSignaturePad],
  template: `
    <tng-signature-pad #pad [showActions]="false" [height]="150" (changed)="refresh()" />
  `,
})
export class Example {
  protected refresh(): void {
    // your code
  }
}
```

## More examples

### With ngModel

```html
<tng-signature-pad [(ngModel)]="signature" />
@if (signature()) { <img [src]="signature()" alt="Your signature" /> }
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngSignaturePad } from 'tesserang';

@Component({
  imports: [TngSignaturePad, FormsModule],
  template: `<!-- the HTML tab -->`,
})
export class Sign {
  signature = signal(''); // '' or a PNG data URL
}
```

### Reactive form with a required signature

```html
<tng-signature-pad [formControl]="agreement" placeholder="Sign to accept the terms"
  [invalid]="agreement.invalid && agreement.touched" />
```

```ts
agreement = new FormControl('', { nonNullable: true, validators: [Validators.required] });
```

### Colours, width and background

```html
<tng-signature-pad penColor="#1d4ed8" [penWidth]="4" backgroundColor="#fffbe6" [height]="140"
  placeholder="Blue pen on paper" />
```

### Methods: undo, clear, SVG and PNG

```html
<tng-signature-pad #pad [showActions]="false" [height]="150" (changed)="refresh()" />
<button type="button" (click)="pad.undo()">Undo</button>
<button type="button" (click)="pad.clear()">Clear</button>
<button type="button" (click)="svg = pad.toSVG()">Export SVG</button>
<button type="button" (click)="png = pad.toDataURL('image/png')">Export PNG</button>
```

```ts
pad = viewChild(TngSignaturePad);

refresh() {
  this.empty = this.pad()?.isEmpty() ?? true;
}
```

### Disabled and read-only

```html
<tng-signature-pad [disabled]="true" [height]="110" placeholder="Disabled" />
<tng-signature-pad [readonly]="true" [height]="110" placeholder="Read-only" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSignaturePad (`tng-signature-pad`)

Import: `import { TngSignaturePad } from 'tesserang';`

A canvas to draw a signature with mouse, touch or pen. The form value is a PNG data URL, or an empty string while the pad is empty. The default ink follows the theme text colour (`--tng-text`), so it is light in dark mode. Drawing needs a pointer; keyboard users get the Clear and Undo buttons and can set the value programmatically.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `width` | `number \| string` | `null` | Width of the pad in pixels or any CSS length; by default it fills its container. |
| `height` | `number` | `200` | Height of the pad in pixels. |
| `penColor` | `string` | `''` | Ink colour. Empty follows the theme text colour and changes with light and dark mode. |
| `penWidth` | `number` | `2.5` | Ink width in pixels (a pen varies it with the pressure). |
| `backgroundColor` | `string` | `'transparent'` | Fill drawn behind the ink and included in the exported image; transparent by default. |
| `disabled` | `boolean` | `false` | Disables drawing and the buttons when true. |
| `readonly` | `boolean` | `false` | Shows the signature without allowing changes when true. |
| `invalid` | `boolean` | `false` | Marks the pad as invalid when true. |
| `placeholder` | `string` | `'Sign here'` | Hint drawn in the empty pad. |
| `showActions` | `boolean` | `true` | Shows the Undo and Clear buttons under the pad. |
| `clearLabel` | `string` | `'Clear'` | Text of the Clear button. |
| `undoLabel` | `string` | `'Undo'` | Text of the Undo button. |
| `ariaLabel` | `string` | `'Signature pad. Draw with a mouse, finger or pen; use the buttons to undo or clear.'` | Accessible name of the drawing area. |
| `messages` | `Partial<TngSignaturePadMessages>` | `{}` | Replaces any of the texts spoken by the live region (for translation). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `string` | Emits the PNG data URL (or an empty string) after a stroke ends, after Undo and after Clear. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `clear` | `(): void` | Removes the whole drawing and the value. |
| `undo` | `(): void` | Removes the last stroke. |
| `toDataURL` | `(type = 'image/png', quality?: number): string` | Returns the drawing as a data URL of the given image type (PNG by default). |
| `toSVG` | `(): string` | Returns the drawing as an SVG document (vector strokes; an imported image is embedded). |
| `isEmpty` | `(): boolean` | True when nothing is drawn. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-signature-pad [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-signature-pad formControlName="field" />` or `<tng-signature-pad [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-signature-pad [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- Drawing needs a pointer. The Undo and Clear buttons are real buttons in the tab order; set a stored signature back with `writeValue` (or by assigning the form value).
- A live region announces "Signature started, 1 stroke", "Last stroke removed" and "Signature cleared"; every text is an input and `messages` replaces the spoken sentences.
- The canvas fills its container (or `width`) and follows resizes and the device pixel ratio; the drawing scales with it. Pointer capture is released at the end of every stroke, when the pad is disabled and when it is destroyed. Only the first finger draws.
- Without `penColor` the ink follows `--tng-text` and redraws when light or dark mode changes. The exported PNG uses the colour at the time of export, so set `penColor` and `backgroundColor` explicitly if the image is stored.
- TngSignaturePad: Drawing needs a pointer; keyboard users get the Clear and Undo buttons and can set the value programmatically.

---

Source of truth: https://tesserang.dev/signature-pad (this file is generated by `tools/gen-llm.mjs`).
