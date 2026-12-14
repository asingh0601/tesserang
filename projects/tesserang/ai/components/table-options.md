# Table and display options

> Sortable and expandable plain tables, card mode, grid options, tags, stat tiles, tabs, stepper and timeline state.

- Docs page: https://tesserang.dev/table-options
- Category: Data
- Selectors: `table[tngTable]`, `th[tngSortable]`, `tr[tngRowToggle]`, `tng-data-grid`, `tng-tag`, `tng-stat`, `tng-tabs`, `tng-stepper`, `tng-timeline`
- Classes: `TngTable`, `TngSortableHeader`, `TngRowToggle`, `TngDataGrid`, `TngTag`, `TngStat`, `TngTabs`, `TngStepper`, `TngTimeline`
- Import from: `tesserang/data`, `tesserang`

## When to use

Use table and display options when you need this: sortable and expandable plain tables, card mode, grid options, tags, stat tiles, tabs, stepper and timeline state.

## When not to use

If this is not quite what you need, look at: [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export); [Tag, avatar, card, stat](https://tesserang.dev/components/display.md) (labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks); [Selection toolbar](https://tesserang.dev/components/selection-toolbar.md) (a bulk action bar that appears when rows are selected).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngTable, TngSortableHeader, TngRowToggle, TngDataGrid } from 'tesserang/data';
import { TngTag, TngStat, TngTabs, TngStepper, TngTimeline } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<table tngTable class="tng-table--striped" [loading]="busy()">
  <thead><tr><th>Name</th><th>Plan</th></tr></thead>
  <tbody><tr><td data-label="Name">Ada</td><td data-label="Plan">Pro</td></tr></tbody>
</table>
```

```ts
import { Component } from '@angular/core';
import { TngTable } from 'tesserang/data';

@Component({
  selector: 'app-example',
  imports: [TngTable],
  template: `
    <table tngTable class="tng-table--striped" [loading]="busy()">
    <thead><tr><th>Name</th><th>Plan</th></tr></thead>
    <tbody><tr><td data-label="Name">Ada</td><td data-label="Plan">Pro</td></tr></tbody>
    </table>
  `,
})
export class Example {}
```

## More examples

### table-options.table.sortToggle

```html
<table tngTable class="tng-table--striped" [loading]="busy()" aria-label="Customers">
  <thead><tr>
    <th tngSortable="name" [(sort)]="sort" clearable>Name</th>
    <th tngSortable="amount" [(sort)]="sort" clearable class="tng-cell-num">Amount</th>
  </tr></thead>
  <tbody>
    @for (r of sorted(); track r.id) {
      <tr [tngRowToggle]="'d-' + r.id" [(expanded)]="open[r.id]">
        <td>{{ r.name }}</td><td class="tng-cell-num">{{ r.amount }}</td>
      </tr>
      @if (open[r.id]) { <tr class="tng-row-detail" [id]="'d-' + r.id"><td colspan="2">{{ r.notes }}</td></tr> }
    }
  </tbody>
</table>
```

```ts
import { TngRowToggle, TngSortableHeader, TngTable, TngTableSort } from 'tesserang/data';

sort = signal<TngTableSort | null>(null);   // { field, direction }
open: Record<number, boolean> = {};
sorted = () => /* sort your own rows by sort() */ rows;
```

### table-options.table.cards

```html
<table tngTable class="tng-table--cards" [stackBelow]="640">
  <thead>...</thead>
  <tbody><tr>
    <td class="tng-cell-title" data-label="Name">Ada</td>
    <td class="tng-cell-hide-sm" data-label="Plan">Pro</td>
    <td class="tng-cell-num tng-cell-order-2" data-label="Amount">1450</td>
    <td class="tng-cell-status" data-label="Status"><tng-tag severity="success" dot>OK</tng-tag></td>
  </tr></tbody>
</table>
```

### table-options.grid.demo

```html
<tng-data-grid [data]="rows" [columns]="columns" dataKey="id" [paginator]="false"
  footer [totals]="{ amount: 'Total 5,370' }" [rowMenu]="menu" (rowMenuSelected)="onMenu($event)">
  <ng-template tngCell="actions" let-row="row"><button (click)="edit(row)">Edit</button></ng-template>
  <ng-template tngRowDetail let-row>{{ row.notes }}</ng-template>
</tng-data-grid>
```

```ts
columns: TngGridColumn<Row>[] = [
  { field: 'name', header: 'Name', sticky: 'start' },
  { field: 'plan', header: 'Plan', hideBelow: 520 },
  { field: 'amount', header: 'Amount', type: 'number' },
  { field: 'actions', header: '', type: 'actions', sticky: 'end' },
];
menu = (row: Row): TngMenuItem[] => [{ label: 'Open ' + row.name }];
// rowLink = (row: Row) => ['/customers', row.id]   // makes each row a link
```

### table-options.grid.selectAll

```html
<tng-data-grid [data]="rows" [columns]="columns" selectionMode="multiple" selectAllScope="all"
  [(selection)]="picked" (selectAllRequested)="resolveOnServer($event)" [rows]="2" />
```

### table-options.grid.skeleton

```html
<tng-data-grid [data]="[]" [columns]="columns" loading [loadingRows]="4" [paginator]="false" />
```

### table-options.tag.demo

```html
<tng-tag variant="outlined" severity="danger">Locked</tng-tag>
<tng-tag variant="solid" severity="dark" uppercase>Solid</tng-tag>
<tng-tag icon="check" size="sm" severity="success">Small</tng-tag>
<tng-tag interactive [pressed]="on()" (activated)="toggle()">Filter</tng-tag>
```

### table-options.stat.demo

```html
<tng-stat size="sm" icon="check" label="Revenue" value="$12.4k" [delta]="8.2" deltaLabel="vs last month" note="Updated 5 minutes ago" />
<tng-stat size="sm" label="Churn" value="2.1%" [delta]="-0.4" goodWhen="down" tone="success" interactive [pressed]="on()" (activated)="toggle()" />
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngTable (`table[tngTable]`)

Import: `import { TngTable } from 'tesserang/data';`

Gives a plain native table the look of the data grid: header band, row lines, hover, tokens and dark mode. Add `tngTable` to a `<table>`. Add the class `tng-table--striped` for zebra rows, `tng-table--compact` for tighter cells, and `tng-table--stack` to show each row as a card on narrow screens (put `data-label="Header"` on every `td`). Other modifiers: `tng-table--bare` (no frame: for a table inside a card or dialog), `tng-table--sticky` (the header stays at the top of a scrolling box; set `--tng-table-sticky-top` when something else is pinned above it), `tng-table--no-hover`, `tng-table--caps` (small upper-case headers), and `tng-table--cards` (on phones each row becomes a card: `tng-cell-title` cells head the card without a label, `tng-cell-hide-sm` cells are left out, `tng-cell-actions` cells run along the bottom, a `tng-cell-status` cell sits at the top right beside the title, a `tng-cell-wide` cell takes the whole row with its label above, and `tng-cell-order-1` to `tng-cell-order-6` move a cell later in the card). Row classes for state: `tng-row--muted`, `tng-row--disabled`, `tng-row--success`, `tng-row--warning`, `tng-row--danger`, `tng-row--info`. Cell classes: `tng-cell-num` (right aligned, tabular figures: money and counts), `tng-cell-sticky-end` and `tng-cell-sticky-start` (the cell stays at the edge of the scrolling wrapper, for an actions column or a name column). A `<tfoot>` is styled as a totals band. Clickable and expandable rows: the class `tng-table--clickable` (or `tng-row--clickable` on one row) gives rows a pointer and a focus ring; put the {@link TngRowToggle} directive on a row to make it open and close a following `<tr class="tng-row-detail">`. Sort headers: {@link TngSortableHeader}. Tokens: `--tng-table-cell-padding`, `--tng-table-head-size`, `--tng-table-head-weight`, `--tng-table-head-spacing`, `--tng-table-head-transform`, `--tng-table-card-label-width` (width of the label column in a card, default 40%). Wrap the table in an element with `overflow-x: auto` to scroll it sideways on a phone instead.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `loading` | `boolean` | `false` | Dims the rows and sets `aria-busy` while a page of data loads. Defaults to `false`. |
| `stackBelow` | `number` | `0` | Viewport width in pixels below which `tng-table--stack` and `tng-table--cards` switch to cards; 0 (default) keeps the fixed 640 px breakpoint. |

### TngSortableHeader (`th[tngSortable]`)

Import: `import { TngSortableHeader } from 'tesserang/data';`

A sortable header cell for a plain `tngTable`. Put `tngSortable="field"` on a `<th>`: the cell becomes a button with an arrow, sets `aria-sort`, and works with Enter and Space. All the headers of one table share one two-way `[(sort)]` value; the table's own rows are yours to sort (the cell only reports the choice). Clicking an unsorted column sorts it ascending, clicking it again flips the direction (with `clearable` a third click removes the sort).

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `field` (required) | `string` |  | The field this header sorts by; it is written to `sort().field` when the header is used. |
| `clearable` | `boolean` | `false` | Adds a third click that removes the sort again. Defaults to `false` (ascending and descending only). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(sort)]` | `TngTableSort` | `null` | The sort shared by all headers of the table (two-way): `{ field, direction }`, or null for none. |

### TngRowToggle (`tr[tngRowToggle]`)

Import: `import { TngRowToggle } from 'tesserang/data';`

Makes a row of a plain `tngTable` open and close a detail row. Put `tngRowToggle` on the `<tr>`: the row gets a pointer, a focus ring, `tabindex="0"`, `aria-expanded` and the class `tng-row--open` while it is open, and Enter or Space (or a click anywhere on the row, except on a link, button or input in it) flips the two-way `expanded` value. Draw the detail yourself as the next row, `<tr class="tng-row-detail"><td colspan="n">...</td></tr>`, with `@if (open)`; pass that row's `id` as the value of `tngRowToggle` to set `aria-controls`. Add the attribute `tngRowToggleSkip` to any element in the row that must not toggle it.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `tngRowToggle` | `string` | `''` | The `id` of the detail row this row controls; sets `aria-controls` while the row is open. Optional. |
| `disabled` | `boolean` | `false` | Stops the row from toggling, for a row without detail. Defaults to `false`. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(expanded)]` | `boolean` | `false` | Whether the detail row is shown (two-way). Defaults to `false`. |

