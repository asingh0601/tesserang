# Mind map

> A branching map of ideas you can expand, collapse and edit.

- Docs page: https://tesserang.dev/mind-map
- Category: Data
- Selectors: `tng-mind-map`
- Classes: `TngMindMap`
- Import from: `tesserang/viz`

## Overview

A branching map of ideas around a centre. Expand and collapse branches, pan and zoom, and edit in place with the keyboard or the mouse: rename, add, delete, drag a node onto another to move it, undo and redo.

## When to use

Use mind map when you need this: a branching map of ideas you can expand, collapse and edit.

## When not to use

If this is not quite what you need, look at: [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md) (four more chart types drawn as SVG without a chart library); [JSON viewer and editor](https://tesserang.dev/components/json-viewer.md) (browse and edit JSON as a collapsible tree with search, copy and path display); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Flow editor](https://tesserang.dev/components/flow-editor.md) (drag nodes and connect them with edges: diagrams and workflows).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngMindMap } from 'tesserang/viz';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-mind-map [root]="outline" mode="right" [readonly]="true" [height]="360"
  [labels]="{ tree: 'Course outline' }" />
```

```ts
import { Component } from '@angular/core';
import { TngMindMap } from 'tesserang/viz';

@Component({
  selector: 'app-example',
  imports: [TngMindMap],
  template: `
    <tng-mind-map [root]="outline" mode="right" [readonly]="true" [height]="360"
    [labels]="{ tree: 'Course outline' }" />
  `,
})
export class Example {
  protected readonly outline = []; // your data
}
```

## More examples

### Editable map, balanced around the centre

```html
<tng-mind-map [(root)]="plan" [height]="480" (nodeSelect)="selected.set($event.text)" />
```

```ts
import { TngMindMap, TngMindNode } from 'tesserang/viz';

@Component({ imports: [TngMindMap], /* ... */ })
export class Demo {
  selected = signal('none');
  plan = signal<TngMindNode>({
    id: 'launch',
    text: 'Product launch',
    children: [
      { id: 'mk', text: 'Marketing', children: [{ id: 'mk1', text: 'Landing page' }] },
      { id: 'pr', text: 'Product', collapsed: true, children: [/* ... */] },
    ],
  });
}
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngMindMap (`tng-mind-map`)

Import: `import { TngMindMap } from 'tesserang/viz';`

A mind map: a branching tree of ideas drawn around a central idea. Branches expand and collapse, the map pans and zooms (drag, wheel, buttons), and ideas are edited in place: F2 or double click renames, Tab adds a child, Enter adds a sibling, Delete removes, dragging a node onto another moves it, Ctrl+arrows move it from the keyboard. It follows the ARIA tree pattern: arrow keys walk the tree and the changes are announced.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `mode` | `TngMindLayoutMode` | `'balanced'` | Grow branches to both sides of the centre (`balanced`), or only to the right or left. |
| `readonly` | `boolean` | `false` | Turns editing off; the map can still be explored, panned and collapsed. |
| `height` | `number` | `520` | Height of the map in pixels. |
| `nodeHeight` | `number` | `36` | Height of one node in pixels. |
| `levelGap` | `number` | `48` | Horizontal space between a node and its children in pixels. |
| `siblingGap` | `number` | `10` | Vertical space between sibling branches in pixels. |
| `maxNodeWidth` | `number` | `220` | Widest a node may be in pixels; longer text is cut off with an ellipsis. |
| `wheelZoom` | `boolean` | `true` | Zooms with the mouse wheel when true. |
| `labels` | `Partial<TngMindMapLabels>` | `{}` | Replaces any of the built-in English texts. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(root)]` | `TngMindNode` | `{ id: 'root', text: 'Central idea', children: [] }` | The tree of ideas. Edits produce a new tree and write it back (two-way binding with `[(root)]`). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(nodeSelect)` | `TngMindNode` | Fires when a node becomes the selected one. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `undo` | `(): void` | Undoes the last edit. |
| `redo` | `(): void` | Repeats the last undone edit. |
| `select` | `(id: string): void` | Selects a node and moves focus to it. |
| `fit` | `(): void` | Scales and centres the whole map in the view. |
| `zoomIn` | `(): void` | Zooms in around the centre of the view. |
| `zoomOut` | `(): void` | Zooms out around the centre of the view. |
| `expandAll` | `(): void` | Expands every branch. |
| `collapseAll` | `(): void` | Collapses every branch below the first level. |
| `startEdit` | `(id: string): void` | Starts renaming a node in place. |
| `commitEdit` | `(id: string, refocus: boolean): void` | Ends the rename of a node and keeps the text. |
| `addChild` | `(parentId: string = this.selectedId() \|\| this.root().id): void` | Adds a child below a node (the selected one by default) and starts renaming it. |
| `addSibling` | `(id: string = this.selectedId() \|\| this.root().id): void` | Adds a sibling after a node (the selected one by default); the root gets a child instead. |
| `remove` | `(id: string = this.selectedId()): void` | Removes a node (the selected one by default). The root cannot be removed. |

## Accessibility and keyboard

- The map is an ARIA `tree`; each idea is a `treeitem` with level, position, size, `aria-expanded` and `aria-selected`. One node is in the tab order.
- Every change (add, rename, remove, move, expand, collapse, undo, redo) is announced in a polite live region; all texts can be replaced with `[labels]`.
- Touch: one finger pans (nodes cannot be dragged on touch; use the keys or a mouse to move them). The map is fitted to its box on load and when the box is resized, so it fills a 390 px screen.
- **Arrow keys** walk the tree: Up and Down between siblings; the key that points away from the centre opens a collapsed node and then enters its children; the other one collapses, then goes to the parent. Home selects the centre.
- **F2** or double click renames; Enter saves, Escape cancels. **Tab** adds a child, **Enter** adds a sibling (a child on the centre), **Delete** removes a branch (never the centre).
- **Escape** moves focus to the toolbar, so keyboard users can leave the map forward: Tab is used for adding children while editing is on. Shift+Tab leaves backward.
- TngMindMap: Branches expand and collapse, the map pans and zooms (drag, wheel, buttons), and ideas are edited in place: F2 or double click renames, Tab adds a child, Enter adds a sibling, Delete removes, dragging a node onto another moves it, Ctrl+arrows move it from the keyboard.
- TngMindMap: It follows the ARIA tree pattern: arrow keys walk the tree and the changes are announced.

## Related

- [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md): Four more chart types drawn as SVG without a chart library.
- [JSON viewer and editor](https://tesserang.dev/components/json-viewer.md): Browse and edit JSON as a collapsible tree with search, copy and path display.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Flow editor](https://tesserang.dev/components/flow-editor.md): Drag nodes and connect them with edges: diagrams and workflows.

---

Source of truth: https://tesserang.dev/mind-map (this file is generated by `tools/gen-llm.mjs`).
