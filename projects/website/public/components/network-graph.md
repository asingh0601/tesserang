# Network graph

> A force laid out graph of nodes and links with zoom, drag and selection.

- Docs page: https://tesserang.dev/network-graph
- Category: Data
- Selectors: `tng-network-graph`
- Classes: `TngNetworkGraph`
- Import from: `tesserang/viz`

## Overview

Nodes and links laid out by a force simulation, or by the `x` and `y` you give. Groups get a colour and a shape, links can be directed and weighted, and the graph pans, zooms, drags, selects and searches. Small graphs are drawn as SVG, large ones on a canvas, with the same inputs.

## When to use

Use network graph when you need this: a force laid out graph of nodes and links with zoom, drag and selection.

## When not to use

If this is not quite what you need, look at: [Flow editor](https://tesserang.dev/components/flow-editor.md) (drag nodes and connect them with edges: diagrams and workflows); [Gantt chart](https://tesserang.dev/components/gantt.md) (drag to plan: dependencies, progress, milestones and three zoom scales); [Tree](https://tesserang.dev/components/tree.md) (expandable hierarchy with single, multiple and checkbox selection); [Chart](https://tesserang.dev/components/chart.md) (bar, line, area, pie, doughnut and radar charts that follow your theme).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngNetworkGraph } from 'tesserang/viz';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-network-graph [nodes]="people" [links]="friendships" [(selected)]="picked" ariaLabel="Friendships" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngNetworkGraph } from 'tesserang/viz';

@Component({
  selector: 'app-example',
  imports: [TngNetworkGraph],
  template: `
    <tng-network-graph [nodes]="people" [links]="friendships" [(selected)]="picked" ariaLabel="Friendships" />
  `,
})
export class Example {
  protected readonly picked = signal<any>(null); // set the initial value
  protected readonly people = []; // your data
  protected readonly friendships = []; // your data
}
```

## More examples

### Teams, groups and directed links

```html
<tng-network-graph
  [nodes]="people"
  [links]="mentoring"
  [directed]="true"
  [(selected)]="picked"
  ariaLabel="Who mentors whom"
  (nodeClick)="clicked.set($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngGraphLink, TngGraphNode, TngNetworkGraph, TngNetworkGraphNodeEvent } from 'tesserang/viz';

@Component({
  imports: [TngNetworkGraph],
  template: `<!-- the HTML tab -->`,
})
export class Team {
  picked = signal<string[]>([]);
  clicked = signal<TngNetworkGraphNodeEvent | null>(null);

  // Nodes of one group share a colour and a shape; size is relative.
  people: TngGraphNode[] = [
    { id: 'Ada', group: 'Engineering', size: 2.2 },
    { id: 'Bo', group: 'Engineering' },
    { id: 'Fay', group: 'Design', size: 1.6 },
  ];
  // Links refer to node ids. weight makes a link thicker and pulls its nodes closer.
  mentoring: TngGraphLink[] = [
    { source: 'Ada', target: 'Bo', weight: 3 },
    { source: 'Ada', target: 'Fay', weight: 4 },
  ];
}
```

### Static layout with your own positions and link labels

```html
<tng-network-graph [nodes]="servers" [links]="traffic" layout="static"
  [directed]="true" [height]="300" ariaLabel="Network topology" />
```

```ts
// layout="static" uses x and y of every node (nodes without them are placed on a spiral).
servers: TngGraphNode[] = [
  { id: 'web', label: 'Web', group: 'Edge', x: 0, y: 0 },
  { id: 'api', label: 'API', group: 'Service', x: 170, y: -60 },
  { id: 'db', label: 'Database', group: 'Data', x: 340, y: -60 },
];
traffic: TngGraphLink[] = [
  { source: 'web', target: 'api', label: 'HTTPS', weight: 4 },
  { source: 'api', target: 'db', label: 'SQL', weight: 3 },
];
// Link labels appear when you zoom in.
```

### Two thousand nodes on a canvas

```html
<tng-network-graph
  [nodes]="big().nodes"
  [links]="big().links"
  [showMinimap]="true"
  [height]="460"
  (layoutEnd)="layoutDone.set(true)" />
```

```ts
// renderer="auto" draws SVG up to canvasThreshold nodes (default 400) and a canvas above it.
// Force the choice with renderer="svg" or renderer="canvas".
// Repulsion is computed on a grid, so 2,000 nodes and 3,000 links stay interactive.
big = signal(generate(2000, 3000));
layoutDone = signal(false);
```

### Several selections, pinned nodes and the methods

```html
<tng-network-graph #g [nodes]="people" [links]="mentoring"
  selectionMode="multiple" [(selected)]="many" (nodeMove)="moved.set($event)" />

<button (click)="graph().fit()">Fit</button>
<button (click)="graph().reheat()">Shake layout</button>
<button (click)="graph().focusNode('Rae')">Go to Rae</button>
```

```ts
graph = viewChild.required<TngNetworkGraph>('g');
many = signal<string[]>([]);
moved = signal<TngNetworkGraphMove | null>(null);

// A dragged node is pinned where you drop it and nodeMove tells you where.
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngNetworkGraph (`tng-network-graph`)

Import: `import { TngNetworkGraph } from 'tesserang/viz';`

A network of nodes and links laid out by a force simulation (or by the x and y you give). Nodes of one group share a colour and a shape. Drag a node to pin it, drag the background to pan, pinch or Ctrl and scroll to zoom, click to select. Up to `canvasThreshold` nodes it draws SVG, above that a canvas, with the same API. Keyboard: arrows walk along links, Enter selects, + and - zoom, 0 fits. A hidden table lists every node with its neighbours for screen readers.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `nodes` | `TngGraphNode[]` | `[]` | The nodes. Give each a unique `id`; `group`, `size`, `label` and `x`/`y` are optional. |
| `links` | `TngGraphLink[]` | `[]` | The links, by node id. Links to unknown nodes are ignored. |
| `directed` | `boolean` | `false` | Draws arrow heads on links that do not set `directed` themselves. |
| `layout` | `'force' \| 'static'` | `'force'` | `force` lays nodes out with the simulation; `static` uses the x and y of the nodes (nodes without them are placed on a spiral). |
| `renderer` | `'auto' \| 'svg' \| 'canvas'` | `'auto'` | `auto` draws SVG up to `canvasThreshold` nodes and a canvas above; or force one of them. |
| `canvasThreshold` | `number` | `400` | Number of nodes above which `auto` switches from SVG to canvas. |
| `linkDistance` | `number` | `42` | Distance a link tries to reach, in graph units. |
| `repulsion` | `number` | `70` | How hard nodes push each other away. |
| `gravity` | `number` | `0.04` | Pull of every node towards the centre. |
| `animate` | `boolean` | `true` | Set to false to place nodes at once instead of animating the layout (reduced motion does this on its own). |
| `selectionMode` | `'none' \| 'single' \| 'multiple'` | `'single'` | Whether a click selects one node, several, or none. |
| `wheelZoom` | `'ctrl' \| 'always' \| 'off'` | `'ctrl'` | `ctrl` zooms with Ctrl and scroll (and pinch), so the page still scrolls; `always` zooms with every wheel turn; `off` never. |
| `minZoom` | `number` | `0.05` | Smallest zoom factor. |
| `maxZoom` | `number` | `8` | Largest zoom factor. |
| `labels` | `'auto' \| 'always' \| 'never'` | `'auto'` | When node names are drawn: `auto` for small graphs and when zoomed in, always, or only for the hovered node. |
| `showLinkLabels` | `boolean` | `true` | Draws the label of a link when the graph is zoomed in (SVG only). |
| `showToolbar` | `boolean` | `true` | Shows the zoom buttons and the search box. |
| `searchable` | `boolean` | `true` | Shows the search box in the toolbar. |
| `showLegend` | `boolean` | `true` | Shows the list of groups with their colour and shape. |
| `showMinimap` | `boolean` | `false` | Shows a small overview map of the whole graph. |
| `tableVisible` | `boolean` | `false` | Shows the table of nodes on screen instead of only for screen readers. |
| `tableLimit` | `number` | `300` | Largest number of rows of the table of nodes. |
| `height` | `number` | `420` | Height of the graph in pixels. |
| `ariaLabel` | `string` | `''` | Accessible name of the graph. |
| `palette` | `readonly string[]` | `TNG_VIZ_PALETTE` | Colours of the groups, in order; defaults to the theme's visualisation palette. |
| `texts` | `Partial<TngNetworkGraphTexts>` | `{}` | Overrides any of the texts, for translation. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(selected)]` | `string[]` | `[]` | Ids of the selected nodes. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(nodeClick)` | `TngNetworkGraphNodeEvent` | Fires when a node is clicked or selected with Enter. |
| `(nodeMove)` | `TngNetworkGraphMove` | Fires when the user lets go of a dragged node, which is then pinned. |
| `(layoutEnd)` | `void` | Fires when the layout has cooled down and stopped. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `fit` | `(): void` | Zooms and pans so that the whole graph is visible. |
| `zoomIn` | `(): void` | Zooms in one step around the middle of the graph. |
| `zoomOut` | `(): void` | Zooms out one step around the middle of the graph. |
| `focusNode` | `(id: string): boolean` | Centres the view on the node with this id, zooms in if needed and moves the keyboard position to it; returns false for an unknown id. |
| `reheat` | `(): void` | Heats the layout up again so that nodes move into a better place after you changed something. |

