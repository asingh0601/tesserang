# Timeline, org chart, data view

> Timelines, organisation charts, meters, list or grid views and tree tables.

- Docs page: https://tesserang.dev/data-display
- Category: Data
- Selectors: `tng-timeline`, `tng-organization-chart`, `tng-meter-group`, `tng-data-view`, `tng-tree-table`
- Classes: `TngTimeline`, `TngOrganizationChart`, `TngMeterGroup`, `TngDataView`, `TngTreeTable`
- Import from: `tesserang`, `tesserang/diagrams`

## Overview

Components for showing structured data: events along a line, a hierarchy as boxes and connectors, parts of a whole, a collection as list or cards, and a tree with columns.

## When to use

Use timeline, org chart, data view when you need this: timelines, organisation charts, meters, list or grid views and tree tables.

## When not to use

If this is not quite what you need, look at: [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export); [Chart](https://tesserang.dev/components/chart.md) (bar, line, area, pie, doughnut and radar charts that follow your theme); [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md) (reorder lists, move items between two lists, chips, spinners and avatar groups); [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md) (four more chart types drawn as SVG without a chart library).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTimeline, TngMeterGroup, TngDataView, TngTreeTable } from 'tesserang';
import { TngOrganizationChart } from 'tesserang/diagrams';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-timeline [value]="events" layout="horizontal" align="bottom">
  <ng-template #content let-e><strong>{{ e.title }}</strong></ng-template>
</tng-timeline>
```

```ts
import { Component } from '@angular/core';
import { TngTimeline } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngTimeline],
  template: `
    <tng-timeline [value]="events" layout="horizontal" align="bottom">
    <ng-template #content let-e><strong>{{ e.title }}</strong></ng-template>
    </tng-timeline>
  `,
})
export class Example {
  protected readonly events = []; // your data
}
```

## More examples

### Alternating vertical timeline

```html
<tng-timeline [value]="events" align="alternate" />

events: TngTimelineEvent[] = [
  { title: 'Ordered', date: '09 Dec 10:12', description: 'Payment received', marker: '1' },
  { title: 'Delivered', date: '12 Dec 13:30', color: 'var(--tng-success)' },
];
```

### Selectable, collapsible chart

```html
<tng-organization-chart [value]="org" selectionMode="single" [(selection)]="picked" />

org: TngOrgNode[] = [
  { label: 'Dana Whitfield', subtitle: 'Chief executive', children: [{ label: 'Omar Haddad', subtitle: 'Engineering' }] },
];
```

### Toolbar, search, collapsed state and tree keys

```html
<tng-organization-chart
  [value]="org" [(collapsedIds)]="collapsed"
  showToolbar searchable keyNav="tree" selectionMode="single" />
```

```ts
collapsed = signal<string[] | null>(null); // node ids; nodes without an id use their position, such as '0-1'

// from code: @ViewChild / viewChild(TngOrganizationChart)
chart.expandAll();
chart.collapseAll();
chart.goToMatch(1);
```

### Zoom, pan, fit to width and a list on phones

```html
<tng-organization-chart [value]="org" showToolbar zoomable [layoutBelow]="480" />
<!-- fitWidth scales the chart down to the available width; wheelZoom: 'ctrl' | 'always' | 'off' -->
```

### Export as SVG or PNG

```html
<button (click)="save(chart)">Download PNG</button>
<tng-organization-chart #chart [value]="org" />
```

```ts
async save(chart: TngOrganizationChart) {
  const blob = await chart.exportImage('png'); // or 'svg'; chart.downloadImage('team', 'png') saves it
}
```

### Segments with a legend

```html
<tng-meter-group [value]="usage" [showPercent]="true" />

usage: TngMeterItem[] = [{ label: 'Documents', value: 34 }, { label: 'Photos', value: 26 }];
```

### List and grid with a paginator

```html
<tng-data-view [value]="products" [rows]="4" sortField="name">
  <div header>Products</div>
  <ng-template #listItem let-p>{{ p.name }} {{ p.price }}</ng-template>
  <ng-template #gridItem let-p><div class="card">{{ p.name }}</div></ng-template>