### TngDataGrid (`tng-data-grid`)

Import: `import { TngDataGrid } from 'tesserang/data';`

A data grid: sorting (shift-click for several columns), column and global filters, paging or virtual scrolling, row selection, column resizing and hiding, and CSV export. Works on the data you pass in, or in `lazy` mode asks you for each page through `(lazyLoad)`.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `data` | `readonly T[], readonly T[]` | `[]` | The rows to display. |
| `columns` (required) | `readonly TngGridColumn<T>[]` |  | The column definitions. |
| `label` | `string` |  | Accessible name of the table. |
| `dataKey` | `string` |  | A property whose value identifies a row (for selection); defaults to the row object. |
| `density` | `'comfortable' \| 'compact'` | `'comfortable'` | Row spacing: comfortable (default) or compact. |
| `striped` | `boolean` | `false` | Shades every second row. |
| `hover` | `boolean` | `true` | Highlights the row under the pointer. |
| `stackBelow` | `number` | `0` | Width in pixels below which each row shows as a card with the column header as a label per cell; 0 (default) keeps the table layout. Ignored with `virtual`. |
| `height` | `string` |  | Max height of the table area (a CSS length). Makes the header stick while rows scroll. |
| `loading` | `boolean` | `false` | Shows a loading overlay on the table. |
| `labels` | `Partial<TngGridLabels>` | `{}` | Overrides for the built in texts, for translation. |
| `globalSearch` | `boolean` | `false` | Shows a search box that filters all columns. |
| `columnChooser` | `boolean` | `false` | Shows a menu to show or hide columns, reorder them (drag or Up/Down buttons) and reset them. |
| `exportable` | `boolean` | `false` | Shows a button that exports the rows to CSV. |
| `toolbar` | `boolean` | `false` | Show the toolbar even when no built in tool is on, for content projected into [toolbar]. |
| `resizable` | `boolean` | `false` | Lets the user drag column borders to resize them. |
| `stateKey` | `string` |  | Key under which the column order and visibility are kept in localStorage; nothing is stored without it. |
| `footer` | `boolean` | `false` | Shows a footer row with the grand aggregate of every column that has an `aggregate`. |
| `pivot` | `TngGridPivot` | `null` | Shows a read-only cross-tab instead of the rows: row fields, a column field, a value field and how to aggregate it. |
| `paginator` | `boolean \| 'external', boolean \| 'external' \| string` | `true` | Shows the paging controls. `true` (default) draws the built-in paginator under the grid, `false` shows every row, and `'external'` pages the rows but draws no paginator, so you can place your own `tng-paginator` anywhere and bind it with `[(first)]`, `[(rows)]` and `rowCount()`. |
| `rowsPerPageOptions` | `number[]` | `[10, 25, 50, 100]` | Page sizes offered in the paging controls. |
| `virtual` | `boolean` | `false` | Render only the rows in view: for thousands of rows. Needs `height`; replaces paging. |
| `rowHeight` | `number` | `44` | Row height in pixels, used by virtual scrolling. |
| `selectionMode` | `'none' \| 'single' \| 'multiple'` | `'none'` | Row selection: none (default), single or multiple. |
| `lazy` | `boolean` | `false` | Sorting, filtering and paging are done by you: react to `lazyLoad` and set `totalRecords`. |
| `totalRecords` | `number` | `0` | Total number of rows on the server, used in lazy mode. |
| `loadingRows` | `number` | `0` | Number of skeleton rows drawn while `loading` is on and there are no rows yet (instead of the empty message); 0 (default) draws none, only the overlay. |
| `totals` | `Readonly<Record<string, unknown>>` |  | Totals to show in the footer row instead of the ones computed from the loaded rows: an object keyed by column field (numbers are formatted like the column, strings are shown as they are). For `lazy` grids, where the loaded page is not the whole set. Needs `footer`. |
| `rowExpandable` | `((row: T) => boolean)` |  | Decides per row whether it can be expanded (the chevron is left out for the others): `(row) => boolean`. Needs a `#rowDetail` template; without it every row can. |
| `expandOnRowClick` | `boolean` | `false` | Expands or collapses a row when the user clicks anywhere on it (not on a link, button or input inside it). Needs a `#rowDetail` template. Defaults to `false`. |
| `rowSelectable` | `((row: T) => boolean)` |  | Decides per row whether its checkbox can be used (`(row) => boolean`); other rows cannot be selected and are skipped by select all. |
| `rowLink` | `((row: T) => string \| readonly unknown[])` |  | Makes each row a link: `(row) => string \| any[] \| null`. A click or Enter on the row opens it (a string through the router for a relative path, the browser for http and https; an array as router commands; Ctrl or Cmd click opens a new tab). Null leaves that row inert. |
| `selectAllScope` | `'page' \| 'all'` | `'page'` | Where "select all" reaches (needs `selectionMode="multiple"`). `page` (default): the header checkbox selects the rows of the current page only. `all`: once the page is selected and the whole set is larger (`total`, or `totalRecords` when `lazy`), a bar offers "Select all N rows"; pressing it sets `allRowsSelected` and emits `selectAllRequested`, and you (or your server) decide which rows that means, because a lazy grid never has them all. |
| `rowMenu` | `((row: T, index: number) => readonly TngMenuItem[])` |  | Builds the right click menu of a row: `(row, index) => TngMenuItem[]`. The menu opens at the pointer on `contextmenu` (right click, or the menu key on a focused row); an empty list leaves the browser's own menu. Give items a `command` that closes over the row, or handle `rowMenuSelected`. It is not reachable by touch or keyboard alone, so keep the same actions in an `actions` column too. |
| `rowClass` | `((row: T, index: number) => string \| string[] \| Record<string, boolean>)` |  | Extra classes per row, for state: a function `(row, index) => string \| string[] \| Record<string, boolean>`. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(groupBy)]` | `readonly string[]` | `[]` | Fields to group the rows by, outermost first; each group gets a collapsible header row (two-way). |
| `[(collapsedGroups)]` | `string[]` | `[]` | Internal keys of the collapsed groups (two-way). |
| `[(expandedRows)]` | `T[]` | `[]` | The expanded rows (two-way). Needs a `#rowDetail` template. |
| `[(rows)]` | `number` | `10` | Number of rows per page (two-way). |
| `[(first)]` | `number` | `0` | Index of the first row on the current page (two-way). |
| `[(selection)]` | `T[]` | `[]` | The selected rows (two-way). |
| `[(sort)]` | `TngGridSort[]` | `[]` | The active sort order (two-way). |
| `[(filters)]` | `TngGridFilters` | `{}` | The active column filters (two-way). |
| `[(search)]` | `string` | `''` | The global search text (two-way). |
| `[(allRowsSelected)]` | `boolean` | `false` | True while the user has asked for the whole set (two-way). The grid sets it on "Select all N rows" and clears it when the selection is edited by hand, the filters or the search change, or "Clear selection" is pressed. `selection` still holds only the rows that are loaded; apply this flag with the filter state of `selectAllRequested` when you act on the selection. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(selectAllRequested)` | `TngGridSelectAllEvent` | Emits when the user chooses "Select all N rows" (`selectAllScope="all"`), with the set size and the sort, filters and search that define it, so a server can resolve the rows. |
| `(rowMenuSelected)` | `{ row: T; item: TngMenuItem }` | Emits the chosen item of a row menu and its row (for items without a `command`). |
| `(lazyLoad)` | `TngGridLazyEvent` | Emits the sort, filter and paging state when lazy data must be loaded. |
| `(rowClick)` | `T` | Emits the row when the user clicks it. |
| `(cellEdit)` | `TngGridCellEdit<T>` | Emits when the user commits a cell edit; the grid never changes the row, apply the change to your data. |
| `(columnStateChange)` | `TngGridColumnState` | Emits the column order and hidden columns after the user changes them. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#empty` | `ng-template` | Content shown when there are no rows, instead of the built-in message: `<ng-template #empty>` (an icon, a sentence and a button, for example). |
| `#rowDetail` | `ng-template` | Content of an expanded row: `<ng-template #rowDetail let-row>`. |
| `#stackRow` | `ng-template` | Draws each row as one block while the grid is stacked (see `stackBelow`): `<ng-template #stackRow let-row let-index="index">`. Without it the cells are stacked with their labels. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `clearFilters` | `(): void` |  |
| `resetColumns` | `(): void` | Restores the column order and visibility given by the column definitions and forgets the stored state. |
| `getState` | `(): TngGridState` | The user-adjustable state of the grid: filters, sort, columns (order and visibility), grouping and search. A plain JSON-safe object. |
| `setState` | `(state: Partial<TngGridState> \| null \| undefined): void` | Applies a state taken from `getState()` (missing parts reset to their defaults) and returns to the first page. |
| `toCsv` | `(): string` | The filtered and sorted rows (all pages) as CSV text. |
| `exportCsv` | `(fileName = 'export.csv'): void` |  |