## Accessibility and keyboard

- The graph is one tab stop. Arrow keys walk along links to the connected node that lies in that direction; Page Up, Page Down, Home and End visit every node, so unconnected nodes are reachable too. Enter or Space selects, `+` and `-` zoom, `0` fits the view, `P` pins or unpins, Alt with the arrows pans, Escape clears the selection.
- Every move is announced in a live region, for example Ada, group Engineering, 3 connections: Bo, Cy, Di. A table that lists each node, its group and the nodes it links to (and from, for directed links) is always in the page for screen readers; `tableVisible` shows it on screen.
- Colour is never the only cue: each group also has its own shape, shown in the legend, and selected, searched and focused nodes get outlines.
- The wheel only zooms with Ctrl (or a trackpad pinch), so the page keeps scrolling; `wheelZoom="always"` changes that. On touch one finger drags a node or the background and two fingers pinch, so a tall graph can trap a swipe: keep it shorter than the screen.
- With `prefers-reduced-motion` (or `[animate]="false"`) the layout is settled at once instead of animating. Colours come from the `--tng-*` tokens and the visualisation palette, so dark mode follows the theme.
- Every text is replaceable through the `texts` input.
- TngNetworkGraph: Keyboard: arrows walk along links, Enter selects, + and - zoom, 0 fits.
- TngNetworkGraph: A hidden table lists every node with its neighbours for screen readers.

## Related

- [Flow editor](https://tesserang.dev/components/flow-editor.md): Drag nodes and connect them with edges: diagrams and workflows.
- [Gantt chart](https://tesserang.dev/components/gantt.md): Drag to plan: dependencies, progress, milestones and three zoom scales.
- [Tree](https://tesserang.dev/components/tree.md): Expandable hierarchy with single, multiple and checkbox selection.
- [Chart](https://tesserang.dev/components/chart.md): Bar, line, area, pie, doughnut and radar charts that follow your theme.

---

Source of truth: https://tesserang.dev/network-graph (this file is generated by `tools/gen-llm.mjs`).
