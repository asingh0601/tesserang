import { Component, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngButton, TngPageBreak, TngPrintReport, TngSelectButton, TngPageNumberPosition } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

interface Row {
  id: string;
  client: string;
  hours: number;
  amount: number;
}

@Component({
  imports: [TngPrintReport, TngPageBreak, TngButton, TngSelectButton, FormsModule, DemoBlock],
  template: `
    <h1>Print report</h1>
    <p class="lead">
      A paged document layout for printing. It previews the report on a sheet of paper with estimated page boundaries, and
      <code>print()</code> prints only the report: header and footer repeat on every page, page numbers go in the margin, table
      headers repeat, and dark mode is switched to light.
    </p>

    <web-demo title="Report with header, footer, breaks and watermark" [code]="reportCode" [ts]="reportTs">
      <div style="display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center; margin-bottom: 0.75rem">
        <tng-select-button ariaLabel="Paper" [(ngModel)]="size" [options]="sizes" [allowEmpty]="false" />
        <tng-select-button ariaLabel="Orientation" [(ngModel)]="orientation" [options]="orientations" [allowEmpty]="false" />
        <button tng-button (click)="report()?.print()">Print</button>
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

    <h2>Letterhead: Letter, landscape, page number position</h2>
    <p>
      <code>margin</code> accepts millimetres or a CSS length such as <code>1in</code>. <code>pageNumberPosition</code> chooses the
      margin box and <code>pageNumberText</code> the wording; the grey chips on the sheet show what each page will read.
      <code>pageCount</code> is a public signal with the estimated number of pages.
    </p>
    <web-demo title="Letter landscape with a top-right page number" [code]="letterCode" [ts]="letterTs">
      <div class="bar">
        <div class="scroll"><tng-select-button ariaLabel="Page number position" [(ngModel)]="position" [options]="positions" [allowEmpty]="false" /></div>
        <button tng-button (click)="letter()?.print()">Print</button>
        <span class="muted">Estimated pages: {{ letter()?.pageCount() }}</span>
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

    <h2>Long table with repeated header</h2>
    <p>
      With <code>repeatTableHeader</code> (on by default) every <code>thead</code> row is repeated on each printed page the table
      spans. The grey sheet shows A5 so the page boundaries come quickly. Rows are never split across a page.
    </p>
    <web-demo title="A5 table spanning several pages" [code]="tableCode" [ts]="tableTs">
      <div class="bar">
        <label class="chk"><input type="checkbox" [checked]="repeat()" (change)="repeat.set(!repeat())" /> Repeat table header</label>
        <button tng-button (click)="tableReport()?.print()">Print</button>
        <span class="muted">Estimated pages: {{ tableReport()?.pageCount() }}</span>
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

    <h2>Watermark, no page numbers, plain content</h2>
    <p>
      <code>watermark</code> is any short text drawn diagonally behind every page. <code>pageNumbers</code> off prints none, and
      <code>preview</code> off shows the content without the paper sheet (printing still uses the chosen paper).
    </p>
    <web-demo title="Custom watermark, page numbers off, plain preview" [code]="plainCode" [ts]="plainTs">
      <div class="bar">
        <label class="chk">Watermark <input class="in" [ngModel]="mark()" (ngModelChange)="mark.set($event)" maxlength="16" aria-label="Watermark text" /></label>
        <label class="chk"><input type="checkbox" [checked]="preview()" (change)="preview.set(!preview())" /> Paper preview</label>
        <label class="chk"><input type="checkbox" [checked]="numbers()" (change)="numbers.set(!numbers())" /> Page numbers</label>
        <button tng-button (click)="plainReport()?.print()">Print</button>
      </div>
      <tng-print-report #p pageSize="A4" [watermark]="mark()" [preview]="preview()" [pageNumbers]="numbers()" pagesLabel="About {pages} page(s) when printed" ariaLabel="Receipt">
        <h2 style="margin-top: 0">Receipt 2041</h2>
        <p>Paid in full on 3 October by Contoso Ltd. Thank you for your business.</p>
        <p>Amount: 1,420.00 EUR including VAT.</p>
      </tng-print-report>
    </web-demo>

    <h2>How printing works</h2>
    <ul>
      <li><code>print()</code> adds a class to <code>body</code> and to the report's ancestors, writes an <code>&#64;page</code> rule for the paper size, orientation and margin, calls <code>window.print()</code>, and removes everything again on <code>afterprint</code> (or when the component is destroyed). Nothing else on the page is changed permanently.</li>
      <li>Page numbers ("Page 2 of 5") use the browser's <code>counter(page)</code> and <code>counter(pages)</code> in a page margin box (<code>pageNumberPosition</code>, <code>pageNumberText</code>). Margin boxes work in Chrome and Edge 131 and later; where unsupported, no page number is printed.</li>
      <li>The header and footer are fixed elements, which browsers repeat on every printed page; they are drawn in the margin, so choose a <code>margin</code> tall enough for them.</li>
      <li>The preview's page boundaries are an estimate from the measured height of the content (red dashed lines); the browser decides the real ones. Use <code>tngPageBreak</code> where a break matters.</li>
      <li>The paper is always light, and the print stylesheet forces light colours even when the app is in dark mode.</li>
    </ul>

    <h2>Page breaks</h2>
    <p>Put <code>tngPageBreak</code> on any block inside the report.</p>
    <ul>
      <li><code>tngPageBreak="before"</code> (or an empty value) starts a new page at the element.</li>
      <li><code>tngPageBreak="after"</code> starts a new page after it.</li>
      <li><code>tngPageBreak="avoid-inside"</code> keeps the element on one page when it fits on one.</li>
      <li>Values combine with spaces: <code>tngPageBreak="before avoid-inside"</code>.</li>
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
