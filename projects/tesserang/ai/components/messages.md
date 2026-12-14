# Message, confirm popup, block UI

> Inline notices, anchored confirmations and a blocking cover with a spinner.

- Docs page: https://tesserang.dev/messages
- Category: Display
- Selectors: `tng-message`, `tng-confirm-popup`, `tng-block-ui`
- Classes: `TngMessage`, `TngConfirmPopup`, `TngBlockUi`
- Import from: `tesserang`

## When to use

Use message, confirm popup, block UI when you need this: inline notices, anchored confirmations and a blocking cover with a spinner.

## When not to use

If this is not quite what you need, look at: [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md) (tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button); [Status banner](https://tesserang.dev/components/status-banner.md) (a site wide banner for incidents, maintenance and news); [Chat and AI messages](https://tesserang.dev/components/chat.md) (message thread, prompt composer with attachments, streaming Markdown message, typing indicator, suggested prompts and source citations); [Empty state and result](https://tesserang.dev/components/empty-state.md) (standard layouts for no data, success, error and not found).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngMessage, TngConfirmPopup, TngBlockUi } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-message severity="warn" text="Your trial ends in 3 days." />
```

```ts
import { Component } from '@angular/core';
import { TngMessage } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngMessage],
  template: `
    <tng-message severity="warn" text="Your trial ends in 3 days." />
  `,
})
export class Example {}
```

## More examples

### messages.message.severities

```html
<tng-message severity="info">A new version is available.</tng-message>
<tng-message severity="success" [closable]="true">Your changes were saved.</tng-message>
<tng-message severity="warn" text="Your trial ends in 3 days." />
<tng-message severity="error" [closable]="true">The payment was declined.</tng-message>
```

### messages.message.auto

```html
<tng-message severity="success" [life]="4000" [(visible)]="shown">Saved.</tng-message>
```

### messages.inline.title

```html
<input ... />
<tng-inline-message severity="error">Enter a valid e-mail address.</tng-inline-message>
```

### messages.confirm.title

```html
<button tng-button variant="danger" (click)="remove($event, cp)">Delete item</button>
<tng-confirm-popup #cp acceptLabel="Delete" rejectLabel="Cancel" />

async remove(e: Event, cp: TngConfirmPopup) {
  if (await cp.ask(e, { message: 'Delete this item?', acceptVariant: 'danger' })) this.api.delete();
}
```

### messages.block.title

```html
<tng-block-ui [blocked]="saving()" message="Saving...">
  ...form...
</tng-block-ui>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngMessage (`tng-message`)

Import: `import { TngMessage } from 'tesserang';`

An inline notice in a severity colour. Close it with the button, or let `life` (ms) dismiss it. Errors and warnings are announced as alerts, the rest as status updates. Add a bold `title`, a custom `icon`, and buttons with the attribute `actions` (a row under the text); a list or any markup can be projected as the content. <tng-message severity="warn" [closable]="true">Your trial ends soon.</tng-message>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `severity` | `TngMessageSeverity` | `'info'` | Tone of the message: info (default), success, warn or error. |
| `layout` | `'card' \| 'strip'` | `'card'` | Shape of the message: `card` (default) is a bordered box with a coloured left edge; `strip` is a full-width, one-line banner for the top of a page or card (no side borders or radius, the text on one line with an ellipsis, the `actions` on the same line, the close button at the end). |
| `text` | `string` | `''` | Plain text; content can be projected instead or as well. |
| `title` | `string` | `''` | A bold line above the text. |
| `icon` | `string` |  | A `tng-icon` name instead of the severity icon. Hide the icon with `[showIcon]="false"`. |
| `iconSpin` | `boolean` | `false` | Spins the icon, for a busy notice ("Saving..."). Pair it with a `loader` style icon. |
| `role` | `'auto' \| 'alert' \| 'status' \| 'none'` | `'auto'` | The ARIA role: `auto` (default) announces warnings and errors as `alert` and the rest as `status`; `alert` and `status` force one; `none` sets no role, for a static note that is already on the page and should not be read out when it loads. |
| `closable` | `boolean` | `false` | Shows a close button when true. |
| `showIcon` | `boolean` | `true` | Shows the severity icon when true (default). |
| `life` | `number` | `0` | Milliseconds until it dismisses itself; 0 keeps it. |
| `closeLabel` | `string` | `'Close'` | Accessible label of the close button. |
| `severity` | `TngMessageSeverity` | `'error'` | Tone of the inline message: error (default), info, success or warn. |
| `text` | `string` | `''` | Text of the inline message. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(visible)]` | `boolean` | `true` | Two-way visibility of the message; becomes false when it is closed. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(closed)` | `void` | Emits when the user closes the message. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `close` | `(): void` |  |

