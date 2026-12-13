# Email builder

> Drag and drop blocks to design an email and export email safe HTML.

- Docs page: https://tesserang.dev/email-builder
- Category: Data
- Selectors: `tng-email-builder`
- Classes: `TngEmailBuilder`
- Import from: `tesserang/messaging`

## Overview

A drag-and-drop designer for emails. Drop blocks onto a canvas, edit them in a properties panel and export email-client-safe HTML plus a plain-text version. It is UI only: nothing is sent and no request is made.

## When to use

Use email builder when you need this: drag and drop blocks to design an email and export email safe HTML.

## When not to use

If this is not quite what you need, look at: [Flow editor](https://tesserang.dev/components/flow-editor.md) (drag nodes and connect them with edges: diagrams and workflows); [WhatsApp template builder](https://tesserang.dev/components/whatsapp-builder.md) (design a WhatsApp message template with variables and buttons, with a live preview); [Filter builder](https://tesserang.dev/components/filter-builder.md) (an and/or rule editor that builds a query for a grid or an API); [Kanban board](https://tesserang.dev/components/kanban.md) (columns of cards you drag between lists).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngEmailBuilder } from 'tesserang/messaging';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-email-builder [(design)]="design" [mergeTags]="tags" (exported)="save($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngEmailBuilder } from 'tesserang/messaging';

@Component({
  selector: 'app-example',
  imports: [TngEmailBuilder],
  template: `
    <tng-email-builder [(design)]="design" [mergeTags]="tags" (exported)="save($event)" />
  `,
})
export class Example {
  protected readonly design = signal<any>(null); // set the initial value
  protected readonly tags = []; // your data
  protected save(): void {
    // your code
  }
}
```

## More examples

### Full builder with a starter newsletter

```html
<tng-email-builder
  [(design)]="design"
  [mergeTags]="tags"
  (blockSelect)="selected = $event"
  (exported)="send($event)" />
```

```ts
import { TngEmailBuilder, TngEmailDesign, tngEmailStarterNewsletter } from 'tesserang/messaging';

design = signal<TngEmailDesign>(tngEmailStarterNewsletter());
tags = [
  { label: 'First name', value: '{{first_name}}', sample: 'Priya' },
  { label: 'Unsubscribe link', value: '{{unsubscribe_url}}' },
];

send(e: { html: string; text: string }) {
  // hand both to your own sending service; the builder never sends anything
}
```

### Preview only (read-only)

```html
<tng-email-builder [design]="design()" [mergeTags]="tags" [readonly]="true" />
```

```ts
// Preview only: no palette or panels, with desktop/mobile and light/dark toggles.
```

### Export panel

```html
<button (click)="export()">Export</button>
<pre>{{ html() }}</pre>
<tng-copy-button [value]="html()" variant="text" label="Copy HTML" />
```

```ts
import { tngEmailToHtml, tngEmailToText } from 'tesserang/messaging';

// pure helpers, no component needed (also useful on a server)
html = tngEmailToHtml(design, { mergeTags: tags });
text = tngEmailToText(design, { mergeTags: tags });
// mergeMode: 'sample' replaces tags with their sample values
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngEmailBuilder (`tng-email-builder`)

Import: `import { TngEmailBuilder } from 'tesserang/messaging';`

A drag-and-drop email designer that outputs email-safe HTML. The design is plain JSON (`settings` plus a tree of `blocks`); `toHtml()` and `toText()` turn it into a table based, inline-styled HTML email and a plain-text alternative. It never sends anything and makes no network requests. Text is stored as structured data and there is deliberately no raw HTML block, so a design cannot carry script or unreviewed markup into an email.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `mergeTags` | `readonly TngEmailMergeTag[]` | `[]` | Merge tags offered in text fields; the preview replaces them with their `sample`. |
| `readonly` | `boolean` | `false` | Show only the preview (no palette, panels or editing). |
| `palette` | `readonly TngEmailBlockType[]` | `TNG_EMAIL_PALETTE_TYPES` | Block types offered in the palette. |
| `historyLimit` | `number` | `100` | Maximum number of undo steps kept. |
| `showExport` | `boolean` | `true` | Shows the Export button in the toolbar. |
| `ariaLabel` | `string` | `'Email builder'` | Accessible name of the whole editor. |
| `labels` | `TngEmailLabels` | `{}` | Texts of the editor; any key left out keeps its English default. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(design)]` | `TngEmailDesign` | `tngEmailEmptyDesign()` | The email design (JSON). Two-way bindable. |
| `[(selectedId)]` | `string` | `null` | Id of the selected block, or null when the email settings are shown. Two-way bindable. |
| `[(mode)]` | `'edit' \| 'preview'` | `'edit'` | `edit` shows the designer, `preview` shows the rendered email. Two-way bindable. |
| `[(device)]` | `'desktop' \| 'mobile'` | `'desktop'` | Preview frame: full width or a 375px phone. Two-way bindable. |
| `[(scheme)]` | `'light' \| 'dark'` | `'light'` | Simulated colour scheme of the preview. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(blockSelect)` | `TngEmailBlock \| null` | Emits the block that was selected (or null when the selection was cleared). |
| `(exported)` | `TngEmailExport` | Emits the HTML and plain text when the Export button is used or `exportNow()` is called. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `toHtml` | `(options: TngEmailExportOptions = {}): string` | Exports email-client-safe HTML (merge tags stay in place unless `mergeMode` is `sample`). |
| `toText` | `(options: TngEmailExportOptions = {}): string` | Exports the plain-text alternative. |
| `exportNow` | `(): TngEmailExport` | Exports both forms and emits `exported`. |
| `undo` | `(): void` | Steps back in the history. |
| `redo` | `(): void` | Steps forward in the history. |
| `select` | `(id: string \| null): void` | Selects a block by id (or clears the selection with null). |
| `addBlock` | `(type: TngEmailBlockType, parentId?: string \| null, index?: number): string \| null` | Adds a new block. Without a target it goes into the selected column, or after the selected block, or at the end. Returns the id of the new block, or null when it could not be placed. |
| `moveSelected` | `(delta: -1 \| 1): void` | Moves the selected block one step; at the edge of a column it leaves the column. |
| `duplicateSelected` | `(): void` | Duplicates the selected block. |
| `deleteSelected` | `(): void` | Deletes the selected block and selects its neighbour. |

## Accessibility and keyboard

- Palette: Tab to an item, Enter or Space adds it after the selected block (or into the selected column).
- Canvas: arrow keys move the selection, Alt+Up and Alt+Down reorder (and leave a column at its edge), Ctrl+D duplicates, Delete removes, Enter moves into the properties panel, Escape in the panel returns to the block. Ctrl+Z and Ctrl+Y undo and redo.
- Dragging uses pointer events; on touch screens use the grip on a selected block, and tap a palette item to add it.
- Every change is announced in a polite live region, and every control has a label. All texts can be replaced with the `labels` input.

## Related

- [Flow editor](https://tesserang.dev/components/flow-editor.md): Drag nodes and connect them with edges: diagrams and workflows.
- [WhatsApp template builder](https://tesserang.dev/components/whatsapp-builder.md): Design a WhatsApp message template with variables and buttons, with a live preview.
- [Filter builder](https://tesserang.dev/components/filter-builder.md): An and/or rule editor that builds a query for a grid or an API.
- [Kanban board](https://tesserang.dev/components/kanban.md): Columns of cards you drag between lists.

---

Source of truth: https://tesserang.dev/email-builder (this file is generated by `tools/gen-llm.mjs`).
