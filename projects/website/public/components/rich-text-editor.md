# Rich text editor

> A WYSIWYG editor with tables, images, links and clean paste.

- Docs page: https://tesserang.dev/rich-text-editor
- Category: Form
- Selectors: `tng-rich-text-editor`
- Classes: `TngRichTextEditor`
- Import from: `tesserang/editors`
- Form control: yes (ngModel, reactive forms, Signal Forms)

## Overview

A WYSIWYG editor whose value is an HTML string. Whatever is typed, pasted, dropped, loaded or edited in the source tab goes through an allow-list sanitiser, so the value is safe to store and to render. It works with `ngModel`, reactive forms and Signal Forms (`[formField]`), has a collapsing toolbar, tables, task lists, links, images (with your own upload), clean paste from Word and Google Docs, an HTML source tab and a character limit.

## When to use

Use rich text editor when you need this: a WYSIWYG editor with tables, images, links and clean paste.

## When not to use

If this is not quite what you need, look at: [Markdown editor](https://tesserang.dev/components/markdown-editor.md) (write markdown with a toolbar and a live safe preview); [Terminal, editor, helpers](https://tesserang.dev/components/extras.md) (terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more); [Button](https://tesserang.dev/components/button.md) (variants, sizes and a loading state for buttons and links); [Chips and file upload](https://tesserang.dev/components/chips-upload.md) (free-text multi-value entry, and a drag and drop file picker with previews).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngRichTextEditor } from 'tesserang/editors';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-rich-text-editor />
```

```ts
import { Component } from '@angular/core';
import { TngRichTextEditor } from 'tesserang/editors';

@Component({
  selector: 'app-example',
  imports: [TngRichTextEditor],
  template: `
    <tng-rich-text-editor />
  `,
})
export class Example {}
```

## More examples

### Basic, with ngModel

```html
<tng-rich-text-editor
  [(ngModel)]="html"
  placeholder="Start writing..."
  minHeight="16rem" />
```

```ts
import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngRichTextEditor } from 'tesserang/editors';

@Component({
  imports: [FormsModule, TngRichTextEditor],
  templateUrl: './article.html',
})
export class Article {
  // The value is an HTML string, already sanitised by the editor.
  protected readonly html = signal('<h2>Title</h2><p>Hello <strong>world</strong>.</p>');
}
```

### Reactive form with required and a limit

```html
<tng-rich-text-editor
  [formControl]="body"
  [maxLength]="400"
  [invalid]="body.invalid && body.touched"
  placeholder="Describe the problem" />
```

```ts
// An empty document is the empty string, so Validators.required works.
body = new FormControl('', { nonNullable: true, validators: [Validators.required] });
```

### Images through your own upload

```html
<tng-rich-text-editor
  [(ngModel)]="withImages"
  [imageHandler]="upload"
  (imageUpload)="onFile($event)"
  (imageError)="onError($event)" />
```

```ts
import { TngRteImageHandler } from 'tesserang/editors';

// Called for every picked, pasted or dropped image file. Return the public URL.
upload: TngRteImageHandler = async (file) => {
  const body = new FormData();
  body.append('file', file);
  const res = await fetch('/api/uploads', { method: 'POST', body });
  if (!res.ok) throw new Error('Upload failed');
  return (await res.json()).url;
};

// Without a handler, set allowDataImages to embed small images as data: URLs instead.
```

### Custom toolbar

```html
<tng-rich-text-editor
  [(ngModel)]="short"
  [toolbar]="simpleToolbar"
  [showSource]="false"
  [showCounter]="false" />
```

```ts
import { TngRteItem } from 'tesserang/editors';

// '|' starts a new group. When the editor is narrow the tail of the list moves into a More menu.
simpleToolbar: TngRteItem[] = ['bold', 'italic', 'underline', '|', 'bulletList', 'numberedList', '|', 'link', 'clear'];

