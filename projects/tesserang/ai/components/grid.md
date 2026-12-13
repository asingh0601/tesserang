# Data grid

> Virtual scrolling, sorting, filters, selection, column tools and CSV export.

- Docs page: https://tesserang.dev/grid
- Category: Data
- Selectors: `tng-data-grid`
- Classes: `TngDataGrid`
- Import from: `tesserang/data`

## Overview

Sorting, filters, paging, selection, column chooser, grouping with aggregates, inline editing, row expansion, a pivot view, CSV export, virtual scroll and server side mode.

## When to use

Use `tng-data-grid` for tabular data with sorting, filtering, selection, paging or virtual scrolling, column tools and CSV export.

## When not to use

For a handful of static rows a plain `<table>` is enough; for editable cells with formulas use the spreadsheet; for cards or a list/grid toggle use the data view.

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngDataGrid } from 'tesserang/data';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-data-grid [data]="people" [columns]="columns" [groupBy]="['role', 'city']"
  [(collapsedGroups)]="collapsed" footer />
```

```ts
import { Component, signal } from '@angular/core';
import { TngDataGrid } from 'tesserang/data';

@Component({
  selector: 'app-example',
  imports: [TngDataGrid],
  template: `
    <tng-data-grid [data]="people" [columns]="columns" [groupBy]="['role', 'city']"
    [(collapsedGroups)]="collapsed" footer />
  `,
})
export class Example {
  protected readonly collapsed = signal<any>(null); // set the initial value
  protected readonly people = []; // your data
  protected readonly columns = []; // your data
}
```

## More examples

### Full featured

```html
<tng-data-grid
  [data]="people" [columns]="columns" dataKey="id"
  selectionMode="multiple" [(selection)]="selected"
  globalSearch columnChooser exportable resizable striped>
  <ng-template tngCell="active" let-value>
    <span class="pill">{{ value ? 'Active' : 'Inactive' }}</span>
  </ng-template>
</tng-data-grid>

columns: TngGridColumn<Person>[] = [
  { field: 'name', header: 'Name', filter: 'text' },
  { field: 'age', header: 'Age', type: 'number', filter: 'range' },
];
```

### Virtual scroll, 10,000 rows

```html
<tng-data-grid [data]="tenThousandRows" [columns]="columns" virtual height="320px" />
```

### Server side (lazy)

```html
<tng-data-grid lazy [data]="rows()" [totalRecords]="total()" [loading]="loading()"
  (lazyLoad)="load($event)" globalSearch />

load(e: TngGridLazyEvent) {
  // e.first, e.rows, e.sort, e.filters, e.search -> ask your API, then set rows and total
}
```

### Show, hide and reorder columns

```html
<tng-data-grid [data]="people" [columns]="columns" columnChooser stateKey="people-grid" />
```

```ts
// (columnStateChange) emits { order, hidden } after every change; resetColumns() restores the defaults
columns: TngGridColumn<Person>[] = [
  { field: 'name', header: 'Name' },
  { field: 'city', header: 'City' },
  { field: 'salary', header: 'Salary', type: 'number', hidden: true },
];
```

### Edit in place with validation

```html
<tng-data-grid [data]="rows()" [columns]="columns" dataKey="id" (cellEdit)="apply($event)" />
```

```ts
columns: TngGridColumn<Person>[] = [
  { field: 'name', header: 'Name', editor: 'text', validate: (v) => (String(v).trim() ? null : 'Name is required') },
  { field: 'role', header: 'Role', editor: 'select', options: [{ value: 'Designer', label: 'Designer' }] },
  { field: 'age', header: 'Age', type: 'number', editor: 'number', validate: (v) => (v >= 18 ? null : 'Must be an adult') },
  { field: 'joined', header: 'Joined', type: 'date', editor: 'date' },
  { field: 'active', header: 'Active', type: 'boolean', editor: 'boolean' },
];

apply(e: TngGridCellEdit<Person>) {
  rows.update((all) => all.map((r) => (r === e.row ? { ...r, [e.field]: e.value } : r)));
}
```

### Expandable rows

```html
<tng-data-grid [data]="people" [columns]="columns" dataKey="id" [(expandedRows)]="expanded">
  <ng-template #rowDetail let-row>
    <strong>{{ row.name }}</strong> works as {{ row.role }} in {{ row.city }}.
  </ng-template>