### TngTag (`tng-tag`)

Import: `import { TngTag } from 'tesserang';`

A small status label, e.g. "Paid" or "Draft".

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `severity` | `TngSeverity` | `'neutral'` | Colour meaning of the tag, for example neutral (default), primary, success, warn or danger. |
| `rounded` | `boolean` | `true` | Whether the tag has fully rounded (pill) corners; true by default. |
| `size` | `TngTagSize` | `'md'` | Size: sm, md (default) or lg. |
| `icon` | `string` |  | A `tng-icon` name drawn before the text. |
| `iconSpin` | `boolean` | `false` | Spins the icon, for an in-progress state such as "Syncing". |
| `minWidth` | `string` |  | A minimum width (CSS length) that keeps the label on one line and centred, so tags of one column line up. |
| `dot` | `boolean` | `false` | Draws a small coloured dot before the text (a status dot). |
| `color` | `string` |  | Any CSS colour: replaces the severity colour (text, tint and dot). Dark mode lightens it like the others. |
| `variant` | `TngTagVariant` | `'soft'` | Look of the tag: `soft` (tinted, default), `outlined` (border, no fill) or `solid` (filled, white text). |
| `interactive` | `boolean` | `false` | Makes the tag a button (focusable, Enter and Space) that emits `activated`, for a tag that filters a list. Defaults to `false`. |
| `pressed` | `boolean` | `null` | The on/off state of an interactive tag, exposed as `aria-pressed`; `null` (default) means it is not a toggle. |
| `uppercase` | `boolean` | `false` | Small upper-case micro text with a little letter spacing. Defaults to `false`. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(activated)` | `void` | Emits when an interactive tag is clicked or activated with Enter or Space. |

### TngStat (`tng-stat`)

Import: `import { TngStat } from 'tesserang';`

A key figure with a label and an optional change, e.g. "+12%". It can also show a trend chip and a sparkline.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `label` (required) | `string` |  | Caption describing the metric. |
| `value` (required) | `string \| number` |  | The metric value to display. |
| `change` | `string` | `''` | Text showing the change since the last period, for example a percentage. |
| `trend` | `'up' \| 'down' \| 'flat'` | `'flat'` | Direction of the change: up, down or flat (default). |
| `sparkline` | `readonly (number)[]` | `[]` | Data of an optional sparkline under the value; empty (default) shows none. |
| `sparklineType` | `TngSparklineType` | `'area'` | Chart style of the sparkline. |
| `sparklineHeight` | `number` | `36` | Height of the sparkline in pixels. |
| `sparklineLabel` | `string` | `''` | Accessible name of the sparkline; empty (default) lets it describe its own data, for example "Trend of 5 values, from 3 to 9, up 200%". |
| `delta` | `number` | `null` | Change in percent shown as a trend chip with an arrow, for example 12.4 or -3.1; null (default) shows no chip. |
| `locale` | `string` | `undefined` | Locale for the delta number, for example en-GB; defaults to the browser locale. |
| `upLabel` | `string` | `'Up'` | Screen reader word before an upward delta. |
| `downLabel` | `string` | `'Down'` | Screen reader word before a downward delta. |
| `unchangedLabel` | `string` | `'Unchanged'` | Screen reader word before a delta of zero. |
| `tone` | `TngStatTone` | `'default'` | Colour meaning of the card: default, success, warning, danger or info; it tints the left edge and the value. |
| `note` | `string` | `''` | A small line of text under the figures, for example "Updated 5 minutes ago"; empty (default) shows none. |
| `accent` | `string` | `''` | Any CSS colour (for example #0d9488 or var(--brand)) for the left edge and the value; it wins over `tone`; empty (default) uses the tone. |
| `goodWhen` | `'up' \| 'down' \| 'neutral'` | `'up'` | Which direction of `delta` is good news: `'up'` (default, a rise is green and a fall amber), `'down'` (for example churn or cost) or `'neutral'` (no colour). |
| `deltaLabel` | `string` | `''` | Text after the change chip, for example `vs last month`. |
| `icon` | `string` | `''` | A `tng-icon` name drawn before the label; empty (default) shows none. |
| `size` | `'sm' \| 'md'` | `'md'` | Size of the tile: `md` (default) or `sm` (tighter, smaller figure). |
| `interactive` | `boolean` | `false` | Makes the tile a button (focusable, Enter and Space) that emits `activated`, for a tile that filters a list. Ignored when `href` or `routerLink` is set. Defaults to `false`. |
| `pressed` | `boolean` | `null` | The on/off state of an interactive tile, exposed as `aria-pressed` and drawn with a primary border; `null` (default) means it is not a toggle. |
| `href` | `string` |  | Makes the whole tile a link to this URL (relative, http, https, mailto or tel; anything else is ignored). |
| `routerLink` | `string \| readonly unknown[]` |  | Makes the whole tile a router link: the same value as `routerLink` (a string or a commands array). |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(activated)` | `void` | Emits when an interactive tile is clicked or activated with Enter or Space. |

