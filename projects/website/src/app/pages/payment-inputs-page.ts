import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngCardBrand, TngCardBrandIcon, TngCardInput, TngCardValue, TngIbanInput, TngVatInput, tngIbanCheck, tngLuhn } from 'tesserang/payments';
import { DemoBlock } from '../shared/demo-block';
import { SiteTranslatePipe, SiteHtml, registerEn } from '../shared/site-i18n';
import en from './payment-inputs-page.en.json';

registerEn('payment-inputs', en);

interface Sample {
  brand: TngCardBrand;
  label: string;
  number: string;
}

@Component({
  imports: [TngCardInput, TngCardBrandIcon, TngIbanInput, TngVatInput, FormsModule, DemoBlock, SiteTranslatePipe, SiteHtml],
  template: `
    <h1>{{ 'payment-inputs.title' | t }}</h1>
    <p class="lead" [tHtml]="'payment-inputs.lead'"></p>
    <p class="note" [tHtml]="'payment-inputs.note'"></p>

    <h2>{{ 'payment-inputs.card.heading' | t }}</h2>
    <web-demo [title]="'payment-inputs.card.demo' | t" [code]="cardCode" [ts]="cardTs">
      <div class="stack">
      <tng-card-input [(value)]="card" (brandChange)="brand.set($event)" />
      <p class="muted">{{ 'payment-inputs.card.detected' | t }} <strong>{{ brand() }}</strong></p>
      <p class="muted">{{ 'payment-inputs.card.fill' | t }}</p>
      <div class="chips">
        @for (s of samples; track s.brand) {
          <button type="button" class="chip" (click)="fill(s)"><tng-card-brand [brand]="s.brand" />{{ s.label }}</button>
        }
      </div>
      </div>
    </web-demo>

    <web-demo [title]="'payment-inputs.card.accepted.title' | t" [code]="acceptedCode">
      <div class="stack">
      <tng-card-input [(value)]="accepted" [acceptedBrands]="['visa', 'mastercard', 'amex']" />
      <p class="muted">{{ 'payment-inputs.card.accepted.hint' | t }}</p>
      <div class="chips">
        <button type="button" class="chip" (click)="accepted.set({ number: '6011111111111117', expiry: '', cvc: '' })">Discover</button>
        <button type="button" class="chip" (click)="accepted.set({ number: '378282246310005', expiry: '', cvc: '' })">American Express</button>
      </div>
      </div>
    </web-demo>

    <h3>{{ 'payment-inputs.card.marks.heading' | t }}</h3>
    <p [tHtml]="'payment-inputs.card.marks.text'"></p>
    <div class="marks">
      @for (b of allBrands; track b) {
        <figure><tng-card-brand [brand]="b" /><figcaption>{{ b }}</figcaption></figure>
      }
    </div>

    <h2>{{ 'payment-inputs.iban.heading' | t }}</h2>
    <web-demo [title]="'payment-inputs.iban.demo' | t" [code]="ibanCode" [ts]="ibanTs">
      <div class="stack">
      <tng-iban-input [(value)]="iban" label="IBAN" [required]="true" />
      <p class="muted">{{ 'payment-inputs.iban.model' | t }} <code>{{ iban() || ('payment-inputs.iban.empty' | t) }}</code> {{ 'payment-inputs.iban.valid' | t: { value: '' + ibanValid() } }}</p>
      <div class="chips">
        <button type="button" class="chip" (click)="iban.set('GB82WEST12345698765432')">{{ 'payment-inputs.iban.gb' | t }}</button>
        <button type="button" class="chip" (click)="iban.set('DE89370400440532013000')">{{ 'payment-inputs.iban.de' | t }}</button>
        <button type="button" class="chip" (click)="iban.set('DE89370400440532013001')">{{ 'payment-inputs.iban.deTypo' | t }}</button>
      </div>
      </div>
    </web-demo>

    <web-demo [title]="'payment-inputs.iban.countries' | t" [code]="ibanCountriesCode">
      <div class="stack">
      <tng-iban-input [(value)]="ibanEu" label="SEPA account (DE, FR, NL, ES, IT)" [countries]="['DE', 'FR', 'NL', 'ES', 'IT']" />
      </div>
    </web-demo>

    <h2>{{ 'payment-inputs.vat.heading' | t }}</h2>
    <web-demo [title]="'payment-inputs.vat.demo' | t" [code]="vatCode" [ts]="vatTs">
      <div class="stack">
      <tng-vat-input [(value)]="vat" label="VAT id" />
      <div class="chips">
        <button type="button" class="chip" (click)="vat.set('DE136695976')">DE</button>
        <button type="button" class="chip" (click)="vat.set('BE0417497106')">BE</button>
        <button type="button" class="chip" (click)="vat.set('FR40303265045')">FR</button>
        <button type="button" class="chip" (click)="vat.set('ATU13585627')">AT</button>
      </div>
      </div>
    </web-demo>

    <web-demo [title]="'payment-inputs.vat.fixed' | t" [code]="gstCode">
      <div class="stack">
      <div class="two">
        <tng-vat-input [(value)]="gstin" country="IN" label="GSTIN (India)" />
        <tng-vat-input [(value)]="abn" country="AU" label="ABN (Australia)" />
      </div>
      </div>
    </web-demo>

    <h2>{{ 'payment-inputs.checked.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'payment-inputs.checked.cards'"></li>
      <li [tHtml]="'payment-inputs.checked.iban'"></li>
      <li [tHtml]="'payment-inputs.checked.vat'"></li>
    </ul>

    <h2>{{ 'payment-inputs.accessibility.heading' | t }}</h2>
    <ul>
      <li [tHtml]="'payment-inputs.accessibility.labels'"></li>
      <li [tHtml]="'payment-inputs.accessibility.errors'"></li>
      <li>{{ 'payment-inputs.accessibility.paste' | t }}</li>
      <li [tHtml]="'payment-inputs.accessibility.messages'"></li>
    </ul>
  `,
  styles: `
    .stack { min-width: 0; width: 100%; }
    h1 { margin: 0 0 0.5rem; }
    .lead { color: var(--tng-text-muted); margin: 0 0 1rem; }
    .note { padding: 0.75rem 1rem; border-left: 4px solid var(--tng-warning); background: var(--tng-surface-raised); border-radius: 0 var(--tng-radius) var(--tng-radius) 0; line-height: 1.55; }
    .muted { color: var(--tng-text-muted); font-size: 0.85rem; margin: 0.6rem 0 0.4rem; }
    .chips { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .chip { display: inline-flex; align-items: center; gap: 0.4rem; min-height: 2.25rem; padding: 0 0.7rem; border: 1px solid var(--tng-border-strong); border-radius: 999px; background: var(--tng-surface); color: var(--tng-text); font: inherit; font-size: 0.85rem; cursor: pointer; }
    .chip:hover { border-color: var(--tng-primary); }
    .chip:focus-visible { outline: 2px solid var(--tng-primary); outline-offset: 2px; }
    .chip .tng-card-brand { width: 1.6rem; height: 1.05rem; }
    .marks { display: flex; flex-wrap: wrap; gap: 1rem; margin: 0.75rem 0 1.5rem; }
    .marks figure { margin: 0; display: grid; justify-items: center; gap: 0.25rem; font-size: 0.75rem; color: var(--tng-text-muted); }
    .marks .tng-card-brand { width: 3rem; height: 2rem; }
    .two { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 1rem; }
    ul { padding-left: 1.25rem; line-height: 1.6; }
  `,
})
export class PaymentInputsPage {
  protected readonly card = signal<TngCardValue>({ number: '', expiry: '', cvc: '' });
  protected readonly accepted = signal<TngCardValue>({ number: '', expiry: '', cvc: '' });
  protected readonly brand = signal<TngCardBrand>('unknown');
  protected readonly iban = signal('');
  protected readonly ibanEu = signal('');
  protected readonly vat = signal('');
  protected readonly gstin = signal('27AAPFU0939F1ZV');
  protected readonly abn = signal('51824753556');

