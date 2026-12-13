# Spreadsheet

> Cells with ranges, copy and paste, fill handle and formulas.

- Docs page: https://tesserang.dev/spreadsheet
- Category: Data
- Selectors: `tng-spreadsheet`
- Classes: `TngSpreadsheet`
- Import from: `tesserang/data`

## Overview

An editable grid with a formula engine of its own. Cells hold raw values (text that starts with `=` is a formula), the grid keeps 10,000 rows by 50 columns smooth by rendering only what is on screen, and everything works from the keyboard, the mouse and touch.

## When to use

Use spreadsheet when you need this: cells with ranges, copy and paste, fill handle and formulas.

## When not to use

If this is not quite what you need, look at: [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Filter builder](https://tesserang.dev/components/filter-builder.md) (an and/or rule editor that builds a query for a grid or an API); [JSON viewer and editor](https://tesserang.dev/components/json-viewer.md) (browse and edit JSON as a collapsible tree with search, copy and path display).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngSpreadsheet } from 'tesserang/data';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-spreadsheet />
```

```ts
import { Component } from '@angular/core';
import { TngSpreadsheet } from 'tesserang/data';

@Component({
  selector: 'app-example',
  imports: [TngSpreadsheet],
  template: `
    <tng-spreadsheet />
  `,
})
export class Example {}
```

## More examples

### A budget with formulas

```html
<tng-spreadsheet
  [(data)]="data"
  [(styles)]="styles"
  [toolbar]="true"
  [rows]="15"
  [columnCount]="6"
  [frozenRows]="1"
  [frozenColumns]="1"
  height="22rem"
  ariaLabel="Quarterly budget"
  (selectionChange)="selection.set($event)"
  (cellEdit)="lastEdit.set($event)" />
```

```ts
import { signal } from '@angular/core';
import { TngSheetStyle, TngSheetValue, TngSpreadsheet } from 'tesserang/data';

// raw values: numbers and text as they are, formulas as text that starts with =
readonly data = signal<TngSheetValue[][]>([
  ['Category', 'Jan', 'Feb', 'Mar', 'Q1', 'Share'],
  ['Salary', 4200, 4200, 4350, '=SUM(B2:D2)'],
  ['Freelance', 600, 850, 400, '=SUM(B3:D3)'],
  ['Total income', '=SUM(B2:B3)', '=SUM(C2:C3)', '=SUM(D2:D3)', '=SUM(E2:E3)'],
  ['Rent', 1450, 1450, 1450, '=SUM(B5:D5)', '=E5/E$9'],
  // ...
  ['Status', '=IF(B10>=2500,"On track","Review")'],
  ['Look up', 'Utilities', '=VLOOKUP(B14,A5:E8,5,FALSE)'],
]);

// styles by A1 address
readonly styles = signal<Record<string, TngSheetStyle>>({
  A1: { bold: true, background: '#e0f2fe', color: '#075985' },
  B2: { format: 'currency', decimals: 0 },
  F5: { format: 'percent', decimals: 1 },
});
```

### 10,000 rows by 50 columns

```html
<tng-spreadsheet
  [(data)]="data"
  [rows]="10001"
  [columnCount]="50"
  [frozenRows]="2"
  [frozenColumns]="1"
  height="24rem" />
```

```ts
// 10,000 rows by 50 columns; only the cells on screen are in the DOM
const rows: TngSheetValue[][] = [];
for (let r = 0; r < 10000; r++) {
  rows.push([r + 1, (r * 7) % 40, ((r * 13) % 900) / 10, '=B' + (r + 3) + '*C' + (r + 3)]);
}
readonly data = signal(rows);
```

### Styles, number formats and column widths

```html
<tng-spreadsheet
  [(data)]="data"
  [(styles)]="styles"
  [(columnWidths)]="widths"
  [toolbar]="true"
  locale="en-US"
  currency="EUR" />
```

```ts
readonly styles = signal<Record<string, TngSheetStyle>>({
  C3: { format: 'number', decimals: 2 },
  C4: { format: 'percent', decimals: 1, color: '#0f766e' },
  C5: { format: 'currency', decimals: 2, background: '#fef3c7' },
  C6: { format: 'date', italic: true },   // the value is a date serial number (45306 is 15 Jan 2024)
});
readonly widths = signal([170, 110, 120]);   // pixels by column index
```

### Read only

```html
<tng-spreadsheet [data]="data" [readOnly]="true" height="14rem" />
```

```ts
readonly data: TngSheetValue[][] = [
  ['Region', 'Q1', 'Q2', 'Q3'],
  ['North', 120, 135, 150],
  ['Total', '=SUM(B2:B3)', '=SUM(C2:C3)', '=SUM(D2:D3)'],
];
```

### The helpers work without the component

```html
<!-- no component needed -->
<pre>{{ output }}</pre>
```

```ts
import { tngCellAddress, tngEvaluateSheet, tngIsSheetError, tngParseFormula, tngParseTsv, tngToTsv } from 'tesserang/data';

// errors come back as TngSheetError objects, never as text
const values = tngEvaluateSheet([[10, 20, '=A1+B1', '=C1/(A1-10)']]);
values[0].map((v) => (tngIsSheetError(v) ? v.code : v));   // [10, 20, 30, '#DIV/0!']

// what a formula reads
tngParseFormula('=SUM(A1:B2)*$C$3').ranges;   // [{ r1: 0, c1: 0, r2: 1, c2: 1 }]
tngCellAddress(3, 28);                        // 'AC4'

tngParseTsv('a\t"b\nc"\n');   // [['a', 'b\nc']]
tngToTsv([['x', 'has\ttab']]);  // 'x\t"has\ttab"'
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngSpreadsheet (`tng-spreadsheet`)

Import: `import { TngSpreadsheet } from 'tesserang/data';`

`<tng-spreadsheet [(data)]="cells">` is an editable grid with formulas. `data` is a two dimensional array of raw values; text that starts with `=` is a formula (`=SUM(A1:A9)`). Only the visible cells are in the DOM, so a sheet of 10,000 rows by 50 columns scrolls smoothly. Cells can be selected with the mouse, the keyboard or the headers, edited in place or in the formula bar, copied and pasted as tab separated text, filled by dragging the handle, and every change can be undone.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `columns` | `readonly string[]` |  | Column header labels; missing ones fall back to A, B, ... Z, AA. |
| `columnCount` | `number` |  | Number of columns when `columns` is not given (default: the widest row, at least 8). |
| `rows` | `number` |  | Number of rows (default: the data length, at least 20). |
| `frozenRows` | `number` | `0` | Number of rows that stay at the top while scrolling. |
| `frozenColumns` | `number` | `0` | Number of columns that stay at the left while scrolling. |
| `readOnly` | `boolean` | `false` | Allows selecting and copying but not editing, pasting, filling, clearing or formatting. |
| `showFormulaBar` | `boolean` | `true` | Shows the cell address and the formula bar above the grid. |
| `toolbar` | `boolean` | `false` | Shows a formatting toolbar (undo, bold, italic, alignment, number format, colours). |
| `defaultColumnWidth` | `number` | `104` | Width in pixels of a column that has no entry in `columnWidths`. |
| `rowHeight` | `number` | `28` | Height in pixels of every row. |
| `height` | `string` | `'24rem'` | CSS height of the scrolling grid. |
| `locale` | `string` | `'en-US'` | BCP 47 locale used for number, percent, currency and date formats. |
| `currency` | `string` | `'USD'` | ISO 4217 currency code of the currency format. |
| `maxHistory` | `number` | `100` | How many edits undo can step back through. |
| `ariaLabel` | `string` | `'Spreadsheet'` | Accessible name of the grid. |
| `labels` | `Partial<TngSheetLabels>` | `{}` | Overrides for the built-in texts (toolbar, announcements, accessible names). |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(data)]` | `TngSheetValue[][]` | `[]` | The raw cell values, row by row. Text that starts with `=` is a formula. Two way: edits write a new array. |
| `[(columnWidths)]` | `number[]` | `[]` | Column widths in pixels by column index; resizing a header writes here. Two way. |
| `[(styles)]` | `Record<string, TngSheetStyle>` | `{}` | Cell styles by A1 address, such as `{ B2: { bold: true, format: 'currency' } }`. Two way: the toolbar writes here. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(selectionChange)` | `TngSheetSelection` | Emits when the selection or the active cell changes. |
| `(cellEdit)` | `TngSheetCellEdit` | Emits when the user commits an edit typed into a cell or the formula bar. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `undo` | `(): void` | Steps back the last edit, paste, fill, clear or format change. |
| `redo` | `(): void` | Repeats the edit that undo stepped back. |
| `copy` | `(): Promise<void>` | Copies the selection as tab separated text; uses the clipboard API when it is available and keeps an internal copy either way. |
| `cut` | `(): Promise<void>` | Copies the selection and clears it once it is pasted somewhere (like a spreadsheet cut). |
| `paste` | `(): Promise<void>` | Pastes at the selection, from the clipboard API when it is available and from the last internal copy otherwise. |
| `setStyle` | `(patch: Partial<TngSheetStyle>): void` | Applies a style to every selected cell (null or undefined values remove that property). |
| `selectRange` | `(range: TngSheetRange): void` | Selects a rectangle and makes its first cell active. |
| `selectAll` | `(): void` | Selects every cell. |
| `setColumnWidth` | `(col: number, width: number): void` | Sets the width in pixels of one column. |
| `focusCell` | `(row: number, col: number): void` | Scrolls a cell into view and gives it keyboard focus. |