</tng-data-view>
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngTimeline (`tng-timeline`)

Import: `import { TngTimeline } from 'tesserang';`

Events along a line. Vertical or horizontal; the content can sit on the left, right, top, bottom or alternate. Templates: `#content` (the card), `#opposite` (the other side), `#marker` (the dot).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `TngTimelineEvent[]` | `[]` | Events to display, in order. |
| `layout` | `'vertical' \| 'horizontal'` | `'vertical'` | Direction of the timeline: vertical (default) or horizontal. |
| `align` | `'left' \| 'right' \| 'top' \| 'bottom' \| 'alternate'` | `'right'` | Which side the content sits on. `left`/`top` and `right`/`bottom` are interchangeable per layout. |
| `ariaLabel` | `string` | `''` | Accessible name of the timeline. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#content` | `ng-template` | Template for an entry's content. Context: `$implicit` is the entry, `index` its position. |
| `#opposite` | `ng-template` | Template for the opposite side of an entry. Context: `$implicit` is the entry, `index` its position. |
| `#marker` | `ng-template` | Template for an entry's marker. Context: `$implicit` is the entry, `index` its position. |

### TngOrganizationChart (`tng-organization-chart`)

Import: `import { TngOrganizationChart } from 'tesserang/diagrams';`

A top-down organisation chart with connector lines. Nodes can be selected (single or multiple) and collapsed. The focusable element of every node is the `treeitem` itself (role, level, set size, position, expanded and selected state), with a roving tab stop. Keyboard (`keyNav="chart"`, the default): Up goes to the parent, Down to the first child (a collapsed node is expanded first), Left and Right move between siblings; `keyNav="tree"` uses the standard tree keys instead (Up and Down through the visible nodes, Right expands or enters, Left collapses or leaves). In both: Home and End, `*` expands the siblings, Enter or Space selects, `+` and `-` expand and collapse (zoom when `zoomable`). Use `<ng-template #node let-node>` to draw the node box yourself.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `TngOrgNode[]` | `[]` | Root nodes of the chart tree. |
| `selectionMode` | `'single' \| 'multiple'` | `null` | Selection behavior: single, multiple, or null (default) for none. |
| `collapsible` | `boolean` | `true` | Allows nodes with children to be collapsed and expanded when true (default). |
| `ariaLabel` | `string` | `''` | Accessible name of the chart. |
| `expandLabel` | `string` | `'Expand'` | Accessible label of the expand button. |
| `collapseLabel` | `string` | `'Collapse'` | Accessible label of the collapse button. |
| `keyNav` | `TngOrgKeyNav` | `'chart'` | Arrow-key model: `chart` (default, follows the picture) or `tree` (standard tree widget keys). |
| `showToolbar` | `boolean` | `false` | Shows a bar with Expand all and Collapse all (and the zoom controls when `zoomable`). |
| `showHiddenCount` | `boolean` | `true` | Shows a badge with the number of hidden nodes on a collapsed node (default true). |
| `searchable` | `boolean` | `false` | Shows a search box that highlights matches, expands the path to them and jumps between them with Enter. |
| `zoomable` | `boolean` | `false` | Turns on zoom controls, Ctrl+wheel and pinch zoom, drag-to-pan with the mouse and the `+`, `-` and `0` keys. |
| `wheelZoom` | `TngOrgWheelZoom` | `'ctrl'` | Mouse wheel zoom of a zoomable chart: `ctrl` (default, the page still scrolls), `always` or `off`. |
| `minZoom` | `number` | `0.25` | Smallest zoom factor the user can reach. |
| `maxZoom` | `number` | `2` | Largest zoom factor the user can reach. |
| `zoomStep` | `number` | `0.1` | Step of the zoom buttons and keys. |
| `fitWidth` | `boolean` | `false` | Scales the chart down to fit the available width (never up) and keeps fitting when the size changes. |
| `layoutBelow` | `number` | `0` | Below this host width in pixels the chart becomes an indented vertical list. 0 (default) never changes the layout. |
| `toolbarLabel` | `string` | `'Chart tools'` | Label of the toolbar. |
| `expandAllLabel` | `string` | `'Expand all'` | Label of the Expand all button. |
| `collapseAllLabel` | `string` | `'Collapse all'` | Label of the Collapse all button. |
| `zoomInLabel` | `string` | `'Zoom in'` | Label of the zoom in button. |
| `zoomOutLabel` | `string` | `'Zoom out'` | Label of the zoom out button. |
| `zoomResetLabel` | `string` | `'Reset zoom to 100%'` | Label of the button showing the zoom percentage; it resets the zoom to 100%. |
| `fitLabel` | `string` | `'Fit width'` | Label of the fit to width button. |
| `searchLabel` | `string` | `'Search the chart'` | Accessible name of the search box. |
| `searchPlaceholder` | `string` | `'Search people'` | Placeholder of the search box. |
| `matchesLabel` | `string` | `'{count} matches'` | Text for the match count; `{count}` is replaced by the number. |
| `noMatchesLabel` | `string` | `'No matches'` | Text announced when the search finds nothing. |
| `hiddenLabel` | `string` | `'{count} hidden'` | Screen reader text of the hidden-nodes badge; `{count}` is replaced by the number. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(selection)]` | `TngOrgNode \| TngOrgNode[]` | `null` | The selected node (single) or nodes (multiple). |
| `[(collapsedIds)]` | `string[]` | `null` | Ids of the collapsed nodes (`node.id`, or the position `0-1-2` when a node has no id); two-way bindable. `null` derives it from `expanded: false`. |
| `[(zoom)]` | `number` | `1` | Zoom factor of a zoomable (or `fitWidth`) chart; two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(nodeSelect)` | `TngOrgNode` | Emits the node when the user selects it. |
| `(nodeUnselect)` | `TngOrgNode` | Emits the node when the user unselects it. |
| `(nodeExpand)` | `TngOrgNode` | Emits the node when the user expands it. |
| `(nodeCollapse)` | `TngOrgNode` | Emits the node when the user collapses it. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#node` | `ng-template` | Template for each node box. Context: `$implicit` is the node. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `expandAll` | `(): void` | Expands every node and emits `nodeExpand` for each node that was collapsed. |
| `collapseAll` | `(): void` | Collapses every node that has children and emits `nodeCollapse` for each node that was open. |
| `goToMatch` | `(dir: 1 \| -1 = 1): void` | Moves focus to the next (`1`) or previous (`-1`) search match, opening the path to it. |
| `zoomIn` | `(): void` | Zooms in by `zoomStep`. |
| `zoomOut` | `(): void` | Zooms out by `zoomStep`. |
| `resetZoom` | `(): void` | Sets the zoom back to 100%. |
| `fit` | `(): void` | Scales the chart so that its full width fits the available width (never larger than 100%). |
| `exportImage` | `(format: 'svg' \| 'png' = 'svg', options: TngOrgExportOptions = {}): Promise<Blob>` | Draws the chart into an image and resolves with the blob: `svg` (a vector image that embeds the boxes as HTML in a foreignObject, so open it in a browser, not in every editor) or `png`. Styles are copied from the page, images in custom node templates must be same-origin or data URLs to appear. @example ```ts const blob = await chart.exportImage('png'); ``` |
| `downloadImage` | `(filename = 'organization-chart', format: 'svg' \| 'png' = 'png', options: TngOrgExportOptions = {}): Promise<void>` | Exports the chart with `exportImage` and downloads it as `filename` plus the extension. |