  protected readonly allBrands: TngCardBrand[] = ['unknown', 'visa', 'mastercard', 'maestro', 'amex', 'discover', 'jcb', 'diners', 'unionpay', 'rupay'];

  /** Published test numbers of the networks and payment providers. RuPay has no public test number here, so it is typed from its prefix. */
  protected readonly samples: Sample[] = [
    { brand: 'visa', label: 'Visa', number: '4242424242424242' },
    { brand: 'mastercard', label: 'Mastercard', number: '5555555555554444' },
    { brand: 'amex', label: 'Amex', number: '378282246310005' },
    { brand: 'discover', label: 'Discover', number: '6011111111111117' },
    { brand: 'jcb', label: 'JCB', number: '3530111333300000' },
    { brand: 'diners', label: 'Diners', number: '30569309025904' },
    { brand: 'unionpay', label: 'UnionPay', number: '6200000000000005' },
    { brand: 'maestro', label: 'Maestro', number: '6759649826438453' },
    { brand: 'rupay', label: 'RuPay prefix', number: '6521' },
  ];

  protected readonly ibanValid = () => tngIbanCheck(this.iban()).valid;
  protected readonly luhnOfVisaTest = tngLuhn('4242424242424242');

  protected fill(s: Sample): void {
    this.card.set({ number: s.number, expiry: '12/34', cvc: s.brand === 'amex' ? '1234' : '123' });
  }

