import { Component, signal } from '@angular/core';
import { TngButton, TngExportColumn, TngExportDialog, TngExportResult, tngToCsv, tngToJson } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './export-dialog-page.en.json';

registerEn('export-dialog', en);

interface Person {
  id: number;
  name: string;
  email: string;
  city: string;
  joined: Date;
  note: string;
}

@Component({
  imports: [TngButton, TngExportDialog, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'export-dialog.title' | t }}</h1>
    <p class="lead">{{ 'export-dialog.lead' | t }}</p>

    <web-demo [title]="'export-dialog.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <div class="bar">
        <button tng-button (click)="open.set(true)">{{ 'export-dialog.demos.basic.export' | t }}</button>
        <button tng-button variant="outline" (click)="toggleSelection()">{{ (selected().length ? 'export-dialog.demos.basic.clearSelection' : 'export-dialog.demos.basic.selectFirstTwo') | t }}</button>
      </div>
      <p class="muted">{{ 'export-dialog.demos.basic.rowsSelected' | t: { count: selected().length } }}</p>
      <tng-export-dialog [(visible)]="open" [rows]="people" [columns]="columns" [selectedRows]="selected()" filename="people" (exported)="last.set($event)" />
      @if (last(); as l) {
        <p class="muted" role="status">{{ 'export-dialog.demos.basic.exported' | t: { rows: l.rowCount, filename: l.filename, bytes: l.blob.size } }}</p>
      }
    </web-demo>

    <web-demo [title]="'export-dialog.demos.writers' | t" [code]="writerCode" [ts]="writerTs">
      <pre class="out">{{ csvText }}</pre>
      <pre class="out">{{ jsonText }}</pre>
    </web-demo>

    <h2>{{ 'export-dialog.formulas.heading' | t }}</h2>
    <p [tHtml]="'export-dialog.formulas.text'"></p>

    <h2>{{ 'export-dialog.accessibility.heading' | t }}</h2>
    <ul>
      <li>{{ 'export-dialog.accessibility.dialog' | t }}</li>
      <li>{{ 'export-dialog.accessibility.preview' | t }}</li>
      <li [tHtml]="'export-dialog.accessibility.fileNames'"></li>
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
