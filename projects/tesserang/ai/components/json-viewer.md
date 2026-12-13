# JSON viewer and editor

> Browse and edit JSON as a collapsible tree with search, copy and path display.

- Docs page: https://tesserang.dev/json-viewer
- Category: Data
- Selectors: `tng-json-viewer`
- Classes: `TngJsonViewer`
- Import from: `tesserang`

## Overview

A collapsible tree for any JSON value: type-coloured values, search with highlight and jump, copy a value or its path, expand and collapse all, and an optional edit mode. Only the rows in view are drawn, so a document of fifty thousand nodes opens instantly.

## When to use

Use jSON viewer and editor when you need this: browse and edit JSON as a collapsible tree with search, copy and path display.

## When not to use

If this is not quite what you need, look at: [Filter builder](https://tesserang.dev/components/filter-builder.md) (an and/or rule editor that builds a query for a grid or an API); [Mind map](https://tesserang.dev/components/mind-map.md) (a branching map of ideas you can expand, collapse and edit); [Spreadsheet](https://tesserang.dev/components/spreadsheet.md) (cells with ranges, copy and paste, fill handle and formulas); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngJsonViewer } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-json-viewer [(value)]="doc" [editable]="true" [expandDepth]="2" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngJsonViewer } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngJsonViewer],
  template: `
    <tng-json-viewer [(value)]="doc" [editable]="true" [expandDepth]="2" />
  `,
})
export class Example {
  protected readonly doc = signal<any>(null); // set the initial value
}
```

## More examples

### Browse a document

```html
<tng-json-viewer [value]="order" [expandDepth]="2" height="22rem" (copied)="lastCopy.set($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngJsonCopy, TngJsonViewer } from 'tesserang';

@Component({
  imports: [TngJsonViewer],
  template: `<!-- the HTML tab -->`,
})
export class Orders {
  lastCopy = signal<TngJsonCopy | null>(null); // { kind: 'value' | 'path', text }
  order = { id: 'ord_20418', paid: true, items: [{ sku: 'KB-87', qty: 1 }] };
}
```

### Edit mode with a two-way value

```html
<tng-json-viewer [(value)]="config" [editable]="true" [expandDepth]="2" (edited)="lastEdit.set($event)" />
```

```ts
config = signal<unknown>({ name: 'billing-worker', enabled: true, retries: 3 });
lastEdit = signal<TngJsonEdit | null>(null); // { action: 'update' | 'add' | 'remove', path }
```

### From text, failing safely on bad input

```html
@if (result.ok) {
  <tng-json-viewer [value]="result.value" [expandDepth]="3" />
} @else {
  <p role="alert">{{ result.error }}</p>
}
```

```ts
import { tngJsonParse } from 'tesserang';

const result = tngJsonParse(text); // never throws
// { ok: true, value } or { ok: false, error, position? }
```

### A large document (about 55,000 nodes)

```html
<tng-json-viewer [value]="big" [expandDepth]="1" height="22rem" />
```

```ts
big = Array.from({ length: 6000 }, (_, i) => ({
  id: i, name: 'item ' + i, tags: ['a', 'b'], ok: i % 2 === 0, note: null, price: i * 1.37,
}));
```

### Reworded texts and a depth limit

```html
<tng-json-viewer
  [value]="order"
  [expandDepth]="1"
  [maxDepth]="2"
  [texts]="{ search: 'Find', expandAll: 'Open all', keys: '{n} fields', items: '{n} entries' }"
/>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngJsonViewer (`tng-json-viewer`)

Import: `import { TngJsonViewer } from 'tesserang';`

A collapsible JSON tree with type-coloured values, search, copy value and path, keyboard navigation and an optional edit mode. Only the rows in view are in the DOM, so documents of tens of thousands of nodes stay fast.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `editable` | `boolean` | `false` | Lets the user edit scalar values and add or remove entries. |
| `expandDepth` | `number` | `1` | How many levels are open when a new value arrives (1 opens only the root). |
| `maxDepth` | `number` | `100` | Containers deeper than this cannot be opened, which also bounds "expand all" on hostile or self-referencing values. |
| `searchable` | `boolean` | `true` | Shows the search box. |
| `showToolbar` | `boolean` | `true` | Shows the toolbar with search and expand/collapse buttons. |
| `caseSensitive` | `boolean` | `false` | Match case when searching. |
| `height` | `string` | `'24rem'` | Maximum height of the tree (any CSS length); the tree scrolls inside it. |
| `rowHeight` | `number` | `26` | Height of one row in pixels. |
| `ariaLabel` | `string` |  | Accessible name of the tree. |
| `texts` | `Partial<TngJsonViewerTexts>` | `{}` | Overrides any of the texts the viewer shows. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `unknown` | `undefined` | The JSON value to show. Two-way: edits made in edit mode are written back as a new value. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(copied)` | `TngJsonCopy` | Emits after text was copied (value or path). |
| `(edited)` | `TngJsonEdit` | Emits after an edit, an added entry or a removed entry. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `expandAll` | `(): void` | Opens every container (up to `maxDepth` and an internal node limit). |
| `collapseAll` | `(): void` | Closes every container except the root. |
| `step` | `(dir: 1 \| -1): void` | Jumps to the next (1) or previous (-1) search match, opening its parents. |

## Accessibility and keyboard

- The tree uses `role="tree"` and `treeitem` with `aria-level`, `aria-expanded`, `aria-posinset` and `aria-setsize`. Only one row is a tab stop (roving tabindex).
- Up and Down move between rows, Home and End jump to the first and last, Page Up and Page Down move by a screen. Right opens a node or steps into it, Left closes it or steps to its parent. Enter or Space toggles, `*` opens all siblings.
- `c` copies the value of the row, `p` copies its path (for example `$.items[0].name`). The result is announced in a live region.
- Edit mode: F2 or Enter edits a scalar (a JSON literal, so strings keep their quotes and the type can change), Enter saves, Escape cancels, Delete removes the row. Invalid input stays in the box with an error message.
- Search: type in the box, Enter and Shift+Enter move to the next and previous match; parents of a match open by themselves.
- Rows that are not in the DOM are reached by scrolling or by the keyboard, which scrolls to them. Colours come from `--tng-*` tokens, with a dark palette that follows the theme.
- TngJsonViewer: A collapsible JSON tree with type-coloured values, search, copy value and path, keyboard navigation and an optional edit mode.

## Related

- [Filter builder](https://tesserang.dev/components/filter-builder.md): An and/or rule editor that builds a query for a grid or an API.
- [Mind map](https://tesserang.dev/components/mind-map.md): A branching map of ideas you can expand, collapse and edit.
- [Spreadsheet](https://tesserang.dev/components/spreadsheet.md): Cells with ranges, copy and paste, fill handle and formulas.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.

---

Source of truth: https://tesserang.dev/json-viewer (this file is generated by `tools/gen-llm.mjs`).