### TngTabs (`tng-tabs`)

Import: `import { TngTabs } from 'tesserang';`

Tabs with a header strip and one visible panel. A tab's label can be markup (an icon, a count badge): put an `<ng-template tngTabLabel>` inside the `tng-tab`; its context has `$implicit` (the tab value) and `active`. <tng-tabs [(value)]="tab"><tng-tab value="a" label="First">...</tng-tab></tng-tabs>

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `hideHeader` | `boolean` | `false` | Hides the tab strip, for when something else sets `value`. Defaults to `false`. |
| `hidePanels` | `boolean` | `false` | Draws only the strip and no panels, for tabs that filter one list that sits elsewhere; read `value` or `(changed)`. Defaults to `false`. |
| `keepAlive` | `boolean` | `false` | Keeps a panel alive after its tab was opened (it is hidden, not destroyed), so half-typed input and scroll positions survive a tab switch. Defaults to `false`. |
| `variant` | `'underline' \| 'pill'` | `'underline'` | Look of the strip: `underline` (default) or `pill` (a filled rounded tab for the active one). |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | `horizontal` (default) puts the strip above the panel; `vertical` puts it at the start, beside the panel, and moves between tabs with Up and Down. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `T` |  | The selected tab's `value`. Defaults to the first tab. The type follows what you bind, for example a union of strings. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `T` | Emits the new active tab value when the user selects a tab. |

