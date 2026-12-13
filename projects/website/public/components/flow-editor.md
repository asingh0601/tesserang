# Flow editor

> Drag nodes and connect them with edges: diagrams and workflows.

- Docs page: https://tesserang.dev/flow-editor
- Category: Data
- Selectors: `tng-flow-editor`
- Classes: `TngFlowEditor`
- Import from: `tesserang/diagrams`

## Overview

Nodes and edges you can arrange and wire up: workflows, pipelines, state machines. Nodes are HTML, edges are SVG, and there is nothing to install besides the library. Drag the background to pan, hold `Ctrl` and scroll or pinch to zoom, drag from a dot on the right of a node to a dot on the left of another to connect them.

## When to use

Use flow editor when you need this: drag nodes and connect them with edges: diagrams and workflows.

## When not to use

If this is not quite what you need, look at: [Email builder](https://tesserang.dev/components/email-builder.md) (drag and drop blocks to design an email and export email safe HTML); [Network graph](https://tesserang.dev/components/network-graph.md) (a force laid out graph of nodes and links with zoom, drag and selection); [Filter builder](https://tesserang.dev/components/filter-builder.md) (an and/or rule editor that builds a query for a grid or an API); [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md) (four more chart types drawn as SVG without a chart library).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngFlowEditor } from 'tesserang/diagrams';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-flow-editor #flow [(nodes)]="nodes" [edges]="edges" [readonly]="true" [minimap]="true" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngFlowEditor } from 'tesserang/diagrams';

@Component({
  selector: 'app-example',
  imports: [TngFlowEditor],
  template: `
    <tng-flow-editor #flow [(nodes)]="nodes" [edges]="edges" [readonly]="true" [minimap]="true" />
  `,
})
export class Example {
  protected readonly nodes = signal<any>(null); // set the initial value
  protected readonly edges = []; // your data
}
```

## More examples

### Approval workflow

```html
<tng-flow-editor
  [(nodes)]="nodes"
  [(edges)]="edges"
  [minimap]="true"
  [grid]="20"
  ariaLabel="Invoice approval workflow"
  (connect)="log.set('connect ' + $event.source + ' to ' + $event.target)"
  (nodeClick)="log.set('clicked ' + $event.label)"
  (selectionChange)="selection.set($event)"
/>
```

```ts
import { signal } from '@angular/core';
import { TngFlowEdge, TngFlowEditor, TngFlowNode } from 'tesserang/diagrams';

nodes = signal<TngFlowNode[]>([
  { id: 'submit', x: 0, y: 120, label: 'Invoice submitted', icon: 'file', type: 'input' },
  { id: 'check', x: 280, y: 120, label: 'Amount over 5,000?', icon: 'zap',
    ports: { inputs: [{ id: 'in' }], outputs: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }] } },
  { id: 'manager', x: 580, y: 20, label: 'Manager approval', icon: 'user' },
  { id: 'auto', x: 580, y: 240, label: 'Auto approve', icon: 'check' },
  { id: 'pay', x: 880, y: 130, label: 'Schedule payment', icon: 'download', type: 'output' },
]);
edges = signal<TngFlowEdge[]>([
  { id: 'e1', source: 'submit', target: 'check' },
  { id: 'e2', source: 'check', sourcePort: 'yes', target: 'manager', label: 'Yes' },
  { id: 'e3', source: 'check', sourcePort: 'no', target: 'auto', label: 'No' },
  { id: 'e4', source: 'manager', target: 'pay', animated: true },
  { id: 'e5', source: 'auto', target: 'pay' },
]);
```

### Custom node template

```html
<tng-flow-editor [(nodes)]="steps" [(edges)]="edges" defaultEdgeType="step" background="grid">
  <ng-template #node let-node let-selected="selected">
    <div class="step" [class.step--on]="selected">
      <span class="step__kind">{{ node.data.kind }}</span>
      <strong>{{ node.label }}</strong>
      <small>{{ node.data.owner }}</small>
    </div>
  </ng-template>
</tng-flow-editor>
```

```ts
// Ports are always drawn by the editor, the template only fills the box.
steps = signal<TngFlowNode<{ kind: string; owner: string }>[]>([
  { id: 'qty', x: 0, y: 150, width: 170, height: 76, label: 'Quantity',
    data: { kind: 'number', owner: 'Sales' }, type: 'input' },
  // ...
]);
```

### Read only with automatic layout

```html
<button (click)="arrange('LR')">Left to right</button>
<button (click)="arrange('TB')">Top to bottom</button>
<tng-flow-editor #flow [(nodes)]="nodes" [edges]="edges" [readonly]="true" [minimap]="true" />
```

```ts
import { tngLayoutFlow } from 'tesserang/diagrams';

arrange(direction: 'LR' | 'TB') {
  // Returns new nodes; the edges may contain cycles (smoke -> build here).
  this.nodes.set(tngLayoutFlow(this.nodes(), this.edges, { direction }));
  queueMicrotask(() => this.flow().fitView());
}
```

### Validating connections

```html
<tng-flow-editor [(nodes)]="nodes" [(edges)]="edges" [isValidConnection]="rule" />
```

```ts
import { TngFlowConnection, TngFlowEdge } from 'tesserang/diagrams';

// Self loops and duplicate edges are always refused; this adds two rules.
rule = (c: TngFlowConnection, ctx: { edges: readonly TngFlowEdge[] }) =>
  c.sourcePort === c.targetPort &&
  !ctx.edges.some((e) => e.target === c.target && e.targetPort === c.targetPort);
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngFlowEditor (`tng-flow-editor`)

Import: `import { TngFlowEditor } from 'tesserang/diagrams';`

