import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { tngExpiryCheck, tngExpiryFormat, tngPostalCheck, tngPostalFormat } from './payment-logic';
import { TngCardInput, TngCardValue } from './payment-inputs';
import { TngExpiryFormat } from './payment-logic';

describe('expiry MM/YYYY and postal helpers', () => {
  const now = new Date(2026, 5, 15);
  it('formats a four digit year', () => {
    expect(tngExpiryFormat('122030', 'MM/YYYY')).toBe('12/2030');
    expect(tngExpiryFormat('1230', 'MM/YYYY')).toBe('12/30');
    expect(tngExpiryFormat('4', 'MM/YYYY')).toBe('04');
    expect(tngExpiryFormat('122030')).toBe('12/30');
  });
  it('needs four year digits in the long format', () => {
    expect(tngExpiryCheck('12/30', now, 'MM/YYYY').problem).toBe('incomplete');
    expect(tngExpiryCheck('12/2030', now, 'MM/YYYY')).toMatchObject({ valid: true, year: 2030 });
    expect(tngExpiryCheck('12/30', now).valid).toBe(true);
    expect(tngExpiryCheck('01/2020', now, 'MM/YYYY').problem).toBe('expired');
  });
  it('postal codes', () => {
    expect(tngPostalFormat('123456789', 'us')).toBe('12345-6789');
    expect(tngPostalFormat('12a45', 'us')).toBe('1245');
    expect(tngPostalFormat('sw1a 1aa!', 'any')).toBe('SW1A 1AA');
    expect(tngPostalCheck('12345', 'us')).toBeNull();
    expect(tngPostalCheck('12345-6789', 'us')).toBeNull();
    expect(tngPostalCheck('1234', 'us')).toBe('invalid');
    expect(tngPostalCheck('', 'us')).toBe('empty');
    expect(tngPostalCheck('SW1A 1AA', 'any')).toBeNull();
    expect(tngPostalCheck('1-', 'any')).toBe('invalid');
  });
});

