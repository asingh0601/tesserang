import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { tngParsePhone, tngStrictCheck, TNG_COUNTRIES, tngFindCountry } from './phone-data';
import { TngPhoneInput, TngPhoneValue } from './phone-input';

describe('strict phone rules', () => {
  const us = tngFindCountry('US')!;

  it('NANP: area code and exchange start with 2-9 and are not N11', () => {
    expect(tngStrictCheck('4155552671', us)).toBeNull();
    expect(tngStrictCheck('0155552671', us)).toBe('invalid');
    expect(tngStrictCheck('1155552671', us)).toBe('invalid');
    expect(tngStrictCheck('4115552671', us)).toBe('invalid');
    expect(tngStrictCheck('4150552671', us)).toBe('invalid');
    expect(tngStrictCheck('4151552671', us)).toBe('invalid');
    expect(tngStrictCheck('4155112671', us)).toBe('invalid');
  });

  it('NANP territories with their own area code check the 7 digit part', () => {
    const bs = tngFindCountry('BS')!;
    expect(tngStrictCheck('3591234', bs)).toBeNull();
    expect(tngStrictCheck('1591234', bs)).toBe('invalid');
  });

  it('countries with a leading digit rule; countries without one pass', () => {
    expect(tngStrictCheck('7911123456', tngFindCountry('GB')!)).toBeNull();
    expect(tngStrictCheck('4911123456', tngFindCountry('GB')!)).toBe('invalid');
    expect(tngStrictCheck('0123456789', tngFindCountry('FR')!)).toBe('invalid');
    expect(tngStrictCheck('0123456789', tngFindCountry('IT')!)).toBeNull();
  });

  it('tngParsePhone is lenient by default and strict on request', () => {
    expect(tngParsePhone('+1 041 555 2671')).toMatchObject({ valid: true, reason: null });
    expect(tngParsePhone('+1 041 555 2671', null, TNG_COUNTRIES, { strict: true })).toMatchObject({ valid: false, reason: 'invalid' });
    expect(tngParsePhone('+1 415 555 2671', null, TNG_COUNTRIES, { strict: true })).toMatchObject({ valid: true });
    // length problems still win over the strict rule
    expect(tngParsePhone('+1 041 555', null, TNG_COUNTRIES, { strict: true }).reason).toBe('tooShort');
  });

  it('a saved number with the calling code but no plus sign is recognised', () => {
    expect(tngParsePhone('14155552671', 'US')).toMatchObject({ country: 'US', nationalNumber: '4155552671', e164: '+14155552671', valid: true });
    expect(tngParsePhone('4155552671', 'US')).toMatchObject({ nationalNumber: '4155552671', valid: true });
    expect(tngParsePhone('447911123456', 'GB')).toMatchObject({ nationalNumber: '7911123456', valid: true });
    // exactly 10 digits is taken as a national number even when it starts with the calling code
    expect(tngParsePhone('1415555267', 'US')).toMatchObject({ nationalNumber: '1415555267', valid: true });
    expect(tngParsePhone('1415555267', 'US', TNG_COUNTRIES, { strict: true }).reason).toBe('invalid');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TngPhoneInput, ReactiveFormsModule],
  template: `<tng-phone-input id="p" [formControl]="control" valueType="object" country="US" [strict]="strict()" [validator]="rule()" [messages]="messages" />`,
})
class Host {
  readonly strict = signal(false);
  readonly rule = signal<((v: TngPhoneValue) => boolean | string | null | undefined) | null>(null);
  messages = { tooShort: 'short', tooLong: 'long', noCountry: 'country', invalid: 'Not a real number' };
  control = new FormControl<TngPhoneValue | string | null>(null);
}

describe('TngPhoneInput strict and validator', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const num = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#p .tng-phone-input__number') as HTMLInputElement;
  async function type(fx: Awaited<ReturnType<typeof render>>, text: string) {
    num(fx).value = text;
    num(fx).dispatchEvent(new Event('input', { bubbles: true }));
    fx.detectChanges();
    await fx.whenStable();
  }
  const status = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#p [role=status]')!.textContent;

  it('is lenient until strict is switched on, and the form validity follows the switch', async () => {
    const fx = await render();
    await type(fx, '0415552671');
    expect(fx.componentInstance.control.errors).toBeNull();
    fx.componentInstance.strict.set(true);
    fx.detectChanges();
    await fx.whenStable();
    expect(fx.componentInstance.control.errors).toEqual({ tngPhone: { reason: 'invalid' } });
    await type(fx, '4155552671');
    expect(fx.componentInstance.control.errors).toBeNull();
  });

  it('shows the invalid text once touched', async () => {
    const fx = await render();
    fx.componentInstance.strict.set(true);
    fx.detectChanges();
    await type(fx, '0415552671');
    num(fx).dispatchEvent(new Event('blur'));
    fx.detectChanges();
    expect(status(fx)).toBe('Not a real number');
    expect(fx.nativeElement.querySelector('#p')!.classList.contains('tng-invalid')).toBe(true);
  });

  it('a custom validator: false uses the default text, a string is the text, true passes', async () => {
    const fx = await render();
    fx.componentInstance.rule.set((v) => v.nationalNumber.endsWith('0000') ? 'No test numbers' : v.nationalNumber.startsWith('5') ? false : true);
    fx.detectChanges();
    await type(fx, '4155550000');
    expect(fx.componentInstance.control.errors).toEqual({ tngPhone: { reason: 'invalid', message: 'No test numbers' } });
    num(fx).dispatchEvent(new Event('blur'));
    fx.detectChanges();
    expect(status(fx)).toBe('No test numbers');
    await type(fx, '5155552671');
    expect(fx.componentInstance.control.errors?.['tngPhone']).toMatchObject({ reason: 'invalid' });
    expect(status(fx)).toBe('Not a real number');
    await type(fx, '4155552671');
    expect(fx.componentInstance.control.errors).toBeNull();
  });

  it('the validator does not run for numbers that already failed the length check', async () => {
    const fx = await render();
    const fn = vi.fn(() => true);
    fx.componentInstance.rule.set(fn);
    fx.detectChanges();
    await type(fx, '41555');
    expect(fx.componentInstance.control.errors).toEqual({ tngPhone: { reason: 'tooShort' } });
    expect(fn).not.toHaveBeenCalled();
  });
});