## Accessibility and keyboard

- Roles `grid`, `row`, `columnheader`, `rowheader` and `gridcell` with `aria-rowcount`, `aria-colcount`, `aria-rowindex`, `aria-colindex` and `aria-selected`. Only the active cell is in the tab order; `Tab` from outside lands on it. The active cell is always rendered, even when scrolled out of view, so focus is never lost.
- A polite live region announces the active cell with its value ("C1, 3") and the size of a multi cell selection.
- `↑` `↓` `←` `→` move, with `Shift` they extend the range, with `Ctrl` they jump to the edge of a block of data. `Home`, `End`, `Ctrl`+`Home`, `Ctrl`+`End`, `PageUp`, `PageDown`. `Ctrl`+`A` selects all.
- Typing replaces the content of the cell and starts editing. `Enter` or `F2` edits the existing content. While editing, `Enter` commits and moves down, `Tab` commits and moves right (with `Shift` the other way), `Esc` cancels. When editing started by typing the arrow keys commit and move; after `F2` they move the caret. Inside a multi cell selection `Enter` and `Tab` walk through the selection. `Tab` on the first or last column leaves the grid.
- `Delete` or `Backspace` clears. `Ctrl`+`Z` undoes, `Ctrl`+`Y` or `Ctrl`+`Shift`+`Z` redoes (history is bounded by `maxHistory`). `Ctrl`+`B` and `Ctrl`+`I` toggle bold and italic.
- Mouse: click, `Shift`+click to extend, `Ctrl`+click to add a range, drag to select (the grid scrolls at the edge), double click to edit, click a header to select the column or row, the corner selects all. Resizing a column is pointer only; call `setColumnWidth()` or bind `columnWidths` for another way.
- Touch: the grid scrolls with a swipe in both directions with the headers kept in place; a tap selects. All texts (toolbar names, "empty", "selected") come from the `labels` input.
- Frozen rows and columns, the headers and the row numbers are split into several sticky panes, so a screen reader may report a row in more than one piece.
- TngSpreadsheet: Cells can be selected with the mouse, the keyboard or the headers, edited in place or in the formula bar, copied and pasted as tab separated text, filled by dragging the handle, and every change can be undone.

## Related

- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Filter builder](https://tesserang.dev/components/filter-builder.md): An and/or rule editor that builds a query for a grid or an API.
- [JSON viewer and editor](https://tesserang.dev/components/json-viewer.md): Browse and edit JSON as a collapsible tree with search, copy and path display.

---

Source of truth: https://tesserang.dev/spreadsheet (this file is generated by `tools/gen-llm.mjs`).