### TngMeterGroup (`tng-meter-group`)

Import: `import { TngMeterGroup } from 'tesserang';`

A multi-value meter: one bar split into coloured segments, plus a legend.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `TngMeterItem[]` | `[]` | Meter segments, each with a label, value and optional color. |
| `max` | `number` | `100` | Value that represents a full bar; segment values are measured against it. |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Direction of the bar: horizontal (default) or vertical. |
| `showLegend` | `boolean` | `true` | Shows the legend of segments when true (default). |
| `legendPosition` | `'start' \| 'end'` | `'end'` | Where the legend sits relative to the bar: start or end (default). |
| `showPercent` | `boolean` | `false` | Shows each segment's percentage in the legend when true. |
| `ariaLabel` | `string` | `'Meter'` | Accessible name of the meter group. |

### TngDataView (`tng-data-view`)

Import: `import { TngDataView } from 'tesserang';`

Shows a collection as a list or as a grid of cards, with a layout toggle, sorting by a field and a paginator. Draw the items with `<ng-template #listItem let-item>` and `<ng-template #gridItem let-item>` (a missing one falls back to the other). Project `[header]` and `[footer]` content if needed.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `any[]` | `[]` | The items to display. |
| `paginator` | `boolean` | `true` | Shows the paging controls. |
| `rowsPerPageOptions` | `number[]` | `[]` | Page sizes offered in the paging controls. |
| `sortField` | `string` | `''` | Dotted path of the field to sort by. |
| `sortOrder` | `number` | `1` | 1 ascending, -1 descending. |
| `trackBy` | `string` | `''` | Field that identifies an item, for stable rendering. |
| `showLayoutToggle` | `boolean` | `true` | Shows the buttons that switch between list and grid layout. |
| `gridMinWidth` | `string` | `'14rem'` | The minimum card width in grid layout. |
| `emptyMessage` | `string` | `'No items to show'` | Text shown when there is nothing to list. |
| `ariaLabel` | `string` | `''` | Accessible name of the view. |
| `layoutLabel` | `string` | `'Layout'` | Accessible name of the layout toggle group. |
| `listLabel` | `string` | `'List view'` | Accessible text of the list layout button. |
| `gridLabel` | `string` | `'Grid view'` | Accessible text of the grid layout button. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(layout)]` | `'list' \| 'grid'` | `'list'` | `list` or `grid`. Two way bindable. |
| `[(rows)]` | `number` | `6` | Number of items per page (two-way). |
| `[(first)]` | `number` | `0` | Index of the first item on the current page (two-way). |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#listItem` | `ng-template` | Template for each item in list layout. Context: `$implicit` is the item, `index` its position overall. |
| `#gridItem` | `ng-template` | Template for each item in grid layout. Context: `$implicit` is the item, `index` its position overall. |

