import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import {
  tngCurrencyDecimals,
  tngDecimalFrom,
  tngDecimalFromMinor,
  tngDecimalToNumber,
  tngDecimalToString,
  tngFormatCurrency,
  tngParseAmount,
  tngParseCurrency,
  tngRoundDecimal,
  tngSeparatorsOf,
  tngToMinorUnits,
} from './currency-math';
import { TngCurrencyInput } from './currency-input';

const flat = (s: string) => s.replace(/[  ]/g, ' ');

describe('decimal arithmetic', () => {
  it('rounds half away from zero on the decimal text', () => {
    expect(tngToMinorUnits(12.345, 2)).toBe(1235n);
    expect(tngToMinorUnits(-12.345, 2)).toBe(-1235n);
    expect(tngToMinorUnits(1.005, 2)).toBe(101n); // a double would give 1.00
    expect(tngToMinorUnits(2.675, 2)).toBe(268n);
    expect(tngToMinorUnits(9.995, 2)).toBe(1000n);
    expect(tngToMinorUnits(0.5, 0)).toBe(1n);
    expect(tngToMinorUnits(-0.5, 0)).toBe(-1n);
    expect(tngToMinorUnits('0.125', 2)).toBe(13n);
  });
  it('does not inherit floating point noise', () => {
    expect(tngToMinorUnits(0.1 + 0.2, 2)).toBe(30n);
    expect(tngToMinorUnits(1.1 * 3, 2)).toBe(330n);
    expect(tngDecimalToNumber(tngDecimalFromMinor(30n, 2))).toBe(0.3);
  });
  it('handles exponent notation, zero and negatives', () => {
    expect(tngDecimalToString(tngDecimalFrom(1e-7)!)).toBe('0.0000001');
    expect(tngDecimalToString(tngDecimalFrom(1.5e21)!)).toBe('1500000000000000000000');
    expect(tngRoundDecimal(tngDecimalFrom(-0.004)!, 2)).toEqual({ neg: false, int: '0', frac: '00' });
    expect(tngDecimalToString(tngDecimalFromMinor(-5n, 2))).toBe('-0.05');
    expect(tngDecimalFrom('abc')).toBeNull();
    expect(tngDecimalFrom(NaN)).toBeNull();
  });
  it('knows the decimals of a currency', () => {
    expect(tngCurrencyDecimals('USD')).toBe(2);
    expect(tngCurrencyDecimals('JPY')).toBe(0);
    expect(tngCurrencyDecimals('KWD')).toBe(3);
  });
});