A node and edge diagram editor: nodes are HTML, edges are SVG, nothing else is needed. Drag the background to pan, Ctrl and wheel or pinch to zoom, drag nodes to move them, drag from an output port to an input port to connect. Shift and drag on the background selects with a box; Ctrl or Shift click adds to the selection. Keyboard: Tab to a node, arrows move it, Space toggles its selection, Enter starts a connection (Tab picks the target, Enter confirms, Escape cancels), E selects the next connection of the node, Delete removes the selection, Ctrl+Z and Ctrl+Y undo and redo, Ctrl+D duplicates, Ctrl+C and Ctrl+V copy and paste, Ctrl+A selects all, plus and minus zoom.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `readonly` | `boolean` | `false` | Shows the diagram only: no moving, connecting, deleting or undo; panning, zooming and selecting still work. |
| `grid` | `number` | `0` | Snap size in diagram units for moving nodes (0 turns snapping off). Arrow keys move by this size (10 when off). |
| `minimap` | `boolean` | `false` | Shows the mini-map. |
| `controls` | `boolean` | `true` | Shows the controls panel (zoom, fit, lock, undo and redo). |
| `background` | `'dots' \| 'grid' \| 'none'` | `'dots'` | Canvas background pattern. |
| `minZoom` | `number` | `0.2` | Smallest zoom. |
| `maxZoom` | `number` | `2` | Largest zoom. |
| `isValidConnection` | `TngFlowConnectionValidator` | `null` | Your own connection check. Return `false` to refuse; self loops and duplicate edges are always refused. |
| `defaultEdgeType` | `TngFlowEdgeType` | `'bezier'` | The shape of edges made by connecting and of edges without a `type`. |
| `historyLimit` | `number` | `100` | How many steps undo remembers. |
| `fitOnInit` | `boolean` | `true` | Fits the diagram into view once it is first shown. |
| `ariaLabel` | `string` | `''` | Accessible name of the canvas. |
| `labels` | `Partial<TngFlowLabels>` | `{}` | Texts, merged over the English defaults (for translation). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(nodes)]` | `TngFlowNode[]` | `[]` | The nodes. Two-way: `[(nodes)]` keeps your array in step with drags, deletes and pastes (each change is a new array). |
| `[(edges)]` | `TngFlowEdge[]` | `[]` | The edges. Two-way, like `nodes`. |
| `[(viewport)]` | `TngFlowViewport` | `{ x: 0, y: 0, zoom: 1 }` | Pan and zoom. Two-way. |
| `[(locked)]` | `boolean` | `false` | Locks editing from the controls panel (moving, connecting, deleting); panning, zooming and selecting still work. Two-way. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(connect)` | `TngFlowConnection` | Emits the connection a user made (the edge is added for you). |
| `(nodeClick)` | `TngFlowNode` | Emits the node a user clicked or tapped (not at the end of a drag). |
| `(edgeClick)` | `TngFlowEdge` | Emits the edge a user clicked. |
| `(selectionChange)` | `TngFlowSelection` | Emits the ids of the selected nodes and edges whenever the selection changes. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#node` | `ng-template` | Template for a node's content: `<ng-template #node let-node let-selected="selected">`. Ports stay drawn by the editor. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `zoomIn` | `(): void` | Zooms in by one step around the centre. |
| `zoomOut` | `(): void` | Zooms out by one step around the centre. |
| `fitView` | `(): void` | Pans and zooms so that every node is visible. |
| `undo` | `(): void` | Steps back one change. |
| `redo` | `(): void` | Steps forward one change. |
| `selectAll` | `(): void` | Selects every node. |
| `clearSelection` | `(): void` | Clears the selection. |
| `deleteSelection` | `(): void` | Deletes the selected nodes and edges, and the edges of deleted nodes. |
| `duplicateSelection` | `(): void` | Copies the selected nodes (and the edges between them) and adds the copies, selected, offset a little. |
| `copySelection` | `(): void` | Copies the selection to the editor's own clipboard. |
| `paste` | `(): void` | Pastes the copied nodes, offset a little more each time. |
| `autoLayout` | `(direction: TngFlowDirection = 'LR'): void` | Arranges all nodes with the layered layout and fits them into view. |

## Accessibility and keyboard

- Every node is a tab stop with a name. With a node focused, the arrow keys move it by the grid step (10 without a grid; hold `Shift` for five times that) and `Space` toggles its selection. `Enter` starts a connection: `Tab` and `Shift`+`Tab` walk through the nodes that accept it (the target is outlined and a preview line is drawn), `Enter` connects and `Escape` cancels. `E` selects the next edge of the node so that `Delete` can remove it. On the canvas itself the arrows pan. Every action is announced in a polite live region, and all texts can be replaced with the `labels` input. With `readonly` or after locking from the controls, editing keys do nothing but panning, zooming and selecting remain.
- TngFlowEditor: Keyboard: Tab to a node, arrows move it, Space toggles its selection, Enter starts a connection (Tab picks the target, Enter confirms, Escape cancels), E selects the next connection of the node, Delete removes the selection, Ctrl+Z and Ctrl+Y undo and redo, Ctrl+D duplicates, Ctrl+C and Ctrl+V copy and paste, Ctrl+A selects all, plus and minus zoom.

## Related

- [Email builder](https://tesserang.dev/components/email-builder.md): Drag and drop blocks to design an email and export email safe HTML.
- [Network graph](https://tesserang.dev/components/network-graph.md): A force laid out graph of nodes and links with zoom, drag and selection.
- [Filter builder](https://tesserang.dev/components/filter-builder.md): An and/or rule editor that builds a query for a grid or an API.
- [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md): Four more chart types drawn as SVG without a chart library.

---

Source of truth: https://tesserang.dev/flow-editor (this file is generated by `tools/gen-llm.mjs`).