@Component({
  imports: [TngCardInput, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<tng-card-input id="c" [formControl]="card" [now]="now" [required]="true" [showHolder]="holder()" [showBillingZip]="zip()" [zipFormat]="zipFormat()" [expiryFormat]="fmt()" [autoAdvance]="advance()" />`,
})
class Host {
  card = new FormControl<TngCardValue>({ number: '', expiry: '', cvc: '' });
  now = new Date(2026, 5, 15);
  holder = signal(true);
  zip = signal(true);
  zipFormat = signal<'us' | 'any'>('us');
  fmt = signal<TngExpiryFormat>('MM/YY');
  advance = signal(true);
}

describe('tng-card-input extras', () => {
  function setup() {
    TestBed.configureTestingModule({ imports: [Host] });
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const el: HTMLElement = f.nativeElement;
    const q = (s: string) => el.querySelector(s) as HTMLInputElement | null;
    const type = (input: HTMLInputElement, text: string) => {
      input.value = text;
      input.focus();
      input.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: text.slice(-1), bubbles: true }));
      f.detectChanges();
    };
    return { f, el, q, type };
  }

  it('adds the holder and postal fields with autofill hints and no extras by default', () => {
    const { f, q } = setup();
    expect(q('input[autocomplete=cc-name]')).not.toBeNull();
    expect(q('input[autocomplete="billing postal-code"]')).not.toBeNull();
    f.componentInstance.holder.set(false);
    f.componentInstance.zip.set(false);
    f.detectChanges();
    expect(q('input[autocomplete=cc-name]')).toBeNull();
    expect(q('input[autocomplete="billing postal-code"]')).toBeNull();
  });

  it('puts holder and zip in the value; zip is cleaned for the chosen format', () => {
    const { f, q, type } = setup();
    type(q('input[autocomplete=cc-name]')!, 'Ada Lovelace');
    type(q('input[autocomplete="billing postal-code"]')!, '123456789');
    expect(q('input[autocomplete="billing postal-code"]')!.value).toBe('12345-6789');
    expect(f.componentInstance.card.value).toMatchObject({ holder: 'Ada Lovelace', zip: '12345-6789' });
  });

  it('is invalid until the holder and a well formed zip are given', () => {
    const { f, q, type } = setup();
    const c = f.componentInstance.card;
    type(q('input[autocomplete=cc-number]')!, '4242424242424242');
    type(q('input[autocomplete=cc-exp]')!, '1230');
    type(q('input[autocomplete=cc-csc]')!, '123');
    expect(c.errors?.['card']).toMatchObject({ holder: 'empty', zip: 'empty' });
    type(q('input[autocomplete=cc-name]')!, 'Ada');
    type(q('input[autocomplete="billing postal-code"]')!, '1234');
    expect(c.errors?.['card']).toMatchObject({ zip: 'invalid' });
    expect(c.errors?.['card']).not.toHaveProperty('holder');
    type(q('input[autocomplete="billing postal-code"]')!, '12345');
    expect(c.errors).toBeNull();
  });

  it('shows holder and zip errors after the field was left', () => {
    const { f, el, q } = setup();
    for (const sel of ['input[autocomplete=cc-name]', 'input[autocomplete="billing postal-code"]']) q(sel)!.dispatchEvent(new Event('blur'));
    f.detectChanges();
    const errs = Array.from(el.querySelectorAll('.tng-pay__error')).map((e) => e.textContent!.trim()).filter(Boolean);
    expect(errs).toContain('Enter the name on the card.');
    expect(errs).toContain('Enter the billing postal code.');
  });

  it('auto-advances number to holder, holder stays, expiry to cvc, cvc to zip', () => {
    const { q, type } = setup();
    type(q('input[autocomplete=cc-number]')!, '4242424242424242');
    expect(document.activeElement).toBe(q('input[autocomplete=cc-name]'));
    type(q('input[autocomplete=cc-exp]')!, '12/30');
    expect(document.activeElement).toBe(q('input[autocomplete=cc-csc]'));
    type(q('input[autocomplete=cc-csc]')!, '123');
    expect(document.activeElement).toBe(q('input[autocomplete="billing postal-code"]'));
  });

  it('without a holder field the number advances to the expiry; a partial number does not advance', () => {
    const { f, q, type } = setup();
    f.componentInstance.holder.set(false);
    f.detectChanges();
    type(q('input[autocomplete=cc-number]')!, '42424242');
    expect(document.activeElement).toBe(q('input[autocomplete=cc-number]'));
    type(q('input[autocomplete=cc-number]')!, '4242424242424242');
    expect(document.activeElement).toBe(q('input[autocomplete=cc-exp]'));
  });

  it('does not advance when turned off, when the expiry is invalid or when deleting', () => {
    const { f, q, type } = setup();
    f.componentInstance.advance.set(false);
    f.detectChanges();
    type(q('input[autocomplete=cc-number]')!, '4242424242424242');
    expect(document.activeElement).toBe(q('input[autocomplete=cc-number]'));
    f.componentInstance.advance.set(true);
    f.detectChanges();
    type(q('input[autocomplete=cc-exp]')!, '01/20');
    expect(document.activeElement).toBe(q('input[autocomplete=cc-exp]'));
    const n = q('input[autocomplete=cc-number]')!;
    n.focus();
    n.value = '4242424242424242';
    n.dispatchEvent(new InputEvent('input', { inputType: 'deleteContentBackward', bubbles: true }));
    f.detectChanges();
    expect(document.activeElement).toBe(n);
  });

  it('MM/YYYY: placeholder, maxlength, full year needed, and a stored MM/YY is widened', () => {
    const { f, q, type } = setup();
    f.componentInstance.fmt.set('MM/YYYY');
    f.detectChanges();
    const exp = q('input[autocomplete=cc-exp]')!;
    expect(exp.getAttribute('placeholder')).toBe('MM/YYYY');
    expect(exp.getAttribute('maxlength')).toBe('7');
    type(exp, '1230');
    expect(f.componentInstance.card.value?.expiry).toBe('12/30');
    expect(document.activeElement).toBe(exp);
    expect(f.componentInstance.card.errors?.['card']).toMatchObject({ expiry: 'incomplete' });
    type(exp, '12/2030');
    expect(f.componentInstance.card.value?.expiry).toBe('12/2030');
    expect(f.componentInstance.card.errors?.['card']).not.toHaveProperty('expiry');
    expect(document.activeElement).toBe(q('input[autocomplete=cc-csc]'));
    f.componentInstance.card.setValue({ number: '4242424242424242', expiry: '12/30', cvc: '123' });
    f.detectChanges();
    expect(exp.value).toBe('12/2030');
  });
});
