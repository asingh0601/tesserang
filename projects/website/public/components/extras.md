# Terminal, editor, helpers

> Terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more.

- Docs page: https://tesserang.dev/extras
- Category: Form
- Selectors: `tng-terminal`, `tng-virtual-scroller`, `tng-editor`, `[tngRipple]`, `input[tngKeyFilter]`, `textarea[tngKeyFilter]`
- Classes: `TngTerminal`, `TngVirtualScroller`, `TngEditor`, `TngRipple`, `TngKeyFilter`
- Import from: `tesserang`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## When to use

Use terminal, editor, helpers when you need this: terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more.

## When not to use

If this is not quite what you need, look at: [Input helpers](https://tesserang.dev/components/input-helpers.md) (key filter, text case, secret mask, number range, time, select labels and strict phone); [Markdown editor](https://tesserang.dev/components/markdown-editor.md) (write markdown with a toolbar and a live safe preview); [Rich text editor](https://tesserang.dev/components/rich-text-editor.md) (a WYSIWYG editor with tables, images, links and clean paste); [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTerminal, TngVirtualScroller, TngEditor, TngRipple, TngKeyFilter } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-terminal #term welcomeMessage="Type help" (command)="run($event)" />
```

```ts
import { Component } from '@angular/core';
import { TngTerminal } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngTerminal],
  template: `
    <tng-terminal #term welcomeMessage="Type help" (command)="run($event)" />
  `,
})
export class Example {
  protected run(): void {
    // your code
  }
}
```

## More examples

### extras.terminal.title

```html
<tng-terminal #term welcomeMessage="Type help" (command)="run($event)" />

run(cmd: string) {
  this.term().respond(cmd === 'help' ? 'Commands: help, date' : 'Unknown command');
}
```

### extras.virtual.title

```html
<tng-virtual-scroller #vs [items]="items" [itemSize]="36" height="16rem">
  <ng-template let-row let-i="index">#{{ i + 1 }} {{ row }}</ng-template>
</tng-virtual-scroller>

this.vs().scrollToIndex(49_999);
```

### extras.editor.title

```html
<tng-editor [(ngModel)]="html" placeholder="Write something" />
```

### extras.aos.title

```html
<div tngAnimateOnScroll>Fades in once</div>
<div tngAnimateOnScroll="my-class" [threshold]="0.4" [once]="false">Repeats</div>
```

### extras.ripple.title

```html
<button tng-button tngRipple>Press me</button>
```

### extras.focus.title

```html
@if (open()) {
  <div tngFocusTrap role="dialog">
    <input tngInputText tngAutoFocus />
    <button tng-button>Done</button>
  </div>
}
```

### extras.keyFilter.title

```html
<input tngInputText tngKeyFilter="int" />
<input tngInputText tngKeyFilter="hex" />
<input tngInputText [tngKeyFilter]="/[a-z]/i" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngTerminal (`tng-terminal`)

Import: `import { TngTerminal } from 'tesserang';`

