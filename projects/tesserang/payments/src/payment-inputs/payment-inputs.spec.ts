import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { tngCardBrand, TngCardBrand } from './payment-logic';
import { TngCardInput, TngCardValue, TngIbanInput, TngVatInput } from './payment-inputs';

@Component({
  imports: [TngCardInput, TngIbanInput, TngVatInput, ReactiveFormsModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <tng-card-input [formControl]="card" [acceptedBrands]="accepted()" [now]="now" (brandChange)="brands.push($event)" />
    <tng-iban-input [formControl]="iban" label="IBAN" />
    <tng-vat-input [formControl]="vat" label="VAT" />
  `,
})
class Host {
  card = new FormControl<TngCardValue>({ number: '', expiry: '', cvc: '' });
  iban = new FormControl('');
  vat = new FormControl('');
  accepted = signal<TngCardBrand[] | null>(null);
  now = new Date(2026, 5, 15);
  brands: TngCardBrand[] = [];
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const q = (s: string) => el.querySelector(s) as HTMLInputElement;
  const type = (input: HTMLInputElement, text: string) => {
    input.value = text;
    input.dispatchEvent(new Event('input'));
    f.detectChanges();
  };
  return { f, el, q, type };
}

describe('tng-card-input', () => {
  it('formats the number by brand, strips letters and writes the model digits only', () => {
    const { f, q, type } = setup();
    type(q('input[autocomplete=cc-number]'), '4111abcd11111111 1111');
    expect(q('input[autocomplete=cc-number]').value).toBe('4111 1111 1111 1111');
    expect(f.componentInstance.card.value?.number).toBe('4111111111111111');
  });

  it('shows the generic icon, then the brand, switches brand, and goes back when cleared', () => {
    const { f, el, q, type } = setup();
    const n = q('input[autocomplete=cc-number]');
    const notice = () => el.querySelector('.tng-pay__sr[role=status]')!.textContent!.trim();
    expect(el.querySelectorAll('.tng-pay__brand svg text, .tng-pay__brand svg circle').length).toBe(0);
    type(n, '4');
    expect(notice()).toBe('Visa card detected');
    type(n, '');
    type(n, '37');
    expect(notice()).toBe('American Express card detected');
    expect(n.value).toBe('37');
    type(n, '5555');
    expect(notice()).toBe('Mastercard card detected');
    expect(el.querySelectorAll('.tng-pay__brand circle').length).toBe(2);
    type(n, '');
    expect(notice()).toBe('');
    expect(f.componentInstance.brands).toEqual(['visa', 'unknown', 'amex', 'mastercard', 'unknown']);
  });

  it('accepts a paste with spaces and dashes', () => {
    const { f, q, type } = setup();
    type(q('input[autocomplete=cc-number]'), ' 3782-822463 10005 ');
    expect(q('input[autocomplete=cc-number]').value).toBe('3782 822463 10005');
    expect(f.componentInstance.card.value?.number).toBe('378282246310005');
  });

  it('uses a 4 digit CVC for American Express and trims it when the brand changes', () => {
    const { f, q, type } = setup();
    type(q('input[autocomplete=cc-number]'), '378282246310005');
    type(q('input[autocomplete=cc-csc]'), '12345');
    expect(f.componentInstance.card.value?.cvc).toBe('1234');
    type(q('input[autocomplete=cc-number]'), '4111111111111111');
    expect(f.componentInstance.card.value?.cvc).toBe('123');
  });

  it('formats the expiry as MM/YY and reports expired dates', () => {
    const { f, el, q, type } = setup();
    const e = q('input[autocomplete=cc-exp]');
    e.value = '12';
    e.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: '2' }));
    f.detectChanges();
    expect(e.value).toBe('12/');
    type(e, '1225');
    expect(e.value).toBe('12/25');
    expect(el.textContent).toContain('This card has expired.');
    type(e, '1230');
    expect(el.textContent).not.toContain('This card has expired.');
  });

  it('validates through the form control and keeps an empty control valid', () => {
    const { f, q, type } = setup();
    expect(f.componentInstance.card.valid).toBe(true);
    type(q('input[autocomplete=cc-number]'), '4111111111111112');
    expect(f.componentInstance.card.errors?.['card'].number).toBe('luhn');
    type(q('input[autocomplete=cc-number]'), '4242424242424242');
    type(q('input[autocomplete=cc-exp]'), '1230');
    type(q('input[autocomplete=cc-csc]'), '123');
    expect(f.componentInstance.card.valid).toBe(true);
  });

  it('rejects a detected brand that is not accepted and dims the others', () => {
    const { f, el, q, type } = setup();
    f.componentInstance.accepted.set(['visa', 'mastercard']);
    f.detectChanges();
    expect(el.querySelectorAll('.tng-pay__accepted li').length).toBe(2);
    type(q('input[autocomplete=cc-number]'), '378282246310005');
    expect(el.textContent).toContain('American Express cards are not accepted.');
    expect(f.componentInstance.card.errors?.['card'].number).toBe('brand');
    expect(el.querySelectorAll('.tng-pay__accepted--dim').length).toBe(2);
    type(q('input[autocomplete=cc-number]'), '4242424242424242');
    expect(el.textContent).not.toContain('not accepted');
  });

  it('detects every brand by prefix', () => {
    const cases: [string, TngCardBrand][] = [
      ['4', 'visa'], ['51', 'mastercard'], ['2221', 'mastercard'], ['34', 'amex'], ['6011', 'discover'], ['3528', 'jcb'],
      ['36', 'diners'], ['62', 'unionpay'], ['6521', 'rupay'], ['6759', 'maestro'], ['5018', 'maestro'], ['9', 'unknown'], ['5', 'unknown'],
    ];
    for (const [p, b] of cases) expect(tngCardBrand(p)).toBe(b);
  });
});

describe('tng-iban-input', () => {
  it('shows blocks of four, keeps the model compact and handles a pasted IBAN with spaces', () => {
    const { f, q, type } = setup();
    const i = q('tng-iban-input input');
    type(i, 'de89 3704 0044 0532 0130 00');
    expect(i.value).toBe('DE89 3704 0044 0532 0130 00');
    expect(f.componentInstance.iban.value).toBe('DE89370400440532013000');
    expect(f.componentInstance.iban.valid).toBe(true);
  });
  it('flags a bad checksum and an unknown country', () => {
    const { f, el, q, type } = setup();
    const i = q('tng-iban-input input');
    type(i, 'DE89370400440532013001');
    expect(f.componentInstance.iban.errors?.['iban'].reason).toBe('checksum');
    expect(el.textContent).toContain('check digits do not match');
    type(i, 'ZZ89370400440532013000');
    expect(f.componentInstance.iban.errors?.['iban'].reason).toBe('country');
  });
  it('cuts text beyond the country length', () => {
    const { f, q, type } = setup();
    type(q('tng-iban-input input'), 'NO9386011117947999999');
    expect(f.componentInstance.iban.value).toBe('NO9386011117947');
  });
});

describe('tng-vat-input', () => {
  it('formats and validates', () => {
    const { f, q, type } = setup();
    const v = q('tng-vat-input input');
    type(v, 'de136695976');
    expect(v.value).toBe('DE 136695976');
    expect(f.componentInstance.vat.value).toBe('DE136695976');
    expect(f.componentInstance.vat.valid).toBe(true);
    type(v, 'DE136695977');
    expect(f.componentInstance.vat.errors?.['vat'].reason).toBe('checksum');
  });
  it('says in its hint that only the format is checked', () => {
    const { el } = setup();
    expect(el.querySelector('tng-vat-input .tng-pay__hint')!.textContent).toContain('Format check only');
  });
});
