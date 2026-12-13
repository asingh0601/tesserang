import { Component, signal } from '@angular/core';
import { TngButton, TngExportColumn, TngExportDialog, TngExportResult, tngToCsv, tngToJson } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface Person {
  id: number;
  name: string;
  email: string;
  city: string;
  joined: Date;
  note: string;
}

@Component({
  imports: [TngButton, TngExportDialog, DemoBlock],
  template: `
    <h1>Export dialog</h1>
    <p class="lead">
      A dialog to export rows as CSV, TSV, JSON or a printable table. The user picks and orders the columns, all rows or only the selected ones,
      the file name and the separator. It builds a Blob, starts the download (or the browser print dialog) and also hands you the Blob.
    </p>

    <web-demo title="Export with selected rows" [code]="basicCode" [ts]="basicTs">
      <div class="bar">
        <button tng-button (click)="open.set(true)">Export...</button>
        <button tng-button variant="outline" (click)="toggleSelection()">{{ selected().length ? 'Clear selection' : 'Select the first two people' }}</button>
      </div>
      <p class="muted">{{ selected().length }} rows selected</p>
      <tng-export-dialog [(visible)]="open" [rows]="people" [columns]="columns" [selectedRows]="selected()" filename="people" (exported)="last.set($event)" />
      @if (last(); as l) {
        <p class="muted" role="status">Exported {{ l.rowCount }} rows as {{ l.filename }} ({{ l.blob.size }} bytes).</p>
      }
    </web-demo>

    <web-demo title="Writers without the dialog" [code]="writerCode" [ts]="writerTs">
      <pre class="out">{{ csvText }}</pre>
      <pre class="out">{{ jsonText }}</pre>
    </web-demo>

    <h2>Spreadsheet formula protection</h2>
    <p>
      A cell that starts with <code>=</code>, <code>+</code>, <code>-</code> or <code>@</code> can run as a formula when the CSV is opened in a spreadsheet.
      <code>tngToCsv</code> and the dialog put an apostrophe in front of such text by default (plain numbers such as -5 are left alone). Turn it
      off with <code>guardFormulas: false</code> only for data you trust. The second person's note in the sample data shows it at work.
    </p>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The dialog traps focus, closes with Escape and returns focus to the button that opened it. Formats are a radio group; columns are checkboxes with Move up and Move down buttons, so ordering needs no dragging.</li>
      <li>The preview shows what the first five rows will look like. Export stays disabled, with a note, when no column or row is chosen.</li>
      <li>File names are cleaned (path characters, control characters and reserved Windows names). Every text can be replaced through <code>labels</code>.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .bar { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    .out { margin: 0.5rem 0 0; padding: 0.6rem 0.75rem; max-height: 12rem; overflow: auto; border: 1px solid var(--tng-border); border-radius: 8px; background: var(--tng-surface-raised); font-size: 0.8rem; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class ExportDialogPage {
  protected readonly open = signal(false);
  protected readonly last = signal<TngExportResult | null>(null);
  protected readonly people: Person[] = [
    { id: 1, name: 'Ada Lovelace', email: 'ada@example.com', city: 'London', joined: new Date(Date.UTC(2024, 2, 14)), note: 'Likes "analytical" engines' },
    { id: 2, name: 'Grace Hopper', email: 'grace@example.com', city: 'New York', joined: new Date(Date.UTC(2024, 1, 2)), note: '=HYPERLINK("http://evil.test","open me")' },
    { id: 3, name: 'Hopper, Jr.', email: 'jr@example.com', city: 'Zürich', joined: new Date(Date.UTC(2024, 4, 1)), note: 'Two\nlines' },
    { id: 4, name: 'Alan Turing', email: 'alan@example.com', city: 'Manchester', joined: new Date(Date.UTC(2024, 6, 21)), note: '+49 170 5550123' },
  ];
  protected readonly selected = signal<Person[]>([]);
  protected readonly columns: TngExportColumn[] = [
    { key: 'id', label: 'ID' },
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'E-mail' },
    { key: 'city', label: 'City' },
    { key: 'joined', label: 'Joined', format: v => (v as Date).toISOString().slice(0, 10) },
    { key: 'note', label: 'Note' },
  ];
  protected readonly csvText = tngToCsv(this.people.slice(0, 3), [this.columns[1], this.columns[5]]);
  protected readonly jsonText = tngToJson(this.people.slice(0, 2), this.columns, { pretty: false, useLabels: true });

  protected toggleSelection(): void {
    this.selected.set(this.selected().length ? [] : this.people.slice(0, 2));
  }

  protected readonly basicCode = `<button tng-button (click)="open.set(true)">Export...</button>
<tng-export-dialog [(visible)]="open" [rows]="people" [columns]="columns" [selectedRows]="selected()"
  filename="people" (exported)="last.set($event)" />`;
  protected readonly basicTs = `columns: TngExportColumn[] = [
  { key: 'id', label: 'ID' },
  { key: 'name', label: 'Name' },
  { key: 'joined', label: 'Joined', format: v => (v as Date).toISOString().slice(0, 10) },
];

// $event: { blob, filename, format, rowCount, columns } - upload the blob yourself if you like
// set [download]="false" to skip the browser download`;
  protected readonly writerCode = `<pre>{{ csvText }}</pre>`;
  protected readonly writerTs = `import { tngToCsv, tngToJson, tngExportToTsv } from 'tesserang';

const csv = tngToCsv(rows, columns, { delimiter: ';', bom: true });
const json = tngToJson(rows, columns, { pretty: false, useLabels: true });`;
}