### TngTreeTable (`tng-tree-table`)

Import: `import { TngTreeTable } from 'tesserang';`

A table whose rows form a tree: the first column carries the expand toggle and indent. Supports single or multiple selection, sortable columns (sorting within each level) and full keyboard operation (arrows, Right and Left to expand and collapse, Home, End, Enter or Space to select). Supply `<ng-template #cell let-node let-column="column" let-value="value">` to draw cells yourself.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `value` | `TngTreeTableNode[], TngTreeTableNode[]` | `[]` | The root nodes of the tree table. |
| `columns` | `TngTreeTableColumn[], TngTreeTableColumn[]` | `[]` | Column definitions: header, field and optional sizing. |
| `selectionMode` | `'single' \| 'multiple'` | `null` | Selection behaviour: single, multiple or null for none. |
| `ariaLabel` | `string` | `''` | Accessible name of the tree table. |
| `emptyMessage` | `string` | `'No records'` | Text shown when there is nothing to display. |
| `expandLabel` | `string` | `'Expand'` | Accessible name of the expand toggle. |
| `collapseLabel` | `string` | `'Collapse'` | Accessible name of the collapse toggle. |
| `resizableColumns` | `boolean` | `false` | Lets the user resize columns: drag the handle on a header's edge, press Alt+Left or Alt+Right on a focused header, or double click the handle to auto-fit. |
| `minColumnWidth` | `number` | `60` | Narrowest width in pixels a column can be resized to (a column's own `minWidth` wins). |
| `resizeStep` | `number` | `10` | Pixels one Alt+Arrow press changes the width by (Shift multiplies it by five). |
| `resizeLabel` | `string` | `'{column} width {width} pixels'` | Announced after a keyboard resize or auto-fit; `{column}` and `{width}` (in pixels) are replaced. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(selection)]` | `TngTreeTableNode \| TngTreeTableNode[]` | `null` | The selected node, or array of nodes in multiple mode; supports two-way binding. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(columnResize)` | `TngTreeTableColumnResize` | Emits the column and its new width in pixels after a drag ends, a keyboard step or an auto-fit. |
| `(nodeExpand)` | `TngTreeTableNode` | Emits the node when the user expands it. |
| `(nodeCollapse)` | `TngTreeTableNode` | Emits the node when the user collapses it. |
| `(nodeSelect)` | `TngTreeTableNode` | Emits the node when it becomes selected. |
| `(nodeUnselect)` | `TngTreeTableNode` | Emits the node when it is deselected. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#cell` | `ng-template` | Template for a cell. Context: `$implicit` is the node, `column` the column, `value` the cell value. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `autoFit` | `(c: TngTreeTableColumn): void` | Sizes a column to its widest content. |
| `toggle` | `(n: TngTreeTableNode, to?: boolean): void` |  |

