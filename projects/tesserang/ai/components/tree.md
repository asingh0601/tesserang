# Tree

> Expandable hierarchy with single, multiple and checkbox selection.

- Docs page: https://tesserang.dev/tree
- Category: Data
- Selectors: `tng-tree`
- Classes: `TngTree`
- Import from: `tesserang`

## Overview

Hierarchical data with expand and collapse, single, multiple or checkbox selection (parents show a partial state) and full keyboard support: up and down, Right to expand, Left to collapse or go to the parent, Home, End, Enter or Space, and * to expand siblings.

## When to use

Use `tng-tree` for an expandable hierarchy with single, multiple or checkbox selection.

## When not to use

If this is not quite what you need, look at: [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Network graph](https://tesserang.dev/components/network-graph.md) (a force laid out graph of nodes and links with zoom, drag and selection); [File manager](https://tesserang.dev/components/file-manager.md) (folders, breadcrumbs, upload, rename, delete and preview of files); [Flow editor](https://tesserang.dev/components/flow-editor.md) (drag nodes and connect them with edges: diagrams and workflows).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTree } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-tree #tree [value]="nodes" selectionMode="single" [(selection)]="selected" ariaLabel="Project files" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngTree } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngTree],
  template: `
    <tng-tree #tree [value]="nodes" selectionMode="single" [(selection)]="selected" ariaLabel="Project files" />
  `,
})
export class Example {
  protected readonly selected = signal<any>(null); // set the initial value
  protected readonly nodes = []; // your data
}
```

## More examples

### Single selection

```html
<tng-tree #tree [value]="nodes" selectionMode="single" [(selection)]="selected" ariaLabel="Project files" />

nodes: TngTreeNode[] = [
  { label: 'src', icon: 'folder', expanded: true, children: [{ label: 'main.ts', icon: 'file' }] },
  { label: 'package.json', icon: 'file' },
];
```

### Checkbox selection

```html
<tng-tree [value]="nodes" selectionMode="checkbox" [(selection)]="checked" />
```

### Custom node template

```html
<tng-tree [value]="nodes">
  <ng-template #node let-node>
    <strong>{{ node.label }}</strong>
    @if (node.children) { <span>{{ node.children.length }}</span> }
  </ng-template>
</tng-tree>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngTree (`tng-tree`)

Import: `import { TngTree } from 'tesserang';`

A tree with expand and collapse, single, multiple or checkbox selection and keyboard navigation (arrows, Home, End, Enter or Space, `*` expands siblings). Supply `<ng-template #node let-node>` to render a node's content yourself.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `TngTreeNode[]` | `[]` | The tree nodes to display. |
| `selectionMode` | `TngTreeSelectionMode` | `null` | Selection behaviour: single, multiple, checkbox or null for none (default). |
| `ariaLabel` | `string` |  | Accessible name of the tree. |
| `emptyMessage` | `string` | `'No items'` | Text shown when there is nothing to display. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(selection)]` | `TngTreeNode \| TngTreeNode[]` | `null` | The selected node (single), or the selected nodes (multiple and checkbox). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(nodeExpand)` | `TngTreeNode` | Emits the node when the user expands it. |
| `(nodeCollapse)` | `TngTreeNode` | Emits the node when the user collapses it. |
| `(nodeSelect)` | `TngTreeNode` | Emits the node when it becomes selected. |
| `(nodeUnselect)` | `TngTreeNode` | Emits the node when it is deselected. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#node` | `ng-template` | Template for each node's label. Context: `$implicit` is the node, `level` its depth. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `expand` | `(n: TngTreeNode): void` | ---- expansion ---- |
| `collapse` | `(n: TngTreeNode): void` |  |
| `toggle` | `(n: TngTreeNode): void` |  |
| `expandAll` | `(): void` |  |
| `collapseAll` | `(): void` |  |

## Accessibility and keyboard

- TngTree: A tree with expand and collapse, single, multiple or checkbox selection and keyboard navigation (arrows, Home, End, Enter or Space, `*` expands siblings).

## Gotchas

- `value` is a `TngTreeNode[]`; `selectionMode` is null (none), single, multiple or checkbox, and `selection` is a model.

## Related

- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Network graph](https://tesserang.dev/components/network-graph.md): A force laid out graph of nodes and links with zoom, drag and selection.
- [File manager](https://tesserang.dev/components/file-manager.md): Folders, breadcrumbs, upload, rename, delete and preview of files.
- [Flow editor](https://tesserang.dev/components/flow-editor.md): Drag nodes and connect them with edges: diagrams and workflows.

---

Source of truth: https://tesserang.dev/tree (this file is generated by `tools/gen-llm.mjs`).
