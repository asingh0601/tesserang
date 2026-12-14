# Input text

> Text box and text area with size and invalid states.

- Docs page: https://tesserang.dev/input-text
- Category: Form
- Selectors: `input[tngInputText]`, `textarea[tngInputText]`, `textarea[tngTextarea]`
- Classes: `TngInputText`, `TngTextarea`
- Import from: `tesserang`

## When to use

Use the `tngInputText` directive on a native `<input>` (and `tngTextarea` on a `<textarea>`) for single and multi line text with the library styling.

## When not to use

For numbers, masks, passwords, one-time codes, phone or currency use the dedicated inputs; they handle formatting and parsing.

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngInputText, TngTextarea } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<input tngInputText type="tel" autocomplete="tel" inputmode="tel" [(ngModel)]="phone" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngInputText } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngInputText],
  template: `
    <input tngInputText type="tel" autocomplete="tel" inputmode="tel" [(ngModel)]="phone" />
  `,
})
export class Example {
  protected readonly phone = signal<any>(null); // set the initial value
}
```

## More examples

### input-text.demos.basic.title

```html
<input tngInputText placeholder="Your name" [(ngModel)]="name" />
```

### input-text.demos.sizes

```html
<input tngInputText tngSize="small" />
<input tngInputText />
<input tngInputText tngSize="large" />
```

### input-text.demos.states

```html
<input tngInputText invalid />
<input tngInputText disabled />
```

### input-text.demos.types.title

```html
<input tngInputText type="email" autocomplete="email" inputmode="email"
       email required [(ngModel)]="email" #em="ngModel"
       [invalid]="em.invalid && (em.dirty || em.touched)" />
@if (em.invalid && (em.dirty || em.touched)) {
  <small role="alert">This does not look like an email address.</small>
}

<input tngInputText type="tel" autocomplete="tel" inputmode="tel" [(ngModel)]="phone" />
<input tngInputText type="url" autocomplete="url" inputmode="url" [(ngModel)]="site" />
<input tngInputText type="search" [(ngModel)]="query" />
```

### input-text.demos.textarea

```html
<textarea tngTextarea autoResize fluid></textarea>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngInputText (`input[tngInputText]`)

Import: `import { TngInputText } from 'tesserang';`

Text box styling for a native input or textarea: `<input tngInputText />`, `<textarea tngInputText></textarea>`. The height follows `--tng-input-height` (default: the control height); set it to `auto` on a wrapper for tall designs. Keeps the `tng-filled` class in step with the value so floating labels can use it.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `tngSize` | `TngControlSize` |  | Visual size of the control: small, medium or large. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `valid` | `boolean` | `false` | Shows the success look (green border) when true. Like `invalid`, it only draws: bind it yourself. `invalid` wins when both are set. |

### TngTextarea (`textarea[tngTextarea]`)

Import: `import { TngTextarea } from 'tesserang';`

`<textarea tngTextarea>`. With `autoResize` it grows with its text.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `autoResize` | `boolean` | `false` | Grows the textarea height to fit its content. |
| `tngSize` | `TngControlSize` |  | Size of the control: small, medium (default) or large. |
| `fluid` | `boolean` | `false` | Stretches the control to the full width of its container. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |

## Gotchas

- It is an attribute directive on `input[tngInputText]`, there is no `<tng-input-text>` tag.
- Use `fluid` for full width and `invalid` to show the error state.
- `TngInputText` is a directive: put `input[tngInputText], textarea[tngInputText]` on an element, it is not a tag of its own.
- `TngTextarea` is a directive: put `textarea[tngTextarea]` on an element, it is not a tag of its own.

## Related

- [Form field](https://tesserang.dev/components/form-field.md): Label, required mark, hint, errors and valid state around any control.
- [Mention](https://tesserang.dev/components/mention.md): A text area that suggests names after an @ or other trigger.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.
- [File picking and card extras](https://tesserang.dev/components/file-picking.md): Upload variants, picker and drop directives, rules, plus card input extras.

---

Source of truth: https://tesserang.dev/input-text (this file is generated by `tools/gen-llm.mjs`).
