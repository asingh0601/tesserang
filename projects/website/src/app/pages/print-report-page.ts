import { Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngPageBreak, TngPrintReport, TngSelectButton, TngPageNumberPosition } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './print-report-page.en.json';

registerEn('print-report', en);

interface Row {
  id: string;
  client: string;
  hours: number;
  amount: number;
}

@Component({
  imports: [TngPrintReport, TngPageBreak, TngButton, TngSelectButton, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'print-report.title' | t }}</h1>
    <p class="lead" [tHtml]="'print-report.lead'"></p>

    <web-demo [title]="'print-report.report.title' | t" [code]="reportCode" [ts]="reportTs">
      <div style="display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; margin-bottom: 0.75rem">
        <tng-select-button [ariaLabel]="'print-report.report.paper' | t" [(ngModel)]="size" [options]="sizes" [allowEmpty]="false" />
        <tng-select-button [ariaLabel]="'print-report.report.orientation' | t" [(ngModel)]="orientation" [options]="orientations" [allowEmpty]="false" />
        <button tng-button (click)="report()?.print()">{{ 'print-report.print' | t }}</button>
      </div>
      <tng-print-report #r [pageSize]="size()" [orientation]="orientation()" [margin]="18" watermark="DRAFT" ariaLabel="Invoice summary">
        <div tngReportHeader style="display: flex; justify-content: space-between; font-size: 0.8rem">
          <b>Northwind Studio</b><span>Invoice summary Q4</span>
        </div>
        <h2 style="margin-top: 0">Invoice summary</h2>
        <p>Billable work for the fourth quarter, grouped by client. Amounts are in euros and exclude VAT.</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 0.85rem">
          <thead>
            <tr><th align="left">Invoice</th><th align="left">Client</th><th align="right">Hours</th><th align="right">Amount</th></tr>
          </thead>
          <tbody>
            @for (row of rows; track row.id) {
              <tr><td>{{ row.id }}</td><td>{{ row.client }}</td><td align="right">{{ row.hours }}</td><td align="right">{{ row.amount }}</td></tr>
            }
          </tbody>
        </table>
        <section tngPageBreak="before avoid-inside">
          <h2>Notes</h2>
          <p>This section always starts on a new page (<code>tngPageBreak="before"</code>) and is kept in one piece when it fits (<code>avoid-inside</code>).</p>
        </section>
        <div tngReportFooter style="font-size: 0.75rem; opacity: 0.75">Confidential · Northwind Studio, Hamburg</div>
      </tng-print-report>
    </web-demo>

    <h2>{{ 'print-report.letter.heading' | t }}</h2>
    <p [tHtml]="'print-report.letter.intro'"></p>
    <web-demo [title]="'print-report.letter.title' | t" [code]="letterCode" [ts]="letterTs">
      <div class="bar">
        <div class="scroll"><tng-select-button [ariaLabel]="'print-report.letter.position' | t" [(ngModel)]="position" [options]="positions" [allowEmpty]="false" /></div>
        <button tng-button (click)="letter()?.print()">{{ 'print-report.print' | t }}</button>
        <span class="muted">{{ 'print-report.estimatedPages' | t: { count: letter()?.pageCount() ?? '' } }}</span>
      </div>
      <tng-print-report #l pageSize="Letter" orientation="landscape" margin="1in" [pageNumberPosition]="position()" pageNumberText="{page} / {pages}" ariaLabel="Quarterly letter">
        <div tngReportHeader class="hdr"><b>Northwind Studio</b><span>12 Harbour Road, Hamburg</span></div>
        <h2 style="margin-top: 0">Quarterly letter to clients</h2>
        @for (p of paragraphs; track $index) {
          <p>{{ p }}</p>
        }
        <div tngReportFooter class="ftr">northwind.example · +49 40 555 0100</div>
      </tng-print-report>
    </web-demo>

    <h2>{{ 'print-report.table.heading' | t }}</h2>
    <p [tHtml]="'print-report.table.intro'"></p>
    <web-demo [title]="'print-report.table.title' | t" [code]="tableCode" [ts]="tableTs">
      <div class="bar">
        <label class="chk"><input type="checkbox" [checked]="repeat()" (change)="repeat.set(!repeat())" /> {{ 'print-report.table.repeat' | t }}</label>
        <button tng-button (click)="tableReport()?.print()">{{ 'print-report.print' | t }}</button>
        <span class="muted">{{ 'print-report.estimatedPages' | t: { count: tableReport()?.pageCount() ?? '' } }}</span>
      </div>
      <tng-print-report #t pageSize="A5" [margin]="12" [repeatTableHeader]="repeat()" ariaLabel="Timesheet">
        <div tngReportHeader class="hdr"><b>Timesheet</b><span>October</span></div>
        <table class="tbl">
          <thead>
            <tr><th align="left">Invoice</th><th align="left">Client</th><th align="right">Hours</th><th align="right">Amount</th></tr>
          </thead>
          <tbody>
            @for (row of longRows; track row.id) {
              <tr><td>{{ row.id }}</td><td>{{ row.client }}</td><td align="right">{{ row.hours }}</td><td align="right">{{ row.amount }}</td></tr>
            }
          </tbody>
        </table>
        <div tngReportFooter class="ftr">Generated by Northwind Studio</div>
      </tng-print-report>
    </web-demo>

    <h2>{{ 'print-report.plain.heading' | t }}</h2>
    <p [tHtml]="'print-report.plain.intro'"></p>
    <web-demo [title]="'print-report.plain.title' | t" [code]="plainCode" [ts]="plainTs">
      <div class="bar">
        <label class="chk">{{ 'print-report.plain.watermark' | t }} <input class="in" [ngModel]="mark()" (ngModelChange)="mark.set($event)" maxlength="16" [attr.aria-label]="'print-report.plain.watermarkText' | t" /></label>
        <label class="chk"><input type="checkbox" [checked]="preview()" (change)="preview.set(!preview())" /> {{ 'print-report.plain.preview' | t }}</label>
        <label class="chk"><input type="checkbox" [checked]="numbers()" (change)="numbers.set(!numbers())" /> {{ 'print-report.plain.numbers' | t }}</label>
        <button tng-button (click)="plainReport()?.print()">{{ 'print-report.print' | t }}</button>
      </div>
      <tng-print-report #p pageSize="A4" [watermark]="mark()" [preview]="preview()" [pageNumbers]="numbers()" pagesLabel="About {pages} page(s) when printed" ariaLabel="Receipt">
        <h2 style="margin-top: 0">Receipt 2041</h2>
        <p>Paid in full on 3 October by Contoso Ltd. Thank you for your business.</p>
        <p>Amount: 1,420.00 EUR including VAT.</p>
      </tng-print-report>
    </web-demo>

    <h2>{{ 'print-report.how.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'print-report.how.print'"></li>
      <li [tHtml]="'print-report.how.numbers'"></li>
      <li [tHtml]="'print-report.how.fixed'"></li>
      <li [tHtml]="'print-report.how.estimate'"></li>
      <li>{{ 'print-report.how.light' | t }}</li>
    </ul>

    <h2>{{ 'print-report.breaks.heading' | t }}</h2>
    <p [tHtml]="'print-report.breaks.intro'"></p>
    <ul>
      <li [tHtml]="'print-report.breaks.before'"></li>
      <li [tHtml]="'print-report.breaks.after'"></li>
      <li [tHtml]="'print-report.breaks.avoidInside'"></li>
      <li [tHtml]="'print-report.breaks.combine'"></li>
    </ul>
  `,
  styles: `
    .bar { min-width: 0; display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; margin-bottom: 0.75rem; }
    .scroll { min-width: 0; max-width: 100%; overflow-x: auto; padding: 4px; }
    .muted { color: var(--tng-text-muted); font-size: 0.9rem; }
    .chk { display: inline-flex; align-items: center; gap: 0.4rem; }
    .in { height: 2.25rem; padding: 0 0.6rem; background: var(--tng-surface); color: var(--tng-text); border: 1px solid var(--tng-border-strong); border-radius: var(--tng-radius); font: inherit; width: 9rem; }
    .in:focus-visible { outline: 0; border-color: var(--tng-primary); box-shadow: 0 0 0 3px var(--tng-focus-ring); }
    .hdr { display: flex; justify-content: space-between; font-size: 0.8rem; }
    .ftr { font-size: 0.75rem; opacity: 0.75; }
    .tbl { width: 100%; border-collapse: collapse; font-size: 0.8rem; }
    .tbl td, .tbl th { padding: 0.25rem 0.2rem; border-bottom: 1px solid #ddd; }
  `,
})
export class PrintReportPage {
  protected readonly report = viewChild<TngPrintReport>('r');
  protected readonly size = signal<'A4' | 'Letter' | 'Legal'>('A4');
  protected readonly orientation = signal<'portrait' | 'landscape'>('portrait');
  protected readonly sizes = ['A4', 'Letter', 'Legal'];
  protected readonly orientations = ['portrait', 'landscape'];
  protected readonly letter = viewChild<TngPrintReport>('l');
  protected readonly tableReport = viewChild<TngPrintReport>('t');
  protected readonly plainReport = viewChild<TngPrintReport>('p');
  protected readonly position = signal<TngPageNumberPosition>('top-right');
  protected readonly positions: TngPageNumberPosition[] = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];
  protected readonly repeat = signal(true);
  protected readonly mark = signal('CONFIDENTIAL');
  protected readonly preview = signal(true);
  protected readonly numbers = signal(false);
  protected readonly paragraphs = [
    'Thank you for a strong fourth quarter. We shipped the new booking flow, moved every client project to the shared review board and cut the average turnaround from nine days to five.',
    'Next quarter we focus on accessibility audits and on a smaller number of larger engagements. If your team wants a review slot, reply to this letter before the end of the month.',
    'Our invoicing now follows the schedule enclosed with this letter. Hours are billed in quarter hour steps and every invoice lists the work item it belongs to, so your finance team can match them without a call.',
    'We also opened a second desk in Lisbon. Support hours extend by two hours in the evening, and the emergency line stays staffed around the clock for clients on the retainer plan.',
    'Finally, a note on data: all project archives are now encrypted at rest, and we delete working copies ninety days after a project closes unless you ask us to keep them.',
    'We look forward to the coming year with you. Please keep the enclosed schedule with your records, and write to us with any question at all.',
  ];
  protected readonly longRows: Row[] = Array.from({ length: 70 }, (_, i) => ({
    id: `INV-${3000 + i}`,
    client: ['Contoso Ltd', 'Fabrikam GmbH', 'Tailspin Toys', 'Litware Inc', 'Wingtip AG'][i % 5],
    hours: 2 + ((i * 5) % 17),
    amount: (2 + ((i * 5) % 17)) * 95,
  }));
  protected readonly rows: Row[] = Array.from({ length: 34 }, (_, i) => ({
    id: `INV-${2040 + i}`,
    client: ['Contoso Ltd', 'Fabrikam GmbH', 'Tailspin Toys', 'Litware Inc', 'Wingtip AG'][i % 5],
    hours: 6 + ((i * 7) % 29),
    amount: (6 + ((i * 7) % 29)) * 95,
  }));

  protected readonly reportCode = `<button tng-button (click)="report.print()">Print</button>
<tng-print-report #report pageSize="A4" orientation="portrait" [margin]="18" watermark="DRAFT"
  pageNumberText="Page {page} of {pages}">
  <div tngReportHeader>Northwind Studio · Invoice summary</div>

  <table>
    <thead>...</thead>   <!-- repeats on every page the table spans -->
    <tbody>...</tbody>
  </table>

  <section tngPageBreak="before avoid-inside">...</section>

  <div tngReportFooter>Confidential</div>
</tng-print-report>`;
  protected readonly reportTs = `report = viewChild.required(TngPrintReport);
// print() hides the rest of the page, opens the print dialog and restores the page afterwards.`;

  protected readonly letterCode = `<tng-print-report #r pageSize="Letter" orientation="landscape" margin="1in"
  [pageNumberPosition]="position()" pageNumberText="{page} / {pages}">
  <div tngReportHeader>Northwind Studio</div>
  <p>...</p>
  <div tngReportFooter>northwind.example</div>
</tng-print-report>
<span>Estimated pages: {{ report.pageCount() }}</span>`;
  protected readonly letterTs = `position = signal<TngPageNumberPosition>('top-right');
report = viewChild.required(TngPrintReport);
// positions: top-left, top-center, top-right, bottom-left, bottom-center, bottom-right`;
  protected readonly tableCode = `<tng-print-report pageSize="A5" [margin]="12" [repeatTableHeader]="repeat()">
  <div tngReportHeader>Timesheet</div>
  <table>
    <thead><tr><th>Invoice</th><th>Client</th><th>Hours</th><th>Amount</th></tr></thead>
    <tbody>
      @for (row of rows; track row.id) {
        <tr><td>{{ row.id }}</td>...</tr>
      }
    </tbody>
  </table>
  <div tngReportFooter>Generated by Northwind Studio</div>
</tng-print-report>`;
  protected readonly tableTs = `repeat = signal(true);
rows = Array.from({ length: 70 }, (_, i) => ({ id: 'INV-' + (3000 + i), /* ... */ }));`;
  protected readonly plainCode = `<tng-print-report pageSize="A4" [watermark]="mark()" [preview]="preview()" [pageNumbers]="numbers()"
  pagesLabel="About {pages} page(s) when printed">
  <h2>Receipt 2041</h2>
  <p>Paid in full on 3 October by Contoso Ltd.</p>
</tng-print-report>`;
  protected readonly plainTs = `mark = signal('CONFIDENTIAL');
preview = signal(true);
numbers = signal(false);`;
}
