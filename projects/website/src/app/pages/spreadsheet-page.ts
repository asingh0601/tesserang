import { Component, ElementRef, inject, signal } from '@angular/core';
import { TngSheetCellEdit, TngSheetSelection, TngSheetStyle, TngSheetValue, TngSpreadsheet, tngCellAddress, tngEvaluateSheet, tngIsSheetError, tngParseFormula, tngParseTsv, tngToTsv } from 'tesserang/data';
import { DemoBlock } from '../shared/demo-block';
import { SiteHtml, SiteI18n, SiteTranslatePipe, registerEn } from '../shared/site-i18n';
import en from './spreadsheet-page.en.json';

registerEn('spreadsheet', en);

const MONTHS = ['Jan', 'Feb', 'Mar'];

function budget(): { data: TngSheetValue[][]; styles: Record<string, TngSheetStyle> } {
  const data: TngSheetValue[][] = [
    ['Category', ...MONTHS, 'Q1', 'Share'],
    ['Salary', 4200, 4200, 4350, '=SUM(B2:D2)'],
    ['Freelance', 600, 850, 400, '=SUM(B3:D3)'],
    ['Total income', '=SUM(B2:B3)', '=SUM(C2:C3)', '=SUM(D2:D3)', '=SUM(E2:E3)'],
    ['Rent', 1450, 1450, 1450, '=SUM(B5:D5)', '=E5/E$9'],
    ['Groceries', 520, 575, 498, '=SUM(B6:D6)', '=E6/E$9'],
    ['Transport', 140, 120, 165, '=SUM(B7:D7)', '=E7/E$9'],
    ['Utilities', 210, 190, 175, '=SUM(B8:D8)', '=E8/E$9'],
    ['Total expenses', '=SUM(B5:B8)', '=SUM(C5:C8)', '=SUM(D5:D8)', '=SUM(E5:E8)', '=SUM(F5:F8)'],
    ['Savings', '=B4-B9', '=C4-C9', '=D4-D9', '=E4-E9'],
    ['Savings rate', '=B10/B4', '=C10/C4', '=D10/D4', '=E10/E4'],
    ['Status', '=IF(B10>=2500,"On track","Review")', '=IF(C10>=2500,"On track","Review")', '=IF(D10>=2500,"On track","Review")', '=IF(AND(B10>0,C10>0,D10>0),"Positive","Check")'],
    [],
    ['Look up', 'Utilities', '=VLOOKUP(B14,A5:E8,5,FALSE)', 'Average rent', '=ROUND(AVERAGE(B5:D5),0)'],
  ];
  const styles: Record<string, TngSheetStyle> = {};
  for (const c of 'ABCDEF') styles[c + '1'] = { bold: true, align: c === 'A' ? 'left' : 'right', background: '#e0f2fe', color: '#075985' };
  for (let r = 2; r <= 10; r++) for (const c of 'BCDE') styles[c + r] = { format: 'currency', decimals: 0 };
  for (const r of [4, 9, 10]) for (const c of 'ABCDEF') styles[c + r] = { ...(styles[c + r] ?? {}), bold: true };
  for (const c of 'BCDE') styles[c + '11'] = { format: 'percent', decimals: 1, italic: true };
  for (let r = 5; r <= 9; r++) styles['F' + r] = { ...(styles['F' + r] ?? {}), format: 'percent', decimals: 1 };
  styles['C14'] = { format: 'currency', decimals: 0, bold: true };
  styles['E14'] = { format: 'currency', decimals: 0 };
  return { data, styles };
}

const FIRST = ['Asha', 'Ben', 'Cy', 'Dee', 'Eli', 'Fay', 'Gus', 'Hana'];
const CITY = ['Lisbon', 'Oslo', 'Pune', 'Wellington', 'Nairobi', 'Vienna'];

function bigSheet(): TngSheetValue[][] {
  const rows: TngSheetValue[][] = [];
  const head: TngSheetValue[] = ['Total'];
  for (let c = 1; c < 50; c++) {
    const col = String.fromCharCode(65 + c);
    head.push(c < 6 ? `=SUM(${col}3:${col}10001)` : null);
  }
  rows.push(head);
  rows.push(['Id', 'Qty', 'Price', 'Amount', 'Name', 'City']);
  for (let r = 0; r < 9999; r++) {
    const n = r + 3;
    const row: TngSheetValue[] = [r + 1, (r * 7) % 40, (((r * 13) % 900) + 100) / 10, `=B${n}*C${n}`, FIRST[r % FIRST.length] + ' ' + (r % 97), CITY[r % CITY.length]];
    for (let c = 6; c < 50; c++) row.push(((r + 1) * (c + 3)) % 1000);
    rows.push(row);
  }
  return rows;
}

