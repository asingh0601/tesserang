# Contrast checker

> Check the WCAG contrast of a text and background colour pair and suggest fixes.

- Docs page: https://tesserang.dev/contrast-checker
- Category: Form
- Selectors: `tng-contrast-checker`
- Classes: `TngContrastChecker`
- Import from: `tesserang`

## When to use

Use contrast checker when you need this: check the WCAG contrast of a text and background colour pair and suggest fixes.

## When not to use

If this is not quite what you need, look at: [Address autocomplete](https://tesserang.dev/components/address-autocomplete.md) (suggest addresses from any provider you plug in); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews); [Color picker](https://tesserang.dev/components/color-picker.md) (inline or popup picker with hue and saturation area, hex and RGB); [Terminal, editor, helpers](https://tesserang.dev/components/extras.md) (terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngContrastChecker } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-contrast-checker [(foreground)]="text" [(background)]="page" suggestLevel="aa" (changed)="log($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngContrastChecker } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngContrastChecker],
  template: `
    <tng-contrast-checker [(foreground)]="text" [(background)]="page" suggestLevel="aa" (changed)="log($event)" />
  `,
})
export class Example {
  protected readonly text = signal<any>(null); // set the initial value
  protected readonly page = signal<any>(null); // set the initial value
  protected log(): void {
    // your code
  }
}
```

## More examples

### contrast-checker.demos.basic.title

```html
<tng-contrast-checker [(foreground)]="fg" [(background)]="bg" (changed)="seen.set($event)" />
```

```ts
import { TngContrastChecker, TngContrastResult } from 'tesserang';

fg = signal('#8a94a6');
bg = signal('#ffffff');
seen = signal<TngContrastResult | null>(null);
// TngContrastResult: { foreground, background, ratio, levels: { aaNormal, aaaNormal, aaLarge, aaaLarge, ui } }
```

### contrast-checker.demos.alpha.title

```html
<!-- the text is 55% transparent, the background 20% transparent, both are laid on #0f172a -->
<tng-contrast-checker foreground="rgba(15, 23, 42, 0.55)" background="rgb(14 165 233 / 20%)" backdrop="#0f172a" />
```

### contrast-checker.demos.labels.title

```html
<tng-contrast-checker foreground="#6b7a90" background="#eef2f7" suggestLevel="aaa" [labels]="es" />
<!-- suggestLevel: 'aa' (4.5), 'aaa' (7), 'aa-large' (3) or 'ui' (3); labels takes any of the texts -->
```

```ts
es = {
  foreground: 'Color del texto',
  background: 'Color de fondo',
  pass: 'Cumple',
  fail: 'No cumple',
  suggestions: 'Colores mas cercanos que alcanzan {target}:1',
  // ... every key of TngContrastLabels is optional
};
```

### contrast-checker.demos.functions.title

```html
<!-- no component needed: the maths is exported as plain functions -->
```

```ts
import { tngContrastLevels, tngContrastRatio, tngParseColor, tngSuggestPassing } from 'tesserang';

tngContrastRatio('#000', '#fff');           // 21
tngContrastRatio('#767676', '#ffffff');     // 4.54
tngContrastRatio('rgba(0,0,0,.5)', '#fff'); // the text is laid on the background first
tngParseColor('hsl(210 40% 17%)');          // { r: 26, g: 43, b: 60, a: 1 }, or null when it is not a colour
tngContrastLevels(4.54);                    // { aaNormal: true, aaaNormal: false, aaLarge: true, aaaLarge: true, ui: true }
tngSuggestPassing('#999', '#fff');          // closest passing colours: [{ color, ratio, changed: 'foreground', lightnessDelta }, ...]
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngContrastChecker (`tng-contrast-checker`)

Import: `import { TngContrastChecker } from 'tesserang';`

Checks the WCAG 2.x contrast of a text and background colour: ratio, AA and AAA results for normal text, large text and user interface components, a live preview, and the closest colours that would pass. Colours are read as hex, rgb(), hsl() or CSS names; a transparent colour is laid on a backdrop first.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `showBackdrop` | `boolean` | `false` | Shows the backdrop field even when no colour is transparent. |
| `suggestLevel` | `TngContrastTarget` | `'aa'` | Which level the suggestions aim for: `aa` (4.5), `aaa` (7), `aa-large` (3) or `ui` (3). |
| `maxSuggestions` | `number` | `4` | Most suggestions listed. |
| `labels` | `Partial<TngContrastLabels>` | `{}` | Texts of the checker (for translation); give only the ones you change. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(foreground)]` | `string` | `'#1f2937'` | The text colour (any CSS colour text). Two-way bindable. |
| `[(background)]` | `string` | `'#ffffff'` | The background colour. Two-way bindable. |
| `[(backdrop)]` | `string` | `'#ffffff'` | The colour that transparent colours are laid on. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `TngContrastResult` | Emits whenever the pair changes, with the ratio and the levels it reaches. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `swap` | `(): void` | Swaps the text and background colours. |

## Related

- [Address autocomplete](https://tesserang.dev/components/address-autocomplete.md): Suggest addresses from any provider you plug in.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [Color picker](https://tesserang.dev/components/color-picker.md): Inline or popup picker with hue and saturation area, hex and RGB.
- [Terminal, editor, helpers](https://tesserang.dev/components/extras.md): Terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more.

---

Source of truth: https://tesserang.dev/contrast-checker (this file is generated by `tools/gen-llm.mjs`).