describe('parsing text', () => {
  const en = tngSeparatorsOf('en-US');
  const de = tngSeparatorsOf('de-DE');
  const num = (t: string, seps = en, decimals = 2) => {
    const r = tngParseAmount(t, seps, { decimals, mode: 'smart' });
    return r.decimal ? tngDecimalToNumber(r.decimal) : null;
  };
  it('reads the usual notations', () => {
    expect(num('1,234.56')).toBe(1234.56);
    expect(num('1.234,56')).toBe(1234.56);
    expect(num('1234,56')).toBe(1234.56);
    expect(num('1 234,56')).toBe(1234.56);
    expect(num("1'234.56")).toBe(1234.56);
    expect(num('$1,234,567')).toBe(1234567);
    expect(num('abc')).toBeNull();
  });
  it('treats a lone separator by locale when ambiguous and as a decimal when not', () => {
    expect(num('1,234')).toBe(1234); // English groups with a comma
    expect(num('1,5')).toBe(1.5);
    expect(num('1.234', de)).toBe(1234); // German groups with a dot
    expect(num('12.5', de)).toBe(12.5);
    expect(num('0.123')).toBe(0.12);
  });
  it('reads signs and parentheses', () => {
    expect(num('-12.30')).toBe(-12.3);
    expect(num('(12.00)')).toBe(-12);
    expect(tngParseAmount('-5', en, { decimals: 2, allowNegative: false }).decimal?.neg).toBe(false);
  });
  it('rounds extra decimals half away from zero, or cuts them when typing', () => {
    expect(num('2.675')).toBe(2.68);
    expect(num('1,234.56', en, 0)).toBe(1235);
    const t = tngParseAmount('2.679', en, { decimals: 2, truncate: true, mode: 'strict' });
    expect(t.decimal?.frac).toBe('67');
  });
  it('public helpers format and parse with a locale', () => {
    expect(tngParseCurrency('€ 1.234,56', { locale: 'de-DE', currency: 'EUR' })).toBe(1234.56);
    expect(tngParseCurrency('', {})).toBeNull();
    expect(tngFormatCurrency(1234.5, { currency: 'USD' })).toBe('$1,234.50');
    expect(flat(tngFormatCurrency(1234.5, { currency: 'EUR', locale: 'de-DE' }))).toBe('1.234,50 €');
    expect(tngFormatCurrency(1234.5, { currency: 'JPY', locale: 'ja-JP' })).toContain('1,235');
    expect(tngFormatCurrency(null)).toBe('');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngCurrencyInput, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <tng-currency-input id="ngm" [(ngModel)]="price" currency="USD" locale="en-US" [min]="5" [max]="1000" ariaLabel="Price" />
    <tng-currency-input id="minor" [formControl]="cents" valueType="minor" locale="en-US" />
    <tng-currency-input id="de" [(ngModel)]="euro" currency="EUR" locale="de-DE" [allowNegative]="true" />
    <tng-currency-input id="jpy" [(ngModel)]="yen" currency="JPY" locale="ja-JP" />
    <tng-currency-input id="rf" [formControl]="control" locale="en-US" [min]="5" />
    <tng-currency-input id="sf" [formField]="f.amount" locale="en-US" />
    <tng-currency-input id="sel" [(ngModel)]="multi" [(currency)]="cur" [currencies]="['USD', 'JPY', 'KWD']" locale="en-US" />
    <tng-currency-input id="step" [(ngModel)]="stepped" locale="en-US" [step]="0.1" />
  `,
})
class Host {
  price: number | null = null;
  cents = new FormControl<number | null>(5);
  euro: number | null = null;
  yen: number | null = null;
  multi: number | null = 12.5;
  cur = 'USD';
  stepped: number | null = null;
  control = new FormControl<number | null>(1234.5);
  readonly model = signal({ amount: 99.99 as number | null });
  readonly f = form(this.model);
}

describe('TngCurrencyInput', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const field = (fx: Fx, id: string) => fx.nativeElement.querySelector(`#${id} input`) as HTMLInputElement;
  async function type(fx: Fx, id: string, text: string, data?: string) {
    const el = field(fx, id);
    el.focus();
    el.value = text;
    el.setSelectionRange(text.length, text.length);
    el.dispatchEvent(data === undefined ? new Event('input', { bubbles: true }) : new InputEvent('input', { bubbles: true, inputType: 'insertText', data }));
    fx.detectChanges();
    await fx.whenStable();
  }
  async function press(fx: Fx, id: string, key: string, init: KeyboardEventInit = {}) {
    field(fx, id).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }));
    fx.detectChanges();
    await fx.whenStable();
  }
  async function blur(fx: Fx, id: string) {
    field(fx, id).dispatchEvent(new Event('blur'));
    fx.detectChanges();
    await fx.whenStable();
  }
  afterEach(() => document.body.replaceChildren());

  it('groups while typing and pads the decimals on blur', async () => {
    const fx = await render();
    await type(fx, 'ngm', '1234');
    expect(field(fx, 'ngm').value).toBe('1,234');
    expect(fx.componentInstance.price).toBe(1234);
    await type(fx, 'ngm', '1,234.5');
    expect(field(fx, 'ngm').value).toBe('1,234.5');
    expect(fx.componentInstance.price).toBe(1234.5);
    await blur(fx, 'ngm');
    expect(field(fx, 'ngm').value).toBe('1,000.00'); // clamped to max 1000
    expect(fx.componentInstance.price).toBe(1000);
  });

  it('keeps a typed decimal point and cuts extra decimals', async () => {
    const fx = await render();
    await type(fx, 'ngm', '12.');
    expect(field(fx, 'ngm').value).toBe('12.');
    await type(fx, 'ngm', '12.345');
    expect(field(fx, 'ngm').value).toBe('12.34');
    expect(fx.componentInstance.price).toBe(12.34);
  });

  it('accepts a typed comma as the decimal point in an English locale', async () => {
    const fx = await render();
    await type(fx, 'ngm', '12,', ',');
    expect(field(fx, 'ngm').value).toBe('12.');
    await type(fx, 'ngm', '12.5', '5');
    expect(fx.componentInstance.price).toBe(12.5);
  });

  it('follows the locale separators (German)', async () => {
    const fx = await render();
    await type(fx, 'de', '1234,5');
    expect(field(fx, 'de').value).toBe('1.234,5');
    expect(fx.componentInstance.euro).toBe(1234.5);
    await type(fx, 'de', '1.234.', '.'); // a typed dot is the decimal point here only when it is not the group character
    await type(fx, 'de', '-12', '2');
    expect(fx.componentInstance.euro).toBe(-12);
    expect(fx.nativeElement.querySelector('#de .tng-currency-input__symbol--after')?.textContent).toBe('€');
  });

  it('raises minus only when negatives are allowed', async () => {
    const fx = await render();
    await type(fx, 'ngm', '-5');
    expect(field(fx, 'ngm').value).toBe('5');
  });

  it('minor units: shows 5 as 0.05, types 12.34 and emits 1234', async () => {
    const fx = await render();
    expect(field(fx, 'minor').value).toBe('0.05');
    await type(fx, 'minor', '12.34');
    expect(fx.componentInstance.cents.value).toBe(1234);
    fx.componentInstance.cents.setValue(99);
    fx.detectChanges();
    expect(field(fx, 'minor').value).toBe('0.99');
  });

  it('yen has no decimals', async () => {
    const fx = await render();
    await type(fx, 'jpy', '1234.5', '5');
    expect(field(fx, 'jpy').value).toBe('1,234'); // the fraction cannot be typed
    expect(fx.componentInstance.yen).toBe(1234);
  });

  it('arrow keys step in exact decimals', async () => {
    const fx = await render();
    for (let i = 0; i < 3; i++) await press(fx, 'step', 'ArrowUp');
    expect(fx.componentInstance.stepped).toBe(0.3); // 0.1 + 0.1 + 0.1 in floats is 0.30000000000000004
    expect(field(fx, 'step').value).toBe('0.30');
    await press(fx, 'step', 'ArrowDown', { shiftKey: true });
    expect(fx.componentInstance.stepped).toBe(0); // 0.30 - 1.00 stops at 0 because negatives are not allowed
  });

  it('paste parses either notation and rounds half away from zero', async () => {
    const fx = await render();
    const el = field(fx, 'ngm');
    el.focus();
    el.setSelectionRange(0, 0);
    const ev = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
    ev.clipboardData = { getData: () => '$ 1.002,675' };
    el.dispatchEvent(ev);
    fx.detectChanges();
    await fx.whenStable();
    expect(ev.defaultPrevented).toBe(true);
    expect(fx.componentInstance.price).toBe(1002.68);
    expect(el.value).toBe('1,002.68');
  });

  it('keeps the caret on the same digit when text is inserted in the middle', async () => {
    const fx = await render();
    await type(fx, 'ngm', '1234');
    const el = field(fx, 'ngm');
    // user puts the caret after "1," and types 9: raw text becomes "1,9234" with the caret after the 9
    el.value = '1,9234';
    el.setSelectionRange(3, 3);
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: '9' }));
    fx.detectChanges();
    expect(el.value).toBe('19,234');
    expect(el.selectionStart).toBe(2); // right after the 9, before the new comma
  });

  it('reactive forms: value, min error and disabled', async () => {
    const fx = await render();
    const c = fx.componentInstance.control;
    expect(field(fx, 'rf').value).toBe('1,234.50');
    await type(fx, 'rf', '3');
    expect(c.value).toBe(3);
    expect(c.errors).toMatchObject({ min: { min: 5, actual: 3 } });
    c.setValue(null);
    fx.detectChanges();
    await fx.whenStable();
    expect(field(fx, 'rf').value).toBe('');
    c.disable();
    fx.detectChanges();
    expect(field(fx, 'rf').disabled).toBe(true);
  });

  it('Signal Forms: reads and writes the model', async () => {
    const fx = await render();
    expect(field(fx, 'sf').value).toBe('99.99');
    await type(fx, 'sf', '250.5');
    expect(fx.componentInstance.model().amount).toBe(250.5);
    fx.componentInstance.model.set({ amount: null });
    fx.detectChanges();
    await fx.whenStable();
    expect(field(fx, 'sf').value).toBe('');
  });

  it('the currency selector changes the currency and re-rounds to its decimals', async () => {
    const fx = await render();
    expect(field(fx, 'sel').value).toBe('12.50');
    const sel = fx.nativeElement.querySelector('#sel select') as HTMLSelectElement;
    sel.value = 'JPY';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    expect(fx.componentInstance.cur).toBe('JPY');
    expect(fx.componentInstance.multi).toBe(13); // 12.5 rounds half away from zero
    expect(field(fx, 'sel').value).toBe('13');
    sel.value = 'KWD';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    expect(field(fx, 'sel').value).toBe('13.000');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngCurrencyInput, FormsModule],
  template: `<tng-currency-input id="h" [(ngModel)]="v" [currency]="cur" [locale]="loc" [decimals]="dec" [min]="min" [max]="max" [step]="step" />`,
})
class HostileHost {
  v: unknown = 1e300;
  cur = '<b>x</b>';
  loc = 'not a locale!!';
  dec: unknown = -3;
  min: unknown = 'abc';
  max: unknown = Infinity;
  step = NaN;
}

describe('TngCurrencyInput hostile configuration', () => {
  it('renders without throwing for invalid currency, locale, decimals, limits and a huge value', async () => {
    for (const v of [1e300, NaN, Infinity, '12.5', null, undefined, {}, [], -1e21]) {
      for (const dec of [-3, 500, 1.5, NaN, '3', null]) {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({ imports: [HostileHost] });
        const fx = TestBed.createComponent(HostileHost);
        fx.componentInstance.v = v;
        fx.componentInstance.dec = dec;
        fx.detectChanges();
        await fx.whenStable();
        const el = fx.nativeElement as HTMLElement;
        expect(el.querySelector('input')).not.toBeNull();
        expect(el.querySelectorAll('b').length).toBe(0);
      }
    }
  });
});
