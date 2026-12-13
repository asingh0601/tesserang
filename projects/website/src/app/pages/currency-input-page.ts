import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngCurrencyInput, tngFormatCurrency, tngParseCurrency, tngToMinorUnits } from 'tesserang';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './currency-input-page.en.json';

registerEn('currency-input', en);

@Component({
  imports: [TngCurrencyInput, FormsModule, ReactiveFormsModule, JsonPipe, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'currency-input.title' | t }}</h1>
    <p class="lead" [tHtml]="'currency-input.lead'"></p>

    <web-demo [title]="'currency-input.demos.basic.title' | t" [code]="basicCode" [ts]="basicTs">
      <div class="stack">
        <tng-currency-input [(ngModel)]="price" currency="USD" locale="en-US" [min]="5" [max]="2500" [step]="0.5" placeholder="0.00" [ariaLabel]="'currency-input.demos.basic.ariaLabel' | t" />
        <p class="muted" [tHtml]="'currency-input.demos.basic.value'" [tHtmlParams]="{ value: (price | json) }"></p>
        <p class="muted" [tHtml]="'currency-input.demos.basic.typing'"></p>
      </div>
    </web-demo>

    <web-demo [title]="'currency-input.demos.locales.title' | t" [code]="localeCode">
      <div class="grid">
        <label class="cell">{{ 'currency-input.demos.locales.us' | t }}<tng-currency-input [ngModel]="1234567.89" currency="USD" locale="en-US" fluid /></label>
        <label class="cell">{{ 'currency-input.demos.locales.de' | t }}<tng-currency-input [ngModel]="1234567.89" currency="EUR" locale="de-DE" fluid /></label>
        <label class="cell">{{ 'currency-input.demos.locales.fr' | t }}<tng-currency-input [ngModel]="1234567.89" currency="EUR" locale="fr-FR" fluid /></label>
        <label class="cell">{{ 'currency-input.demos.locales.in' | t }}<tng-currency-input [ngModel]="1234567.89" currency="INR" locale="en-IN" fluid /></label>
        <label class="cell">{{ 'currency-input.demos.locales.jp' | t }}<tng-currency-input [ngModel]="1234567" currency="JPY" locale="ja-JP" fluid /></label>
        <label class="cell">{{ 'currency-input.demos.locales.kw' | t }}<tng-currency-input [ngModel]="1234.567" currency="KWD" locale="en-US" fluid /></label>
        <label class="cell">{{ 'currency-input.demos.locales.ch' | t }}<tng-currency-input [ngModel]="1234567.89" currency="CHF" locale="de-CH" fluid /></label>
        <label class="cell">{{ 'currency-input.demos.locales.code' | t }}<tng-currency-input [ngModel]="42" currency="USD" currencyDisplay="code" locale="en-US" fluid /></label>
      </div>
    </web-demo>

    <web-demo [title]="'currency-input.demos.reactive.title' | t" [code]="reactiveCode" [ts]="reactiveTs">
      <div class="stack">
        <tng-currency-input [formControl]="total" [(currency)]="currency" [currencies]="['USD', 'EUR', 'JPY', 'KWD']" valueType="minor" locale="en-US" [min]="100" [ariaLabel]="'currency-input.demos.reactive.ariaLabel' | t" />
        <p class="muted" [tHtml]="'currency-input.demos.reactive.control'" [tHtmlParams]="{ value: (total.value | json), currency: currency() }"></p>
        <p class="muted" [tHtml]="'currency-input.demos.reactive.errors'" [tHtmlParams]="{ errors: (total.errors | json) }"></p>
      </div>
    </web-demo>

    <web-demo [title]="'currency-input.demos.negative.title' | t" [code]="negCode">
      <div class="stack">
        <tng-currency-input [formControl]="balance" currency="EUR" locale="de-DE" [allowNegative]="true" [invalid]="balance.invalid" [ariaLabel]="'currency-input.demos.negative.ariaLabel' | t" />
        <p class="muted" [tHtml]="'currency-input.demos.negative.status'" [tHtmlParams]="{ status: balance.status }"></p>
        <p class="muted" [tHtml]="'currency-input.demos.negative.helpers'" [tHtmlParams]="{ formatted: formatted, parsed: parsed ?? '', cents: cents }"></p>
      </div>
    </web-demo>

    <web-demo [title]="'currency-input.demos.states.title' | t" [code]="stateCode">
      <div class="stack">
        <tng-currency-input [ngModel]="19.99" tngSize="small" [ariaLabel]="'currency-input.demos.states.small' | t" />
        <tng-currency-input [ngModel]="19.99" [ariaLabel]="'currency-input.demos.states.default' | t" />
        <tng-currency-input [ngModel]="19.99" tngSize="large" [ariaLabel]="'currency-input.demos.states.large' | t" />
        <tng-currency-input [ngModel]="19.99" invalid [ariaLabel]="'currency-input.demos.states.invalid' | t" />
        <tng-currency-input [ngModel]="19.99" disabled [ariaLabel]="'currency-input.demos.states.disabled' | t" />
        <tng-currency-input [ngModel]="19.99" readonly [ariaLabel]="'currency-input.demos.states.readonly' | t" />
        <tng-currency-input [ngModel]="19.99" fluid [ariaLabel]="'currency-input.demos.states.fluid' | t" />
      </div>
    </web-demo>

    <h2>{{ 'currency-input.behaviour.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'currency-input.behaviour.locale'"></li>
      <li [tHtml]="'currency-input.behaviour.rounding'"></li>
      <li [tHtml]="'currency-input.behaviour.valueType'"></li>
      <li [tHtml]="'currency-input.behaviour.minMax'"></li>
      <li [tHtml]="'currency-input.behaviour.currency'"></li>
    </ul>

    <h2>{{ 'currency-input.a11y.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'currency-input.a11y.keyboard'"></li>
      <li [tHtml]="'currency-input.a11y.labels'"></li>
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
