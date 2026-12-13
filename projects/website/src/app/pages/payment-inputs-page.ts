import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TngCardBrand, TngCardBrandIcon, TngCardInput, TngCardValue, TngIbanInput, TngVatInput, tngIbanCheck, tngLuhn } from 'tesserang/payments';
import { DemoBlock } from '../shared/demo-block';

interface Sample {
  brand: TngCardBrand;
  label: string;
  number: string;
}

@Component({
  imports: [TngCardInput, TngCardBrandIcon, TngIbanInput, TngVatInput, FormsModule, DemoBlock],
  template: `
    <h1>Card, IBAN and VAT inputs</h1>
    <p class="lead">
      Three form controls that format as you type and validate the shape of what was typed. They work with
      <code>ngModel</code>, reactive forms and Signal Forms, and the validators are exported as plain functions
      (<code>tngLuhn</code>, <code>tngIbanValid</code>, <code>tngVatValid</code> and more).
    </p>
    <p class="note">
      <strong>Format validity is not registry validity.</strong> A card number that passes the Luhn check can still be unissued, an
      IBAN with correct check digits can belong to no account, and a VAT id with a valid format can be unregistered. The inputs
      never contact a service, and the card input never logs, stores or sends what is typed. Confirm a business customer with the tax
      authority (VIES for the EU) and let your payment provider validate cards. Everything on this page uses published test numbers.
    </p>

    <h2>Card input</h2>
    <web-demo title="Card number, expiry and security code" [code]="cardCode" [ts]="cardTs">
      <div class="stack">
      <tng-card-input [(value)]="card" (brandChange)="brand.set($event)" />
      <p class="muted">Detected brand: <strong>{{ brand() }}</strong></p>
      <p class="muted">Fill with a published test number:</p>
      <div class="chips">
        @for (s of samples; track s.brand) {
          <button type="button" class="chip" (click)="fill(s)"><tng-card-brand [brand]="s.brand" />{{ s.label }}</button>
        }
      </div>
      </div>
    </web-demo>

    <web-demo title="Accepted brands" [code]="acceptedCode">
      <div class="stack">
      <tng-card-input [(value)]="accepted" [acceptedBrands]="['visa', 'mastercard', 'amex']" />
      <p class="muted">Try the Discover test number: it is detected and rejected with a message.</p>
      <div class="chips">
        <button type="button" class="chip" (click)="accepted.set({ number: '6011111111111117', expiry: '', cvc: '' })">Discover</button>
        <button type="button" class="chip" (click)="accepted.set({ number: '378282246310005', expiry: '', cvc: '' })">American Express</button>
      </div>
      </div>
    </web-demo>

    <h3>The brand marks</h3>
    <p>
      The marks are drawn for this library as inline SVG. The Mastercard and Maestro marks (two overlapping circles) are
      simplified stand-ins, and the others are plain wordmarks in a coloured tile; none is official artwork. A generic card is shown
      while the brand is unknown or the field is empty. The mark is decorative: the detected brand is also written in a visually
      hidden live region (<code>brandDetected</code> text) and is available as the <code>brand</code> signal and the
      <code>brandChange</code> output.
    </p>
    <div class="marks">
      @for (b of allBrands; track b) {
        <figure><tng-card-brand [brand]="b" /><figcaption>{{ b }}</figcaption></figure>
      }
    </div>

    <h2>IBAN input</h2>
    <web-demo title="IBAN with grouping and mod 97 check" [code]="ibanCode" [ts]="ibanTs">
      <div class="stack">
      <tng-iban-input [(value)]="iban" label="IBAN" [required]="true" />
      <p class="muted">Model: <code>{{ iban() || 'empty' }}</code> · valid: {{ ibanValid() }}</p>
      <div class="chips">
        <button type="button" class="chip" (click)="iban.set('GB82WEST12345698765432')">GB example</button>
        <button type="button" class="chip" (click)="iban.set('DE89370400440532013000')">DE example</button>
        <button type="button" class="chip" (click)="iban.set('DE89370400440532013001')">DE with a typo</button>
      </div>
      </div>
    </web-demo>

    <web-demo title="Only some countries" [code]="ibanCountriesCode">
      <div class="stack">
      <tng-iban-input [(value)]="ibanEu" label="SEPA account (DE, FR, NL, ES, IT)" [countries]="['DE', 'FR', 'NL', 'ES', 'IT']" />
      </div>
    </web-demo>

    <h2>VAT and tax id input</h2>
    <web-demo title="EU VAT id with country detection" [code]="vatCode" [ts]="vatTs">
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

    <web-demo title="Fixed country: India GSTIN and Australian ABN" [code]="gstCode">
      <div class="stack">
      <div class="two">
        <tng-vat-input [(value)]="gstin" country="IN" label="GSTIN (India)" />
        <tng-vat-input [(value)]="abn" country="AU" label="ABN (Australia)" />
      </div>
      </div>
    </web-demo>

    <h2>What is checked</h2>
    <ul>
      <li><strong>Cards:</strong> number length by brand, the Luhn check digit, expiry as MM/YY that is not in the past (a card is good through the end of its month) and the security code length (4 for American Express, else 3). Brands: Visa, Mastercard, American Express, Discover, JCB, Diners Club, UnionPay, RuPay and Maestro, recognised from the public number ranges.</li>
      <li><strong>IBAN:</strong> the country's length from the SWIFT registry table (<code>TNG_IBAN_LENGTHS</code>, with the French and British territories), the mod 97 check digits and digits in positions 3 and 4. Bank specific national checks are not done.</li>
      <li><strong>VAT:</strong> the format of every EU member state, Northern Ireland, the UK, Norway and Switzerland, plus the check digit where the rule is short (Austria, Belgium, Germany, Denmark, Finland, France, Italy, Luxembourg, Poland, Portugal, Sweden, and the India GSTIN and Australia ABN examples). Other countries are checked by format only.</li>
    </ul>

    <h2>Accessibility and keyboard</h2>
    <ul>
      <li>Every field has a visible label (or an accessible name when <code>showLabels</code> is off), and the browser autofill hints <code>cc-number</code>, <code>cc-exp</code> and <code>cc-csc</code> are set.</li>
      <li>Errors appear under the field in a live region, are linked with <code>aria-describedby</code> and set <code>aria-invalid</code>. A complete number with a bad check digit is reported at once; incomplete input is reported when the field is left.</li>
      <li>Pasting with spaces or dashes works, the caret stays where you typed, and the brand or the valid check mark is never the only signal: the text says it.</li>
      <li>All texts are replaceable through the <code>messages</code> input and the label inputs.</li>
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
