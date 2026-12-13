import { Component, signal } from '@angular/core';
import { TngLineItem, TngLineItems, TngLineTotalsResult, tngLineTotals } from 'tesserang/payments';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngLineItems, DemoBlock],
  template: `
    <h1>Line items</h1>
    <p class="lead">
      An invoice style editable table: description, quantity, unit price, tax rate, discount and line total, with add, remove,
      duplicate and reorder, and a summary of subtotal, discount, tax by rate, shipping and total. All money is computed in
      integer minor units, so <code>0.1 + 0.2</code> is exactly <code>0.30</code>. Below 40rem of width each row becomes a card.
    </p>

    <web-demo title="Invoice with tax by rate" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
      <tng-line-items [(items)]="invoice" currency="EUR" locale="en-IE" [taxRates]="[0, 9, 23]" (totalsChange)="totals.set($event)" />
      <p class="muted">Total in minor units: {{ totals()?.total }} (tax {{ totals()?.tax }})</p>
      </div>
    </web-demo>

    <web-demo title="Prices that include tax, in US dollars" [code]="inclusiveCode">
      <div class="stack">
      <tng-line-items [(items)]="shop" currency="USD" locale="en-US" taxMode="inclusive" [taxRates]="[0, 8.875]" [showDiscount]="false" />
      </div>
    </web-demo>

    <web-demo title="Read-only" [code]="readonlyCode">
      <div class="stack">
      <tng-line-items [items]="invoice()" currency="EUR" locale="de-DE" [readonly]="true" [showShipping]="false" [showOrderDiscount]="false" />
      </div>
    </web-demo>

    <web-demo title="Limits, validation and credit lines" [code]="limitsCode">
      <div class="stack">
      <tng-line-items [(items)]="credit" currency="GBP" locale="en-GB" [maxItems]="4" [minItems]="1" [allowNegative]="true" showErrors="always" [taxRates]="[0, 20]" />
      </div>
    </web-demo>

    <h2>Rounding rules</h2>
    <p>The same rules are used by <code>tngLineTotals</code>, which you can call without the component, for example on the server. They are covered by unit tests.</p>
    <ol>
      <li>Everything is computed on exact decimal digits and integer minor units. Half a cent rounds away from zero (0.005 becomes 0.01, -0.005 becomes -0.01).</li>
      <li>A line is quantity times unit price, exact; the line discount is subtracted exactly and the line is rounded once. Unit prices may have more decimals than the currency (0.0125).</li>
      <li>The subtotal is the sum of the rounded lines. An order discount is rounded once and shared over the tax rates with the largest remainder method, so the parts add up to the cent.</li>
      <li>Tax is computed once per rate on the sum of that rate, not per line, and rounded once. For prices that include tax the tax is <code>amount x rate / (100 + rate)</code>.</li>
      <li>Shipping is added after the order discount and taxed at <code>shippingTaxRate</code>.</li>
      <li>Amounts are exact up to about 9 trillion in major units; values beyond that lose precision when turned into a JavaScript number.</li>
    </ol>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>It is a real table with column headers; every control is named with its column and row (for example <em>Qty, item 2</em>). On phones the headers become labels inside each card.</li>
      <li>Tab goes through the fields and the row buttons. <kbd>Alt</kbd> + <kbd>Up</kbd> or <kbd>Down</kbd> in a description moves the row; the move, add and remove buttons do the same and keep focus on the moved row.</li>
      <li>Adding a row focuses its description; removing one focuses its neighbour. A live region announces added, removed and moved rows.</li>
      <li>Errors are text under the field, linked with <code>aria-describedby</code>, and shown once a row was left (or at once with <code>showErrors="always"</code>). Every text is replaceable through <code>labels</code> and <code>messages</code>.</li>
      <li>Numbers accept a comma or a point as the decimal mark. The component also works as a form control, with a <code>lineItems</code> validation error listing the rows that have problems.</li>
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