### TngStepper (`tng-stepper`)

Import: `import { TngStepper } from 'tesserang';`

A step by step flow. Steps are `<tng-step value label>` children; the active one shows its content. `next()` and `prev()` move through the steps, for example from buttons inside a step. Only the active step's content exists in the DOM: the content of inactive steps is destroyed when you leave a step and created again when you come back, so keep form state in your own model, not in the step's elements.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` | Layout of the step headers: horizontal (default) or vertical. |
| `linear` | `boolean` | `false` | In linear mode the header buttons only go back; use next() to move forward. |
| `hidePanels` | `boolean` | `false` | Draws only the step headers and no panels, for a page that owns the content below (a rail that shows where you are). Defaults to `false`. |
| `showProgress` | `boolean` | `false` | Shows a line such as "Step 2 of 6" with a thin progress bar above the headers. Defaults to `false`. |
| `progressLabel` | `string` | `'Step {current} of {total}'` | Text of the progress line; `{current}` and `{total}` are replaced. Defaults to `Step {current} of {total}`. |
| `compactBelow` | `number` | `0` | Viewport width in pixels below which the stepper shows small dots and only the active step in full; 0 (default) keeps the layout of the width. Horizontal steppers only. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(value)]` | `string \| number` |  | The active step's `value`. Defaults to the first step. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(changed)` | `string \| number` | Emits the new active step value when the user changes step. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `next` | `(): void` | Moves to the next enabled step. |
| `prev` | `(): void` | Moves to the previous enabled step. |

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