@Component({
  imports: [TngSpreadsheet, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'spreadsheet.title' | t }}</h1>
    <p class="lead" [tHtml]="'spreadsheet.lead'"></p>

    <web-demo [title]="'spreadsheet.budget.title' | t" [code]="budgetCode" [ts]="budgetTs">
      <div class="stack">
        <tng-spreadsheet
          [(data)]="budgetData"
          [(styles)]="budgetStyles"
          [toolbar]="true"
          [rows]="15"
          [columnCount]="6"
          [frozenRows]="1"
          [frozenColumns]="1"
          [defaultColumnWidth]="116"
          height="22rem"
          ariaLabel="Quarterly budget"
          (selectionChange)="selection.set($event)"
          (cellEdit)="lastEdit.set($event)"
        />
        <p class="muted">
          {{ 'spreadsheet.budget.selection' | t }} <code>{{ selection()?.rangeAddress ?? 'A1' }}</code>
          · {{ 'spreadsheet.budget.lastEdit' | t }} <code>{{ editText() }}</code>
        </p>
        <p class="muted" [tHtml]="'spreadsheet.budget.tryIt'"></p>
      </div>
    </web-demo>

    <web-demo [title]="'spreadsheet.big.title' | t" [code]="bigCode" [ts]="bigTs">
      <div class="stack">
        <tng-spreadsheet [(data)]="big" [rows]="10001" [columnCount]="50" [frozenRows]="2" [frozenColumns]="1" height="24rem" ariaLabel="Ten thousand rows" />
        <p class="muted">
          <span [tHtml]="'spreadsheet.big.intro'" [tHtmlParams]="{ count: domCells() }"></span>
          <button type="button" class="mini" (click)="countCells()">{{ 'spreadsheet.big.count' | t }}</button>
          <button type="button" class="mini" (click)="bump()">{{ 'spreadsheet.big.bump' | t }}</button>
        </p>
      </div>
    </web-demo>

    <web-demo [title]="'spreadsheet.styles.title' | t" [code]="styleCode" [ts]="styleTs">
      <div class="stack">
        <tng-spreadsheet [(data)]="fmtData" [(styles)]="fmtStyles" [(columnWidths)]="widths" [toolbar]="true" [rows]="9" [columnCount]="5" height="16rem" locale="en-US" currency="EUR" ariaLabel="Formats" />
        <p class="muted">{{ 'spreadsheet.styles.widths' | t }} <code>{{ widths().join(', ') || ('spreadsheet.styles.defaults' | t) }}</code>. {{ 'spreadsheet.styles.resize' | t }}</p>
      </div>
    </web-demo>

    <web-demo [title]="'spreadsheet.readOnly.title' | t" [code]="readCode" [ts]="readTs">
      <div class="stack">
        <tng-spreadsheet [data]="readData" [readOnly]="true" [rows]="8" [columnCount]="4" height="14rem" ariaLabel="Read only sheet" />
        <p class="muted" [tHtml]="'spreadsheet.readOnly.note'"></p>
      </div>
    </web-demo>

    <web-demo [title]="'spreadsheet.helpers.title' | t" [code]="helperCode" [ts]="helperTs">
      <div class="stack">
        <pre class="out">{{ helperOut }}</pre>
      </div>
    </web-demo>

    <h2>{{ 'spreadsheet.formulas.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'spreadsheet.formulas.syntax'"></li>
      <li [tHtml]="'spreadsheet.formulas.operators'"></li>
      <li [tHtml]="'spreadsheet.formulas.functions'"></li>
      <li [tHtml]="'spreadsheet.formulas.errors'"></li>
      <li [tHtml]="'spreadsheet.formulas.noEval'"></li>
      <li [tHtml]="'spreadsheet.formulas.recalc'"></li>
    </ul>

    <h2>{{ 'spreadsheet.copy.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'spreadsheet.copy.clipboard'"></li>
      <li [tHtml]="'spreadsheet.copy.relative'"></li>
      <li [tHtml]="'spreadsheet.copy.fill'"></li>
      <li [tHtml]="'spreadsheet.copy.events'"></li>
    </ul>

    <h2>{{ 'spreadsheet.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'spreadsheet.a11y.roles'"></li>
      <li [tHtml]="'spreadsheet.a11y.live'"></li>
      <li [tHtml]="'spreadsheet.a11y.navigation'"></li>
      <li [tHtml]="'spreadsheet.a11y.editing'"></li>
      <li [tHtml]="'spreadsheet.a11y.clearUndo'"></li>
      <li [tHtml]="'spreadsheet.a11y.mouse'"></li>
      <li [tHtml]="'spreadsheet.a11y.touch'"></li>
      <li [tHtml]="'spreadsheet.a11y.frozen'"></li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); margin: 0.75rem 0 0; }
    .stack { width: 100%; min-width: 0; }
    .out { margin: 0; padding: 0.75rem; max-height: 18rem; overflow: auto; border: 1px solid var(--tng-border); border-radius: 8px; background: var(--tng-surface-raised); font-size: 0.8125rem; }
    .mini { margin-left: 0.5rem; padding: 0.15rem 0.6rem; border: 1px solid var(--tng-border); border-radius: 6px; background: var(--tng-surface); color: var(--tng-text); font: inherit; font-size: 0.8125rem; cursor: pointer; }
    .mini:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--tng-focus-ring); }
  `,
})
export class SpreadsheetPage {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly site = inject(SiteI18n);
  private readonly initial = budget();

  protected readonly budgetData = signal<TngSheetValue[][]>(this.initial.data);
  protected readonly budgetStyles = signal<Record<string, TngSheetStyle>>(this.initial.styles);
  protected readonly selection = signal<TngSheetSelection | null>(null);
  protected readonly lastEdit = signal<TngSheetCellEdit | null>(null);
  protected editText(): string {
    const e = this.lastEdit();
    if (!e) return this.site.t('spreadsheet.budget.none');
    const empty = this.site.t('spreadsheet.budget.empty');
    return this.site.t('spreadsheet.budget.edit', { address: e.address, oldValue: String(e.oldValue ?? empty), newValue: String(e.newValue ?? empty) });
  }

  protected readonly big = signal<TngSheetValue[][]>(bigSheet());
  protected readonly domCells = signal(0);

  protected countCells(): void {
    const grid = this.host.nativeElement.querySelector('[aria-label="Ten thousand rows"]');
    this.domCells.set(grid ? grid.querySelectorAll('.tng-ss__cell').length : 0);
  }

  protected bump(): void {
    const next = this.big().map((r) => r.slice());
    next[2][1] = ((next[2][1] as number) ?? 0) + 100;
    this.big.set(next);
  }

  protected readonly fmtData = signal<TngSheetValue[][]>([
    ['Format', 'Raw value', 'Shown'],
    ['General', 1234.5678, '=B2'],
    ['Number, 2 decimals', 1234.5678, '=B3'],
    ['Percent, 1 decimal', 0.2575, '=B4'],
    ['Currency (EUR)', 1234.5, '=B5'],
    ['Date', 45306, '=B6'],
    ['Text', 42, '=B7'],
    ['Boolean and error', true, '=1/0'],
  ]);
  protected readonly fmtStyles = signal<Record<string, TngSheetStyle>>({
    A1: { bold: true },
    B1: { bold: true, align: 'right' },
    C1: { bold: true, align: 'right' },
    C3: { format: 'number', decimals: 2 },
    C4: { format: 'percent', decimals: 1, color: '#0f766e' },
    C5: { format: 'currency', decimals: 2, background: '#fef3c7', color: '#92400e' },
    C6: { format: 'date', italic: true },
    C7: { format: 'text', align: 'center' },
  });
  protected readonly widths = signal<number[]>([170, 110, 120]);

  protected readonly readData: TngSheetValue[][] = [
    ['Region', 'Q1', 'Q2', 'Q3'],
    ['North', 120, 135, 150],
    ['South', 98, 110, 87],
    ['East', 143, 129, 160],
    ['Total', '=SUM(B2:B4)', '=SUM(C2:C4)', '=SUM(D2:D4)'],
  ];

  protected readonly helperOut = (() => {
    const sheet: TngSheetValue[][] = [
      [10, 20, '=A1+B1', '=C1/(A1-10)'],
      ['=SUM(A1:C1)', '=IF(A2>0,"yes","no")', '=A2', '=B2'],
      ['="a"&"b"', '=UPPER(A3)', '=D1', '=C2+1'],
    ];
    const values = tngEvaluateSheet(sheet).map((row) => row.map((v) => (tngIsSheetError(v) ? v.code : v)));
    const parsed = tngParseFormula('=SUM(A1:B2)*$C$3');
    const tsv = tngToTsv([
      ['name', 'note'],
      ['Ana', 'line 1\nline 2'],
    ]);
    return [
      'tngEvaluateSheet(sheet) =>',
      JSON.stringify(values),
      '',
      'tngParseFormula("=SUM(A1:B2)*$C$3") reads',
      JSON.stringify({ cells: parsed.cells, ranges: parsed.ranges }),
      '',
      'address of row 4, column 29: ' + tngCellAddress(3, 28),
      '',
      'tngToTsv => ' + JSON.stringify(tsv),
      'tngParseTsv => ' + JSON.stringify(tngParseTsv(tsv)),
    ].join('\n');
  })();

  protected readonly budgetCode = `<tng-spreadsheet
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
  (cellEdit)="lastEdit.set($event)" />`;

  protected readonly budgetTs = `import { signal } from '@angular/core';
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
});`;

  protected readonly bigCode = `<tng-spreadsheet
  [(data)]="data"
  [rows]="10001"
  [columnCount]="50"
  [frozenRows]="2"
  [frozenColumns]="1"
  height="24rem" />`;

  protected readonly bigTs = `// 10,000 rows by 50 columns; only the cells on screen are in the DOM
const rows: TngSheetValue[][] = [];
for (let r = 0; r < 10000; r++) {
  rows.push([r + 1, (r * 7) % 40, ((r * 13) % 900) / 10, '=B' + (r + 3) + '*C' + (r + 3)]);
}
readonly data = signal(rows);`;

  protected readonly styleCode = `<tng-spreadsheet
  [(data)]="data"
  [(styles)]="styles"
  [(columnWidths)]="widths"
  [toolbar]="true"
  locale="en-US"
  currency="EUR" />`;

  protected readonly styleTs = `readonly styles = signal<Record<string, TngSheetStyle>>({
  C3: { format: 'number', decimals: 2 },
  C4: { format: 'percent', decimals: 1, color: '#0f766e' },
  C5: { format: 'currency', decimals: 2, background: '#fef3c7' },
  C6: { format: 'date', italic: true },   // the value is a date serial number (45306 is 15 Jan 2024)
});
readonly widths = signal([170, 110, 120]);   // pixels by column index`;

  protected readonly readCode = `<tng-spreadsheet [data]="data" [readOnly]="true" height="14rem" />`;
  protected readonly readTs = `readonly data: TngSheetValue[][] = [
  ['Region', 'Q1', 'Q2', 'Q3'],
  ['North', 120, 135, 150],
  ['Total', '=SUM(B2:B3)', '=SUM(C2:C3)', '=SUM(D2:D3)'],
];`;

  protected readonly helperCode = `<!-- no component needed -->
<pre>{{ output }}</pre>`;
  protected readonly helperTs = `import { tngCellAddress, tngEvaluateSheet, tngIsSheetError, tngParseFormula, tngParseTsv, tngToTsv } from 'tesserang/data';

// errors come back as TngSheetError objects, never as text
const values = tngEvaluateSheet([[10, 20, '=A1+B1', '=C1/(A1-10)']]);
values[0].map((v) => (tngIsSheetError(v) ? v.code : v));   // [10, 20, 30, '#DIV/0!']

// what a formula reads
tngParseFormula('=SUM(A1:B2)*$C$3').ranges;   // [{ r1: 0, c1: 0, r2: 1, c2: 1 }]
tngCellAddress(3, 28);                        // 'AC4'

tngParseTsv('a\\t"b\\nc"\\n');   // [['a', 'b\\nc']]
tngToTsv([['x', 'has\\ttab']]);  // 'x\\t"has\\ttab"'`;
}