### TngConfirmPopup (`tng-confirm-popup`)

Import: `import { TngConfirmPopup } from 'tesserang';`

A small confirmation anchored to the button that asked, instead of a modal dialog. Place one `<tng-confirm-popup #cp />`, then `if (await cp.ask($event, { message: 'Delete?' })) ...`. Escape, a press outside or the reject button answer `false`; focus starts on the accept button.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `acceptLabel` | `string` | `'Yes'` | Default button texts, override for other languages. |
| `rejectLabel` | `string` | `'No'` | Text of the reject button. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `ask` | `(target: Event \| HTMLElement, options: TngConfirmPopupOptions): Promise<boolean>` | Opens next to the trigger and resolves with the answer. |
| `hide` | `(): void` | Closes without an answer being chosen (resolves `false`). |

### TngBlockUi (`tng-block-ui`)

Import: `import { TngBlockUi } from 'tesserang';`

Blocks a region while something loads: the content becomes inert (no pointer, no keyboard, hidden from assistive tech) under a translucent cover with a spinner and an optional message. With `fullScreen` the cover is fixed over the whole viewport instead (the page itself is not made inert). `delay` holds the cover back so a fast load never flashes it, and `minDuration` keeps it up long enough to be seen once shown. <tng-block-ui [blocked]="loading" message="Saving..."> ...form... </tng-block-ui>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `blocked` | `boolean` | `false` | Covers the content with a blocking overlay while true. |
| `message` | `string` | `''` | Text under the spinner. |
| `label` | `string` | `'Loading'` | Announced to screen readers when there is no visible message. |
| `spinner` | `boolean` | `true` | Shows a spinner on the overlay. |
| `fullScreen` | `boolean` | `false` | Blocks the whole page instead of the host element. |
| `delay` | `number` | `0` | Milliseconds `blocked` must stay true before the cover appears, so quick loads do not flash it. Default 0 (immediately). |
| `minDuration` | `number` | `0` | Milliseconds the cover stays once it has appeared, even if `blocked` turns false sooner. Default 0. |
| `label` | `string` | `'Loading'` | Announced to screen readers while the overlay shows and no message is set. |
| `spinner` | `boolean` | `true` | Shows a spinner on the overlay. |
| `showDelay` | `number` | `null` | Overrides `TngBusy.showDelay` (milliseconds) when set. |
| `minVisible` | `number` | `null` | Overrides `TngBusy.minVisible` (milliseconds) when set. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `show` | `(): void` | Starts a busy period. Every `show()` needs one `hide()`. |
| `hide` | `(): void` | Ends one busy period. The overlay goes when the last one ends (after `minVisible` if it was already showing). |
| `reset` | `(): void` | Ends every busy period at once and hides the overlay (for example after a navigation). |
| `run` | `(work: Promise<T> \| (() => Promise<T>)): Promise<T>` | Runs a promise inside a busy period and returns its result. |

## Accessibility and keyboard

- TngMessage: Errors and warnings are announced as alerts, the rest as status updates.
- TngConfirmPopup: Escape, a press outside or the reject button answer `false`; focus starts on the accept button.
- TngBlockUi: Blocks a region while something loads: the content becomes inert (no pointer, no keyboard, hidden from assistive tech) under a translucent cover with a spinner and an optional message.

## Related

- [Overlay and feedback options](https://tesserang.dev/components/overlay-options.md): Tour steps and waiting, bare and inset popovers, dialog frame, badge confirm, cookie notice, banners, messages, spinning icons and tags, multiline tooltips, busy overlay, autosave and clear button.
- [Status banner](https://tesserang.dev/components/status-banner.md): A site wide banner for incidents, maintenance and news.
- [Chat and AI messages](https://tesserang.dev/components/chat.md): Message thread, prompt composer with attachments, streaming Markdown message, typing indicator, suggested prompts and source citations.
- [Empty state and result](https://tesserang.dev/components/empty-state.md): Standard layouts for no data, success, error and not found.

---

Source of truth: https://tesserang.dev/messages (this file is generated by `tools/gen-llm.mjs`).