// All ids: undo redo format bold italic underline strike subscript superscript color highlight size align
// bulletList numberedList taskList outdent indent quote code codeBlock link image table rule clear
```

### Markdown shortcuts and paste options

```html
<tng-rich-text-editor
  [(ngModel)]="notes"
  [markdownShortcuts]="true" />

<!-- [pasteAsPlainText]="true" makes every paste plain text -->
```

```ts
notes = signal('');
```

### Read only

```html
<tng-rich-text-editor [ngModel]="article" [readonly]="true" [showSource]="false" />
```

```ts
article = '<h2>Quarterly update</h2><p>Read only.</p>';
```

### Disabled and invalid

```html
<tng-rich-text-editor [ngModel]="text" [disabled]="true" />
<tng-rich-text-editor [ngModel]="text" [invalid]="true" />
```

```ts
text = '<p>Nothing can be changed here.</p>';
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngRichTextEditor (`tng-rich-text-editor`)

Import: `import { TngRichTextEditor } from 'tesserang/editors';`

A WYSIWYG rich text editor whose value is an HTML string, always passed through the allow-list sanitiser {@link tngSanitizeHtml}. How it edits: the surface is a `contenteditable` element, but formatting does not use `document.execCommand` (deprecated, inconsistent between browsers, impossible to test without a browser). Every command is implemented with `Selection`, `Range` and plain DOM operations, and undo/redo is the editor's own history of sanitised snapshots. The browser still handles typing, caret movement, spell-check, IME composition and clipboard copy/cut; Enter, Backspace at a block start, Tab in lists and tables, paste and drop are handled by the editor. Works with `ngModel`, reactive forms and Signal Forms (`[formField]`).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `toolbar` | `readonly TngRteItem[]` | `TNG_RTE_DEFAULT_TOOLBAR` | Toolbar layout: command ids in order, `'\|'` starts a new group. |
| `labels` | `Partial<TngRteLabels>` | `{}` | Texts of the toolbar, menus, dialogs and counters; pass only the ones to translate. |
| `placeholder` | `string` | `''` | Placeholder text shown while the editor is empty. |
| `minHeight` | `string` | `'12rem'` | Minimum CSS height of the editing area. |
| `maxHeight` | `string` | `''` | Maximum CSS height of the editing area; it scrolls beyond it. Empty means it grows without limit. |
| `maxLength` | `number` | `0` | Maximum number of characters (0 means no limit). Typing and pasting stop at the limit. |
| `readonly` | `boolean` | `false` | Makes the content read-only: it shows, selects and copies, but cannot be changed. |
| `disabled` | `boolean` | `false` | Disables the editor so it cannot be focused or changed. |
| `invalid` | `boolean` | `false` | Marks the editor as invalid (an over-long text is invalid on its own). |
| `fluid` | `boolean` | `true` | Stretches the editor to the full width of its container. |
| `allowDataImages` | `boolean` | `false` | Keeps `data:` image sources (png, jpeg, gif, webp, avif) in the value and inserts picked or pasted images as data URLs when no `imageHandler` is set. |
| `maxImageBytes` | `number` | `2 * 1024 * 1024` | Largest image the data-URL fallback accepts, in bytes (default 2 MB). |
| `imageHandler` | `TngRteImageHandler` | `null` | Stores an image file and returns its URL; used for picked, pasted and dropped images. |
| `markdownShortcuts` | `boolean` | `false` | Turns on Markdown-style shortcuts while typing: `# `, `- `, `1. `, `[] `, `> `, three backticks then Enter, and `code` between backticks. |
| `pasteAsPlainText` | `boolean` | `false` | Always pastes as plain text (Ctrl+Shift+V does it for one paste). |
| `showSource` | `boolean` | `true` | Shows the Visual and HTML view tabs. |
| `showCounter` | `boolean` | `true` | Shows the word and character counter. |
| `colors` | `readonly TngRteColor[]` | `TNG_RTE_COLORS` | Colours of the text colour menu. |
| `highlightColors` | `readonly TngRteColor[]` | `TNG_RTE_HIGHLIGHTS` | Colours of the highlight menu. |
| `fontSizes` | `readonly number[]` | `[12, 14, 16, 18, 24, 32, 48]` | Font sizes of the size menu, in px. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `string` | Fires with the sanitised HTML after every change. |
| `(imageUpload)` | `File` | Fires with the image file when one is picked, pasted or dropped, so the app can upload it (see `imageHandler`). |
| `(imageError)` | `string` | Fires with a message when an image could not be added. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `focus` | `(): void` | Moves the focus into the editing area. |
| `getHtml` | `(): string` | Returns the current sanitised HTML (empty string for an empty document). |
| `getText` | `(): string` | Returns the current text without markup. |
| `insertHtml` | `(html: string): void` | Inserts HTML at the caret; it is cleaned and sanitised first. |
| `undo` | `(): void` | Undoes the last change. |
| `redo` | `(): void` | Redoes the last undone change. |

