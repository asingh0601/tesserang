import { Component, signal, viewChild } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngImportField, TngImportResult, TngImportWizard, tngImportEmail, tngImportIsoDate, tngImportNumber, tngImportOneOf, tngParseCsv } from 'tesserang/data';
import { DemoBlock } from '../shared/demo-block';

const SAMPLE = [
  'Full name,E-mail address,Plan,Seats,Signed up',
  'Ada Lovelace,ada@example.com,pro,12,2024-03-14',
  'Grace Hopper,grace@example,team,5,2024-02-30',
  '"Hopper, Grace M.",grace.h@example.com,free,abc,2024-05-01',
  ',nobody@example.com,pro,3,2024-06-09',
  'Alan Turing,alan@example.com,team,40,2024-07-21',
  '"=HYPERLINK(""http://evil.test"",""click"")",evil@example.com,free,1,2024-08-02',
].join('\n');

@Component({
  imports: [TngImportWizard, TngButton, DemoBlock],
  template: `
    <h1>Import wizard</h1>
    <p class="lead">
      Import a CSV or TSV file in four steps: upload (pick, drop or paste), map columns, preview and fix errors, confirm. The file is parsed in
      chunks in the browser, so 100,000 rows do not freeze the page, and every cell stays plain text: spreadsheet formulas are never run.
    </p>

    <web-demo title="Customers import with validation" [code]="basicCode" [ts]="basicTs">
      <div class="bar">
        <button tng-button variant="outline" size="sm" (click)="downloadSample()">Download a sample CSV</button>
        <button tng-button variant="text" size="sm" (click)="loadSample()">Load the sample without a file</button>
      </div>
      <tng-import-wizard #wiz [fields]="fields" (complete)="done($event)" (cancel)="status.set('Cancelled')" />
      <p class="muted" role="status">{{ status() }}</p>
      @if (result(); as r) {
        <pre class="out">{{ summary(r) }}</pre>
      }
    </web-demo>

    <web-demo title="Parsing without the component" [code]="parseCode" [ts]="parseTs">
      <textarea class="ta" rows="4" aria-label="CSV text" [value]="text()" (input)="text.set($any($event.target).value)"></textarea>
      <pre class="out">{{ parsed() }}</pre>
    </web-demo>

    <h2>Fields, validators and mapping</h2>
    <ul>
      <li>Each target field has a <code>key</code>, a <code>label</code>, <code>required</code>, <code>synonyms</code> for the automatic match (case, accents and punctuation are ignored), <code>validators</code> and an optional <code>transform</code> (for example text to number).</li>
      <li>A validator is a function <code>(value, row) =&gt; message | null</code>. Ready-made ones: <code>tngImportRequired</code>, <code>tngImportEmail</code>, <code>tngImportNumber</code>, <code>tngImportIsoDate</code>, <code>tngImportPattern</code>, <code>tngImportOneOf</code>, <code>tngImportMaxLength</code>, <code>tngImportNoFormula</code>. The <code>validators</code> input adds more per field key.</li>
      <li>Blank rows are skipped on their own. Rows with errors block the last step until the cell is fixed in the preview or the row is skipped. <code>complete</code> reports the rows, the skipped rows with a reason and the cell errors of the skipped rows.</li>
    </ul>

    <h2>Limits and encodings</h2>
    <ul>
      <li><code>maxFileSize</code> (default 10 MB) and <code>maxRows</code> (default 100,000) stop oversized files with a clear message; rows past the limit are ignored with a note.</li>
      <li>The separator is detected (comma, semicolon, tab or pipe) and can be changed after loading. A UTF-8 or UTF-16 byte order mark is honoured; bytes that are not valid UTF-8 are read as Windows-1252 and the wizard says so.</li>
      <li>Quoted fields may hold separators, line breaks and doubled quotes; CRLF, LF and CR all work; ragged rows are padded; a missing closing quote is reported instead of failing.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>The step list marks the current step with <code>aria-current="step"</code>, focus moves to the new step heading, and a polite live region reads out results and counts.</li>
      <li>The drop zone has a real <code>Choose file</code> button, so the whole flow works without a mouse. Each preview cell is a labelled text field with <code>aria-invalid</code> and its message linked by <code>aria-describedby</code>.</li>
      <li>Next stays disabled with the reason written next to it. On narrow containers the mapping table stacks and the buttons fill the width. Every text can be replaced through <code>labels</code>.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .bar { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 0.75rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.5rem 0 0; }
    .out { margin: 0.5rem 0 0; padding: 0.6rem 0.75rem; max-height: 14rem; overflow: auto; border: 1px solid var(--tng-border); border-radius: 8px; background: var(--tng-surface-raised); font-size: 0.8rem; white-space: pre-wrap; overflow-wrap: anywhere; }
    .ta { box-sizing: border-box; width: 100%; font: 0.85rem ui-monospace, Consolas, monospace; color: var(--tng-text); background: var(--tng-surface); border: 1px solid var(--tng-border-strong, var(--tng-border)); border-radius: 8px; padding: 0.5rem; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class ImportWizardPage {
  protected readonly wiz = viewChild.required<TngImportWizard>('wiz');
  protected readonly status = signal('Waiting for a file');
  protected readonly result = signal<TngImportResult | null>(null);
  protected readonly text = signal('id;note\n1;"line one\nline two"\n2;say ""hi""');

  protected readonly fields: TngImportField[] = [
    { key: 'name', label: 'Name', required: true, synonyms: ['full name', 'customer'] },
    { key: 'email', label: 'Email', required: true, synonyms: ['e-mail address'], validators: [tngImportEmail('Enter a valid e-mail address')] },
    { key: 'plan', label: 'Plan', validators: [tngImportOneOf(['free', 'pro', 'team'], 'Use free, pro or team')] },
    { key: 'seats', label: 'Seats', validators: [tngImportNumber('Enter a number', { min: 1 })], transform: v => (v === '' ? null : Number(v)) },
    { key: 'since', label: 'Signed up', synonyms: ['joined'], validators: [tngImportIsoDate('Use YYYY-MM-DD')] },
  ];

  protected parsed(): string {
    const r = tngParseCsv(this.text());
    return JSON.stringify({ delimiter: r.delimiter, rows: r.rows, warnings: r.warnings }, null, 1);
  }

  protected loadSample(): void {
    void this.wiz().loadText(SAMPLE, 'sample.csv');
  }

  protected downloadSample(): void {
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([SAMPLE], { type: 'text/csv' }));
    a.href = url;
    a.download = 'tesserang-sample.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  protected done(r: TngImportResult): void {
    this.result.set(r);
    this.status.set(`Imported ${r.rows.length} rows, skipped ${r.skipped.length}`);
  }

  protected summary(r: TngImportResult): string {
    return JSON.stringify({ imported: r.rows, skipped: r.skipped, errors: r.errors }, null, 1);
  }

  protected readonly basicCode = `<tng-import-wizard [fields]="fields" (complete)="done($event)" (cancel)="close()" />`;
  protected readonly basicTs = `fields: TngImportField[] = [
  { key: 'name', label: 'Name', required: true, synonyms: ['full name'] },
  { key: 'email', label: 'Email', required: true, validators: [tngImportEmail()] },
  { key: 'seats', label: 'Seats', validators: [tngImportNumber('Enter a number', { min: 1 })], transform: v => Number(v) },
];

done(result: TngImportResult) {
  save(result.rows);            // objects keyed by field key
  report(result.skipped, result.errors);
}`;
  protected readonly parseCode = `<textarea [value]="text()" (input)="text.set($any($event.target).value)"></textarea>
<pre>{{ parsed() }}</pre>`;
  protected readonly parseTs = `import { tngParseCsvAsync } from 'tesserang';
import { tngParseCsv } from 'tesserang/data';

const { rows, delimiter, warnings, truncated } = tngParseCsv(text);

// big input: parses in chunks and reports progress
const result = await tngParseCsvAsync(text, { maxRows: 100000, onProgress: f => bar.set(f) });`;
}