  protected readonly cardCode = `<tng-card-input [(value)]="card" (brandChange)="brand.set($event)" />`;
  protected readonly cardTs = `import { Component, signal } from '@angular/core';
import { TngCardBrand, TngCardInput, TngCardValue, tngCardNumberCheck, tngLuhn } from 'tesserang/payments';

@Component({
  imports: [TngCardInput],
  template: \`<tng-card-input [(value)]="card" (brandChange)="brand.set($event)" />\`,
})
export class Pay {
  card = signal<TngCardValue>({ number: '', expiry: '', cvc: '' });
  brand = signal<TngCardBrand>('unknown');
}

// The validators are plain functions:
tngLuhn('4242424242424242');                    // true
tngCardNumberCheck('4242 4242 4242 4242');      // { valid: true, brand: 'visa' }
tngCardNumberCheck('4242424242424241').problem; // 'luhn'
// Send the card to your payment provider's hosted fields or SDK; do not post it to your own server.`;
  protected readonly acceptedCode = `<tng-card-input [(value)]="accepted" [acceptedBrands]="['visa', 'mastercard', 'amex']" />`;
  protected readonly ibanCode = `<tng-iban-input [(value)]="iban" label="IBAN" [required]="true" />`;
  protected readonly ibanTs = `import { tngIbanCheck, tngIbanFormat, tngIbanValid } from 'tesserang/payments';

tngIbanValid('gb82 west 1234 5698 7654 32');          // true
tngIbanCheck('DE89370400440532013001');              // { valid: false, problem: 'checksum', ... }
tngIbanFormat('de89370400440532013000');             // 'DE89 3704 0044 0532 0130 00'`;
  protected readonly ibanCountriesCode = `<tng-iban-input [(value)]="ibanEu" label="SEPA account" [countries]="['DE', 'FR', 'NL', 'ES', 'IT']" />`;
  protected readonly vatCode = `<tng-vat-input [(value)]="vat" label="VAT id" />`;
  protected readonly vatTs = `import { tngVatCheck, tngVatFormat, tngVatValid } from 'tesserang/payments';

tngVatValid('DE 136 695 976');        // true (format and check digit)
tngVatCheck('DE136695977').problem;   // 'checksum'
tngVatFormat('de136695976');          // 'DE 136695976'
// A passing id is well formed, not proven registered: check it with VIES before zero rating a sale.`;
  protected readonly gstCode = `<tng-vat-input [(value)]="gstin" country="IN" label="GSTIN (India)" />
<tng-vat-input [(value)]="abn" country="AU" label="ABN (Australia)" />`;
}
