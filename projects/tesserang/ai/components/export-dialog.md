# Export dialog

> Choose a format and columns, then export rows as CSV, JSON or a printable table.

- Docs page: https://tesserang.dev/export-dialog
- Category: Data
- Selectors: `tng-export-dialog`
- Classes: `TngExportDialog`
- Import from: `tesserang`

## Overview

A dialog to export rows as CSV, TSV, JSON or a printable table. The user picks and orders the columns, all rows or only the selected ones, the file name and the separator. It builds a Blob, starts the download (or the browser print dialog) and also hands you the Blob.

## When to use

Use export dialog when you need this: choose a format and columns, then export rows as CSV, JSON or a printable table.

## When not to use

If this is not quite what you need, look at: [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export); [Import wizard](https://tesserang.dev/components/import-wizard.md) (import a CSV file in steps: upload, map columns, preview errors, confirm); [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md) (timelines, organisation charts, meters, list or grid views and tree tables); [Email builder](https://tesserang.dev/components/email-builder.md) (drag and drop blocks to design an email and export email safe HTML).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngExportDialog } from 'tesserang';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-export-dialog [(visible)]="open" [rows]="customers" [columns]="columns" [selectedRows]="picked" filename="customers" (exported)="log($event)" />
```

```ts
import { Component, signal } from '@angular/core';
import { TngExportDialog } from 'tesserang';

@Component({
  selector: 'app-example',
  imports: [TngExportDialog],
  template: `
    <tng-export-dialog [(visible)]="open" [rows]="customers" [columns]="columns" [selectedRows]="picked" filename="customers" (exported)="log($event)" />
  `,
})
export class Example {
  protected readonly open = signal<any>(null); // set the initial value
  protected readonly customers = []; // your data
  protected readonly columns = []; // your data
  protected readonly picked = []; // your data
  protected log(): void {
    // your code
  }
}
```

## More examples

### Export with selected rows

```html
<button tng-button (click)="open.set(true)">Export...</button>
<tng-export-dialog [(visible)]="open" [rows]="people" [columns]="columns" [selectedRows]="selected()"
  filename="people" (exported)="last.set($event)" />
```

```ts
columns: TngExportColumn[] = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Name' },
  { key: 'joined', label: 'Joined', format: v => (v as Date).toISOString().slice(0, 10) },
];

// $event: { blob, filename, format, rowCount, columns } - upload the blob yourself if you like
// set [download]="false" to skip the browser download
```

### Writers without the dialog

```html
<pre>{{ csvText }}</pre>
```

```ts
import { tngToCsv, tngToJson, tngExportToTsv } from 'tesserang';

const csv = tngToCsv(rows, columns, { delimiter: ';', bom: true });
const json = tngToJson(rows, columns, { pretty: false, useLabels: true });
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngExportDialog (`tng-export-dialog`)

Import: `import { TngExportDialog } from 'tesserang';`

A dialog for exporting rows: choose the format (CSV, TSV, JSON or a printable table), which columns to include and in which order, all rows or only the selected ones, the file name and the separator. It builds a Blob, starts the download (or the print dialog) and emits the Blob too. CSV and TSV protect against spreadsheet formula injection by default.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `rows` | `readonly any[]` | `[]` | All rows that can be exported, as objects. |
| `columns` (required) | `TngExportColumn[]` |  | The columns that can be exported, in their default order: key, label and an optional `format` function. |
| `selectedRows` | `readonly any[]` | `[]` | The rows the user has selected in the table behind the dialog; enables the "selected rows only" choice. |
| `formats` | `TngExportFormat[]` | `['csv', 'tsv', 'json', 'html']` | The formats offered, in order. |
| `filename` | `string` | `'export'` | The proposed file name without the extension. |
| `title` | `string` | `''` | Title of the printable table; defaults to the file name. |
| `download` | `boolean` | `true` | Start the download (or the print dialog) when the user exports. Turn it off to only receive the Blob from `exported`. |
| `closeOnExport` | `boolean` | `true` | Close the dialog after exporting. |
| `labels` | `Partial<TngExportLabels>` | `{}` | Replaces any of the texts; give only the ones you change. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(visible)]` | `boolean` | `false` | Whether the dialog is open. Two-way bindable. |
| `[(format)]` | `TngExportFormat` | `'csv'` | The format that is chosen. Two-way bindable. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(exported)` | `TngExportResult` | Emits the Blob, file name and details when the user exports. |

## Accessibility and keyboard

- The dialog traps focus, closes with Escape and returns focus to the button that opened it. Formats are a radio group; columns are checkboxes with Move up and Move down buttons, so ordering needs no dragging.
- The preview shows what the first five rows will look like. Export stays disabled, with a note, when no column or row is chosen.
- File names are cleaned (path characters, control characters and reserved Windows names). Every text can be replaced through `labels`.

## Gotchas

- `TngExportDialog` has required inputs: `columns`.

## Related

- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.
- [Import wizard](https://tesserang.dev/components/import-wizard.md): Import a CSV file in steps: upload, map columns, preview errors, confirm.
- [Timeline, org chart, data view](https://tesserang.dev/components/data-display.md): Timelines, organisation charts, meters, list or grid views and tree tables.
- [Email builder](https://tesserang.dev/components/email-builder.md): Drag and drop blocks to design an email and export email safe HTML.

---

Source of truth: https://tesserang.dev/export-dialog (this file is generated by `tools/gen-llm.mjs`).
