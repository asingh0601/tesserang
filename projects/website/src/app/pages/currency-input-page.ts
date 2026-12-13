import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngCurrencyInput, tngFormatCurrency, tngParseCurrency, tngToMinorUnits } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';

@Component({
  imports: [TngCurrencyInput, FormsModule, ReactiveFormsModule, JsonPipe, DemoBlock],
  template: `
    <h1>Currency input</h1>
    <p class="lead">
      An amount field that follows the locale while you type: grouping and decimal separators, the currency symbol where the locale puts it, and the number of decimals of the currency
      (yen 0, dollars 2, Kuwaiti dinars 3). All arithmetic uses decimal digits and integer minor units, so there is no floating point error. It works with <code>ngModel</code>,
      reactive forms and Signal Forms.
    </p>

    <web-demo title="ngModel with min, max and arrow keys" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
        <tng-currency-input [(ngModel)]="price" currency="USD" locale="en-US" [min]="5" [max]="2500" [step]="0.5" placeholder="0.00" ariaLabel="Price" />
        <p class="muted">Value: <code>{{ price | json }}</code> (a number in major units)</p>
        <p class="muted">Type <code>1234.5</code> or <code>1234,5</code> (both work), press <kbd>↑</kbd> <kbd>↓</kbd> to step, paste <code>$ 1.002,675</code> to see it rounded half away from zero. Min and max apply when you leave the field.</p>
      </div>
    </web-demo>

    <web-demo title="Locales and currencies" [code]="localeCode">
      <div class="grid">
        <label class="cell">United States, USD<tng-currency-input [ngModel]="1234567.89" currency="USD" locale="en-US" fluid /></label>
        <label class="cell">Germany, EUR<tng-currency-input [ngModel]="1234567.89" currency="EUR" locale="de-DE" fluid /></label>
        <label class="cell">France, EUR (spaces)<tng-currency-input [ngModel]="1234567.89" currency="EUR" locale="fr-FR" fluid /></label>
        <label class="cell">India, INR (lakh grouping)<tng-currency-input [ngModel]="1234567.89" currency="INR" locale="en-IN" fluid /></label>
        <label class="cell">Japan, JPY (no decimals)<tng-currency-input [ngModel]="1234567" currency="JPY" locale="ja-JP" fluid /></label>
        <label class="cell">Kuwait, KWD (3 decimals)<tng-currency-input [ngModel]="1234.567" currency="KWD" locale="en-US" fluid /></label>
        <label class="cell">Switzerland, CHF<tng-currency-input [ngModel]="1234567.89" currency="CHF" locale="de-CH" fluid /></label>
        <label class="cell">Code instead of symbol<tng-currency-input [ngModel]="42" currency="USD" currencyDisplay="code" locale="en-US" fluid /></label>
      </div>
    </web-demo>

    <web-demo title="Currency selector and minor units (reactive form)" [code]="reactiveCode" [ts]="reactiveTs">
      <div class="stack">
        <tng-currency-input [formControl]="total" [(currency)]="currency" [currencies]="['USD', 'EUR', 'JPY', 'KWD']" valueType="minor" locale="en-US" [min]="100" ariaLabel="Invoice total" />
        <p class="muted">Control value (minor units): <code>{{ total.value | json }}</code> · currency: <code>{{ currency() }}</code></p>
        <p class="muted">Errors: <code>{{ total.errors | json }}</code>. Switch to JPY and the amount is re-rounded to whole yen.</p>
      </div>
    </web-demo>

    <web-demo title="Negative amounts, validation and helpers" [code]="negCode">
      <div class="stack">
        <tng-currency-input [formControl]="balance" currency="EUR" locale="de-DE" [allowNegative]="true" [invalid]="balance.invalid" ariaLabel="Balance" />
        <p class="muted">Required, must be a negative or positive amount. Status: <code>{{ balance.status }}</code></p>
        <p class="muted">
          Helpers: <code>tngFormatCurrency(1234.5)</code> = <code>{{ formatted }}</code> · <code>tngParseCurrency('1.234,56 €', de-DE)</code> = <code>{{ parsed }}</code> · cents of 12.345 = <code>{{ cents }}</code>
        </p>
      </div>
    </web-demo>

    <web-demo title="States and sizes" [code]="stateCode">
      <div class="stack">
        <tng-currency-input [ngModel]="19.99" tngSize="small" ariaLabel="Small" />
        <tng-currency-input [ngModel]="19.99" ariaLabel="Default" />
        <tng-currency-input [ngModel]="19.99" tngSize="large" ariaLabel="Large" />
        <tng-currency-input [ngModel]="19.99" invalid ariaLabel="Invalid" />
        <tng-currency-input [ngModel]="19.99" disabled ariaLabel="Disabled" />
        <tng-currency-input [ngModel]="19.99" readonly ariaLabel="Read only" />
        <tng-currency-input [ngModel]="19.99" fluid ariaLabel="Fluid" />
      </div>
    </web-demo>

    <h2>How it behaves</h2>
    <ul>
      <li><code>locale</code> defaults to the <code>lang</code> of the page. While typing, <code>.</code> and <code>,</code> both start the decimals when that is unambiguous: the other character is accepted as the decimal point, and the grouping is added for you. Text pasted from a statement (<code>1.234,56</code>, <code>1 234,56</code>, <code>(12.00)</code>) is read by shape.</li>
      <li>Extra decimals are cut while typing and rounded half away from zero when pasted or written to the model (<code>2.675</code> is <code>2.68</code>, <code>-0.125</code> is <code>-0.13</code>). The caret stays on the same digit as the text is regrouped.</li>
      <li><code>valueType="number"</code> emits the amount as a number; <code>valueType="minor"</code> emits whole minor units (cents). Up to 15 digits are accepted so both stay exact in a JavaScript number.</li>
      <li><code>min</code> and <code>max</code> are applied when the field is left or stepped, and reported as <code>min</code> and <code>max</code> form errors. <code>allowNegative</code> is off by default.</li>
      <li>Changing <code>currency</code> (or <code>decimals</code>) re-rounds the amount to the new number of decimals.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>A text box with a decimal keypad on phones. <kbd>↑</kbd> <kbd>↓</kbd> step by <code>step</code>; <kbd>Shift</kbd> with an arrow, <kbd>PgUp</kbd> and <kbd>PgDn</kbd> step ten times as much; <kbd>Enter</kbd> or leaving the field applies min, max and pads the decimals.</li>
      <li>The symbol is decorative; the currency code is attached to the field as a description, and the optional selector is a native select with its own label (<code>currencyLabel</code>). Give the field a visible label or <code>ariaLabel</code>.</li>
    </ul>
  `,
  styles: `
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .muted { color: var(--tng-text-muted); margin: 0; font-size: 0.9rem; overflow-wrap: anywhere; }
    .stack { display: flex; flex-direction: column; gap: 0.75rem; align-items: flex-start; width: 100%; max-width: 32rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: 1rem; width: 100%; }
    .cell { display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.8rem; color: var(--tng-text-muted); min-width: 0; }
  `,
})
export class CurrencyInputPage {
  protected price: number | null = 1234.5;
  protected readonly currency = signal('USD');
  protected readonly total = new FormControl<number | null>(129900, { validators: [] });
  protected readonly balance = new FormControl<number | null>(-42.5, { validators: [Validators.required] });