## Accessibility and keyboard

- Every node is a `treeitem` that is also the focusable element, so a screen reader announces its name, level, position in the set, expanded and selected state when focus lands on it. There is a single tab stop (roving tabindex). The name comes from the node box; a collapsed node also announces how many nodes are hidden.
- **Always:** Home and End (first and last visible node), `*` (expand the siblings), Enter or Space (select), Shift+Down and Shift+Up (expand and collapse), Escape (to the search box when `searchable`), F3 (next match).
- **`keyNav="chart"` (default):** Up parent, Down first child (expands a collapsed node first), Left and Right siblings, `+` and `-` expand and collapse.
- **`keyNav="tree"`:** Up and Down through the visible nodes in order, Right expands a collapsed node or enters the first child, Left collapses or goes to the parent.
- **Zoomable:** `+`, `-` and `0` zoom (and no longer expand or collapse); Ctrl+wheel and a trackpad pinch zoom, two fingers pinch on touch, dragging the background pans with a mouse. The page keeps scrolling with the plain wheel unless `wheelZoom="always"`.
- Add `resizableColumns` and every header gets a drag handle on its right edge. Double click the handle to fit the column to its widest content. With the keyboard, focus a header and press `Alt`+`Left` or `Alt`+`Right` (add `Shift` for a bigger step) or `Alt`+`Home` to auto-fit. Columns keep a minimum width (`minColumnWidth` or the column's `minWidth`), and a column with `resizable: false` stays fixed. `(columnResize)` reports the column and its new width.
- TngOrganizationChart: Keyboard (`keyNav="chart"`, the default): Up goes to the parent, Down to the first child (a collapsed node is expanded first), Left and Right move between siblings; `keyNav="tree"` uses the standard tree keys instead (Up and Down through the visible nodes, Right expands or enters, Left collapses or leaves).
- TngTreeTable: Supports single or multiple selection, sortable columns (sorting within each level) and full keyboard operation (arrows, Right and Left to expand and collapse, Home, End, Enter or Space to select).

## Related

- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.
- [Chart](https://tesserang.dev/components/chart.md): Bar, line, area, pie, doughnut and radar charts that follow your theme.
- [Order and pick lists, chips](https://tesserang.dev/components/lists-indicators.md): Reorder lists, move items between two lists, chips, spinners and avatar groups.
- [Heatmap, treemap, funnel and Sankey](https://tesserang.dev/components/viz.md): Four more chart types drawn as SVG without a chart library.

---

Source of truth: https://tesserang.dev/data-display (this file is generated by `tools/gen-llm.mjs`).