## Forms integration

These controls implement `ControlValueAccessor`, so they work with every Angular forms API. The value is held in a signal inside the control, so `OnPush` views update without extra change detection.

- **Template-driven:** import `FormsModule`, then `<tng-rich-text-editor [(ngModel)]="value" />`.
- **Reactive:** import `ReactiveFormsModule`, then `<tng-rich-text-editor formControlName="field" />` or `<tng-rich-text-editor [formControl]="control" />`.
- **Signal Forms:** import `FormField` from `@angular/forms/signals`, then `<tng-rich-text-editor [formField]="f.field" />` where `f = form(model)`.
- `disabled` state follows the form control (`control.disable()`, `disabled(...)` rules in Signal Forms).
- The `invalid` input only draws the error styling; forms do not set it for you, bind it to the control state (for example `[invalid]="control.invalid && control.touched"`).

## Accessibility and keyboard

- `Ctrl`/`Cmd` + `B` bold, `I` italic, `U` underline, `Shift`+`X` strikethrough, `K` link, `Z` undo, `Y` or `Shift`+`Z` redo, `Shift`+`V` paste as plain text.
- The toolbar is one tab stop with a roving tabindex: arrow keys, `Home` and `End` move inside it, `Esc` returns to the text, and `Alt`+`F10` jumps from the text to the toolbar.
- On a menu button `Enter`, `Space` or `Down` opens the menu; arrows, `Home` and `End` move, `Esc` closes and returns to the button.
- `Tab` in a list indents, `Shift`+`Tab` outdents; in a table it moves between cells (and adds a row after the last one). Elsewhere `Tab` leaves the editor, so it is never a keyboard trap.
- `Enter` on an empty list item or empty quote line steps out; `Backspace` at the start of a heading, code block or item turns it back into a paragraph.
- The surface is `role="textbox"` with `aria-multiline`, `aria-readonly` and `aria-invalid`; the counter is its description. Tool buttons have names and `aria-pressed` for toggles; menus use `role="menu"` with radio items.
- The link and image dialogs are labelled, validate with an `aria-invalid` field and a `role="alert"` message, close with `Esc` and return the focus to the button that opened them.
- Uploading, a reached character limit and image errors are announced in a polite live region. All texts come from the `labels` input.

## Related

- [Markdown editor](https://tesserang.dev/components/markdown-editor.md): Write markdown with a toolbar and a live safe preview.
- [Terminal, editor, helpers](https://tesserang.dev/components/extras.md): Terminal, virtual scroller, rich-text editor, ripple, focus trap, key filter and more.
- [Button](https://tesserang.dev/components/button.md): Variants, sizes and a loading state for buttons and links.
- [Chips and file upload](https://tesserang.dev/components/chips-upload.md): Free-text multi-value entry, and a drag and drop file picker with previews.

---

Source of truth: https://tesserang.dev/rich-text-editor (this file is generated by `tools/gen-llm.mjs`).