A command console. The user types a command and presses Enter; the `command` output fires with the text and the host answers with `respond(text)`. ArrowUp and ArrowDown walk the command history, Ctrl+L clears the screen.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `prompt` | `string` | `'$'` | Text shown before the input line. |
| `welcomeMessage` | `string` | `''` | Message printed when the terminal first renders. |
| `ariaLabel` | `string` | `'Terminal'` | Accessible name of the terminal region. |
| `historyLimit` | `number` | `100` | Most recent commands kept for the arrow-key history. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(command)` | `string` | Fires with the trimmed command text when the user presses Enter on a non-empty line. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `respond` | `(text: string): void` | Writes a response line (or several, split on newlines) under the last command. |
| `info` | `(text: string): void` | Writes a dim informational line. |
| `clear` | `(): void` |  |
| `focus` | `(): void` |  |

### TngVirtualScroller (`tng-virtual-scroller`)

Import: `import { TngVirtualScroller } from 'tesserang';`

A windowed list for very long arrays. Every row has the same height (`itemSize`), so only the rows in view (plus a small buffer) exist in the DOM. <tng-virtual-scroller [items]="rows" [itemSize]="36" height="20rem"> <ng-template let-row let-i="index">{{ i }}: {{ row }}</ng-template> </tng-virtual-scroller>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `items` | `readonly T[]` | `[]` | The full list of items; only the visible rows are rendered. |
| `itemSize` | `number` | `36` | Height of every row in pixels. |
| `height` | `string` | `'20rem'` | CSS height of the scrolling area. |
| `buffer` | `number` | `4` | Extra rows rendered above and below the visible ones. |
| `ariaLabel` | `string` |  | Accessible name of the scrolling list. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `scrollToIndex` | `(index: number, align: 'start' \| 'nearest' = 'start'): void` | Scrolls so the row at `index` is at the top (or the nearest edge when `align` is 'nearest'). |

### TngEditor (`tng-editor`)

Import: `import { TngEditor } from 'tesserang';`

A small rich-text editor on `contenteditable`. The model is an HTML string restricted to a safe tag allow-list; pasted and written content is sanitised with a small built-in allow-list (the richer `tngSanitizeHtml` belongs to `tng-rich-text-editor`). Standard shortcuts (Ctrl+B, Ctrl+I, Ctrl+U) work.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `placeholder` | `string` | `''` | Placeholder text shown while the editor is empty. |
| `ariaLabel` | `string` | `'Rich text editor'` | Accessible name of the editing area. |
| `minHeight` | `string` | `'10rem'` | Minimum CSS height of the editing area. |
| `readonly` | `boolean` | `false` | Makes the control read-only: the value shows but cannot be changed. |
| `disabled` | `boolean` | `false` | Disables the control so it cannot be focused or changed. |
| `invalid` | `boolean` | `false` | Marks the control as invalid and shows the error styling. |
| `fluid` | `boolean` | `true` | Stretches the control to the full width of its container. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `string` | Fires with the sanitised HTML after every edit. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `getHtml` | `(): string` | Returns the current sanitised HTML. |
| `focus` | `(): void` |  |

### TngRipple (`[tngRipple]`)

Import: `import { TngRipple } from 'tesserang';`

Material-style click ripple. Add it to a button or any block element; the colour follows `currentColor` (override with `--tng-ripple-color`). Nothing is drawn under `prefers-reduced-motion`. <button tngRipple class="tng-button">Press</button>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `tngRippleDisabled` | `boolean` | `false` | Turn the effect off without removing the directive. |

### TngKeyFilter (`input[tngKeyFilter]`)

Import: `import { TngKeyFilter } from 'tesserang';`

Blocks characters that do not match a pattern, both when typing and when pasting or dropping text (pasted text keeps only its allowed characters). The pattern is tested per character. This is a typing aid, not validation: keep a validator on the form control. <input tngInputText tngKeyFilter="int" /> <input tngInputText [tngKeyFilter]="/[a-z]/" /> <input tngInputText tngKeyFilter="digits" [tngKeyFilterMax]="9" tngKeyFilterSanitize /> `digits` allows 0-9 only (`int` also allows a minus sign). `tngKeyFilterMax` caps the length, also for paste and drop. `tngKeyFilterSanitize` cleans the value on every `input` event too, so autofill, voice input and scripts that write dashes or spaces into the field are reduced to the allowed characters.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `tngKeyFilter` (required) | `TngKeyFilterPreset \| RegExp \| ''` |  | Preset name or regular expression of the characters allowed in the field. |
| `tngKeyFilterMax` | `number, unknown` | `null` | Longest value the field may hold, counted in characters. Applies to typing, paste, drop and sanitising. Empty or 0 means no cap. |
| `tngKeyFilterSanitize` | `boolean` | `false` | Also cleans the value on every `input` event (autofill, IME, programmatic writes that fire `input`), not only on typing, paste and drop. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-editor [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-editor formControlName="field" />` or `<tng-editor [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-editor [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Gotchas

- `TngRipple` is a directive: put `[tngRipple]` on an element, it is not a tag of its own.
- `TngKeyFilter` has required inputs: `tngKeyFilter`.
- `TngKeyFilter` is a directive: put `input[tngKeyFilter], textarea[tngKeyFilter]` on an element, it is not a tag of its own.

## Related

- [Input helpers](https://tesserang.dev/components/input-helpers.md): Key filter, text case, secret mask, number range, time, select labels and strict phone.
- [Markdown editor](https://tesserang.dev/components/markdown-editor.md): Write markdown with a toolbar and a live safe preview.
- [Rich text editor](https://tesserang.dev/components/rich-text-editor.md): A WYSIWYG editor with tables, images, links and clean paste.
- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.

---

Source of truth: https://tesserang.dev/extras (this file is generated by `tools/gen-llm.mjs`).