## Accessibility and keyboard

- TngTable: Clickable and expandable rows: the class `tng-table--clickable` (or `tng-row--clickable` on one row) gives rows a pointer and a focus ring; put the {@link TngRowToggle} directive on a row to make it open and close a following `<tr class="tng-row-detail">`.
- TngSortableHeader: Put `tngSortable="field"` on a `<th>`: the cell becomes a button with an arrow, sets `aria-sort`, and works with Enter and Space.
- TngRowToggle: Put `tngRowToggle` on the `<tr>`: the row gets a pointer, a focus ring, `tabindex="0"`, `aria-expanded` and the class `tng-row--open` while it is open, and Enter or Space (or a click anywhere on the row, except on a link, button or input in it) flips the two-way `expanded` value.
- TngRowToggle: Draw the detail yourself as the next row, `<tr class="tng-row-detail"><td colspan="n">...</td></tr>`, with `@if (open)`; pass that row's `id` as the value of `tngRowToggle` to set `aria-controls`.

## Gotchas

- `TngSortableHeader` has required inputs: `field`.
- `TngRowToggle` is a directive: put `tr[tngRowToggle]` on an element, it is not a tag of its own.
- `TngDataGrid` has required inputs: `columns`.
- `TngStat` has required inputs: `label`, `value`.

## Related

- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.
- [Tag, avatar, card, stat](https://tesserang.dev/components/display.md): Labels, avatars, cards, stat tiles, segmented controls, breadcrumbs and code blocks.
- [Selection toolbar](https://tesserang.dev/components/selection-toolbar.md): A bulk action bar that appears when rows are selected.

---

Source of truth: https://tesserang.dev/table-options (this file is generated by `tools/gen-llm.mjs`).
