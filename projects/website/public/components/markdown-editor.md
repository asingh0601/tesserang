# Markdown editor

> Write markdown with a toolbar and a live safe preview.

- Docs page: https://tesserang.dev/markdown-editor
- Category: Form
- Selectors: `tng-markdown-editor`
- Classes: `TngMarkdownEditor`
- Import from: `tesserang/editors`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

A textarea with a formatting toolbar and a live preview. The preview is built from a parsed tree with `createElement` and `textContent`, never `innerHTML`, so pasted or hostile Markdown cannot run code. The value is the Markdown source and it works with `ngModel`, reactive forms and Signal Forms.

## When to use

Use markdown editor when you need this: write markdown with a toolbar and a live safe preview.

## When not to use

If this is not quite what you need, look at: [Rich text editor](https://tesserang.dev/components/rich-text-editor.md) (a WYSIWYG editor with tables, images, links and clean paste); [Terminal, editor, helpers](https://tesserang.dev/components/extras.md) (terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more); [SMS composer](https://tesserang.dev/components/sms-builder.md) (write a text message with segment counting, encoding warnings and merge fields); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngMarkdownEditor } from 'tesserang/editors';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-markdown-editor label="Read only" [ngModel]="note" [readonly]="true" view="preview" />
```

```ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngMarkdownEditor } from 'tesserang/editors';

@Component({
  selector: 'app-example',
  imports: [FormsModule, TngMarkdownEditor],
  template: `
    <tng-markdown-editor label="Read only" [ngModel]="note" [readonly]="true" view="preview" />
  `,
})
export class Example {
  protected readonly note = []; // your data
}
```

## More examples

### Split view with ngModel

```html
<tng-markdown-editor
  label="Release notes"
  [(ngModel)]="text"
  [(view)]="view"
  minHeight="22rem" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngMarkdownEditor, TngMarkdownView } from 'tesserang/editors';

@Component({
  imports: [FormsModule, TngMarkdownEditor],
  templateUrl: './notes.html',
})
export class Notes {
  protected readonly text = signal('# Release notes');
  protected readonly view = signal<TngMarkdownView>('split');
}
```

### Reactive form with a limit

```html
<tng-markdown-editor
  label="Comment"
  [formControl]="comment"
  [maxLength]="280"
  minHeight="9rem"
  [invalid]="comment.invalid && comment.touched" />
```

```ts
comment = new FormControl('', { nonNullable: true, validators: [Validators.required] });
```

### Read only and disabled

```html
<tng-markdown-editor label="Read only" [ngModel]="note" [readonly]="true" view="preview" />
<tng-markdown-editor label="Disabled" [ngModel]="note" [disabled]="true" view="write" [toolbar]="false" />
```

```ts
note = '**Locked** text with a [link](https://example.com).';
```

### The parser on its own

```html
import { tngParseMarkdown, tngRenderMarkdown } from 'tesserang/editors';

const tree = tngParseMarkdown('# Hi **there**');
// [{ type: 'heading', level: 1, children: [
//     { type: 'text', value: 'Hi ' },
//     { type: 'strong', children: [{ type: 'text', value: 'there' }] } ] }]

// Render into any element without innerHTML:
tngRenderMarkdown(document, tree, container);
```

```ts
import { tngParseMarkdown, tngRenderMarkdown } from 'tesserang/editors';

const tree = tngParseMarkdown('# Hi **there**');
// [{ type: 'heading', level: 1, children: [
//     { type: 'text', value: 'Hi ' },
//     { type: 'strong', children: [{ type: 'text', value: 'there' }] } ] }]

// Render into any element without innerHTML:
tngRenderMarkdown(document, tree, container);
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngMarkdownEditor (`tng-markdown-editor`)

Import: `import { TngMarkdownEditor } from 'tesserang/editors';`

A Markdown editor: a formatting toolbar, a textarea and a live, safe preview (built from a parsed tree, never `innerHTML`). It is a form control (`ngModel`, reactive forms, Signal Forms) whose value is the Markdown source. Ctrl/Cmd+B, I and K format; Tab indents list items and Enter continues them.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Visible label above the editor; it names the textarea. |
| `ariaLabel` | `string` | `''` | Accessible name of the textarea when there is no visible label. |
| `placeholder` | `string` | `''` | Hint shown while the editor is empty. |
| `toolbar` | `boolean` | `true` | Shows the formatting toolbar. |
| `minHeight` | `string` | `'16rem'` | Smallest height of the writing and preview panes, as a CSS length. |
| `maxLength` | `number` | `0` | Longest allowed text in characters; 0 means no limit. |
| `scrollSync` | `boolean` | `true` | Keeps the preview scrolled to the same place as the textarea in the split view. |
| `disabled` | `boolean` | `false` | Disables the editor. |
| `readonly` | `boolean` | `false` | Lets the user read and select but not change the text. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `labels` | `Partial<TngMarkdownLabels>` | `{}` | Texts of the toolbar, view switch, preview and counter; give only the ones to change. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(view)]` | `TngMarkdownView` | `'split'` | Which panes show: `split`, `write` or `preview`. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `string` | Emits the new source after the user edits the text. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` | Moves focus into the textarea. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-markdown-editor [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-markdown-editor formControlName="field" />` or `<tng-markdown-editor [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-markdown-editor [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- The toolbar has `role="toolbar"` with a roving tab stop; every button has an accessible name (all texts come from the `labels` input). The Write, Split and Preview buttons are a group of toggle buttons (`aria-pressed`).
- At 600px and below the split view stacks the textarea above the preview. The preview is a focusable region so it can be scrolled by keyboard.
- `Tab` on a list item indents it and `Shift`+`Tab` outdents it. Anywhere else `Tab` moves focus on, so the editor is never a keyboard trap.
- The toolbar is one tab stop; use the arrow keys, `Home` and `End` to move inside it.

## Related

- [Rich text editor](https://tesserang.dev/components/rich-text-editor.md): A WYSIWYG editor with tables, images, links and clean paste.
- [Terminal, editor, helpers](https://tesserang.dev/components/extras.md): Terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more.
- [SMS composer](https://tesserang.dev/components/sms-builder.md): Write a text message with segment counting, encoding warnings and merge fields.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.

---

Source of truth: https://tesserang.dev/markdown-editor (this file is generated by `tools/gen-llm.mjs`).
