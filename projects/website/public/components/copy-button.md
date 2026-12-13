# Copy button

> Copy text to the clipboard with feedback.

- Docs page: https://tesserang.dev/copy-button
- Category: Display
- Selectors: `tng-copy-button`
- Classes: `TngCopyButton`
- Import from: `tesserang`

## Overview

`tng-copy-button` copies text to the clipboard and tells the user it worked: the icon turns into a check mark, the label changes and a live region announces it. It uses `navigator.clipboard` and a hidden textarea where that is not allowed (plain HTTP pages, older browsers). This site's code listings, install notes and API import lines use it.

## When to use

Use copy button when you need this: copy text to the clipboard with feedback.

## When not to use

If this is not quite what you need, look at: [Account blocks](https://tesserang.dev/components/auth-blocks.md) (login card, code verification, profile menu, API keys and sessions); [Comment thread](https://tesserang.dev/components/comment-thread.md) (nested comments with replies, edit and delete); [Diff viewer](https://tesserang.dev/components/diff-viewer.md) (compare two texts side by side or inline); [Tag, avatar, card, stat](https://tesserang.dev/components/display.md) (labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngCopyButton } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-copy-button variant="text" value="npm install tesserang" />
```

```ts
import { Component } from '@angular/core';
import { TngCopyButton } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngCopyButton],
  template: `
    <tng-copy-button variant="text" value="npm install tesserang" />
  `,
})
export class Example {}
```

## More examples

### Icon button and text button

```html
<tng-copy-button value="npm install tesserang" />
<tng-copy-button variant="text" value="npm install tesserang" />
<tng-copy-button variant="text" value="npm install tesserang" label="Copy command" [showIcon]="false" />
```

```ts
// imports: [TngCopyButton]
```

### Next to the text it copies

```html
<input tngInputText readonly [value]="link" aria-label="Invite link" />
<tng-copy-button [value]="link" label="Copy invite link" copiedLabel="Link copied" (copied)="onCopied($event)" />
```

```ts
link = 'https://example.com/invite/9f3a-77c2-b10e';
onCopied(text: string) { this.analytics.track('invite_copied', text.length); }
```

### Value function and failure

```html
<tng-copy-button variant="text" [value]="stamp" label="Copy timestamp" />
<tng-copy-button variant="text" [value]="broken" errorLabel="Could not copy" (failed)="onFailed()" />
```

```ts
stamp = () => new Date().toISOString();
// may also be async: () => fetch('/api/token').then((r) => r.text())
broken = () => { throw new Error('nothing to copy'); };
```

### Labels as inputs and a longer confirmation

```html
<tng-copy-button variant="text" value="IBAN DE89 3704 0044 0532 0130 00"
  label="Copiar" copiedLabel="Copiado" errorLabel="Error al copiar" [timeout]="4000" />
<tng-copy-button variant="text" value="nothing" label="Disabled" disabled />
```

```ts
// every text is an input, so it can come from your translation service
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngCopyButton (`tng-copy-button`)

Import: `import { TngCopyButton } from 'tesserang';`

A button that copies text to the clipboard and confirms it. The icon swaps to a check mark (or a cross on failure), the label changes, and a live region announces the result to screen readers. Every text is an input. Style it with `--tng-copy-fg`, `--tng-copy-bg`, `--tng-copy-border`, `--tng-copy-hover-bg`, `--tng-copy-hover-fg`, `--tng-copy-height`, `--tng-copy-radius` and `--tng-copy-font-size`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` (required) | `TngCopyValue` |  | The text to copy, or a function that returns it (called when the button is pressed; may return a promise). |
| `variant` | `TngCopyVariant` | `'icon'` | `icon` is an icon-only button; `text` shows the label (and the icon unless `showIcon` is off). |
| `label` | `string` | `'Copy'` | Label in the idle state. In the icon variant it is the accessible name and the tooltip. |
| `copiedLabel` | `string` | `'Copied'` | Label after a successful copy. |
| `errorLabel` | `string` | `'Copy failed'` | Label after a failed copy. |
| `ariaLabel` | `string` | `''` | Accessible name of the text variant when it should differ from the visible label, for example `Copy install command`. |
| `showIcon` | `boolean` | `true` | Shows the icon next to the label in the text variant. |
| `timeout` | `number` | `1800` | Milliseconds before the button returns to idle. |
| `disabled` | `boolean` | `false` | Disables the button. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(copied)` | `string` | Emits the copied text after a successful copy. |
| `(failed)` | `unknown` | Emits the error (or `null` when the browser refused without one) when copying failed. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `copy` | `(): Promise<void>` | Copies the value now, the same as a click. |

## Accessibility and keyboard

- A real `button`: `Tab` focuses it with a visible ring, `Enter` and `Space` press it.
- The icon variant has no visible text, so the current label is its accessible name and tooltip. The text variant uses its visible label; give `ariaLabel` a longer name when several buttons say "Copy" on one page.
- The result is announced through a polite live region (the confirmation label, or the error label) and cleared when the button returns to idle after `timeout` ms.
- Colour is not the only signal: the icon and the label change as well.
- TngCopyButton: The icon swaps to a check mark (or a cross on failure), the label changes, and a live region announces the result to screen readers.

## Gotchas

- `TngCopyButton` has required inputs: `value`.

## Related

- [Account blocks](https://tesserang.dev/components/auth-blocks.md): Login card, code verification, profile menu, API keys and sessions.
- [Comment thread](https://tesserang.dev/components/comment-thread.md): Nested comments with replies, edit and delete.
- [Diff viewer](https://tesserang.dev/components/diff-viewer.md): Compare two texts side by side or inline.
- [Tag, avatar, card, stat](https://tesserang.dev/components/display.md): Labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks.

---

Source of truth: https://tesserang.dev/copy-button (this file is generated by `tools/gen-llm.mjs`).
