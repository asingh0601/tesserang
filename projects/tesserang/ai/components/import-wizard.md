# Import wizard

> Import a CSV file in steps: upload, map columns, preview errors, confirm.

- Docs page: https://tesserang.dev/import-wizard
- Category: Data
- Selectors: `tng-import-wizard`
- Classes: `TngImportWizard`
- Import from: `tesserang/data`

## Overview

Import a CSV or TSV file in four steps: upload (pick, drop or paste), map columns, preview and fix errors, confirm. The file is parsed in chunks in the browser, so 100,000 rows do not freeze the page, and every cell stays plain text: spreadsheet formulas are never run.

## When to use

Use import wizard when you need this: import a CSV file in steps: upload, map columns, preview errors, confirm.

## When not to use

If this is not quite what you need, look at: [File manager](https://tesserang.dev/components/file-manager.md) (folders, breadcrumbs, upload, rename, delete and preview of files); [Export dialog](https://tesserang.dev/components/export-dialog.md) (choose a format and columns, then export rows as CSV, JSON or a printable table); [Data grid](https://tesserang.dev/components/grid.md) (virtual scrolling, sorting, filters, selection, column tools and CSV export); [Map and location picker](https://tesserang.dev/components/geo.md) (a coloured region map and a latitude and longitude picker).

## Install and import

TesseraNG components are standalone: import the class into the `imports` array of your component (never an NgModule).

```ts
import { TngImportWizard } from 'tesserang/data';
```

Setup of the package itself (`npm install tesserang`, the stylesheet, `provideTesserang`) is in AGENTS.md: https://tesserang.dev/AGENTS.md

## Minimal example

```html
<tng-import-wizard [fields]="fields" (complete)="save($event.rows)" (cancel)="close()" />
```

```ts
import { Component } from '@angular/core';
import { TngImportWizard } from 'tesserang/data';

@Component({
  selector: 'app-example',
  imports: [TngImportWizard],
  template: `
    <tng-import-wizard [fields]="fields" (complete)="save($event.rows)" (cancel)="close()" />
  `,
})
export class Example {
  protected readonly fields = []; // your data
  protected save(): void {
    // your code
  }
  protected close(): void {
    // your code
  }
}
```

## More examples

### Customers import with validation

```html
<tng-import-wizard [fields]="fields" (complete)="done($event)" (cancel)="close()" />
```

```ts
fields: TngImportField[] = [
  { key: 'name', label: 'Name', required: true, synonyms: ['full name'] },
  { key: 'email', label: 'Email', required: true, validators: [tngImportEmail()] },
  { key: 'seats', label: 'Seats', validators: [tngImportNumber('Enter a number', { min: 1 })], transform: v => Number(v) },
];

done(result: TngImportResult) {
  save(result.rows);            // objects keyed by field key
  report(result.skipped, result.errors);
}
```

### Parsing without the component

```html
<textarea [value]="text()" (input)="text.set($any($event.target).value)"></textarea>
<pre>{{ parsed() }}</pre>
```

```ts
import { tngParseCsvAsync } from 'tesserang';
import { tngParseCsv } from 'tesserang/data';

const { rows, delimiter, warnings, truncated } = tngParseCsv(text);

// big input: parses in chunks and reports progress
const result = await tngParseCsvAsync(text, { maxRows: 100000, onProgress: f => bar.set(f) });
```

## API

Generated from the library source. Inputs are signal inputs; two-way models use `[(name)]`.

### TngImportWizard (`tng-import-wizard`)

Import: `import { TngImportWizard } from 'tesserang/data';`

A step-by-step import of a CSV or TSV file: upload (file picker, drop or pasted text), map the columns to your fields, preview and fix the cells that fail validation, then confirm. The file is parsed in the browser in chunks, so 100,000 rows do not freeze the page, and cells are only ever read as text: nothing is evaluated. Emits `complete` with the rows, the skipped rows and the errors.

**Inputs** (signal inputs, bind with `[name]="value"` or `name="text"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `fields` (required) | `TngImportField[]` |  | The fields the finished rows contain: key, label, required, synonyms for the automatic mapping, validators and an optional transform. |
| `validators` | `Record<string, TngImportValidator[]>` | `{}` | Extra validators per field key, added to the ones on the field itself. A validator returns an error message or null. |
| `maxFileSize` | `number` | `10 * 1024 * 1024` | Largest file accepted, in bytes (default 10 MB). |
| `maxRows` | `number` | `100000` | Most data rows read; further rows are ignored with a note (default 100,000). |
| `accept` | `string` | `'.csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain'` | Value of the file picker's `accept` attribute. |
| `trim` | `boolean` | `true` | Remove spaces around every cell before validating (default true). |
| `pageSize` | `number` | `20` | How many rows the preview shows per page. |
| `labels` | `Partial<TngImportLabels>` | `{}` | Replaces any of the texts; give only the ones you change, for example for another language. |

**Two-way models** (bind with `[(name)]="signalOrProperty"`)

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `[(hasHeader)]` | `boolean` | `true` | Whether the first row holds column names. Two-way bindable; the user can change it after loading a file. |

**Outputs**

| Name | Payload | Description |
| --- | --- | --- |
| `(complete)` | `TngImportResult` | Emits when the user confirms the import. |
| `(cancel)` | `void` | Emits when the user cancels at any step. |
| `(stepChange)` | `number` | Emits the step index (0 to 3) whenever the step changes. |

**Methods** (call through a template reference or `viewChild`)

| Method | Signature | Description |
| --- | --- | --- |
| `reset` | `(): void` | Returns the wizard to the first step and forgets the loaded file. |
| `loadText` | `(text: string, name?: string): Promise<void>` | Loads CSV or TSV text as if the user had pasted it, and parses it. Resolves when the parse has finished. |

## Accessibility and keyboard

- The step list marks the current step with `aria-current="step"`, focus moves to the new step heading, and a polite live region reads out results and counts.
- The drop zone has a real `Choose file` button, so the whole flow works without a mouse. Each preview cell is a labelled text field with `aria-invalid` and its message linked by `aria-describedby`.
- Next stays disabled with the reason written next to it. On narrow containers the mapping table stacks and the buttons fill the width. Every text can be replaced through `labels`.

## Gotchas

- `TngImportWizard` has required inputs: `fields`.

## Related

- [File manager](https://tesserang.dev/components/file-manager.md): Folders, breadcrumbs, upload, rename, delete and preview of files.
- [Export dialog](https://tesserang.dev/components/export-dialog.md): Choose a format and columns, then export rows as CSV, JSON or a printable table.
- [Data grid](https://tesserang.dev/components/grid.md): Virtual scrolling, sorting, filters, selection, column tools and CSV export.
- [Map and location picker](https://tesserang.dev/components/geo.md): A coloured region map and a latitude and longitude picker.

---

Source of truth: https://tesserang.dev/import-wizard (this file is generated by `tools/gen-llm.mjs`).
