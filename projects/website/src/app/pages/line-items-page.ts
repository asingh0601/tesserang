import { Component, signal } from '@angular/core';
import { TngLineItem, TngLineItems, TngLineTotalsResult, tngLineTotals } from 'tesserang/payments';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './line-items-page.en.json';

registerEn('line-items', en);

@Component({
  imports: [TngLineItems, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'line-items.title' | t }}</h1>
    <p class="lead" [tHtml]="'line-items.lead'"></p>

    <web-demo [title]="'line-items.demos.invoice.title' | t" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
      <tng-line-items [(items)]="invoice" currency="EUR" locale="en-IE" [taxRates]="[0, 9, 23]" (totalsChange)="totals.set($event)" />
      <p class="muted">{{ 'line-items.demos.invoice.total' | t: { total: totals()?.total ?? '', tax: totals()?.tax ?? '' } }}</p>
      </div>
    </web-demo>

    <web-demo [title]="'line-items.demos.inclusive.title' | t" [code]="inclusiveCode">
      <div class="stack">
      <tng-line-items [(items)]="shop" currency="USD" locale="en-US" taxMode="inclusive" [taxRates]="[0, 8.875]" [showDiscount]="false" />
      </div>
    </web-demo>

    <web-demo [title]="'line-items.demos.readonly.title' | t" [code]="readonlyCode">
      <div class="stack">
      <tng-line-items [items]="invoice()" currency="EUR" locale="de-DE" [readonly]="true" [showShipping]="false" [showOrderDiscount]="false" />
      </div>
    </web-demo>

    <web-demo [title]="'line-items.demos.limits.title' | t" [code]="limitsCode">
      <div class="stack">
      <tng-line-items [(items)]="credit" currency="GBP" locale="en-GB" [maxItems]="4" [minItems]="1" [allowNegative]="true" showErrors="always" [taxRates]="[0, 20]" />
      </div>
    </web-demo>

    <h2>{{ 'line-items.rounding.heading' | t }}</h2>
    <p [tHtml]="'line-items.rounding.intro'"></p>
    <ol>
      <li>{{ 'line-items.rounding.exact' | t }}</li>
      <li>{{ 'line-items.rounding.line' | t }}</li>
      <li>{{ 'line-items.rounding.subtotal' | t }}</li>
      <li [tHtml]="'line-items.rounding.tax'"></li>
      <li [tHtml]="'line-items.rounding.shipping'"></li>
      <li>{{ 'line-items.rounding.range' | t }}</li>
    </ol>

    <h2>{{ 'line-items.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'line-items.a11y.table'"></li>
      <li [tHtml]="'line-items.a11y.keys'"></li>
      <li>{{ 'line-items.a11y.focus' | t }}</li>
      <li [tHtml]="'line-items.a11y.errors'"></li>
      <li [tHtml]="'line-items.a11y.numbers'"></li>
    </ul>
  `,
  styles: `
    .stack { min-width: 0; width: 100%; }
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.75rem 0 0; }
    ul, ol { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class LineItemsPage {
  protected readonly totals = signal<TngLineTotalsResult | null>(null);

  protected readonly invoice = signal<TngLineItem[]>([
    { id: 1, description: 'Website redesign (hours)', quantity: 24.5, unitPrice: 85, taxRate: 23, discount: 10 },
    { id: 2, description: 'Hosting, 12 months', quantity: 1, unitPrice: 189.9, taxRate: 23, discount: null },
    { id: 3, description: 'Printed handbook', quantity: 3, unitPrice: 14.95, taxRate: 9, discount: null },
  ]);
  protected readonly shop = signal<TngLineItem[]>([
    { id: 1, description: 'Canvas tote bag', quantity: 2, unitPrice: 18.5, taxRate: 8.875, discount: null },
    { id: 2, description: 'Postcards (pack)', quantity: 5, unitPrice: 0.1, taxRate: 0, discount: null },
  ]);
  protected readonly credit = signal<TngLineItem[]>([
    { id: 1, description: 'Consulting', quantity: 3, unitPrice: 120, taxRate: 20, discount: null },
    { id: 2, description: 'Refund: cancelled workshop', quantity: -1, unitPrice: 120, taxRate: 20, discount: null },
    { id: 3, description: '', quantity: 1, unitPrice: null, taxRate: 20, discount: null },
  ]);

  /** Shows the pure calculator without the component. */
  protected readonly sample = tngLineTotals([{ description: 'x', quantity: 3, unitPrice: 0.1, taxRate: 20, discount: null }]);

  protected readonly basicCode = `<tng-line-items [(items)]="invoice" currency="EUR" locale="en-IE" [taxRates]="[0, 9, 23]"
  (totalsChange)="totals.set($event)" />`;
  protected readonly basicTs = `import { Component, signal } from '@angular/core';
import { TngLineItem, TngLineItems, TngLineTotalsResult, tngLineTotals } from 'tesserang/payments';

@Component({
  imports: [TngLineItems],
  template: \`<tng-line-items [(items)]="invoice" currency="EUR" [taxRates]="[0, 9, 23]" (totalsChange)="totals.set($event)" />\`,
})
export class Invoice {
  invoice = signal<TngLineItem[]>([
    { id: 1, description: 'Website redesign (hours)', quantity: 24.5, unitPrice: 85, taxRate: 23, discount: 10 },
    { id: 2, description: 'Printed handbook', quantity: 3, unitPrice: 14.95, taxRate: 9, discount: null },
  ]);
  totals = signal<TngLineTotalsResult | null>(null);
}

// The calculator is a pure function. Amounts are integers in minor units (cents).
const t = tngLineTotals(
  [{ description: 'Pen', quantity: 3, unitPrice: 0.1, taxRate: 20, discount: null }],
  { currency: 'EUR', orderDiscount: { type: 'percent', value: 5 }, shipping: 4.9, shippingTaxRate: 20 },
);
// t.total, t.tax, t.taxLines [{ rate, base, tax }], t.lines [{ gross, discount, total }]`;
  protected readonly inclusiveCode = `<tng-line-items [(items)]="shop" currency="USD" locale="en-US" taxMode="inclusive"
  [taxRates]="[0, 8.875]" [showDiscount]="false" />`;
  protected readonly readonlyCode = `<tng-line-items [items]="invoice()" currency="EUR" locale="de-DE" [readonly]="true"
  [showShipping]="false" [showOrderDiscount]="false" />`;
  protected readonly limitsCode = `<tng-line-items [(items)]="credit" currency="GBP" locale="en-GB" [maxItems]="4" [minItems]="1"
  [allowNegative]="true" showErrors="always" [taxRates]="[0, 20]" />`;
}
