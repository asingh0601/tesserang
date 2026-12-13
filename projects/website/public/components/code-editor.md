# Code editor

> A light code editor with line numbers and syntax highlighting, no external dependency.

- Docs page: https://tesserang.dev/code-editor
- Category: Form
- Selectors: `tng-code-editor`
- Classes: `TngCodeEditor`
- Import from: `tesserang/editors`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

A light editor with line numbers, a current-line highlight, indent and outdent with Tab, auto-closing brackets, undo and redo, and built-in highlighting for JSON, HTML, CSS, JavaScript, TypeScript, SQL and Markdown. No dependency; it follows the `--tng-*` tokens, dark mode included.

## When to use

Use code editor when you need this: a light code editor with line numbers and syntax highlighting, no external dependency.

## When not to use

If this is not quite what you need, look at: [Comment editor and reactions](https://tesserang.dev/components/comment-editor.md) (a comment box with mentions, attachments, and emoji reactions for a message); [Terminal, editor, helpers](https://tesserang.dev/components/extras.md) (terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more); [Advanced inputs](https://tesserang.dev/components/input-number.md) (formatted number entry, input masks, one time codes and a strength meter); [Line items](https://tesserang.dev/components/line-items.md) (an invoice style table of items with quantity, price, tax, discount and totals).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCodeEditor } from 'tesserang/editors';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-code-editor [(value)]="source" language="ts" height="20rem" ariaLabel="Script" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngCodeEditor } from 'tesserang/editors';

@Component({
  selector: 'app-example',
  imports: [TngCodeEditor],
  template: `
    <tng-code-editor [(value)]="source" language="ts" height="20rem" ariaLabel="Script" />
  `,
})
export class Example {
  protected readonly source = signal<any>(null); // set the initial value
}
```

## More examples

### Pick a language

```html
<tng-code-editor [(value)]="source" [language]="lang" height="17rem" ariaLabel="Source code" (caretChange)="caret.set($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngCodeCaret, TngCodeEditor } from 'tesserang/editors';

@Component({
  imports: [TngCodeEditor],
  template: `<!-- the HTML tab -->`,
})
export class Snippet {
  lang = signal('ts'); // json, html, css, js, ts, sql, markdown or plain
  source = signal('const answer = 42;');
  caret = signal<TngCodeCaret>({ line: 1, column: 1, selected: 0 });
}
```

### Read-only

```html
<tng-code-editor [value]="query" language="sql" [readOnly]="true" height="12rem" ariaLabel="Query (read-only)" />
```

### Inside a reactive form

```html
<tng-code-editor [formControl]="json" language="json" height="11rem" ariaLabel="Configuration" />
```

```ts
json = new FormControl('{ "retries": 3 }', { nonNullable: true });
```

### Ten thousand lines

```html
<tng-code-editor [value]="big" language="ts" height="18rem" ariaLabel="Large file" />
```

### Autocomplete

```html
<tng-code-editor
  [(value)]="script"
  language="ts"
  [autoComplete]="true"
  [completions]="words"
  [completionProvider]="provider"
  (completionAccepted)="lastAccepted.set($event.item.label)" />
```

```ts
import { TngCompletionItem, TngCompletionProvider } from 'tesserang/editors';

words: TngCompletionItem[] = [
  { label: 'select', kind: 'function', detail: 'pick one option' },
  { label: 'signal', insert: 'signal($0)', kind: 'function' },   // $0 = where the caret goes
  { label: 'for loop', insert: 'for (const item of $0) {\n  \n}', kind: 'snippet' },
];

// context-aware: ctx has text, caret, line, before (line up to the caret) and word
provider: TngCompletionProvider = (ctx) => {
  if (/Math\.\w*$/.test(ctx.before)) return [{ label: 'floor' }, { label: 'round' }];
  return this.words;               // or null for no suggestions
};
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCodeEditor (`tng-code-editor`)

Import: `import { TngCodeEditor } from 'tesserang/editors';`

A light code editor: a native textarea (caret, selection, IME and touch keyboards come for free) with a highlighted layer drawn behind its transparent text. Only the lines in view are drawn, so 10,000 lines stay smooth. Lines do not wrap. Built-in highlighting for json, html, css, js, ts, sql, markdown and plain text. Keyboard: Tab and Shift+Tab indent and outdent, Escape then Tab leaves the editor (so keyboard users are never trapped), Ctrl or Cmd with Z, Y or Shift+Z undo and redo, Enter keeps the indent, brackets and quotes close themselves. Autocomplete (opt in with `autoComplete`): a list under the caret filled from `completions` or a context-aware `completionProvider`. Arrow keys choose, Enter or Tab accept, Escape closes, Ctrl+Space opens it by hand.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `language` | `string` | `'plain'` | Language of the highlighting: `json`, `html`, `css`, `js`, `ts`, `sql`, `markdown` or `plain` (aliases such as `javascript` and `md` work too). |
| `readOnly` | `boolean` | `false` | Makes the text read-only (it can still be focused, selected and copied). |
| `disabled` | `boolean` | `false` | Disables the editor. |
| `lineNumbers` | `boolean` | `true` | Shows the line number gutter. |
| `highlightLine` | `boolean` | `true` | Highlights the line the caret is on. |
| `autoClose` | `boolean` | `true` | Closes brackets and quotes automatically. |
| `tabSize` | `number` | `2` | Number of spaces one indent adds. |
| `indentWithTabs` | `boolean` | `false` | Indents with a tab character instead of spaces. |
| `height` | `string` | `'16rem'` | Height of the editor (any CSS length). |
| `lineHeight` | `number` | `20` | Height of one line in pixels; every line has exactly this height. |
| `ariaLabel` | `string` |  | Accessible name of the text area. |
| `placeholder` | `string` |  | Hint shown while the editor is empty. |
| `texts` | `Partial<TngCodeEditorTexts>` | `{}` | Overrides texts of the editor. |
| `autoComplete` | `boolean` | `false` | Turns on the suggestion list (off by default, so existing editors look the same). |
| `completions` | `readonly TngCompletionItem[]` | `[]` | A fixed list of suggestions, filtered and ranked by what is typed. |
| `completionProvider` | `TngCompletionProvider` | `null` | A function that returns suggestions for the caret (it gets the text, caret, line, word and the line before the caret); when set it is used instead of `completions`. |
| `completionTriggers` | `string \| readonly string[]` | `TNG_COMPLETION_TRIGGERS` | Characters, besides letters and digits, that open the list when typed (a string or an array of characters). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string` | `''` | The text. Two-way. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(caretChange)` | `TngCodeCaret` | Emits the caret position whenever it moves. |
| `(completionAccepted)` | `TngCompletionAccepted` | Emits the suggestion that was accepted and where its replaced word started. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` | Moves focus into the editor. |
| `undo` | `(): void` | Undoes the last step (a burst of typing counts as one step). |
| `redo` | `(): void` | Redoes the step that was undone. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-code-editor [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-code-editor formControlName="field" />` or `<tng-code-editor [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-code-editor [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).

## Accessibility and keyboard

- The editor is a labelled textarea (`ariaLabel`) described by a hint. The gutter and the highlight layer are hidden from assistive technology.
- **Tab inserts an indent, so it would trap keyboard users: press Escape, then Tab, to move focus on.** This is announced once. In read-only mode Tab always moves focus.
- Shift+Tab outdents. With several lines selected, Tab and Shift+Tab indent and outdent every selected line.
- Ctrl or Cmd with Z undoes, with Y or Shift+Z redoes. Quick typing is one undo step. Mobile undo gestures are routed to the same history.
- Enter keeps the current indent and adds one level after an opening bracket. Typing `(` `[` `{` `"` `'` or a backtick adds the closing character, typing the closer steps over it, Backspace between a pair removes both, and a selection is wrapped.
- Colours have at least 4.5:1 contrast against the background in both light and dark.
- Accessibility: the text area becomes a `combobox` (`aria-expanded`, `aria-controls`, `aria-activedescendant`), the list is a `listbox` of `option`s, and a polite live region announces how many suggestions there are. Escape closes the list first; the next Escape then Tab leaves the editor as before. The list does not animate with reduced motion and is kept inside the editor, also on a phone.
- The text you type lives in a real `textarea` whose own text is transparent; the coloured text is drawn behind it, line by line, and moved with its scroll position. That keeps what native controls do best: the caret, selection, drag and drop, spell and IME composition, mobile keyboards, accessibility names and form integration. A `contenteditable` would need all of that rebuilt. The price is that lines do not wrap and every line has the same fixed height (`lineHeight`), which is also what lets the editor draw only the visible lines.
- TngCodeEditor: A light code editor: a native textarea (caret, selection, IME and touch keyboards come for free) with a highlighted layer drawn behind its transparent text.
- TngCodeEditor: Keyboard: Tab and Shift+Tab indent and outdent, Escape then Tab leaves the editor (so keyboard users are never trapped), Ctrl or Cmd with Z, Y or Shift+Z undo and redo, Enter keeps the indent, brackets and quotes close themselves.
- TngCodeEditor: Arrow keys choose, Enter or Tab accept, Escape closes, Ctrl+Space opens it by hand.

## Related

- [Comment editor and reactions](https://tesserang.dev/components/comment-editor.md): A comment box with mentions, attachments, and emoji reactions for a message.
- [Terminal, editor, helpers](https://tesserang.dev/components/extras.md): Terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more.
- [Advanced inputs](https://tesserang.dev/components/input-number.md): Formatted number entry, input masks, one time codes and a strength meter.
- [Line items](https://tesserang.dev/components/line-items.md): An invoice style table of items with quantity, price, tax, discount and totals.

---

Source of truth: https://tesserang.dev/code-editor (this file is generated by `tools/gen-llm.mjs`).
