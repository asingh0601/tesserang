import { Component, signal, viewChild } from '@angular/core';
import { TngButton } from 'tesserang';
import { TngImportField, TngImportResult, TngImportWizard, tngImportEmail, tngImportIsoDate, tngImportNumber, tngImportOneOf, tngParseCsv } from 'tesserang/data';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './import-wizard-page.en.json';

registerEn('import-wizard', en);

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
  imports: [TngImportWizard, TngButton, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'import-wizard.title' | t }}</h1>
    <p class="lead">{{ 'import-wizard.lead' | t }}</p>

    <web-demo [title]="'import-wizard.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <div class="bar">
        <button tng-button variant="outline" size="sm" (click)="downloadSample()">{{ 'import-wizard.demos.basic.download' | t }}</button>
        <button tng-button variant="text" size="sm" (click)="loadSample()">{{ 'import-wizard.demos.basic.loadSample' | t }}</button>
      </div>
      <tng-import-wizard #wiz [fields]="fields" (complete)="done($event)" (cancel)="status.set({ key: 'import-wizard.status.cancelled' })" />
      <p class="muted" role="status">{{ status().key | t: status().params }}</p>
      @if (result(); as r) {
        <pre class="out">{{ summary(r) }}</pre>
      }
    </web-demo>

    <web-demo [title]="'import-wizard.demos.parse.title' | t" [code]="parseCode" [ts]="parseTs">
      <textarea class="ta" rows="4" [attr.aria-label]="'import-wizard.demos.parse.ariaLabel' | t" [value]="text()" (input)="text.set($any($event.target).value)"></textarea>
      <pre class="out">{{ parsed() }}</pre>
    </web-demo>

    <h2>{{ 'import-wizard.fields.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'import-wizard.fields.definition'"></li>
      <li [tHtml]="'import-wizard.fields.validators'"></li>
      <li [tHtml]="'import-wizard.fields.rows'"></li>
    </ul>

    <h2>{{ 'import-wizard.limits.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'import-wizard.limits.size'"></li>
      <li>{{ 'import-wizard.limits.separator' | t }}</li>
      <li>{{ 'import-wizard.limits.quotes' | t }}</li>
    </ul>

    <h2>{{ 'import-wizard.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'import-wizard.a11y.steps'"></li>
      <li [tHtml]="'import-wizard.a11y.dropZone'"></li>
      <li [tHtml]="'import-wizard.a11y.layout'"></li>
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
  protected readonly status = signal<{ key: string; params?: Record<string, string | number> }>({ key: 'import-wizard.status.waiting' });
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
    this.status.set({ key: 'import-wizard.status.imported', params: { imported: r.rows.length, skipped: r.skipped.length } });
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