</tng-data-grid>
```

```ts
expanded = signal<Person[]>([]);
```

### Salary by role and city

```html
<tng-data-grid [data]="people" [columns]="columns" [pivot]="pivot" />
```

```ts
pivot: TngGridPivot = { rows: ['role'], columns: 'city', value: 'salary', aggregate: 'sum' };
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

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
| `paginator` | `boolean` | `true` | Shows the paging controls. |
| `rowsPerPageOptions` | `number[]` | `[10, 25, 50, 100]` | Page sizes offered in the paging controls. |
| `virtual` | `boolean` | `false` | Render only the rows in view: for thousands of rows. Needs `height`; replaces paging. |
| `rowHeight` | `number` | `44` | Row height in pixels, used by virtual scrolling. |
| `selectionMode` | `'none' \| 'single' \| 'multiple'` | `'none'` | Row selection: none (default), single or multiple. |
| `lazy` | `boolean` | `false` | Sorting, filtering and paging are done by you: react to `lazyLoad` and set `totalRecords`. |
| `totalRecords` | `number` | `0` | Total number of rows on the server, used in lazy mode. |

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

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(lazyLoad)` | `TngGridLazyEvent` | Emits the sort, filter and paging state when lazy data must be loaded. |
| `(rowClick)` | `T` | Emits the row when the user clicks it. |
| `(cellEdit)` | `TngGridCellEdit<T>` | Emits when the user commits a cell edit; the grid never changes the row, apply the change to your data. |
| `(columnStateChange)` | `TngGridColumnState` | Emits the column order and hidden columns after the user changes them. |

**Template slots** (`<ng-template #name let-item>` as a content child)

| Slot | Type | Description |
| --- | --- | --- |
| `#rowDetail` | `ng-template` | Content of an expanded row: `<ng-template #rowDetail let-row>`. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `clearFilters` | `(): void` |  |
| `resetColumns` | `(): void` | Restores the column order and visibility given by the column definitions and forgets the stored state. |
| `getState` | `(): TngGridState` | The user-adjustable state of the grid: filters, sort, columns (order and visibility), grouping and search. A plain JSON-safe object. |
| `setState` | `(state: Partial<TngGridState> \| null \| undefined): void` | Applies a state taken from `getState()` (missing parts reset to their defaults) and returns to the first page. |
| `toCsv` | `(): string` | The filtered and sorted rows (all pages) as CSV text. |
| `exportCsv` | `(fileName = 'export.csv'): void` |  |

## Accessibility and keyboard

- The chevron buttons carry `aria-expanded` (and `aria-controls` while open); group headers have `aria-level` and an expand button named after the group.
- A grid with editable columns gets `role="grid"` and a roving tab stop: arrow keys, Home and End move between cells, Enter or F2 edits, Escape and Tab as above.
- Editors are named after their column; an invalid value sets `aria-invalid` and shows the message as an alert. A polite live region announces edit mode, saved values, cancellations and column moves.
- The selection toolbar announces the count in a polite live region and clears the selection on Escape while focus is inside it; the saved views menu is a keyboard operable menu with a naming dialog.
- `aria-rowcount` reports the number of rows (rows of the pivot with its heading row).
- Every text, including the announcements, is part of the `labels` input for translation.
- A column with an `editor` (text, number, select, boolean or date) is editable: double click a cell, or focus it with the arrow keys and press Enter or F2. Enter saves, Escape cancels, Tab saves and moves to the next editable cell, and a column `validate` function can reject a value with a message. The grid never changes your rows: apply `(cellEdit)` to your own data.
- Put an `` inside the grid and every row gets a chevron button (`aria-expanded`) that opens the detail below it. `expandedRows` is a two-way model.

## Gotchas

- `columns` is required; `data` is the row array. Set `dataKey` (a property that identifies a row, such as `id`) so selection matches rows by that value instead of by object identity, which matters when rows are reloaded.
- `virtual` needs a `height` and replaces paging; `rowHeight` must match your row height.
- For server side paging, sorting and filtering set `lazy` and `totalRecords` and answer the `lazyLoad` output.
- Selection, sort, filters, paging and grouping are `model()` members: bind them with `[(selection)]`, `[(sort)]` and so on.
- `TngDataGrid` has required inputs: `columns`.

## Related

- [Export dialog](https://tesserang.dev/components/export-dialog.md): Choose a format and columns, then export rows as CSV, JSON or a printable table.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Saved views](https://tesserang.dev/components/saved-views.md): Save, name, share and restore grid filters, sorts and columns.
- [Spreadsheet](https://tesserang.dev/components/spreadsheet.md): Cells with ranges, copy and paste, fill handle and formulas.

---

Source of truth: https://tesserang.dev/grid (this file is generated by `tools/gen-llm.mjs`).