  protected readonly formatted = tngFormatCurrency(1234.5, { currency: 'USD', locale: 'en-US' });
  protected readonly parsed = tngParseCurrency('1.234,56 €', { currency: 'EUR', locale: 'de-DE' });
  protected readonly cents = String(tngToMinorUnits(12.345, 2));

  protected readonly basicCode = `<tng-currency-input
  [(ngModel)]="price"
  currency="USD"
  locale="en-US"
  [min]="5"
  [max]="2500"
  [step]="0.5"
  ariaLabel="Price" />`;
  protected readonly basicTs = `import { TngCurrencyInput } from 'tesserang';

@Component({ imports: [TngCurrencyInput, FormsModule], templateUrl: './checkout.html' })
export class Checkout {
  price: number | null = 1234.5; // major units, no floating point error is added
}`;
  protected readonly localeCode = `<tng-currency-input [ngModel]="amount" currency="EUR" locale="de-DE" />  <!-- 1.234.567,89 € -->
<tng-currency-input [ngModel]="amount" currency="INR" locale="en-IN" />  <!-- ₹12,34,567.89 -->
<tng-currency-input [ngModel]="amount" currency="JPY" locale="ja-JP" />  <!-- ￥1,234,567 -->
<tng-currency-input [ngModel]="amount" currency="KWD" />                 <!-- 3 decimals -->
<tng-currency-input [ngModel]="amount" currency="USD" currencyDisplay="code" />`;
  protected readonly reactiveCode = `<tng-currency-input
  [formControl]="total"
  [(currency)]="currency"
  [currencies]="['USD', 'EUR', 'JPY', 'KWD']"
  valueType="minor"
  [min]="100" />`;
  protected readonly reactiveTs = `total = new FormControl<number | null>(129900); // 1,299.00 USD in cents
currency = signal('USD');
// total.errors -> { min: { min: 100, actual: 50 } }`;
  protected readonly negCode = `<tng-currency-input [formControl]="balance" currency="EUR" locale="de-DE" [allowNegative]="true" />

import { tngFormatCurrency, tngParseCurrency, tngToMinorUnits } from 'tesserang';
tngFormatCurrency(1234.5, { currency: 'USD' });                              // '$1,234.50'
tngParseCurrency('1.234,56 €', { currency: 'EUR', locale: 'de-DE' });        // 1234.56
tngToMinorUnits(12.345, 2);                                                  // 1235n (half away from zero)`;
  protected readonly stateCode = `<tng-currency-input [ngModel]="amount" tngSize="small" />
<tng-currency-input [ngModel]="amount" invalid />
<tng-currency-input [ngModel]="amount" disabled />
<tng-currency-input [ngModel]="amount" readonly />
<tng-currency-input [ngModel]="amount" fluid />

<!-- Signal Forms -->
<tng-currency-input [formField]="f.amount" />`;
}
