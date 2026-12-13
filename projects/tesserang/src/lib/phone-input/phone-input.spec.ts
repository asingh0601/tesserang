import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { TNG_COUNTRIES, tngFlagEmoji, tngFormatNational, tngParsePhone, tngRegionOfLocale } from './phone-data';
import { TngPhoneInput, TngPhoneValue } from './phone-input';

describe('country table', () => {
  it('has about 240 unique, sane entries', () => {
    expect(TNG_COUNTRIES.length).toBeGreaterThanOrEqual(235);
    expect(new Set(TNG_COUNTRIES.map((c) => c.iso2)).size).toBe(TNG_COUNTRIES.length);
    for (const c of TNG_COUNTRIES) {
      expect(c.iso2, c.iso2).toMatch(/^[A-Z]{2}$/);
      expect(c.dial, c.iso2).toMatch(/^\d{1,4}$/);
      expect(c.min, c.iso2).toBeLessThanOrEqual(c.max);
      expect(c.dial.length + c.max, c.iso2).toBeLessThanOrEqual(15);
      if (c.pattern) expect((c.pattern.match(/#/g) ?? []).length, c.iso2).toBeGreaterThanOrEqual(Math.min(c.min, 4));
    }
  });
  it('turns ISO codes into flag emoji', () => {
    expect(tngFlagEmoji('us')).toBe('\u{1F1FA}\u{1F1F8}');
    expect(tngFlagEmoji('x1')).toBe('');
  });
  it('reads the region of a locale', () => {
    expect(tngRegionOfLocale('en-IN')).toBe('IN');
    expect(tngRegionOfLocale('de')).toBe('DE');
    expect(tngRegionOfLocale('')).toBeNull();
  });
});

describe('tngFormatNational', () => {
  it('formats as digits arrive, adding separators only before the next digit', () => {
    expect(tngFormatNational('4', '(###) ###-####')).toBe('(4');
    expect(tngFormatNational('415', '(###) ###-####')).toBe('(415');
    expect(tngFormatNational('4155', '(###) ###-####')).toBe('(415) 5');
    expect(tngFormatNational('4155552671', '(###) ###-####')).toBe('(415) 555-2671');
  });
  it('appends extra digits and falls back to generic grouping', () => {
    expect(tngFormatNational('41555526719', '(###) ###-####')).toBe('(415) 555-2671 9');
    expect(tngFormatNational('1234567', '')).toBe('123 456 7');
    expect(tngFormatNational('abc', '###')).toBe('');
  });
});

describe('tngParsePhone', () => {
  it('parses an international US number into E.164', () => {
    const p = tngParsePhone('+1 (415) 555-2671');
    expect(p).toMatchObject({ country: 'US', callingCode: '1', nationalNumber: '4155552671', e164: '+14155552671', formatted: '(415) 555-2671', valid: true, reason: null });
  });
  it('keeps the default country when it shares the calling code', () => {
    expect(tngParsePhone('+1 604 555 0199', 'CA').country).toBe('CA');
    expect(tngParsePhone('+1 604 555 0199', 'GB').country).toBe('US');
  });
  it('matches the longest calling code', () => {
    expect(tngParsePhone('+1242 555 1234').country).toBe('BS');
    expect(tngParsePhone('+44 20 7183 8750').country).toBe('GB');
    expect(tngParsePhone('+91 98765 43210')).toMatchObject({ country: 'IN', e164: '+919876543210', valid: true });
  });
  it('removes the trunk prefix of a national number', () => {
    const p = tngParsePhone('07911 123456', 'GB');
    expect(p).toMatchObject({ nationalNumber: '7911123456', e164: '+447911123456', valid: true });
    expect(tngParsePhone('+44 (0)7911 123456').e164).toBe('+447911123456');
    expect(tngParsePhone('00447911123456').e164).toBe('+447911123456');
  });
  it('rates the length: too short, too long, no country, empty', () => {
    expect(tngParsePhone('+1 415 555', undefined)).toMatchObject({ valid: false, reason: 'tooShort' });
    expect(tngParsePhone('+1 415 555 26712')).toMatchObject({ valid: false, reason: 'tooLong' });
    expect(tngParsePhone('4155552671')).toMatchObject({ valid: false, reason: 'noCountry', e164: null });
    expect(tngParsePhone('+999 1234')).toMatchObject({ country: null, reason: 'noCountry' });
    expect(tngParsePhone('  ')).toMatchObject({ reason: 'empty', e164: null });
  });
  it('takes a national number of the default country', () => {
    expect(tngParsePhone('415 555 2671', 'US').e164).toBe('+14155552671');
    expect(tngParsePhone('9876543210', 'IN').formatted).toBe('98765 43210');
  });
});

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngPhoneInput, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <tng-phone-input id="ngm" [(ngModel)]="phone" [(country)]="country" [preferredCountries]="['US', 'GB']" ariaLabel="Mobile" />
    <tng-phone-input id="rf" [formControl]="control" valueType="object" country="GB" />
    <tng-phone-input id="sf" [formField]="f.phone" />
  `,
})
class Host {
  phone: string | null = null;
  country: string | null = 'US';
  control = new FormControl<TngPhoneValue | null>(null);
  readonly model = signal({ phone: '+14155552671' as string | null });
  readonly f = form(this.model);
}

describe('TngPhoneInput', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const num = (fx: { nativeElement: HTMLElement }, id: string) => fx.nativeElement.querySelector(`#${id} .tng-phone-input__number`) as HTMLInputElement;
  async function type(fx: Awaited<ReturnType<typeof render>>, id: string, text: string) {
    const el = num(fx, id);
    el.value = text;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    fx.detectChanges();
    await fx.whenStable();
  }

  it('formats as you type and writes E.164 to ngModel', async () => {
    const fx = await render();
    await type(fx, 'ngm', '4155552671');
    expect(num(fx, 'ngm').value).toBe('(415) 555-2671');
    expect(fx.componentInstance.phone).toBe('+14155552671');
    await type(fx, 'ngm', '(415) 555-26');
    expect(fx.componentInstance.phone).toBe('+141555526');
    await type(fx, 'ngm', '');
    expect(fx.componentInstance.phone).toBeNull();
  });

  it('ignores letters and caps the digits at the country maximum', async () => {
    const fx = await render();
    await type(fx, 'ngm', '41a55552671999');
    expect(num(fx, 'ngm').value).toBe('(415) 555-2671');
  });

  it('a pasted full international number sets the country', async () => {
    const fx = await render();
    await type(fx, 'ngm', '+44 7911 123456');
    expect(fx.componentInstance.country).toBe('GB');
    expect(fx.componentInstance.phone).toBe('+447911123456');
    expect(num(fx, 'ngm').value).toBe('7911 123456');
    expect(fx.nativeElement.querySelector('#ngm .tng-phone-input__dial')?.textContent).toContain('+44');
  });

  it('a leading trunk 0 is dropped', async () => {
    const fx = await render();
    fx.componentInstance.country = 'GB';
    fx.detectChanges();
    await fx.whenStable();
    await type(fx, 'ngm', '07911123456');
    expect(fx.componentInstance.phone).toBe('+447911123456');
  });

  it('shows an invalid state once touched when the length is implausible', async () => {
    const fx = await render();
    await type(fx, 'ngm', '415555');
    const host = fx.nativeElement.querySelector('#ngm') as HTMLElement;
    expect(host.classList.contains('tng-invalid')).toBe(false);
    num(fx, 'ngm').dispatchEvent(new Event('blur'));
    fx.detectChanges();
    expect(host.classList.contains('tng-invalid')).toBe(true);
    expect(host.querySelector('[role=status]')?.textContent).toContain('too short');
  });

  it('reactive forms: object value, validator error, disabled', async () => {
    const fx = await render();
    const c = fx.componentInstance.control;
    await type(fx, 'rf', '7911123456');
    expect(c.value).toEqual({ e164: '+447911123456', country: 'GB', callingCode: '44', nationalNumber: '7911123456', valid: true });
    expect(c.errors).toBeNull();
    await type(fx, 'rf', '79111');
    expect(c.errors).toEqual({ tngPhone: { reason: 'tooShort' } });
    c.setValue({ e164: '+14155552671', country: 'US', callingCode: '1', nationalNumber: '4155552671', valid: true });
    fx.detectChanges();
    await fx.whenStable();
    expect(num(fx, 'rf').value).toBe('(415) 555-2671');
    c.disable();
    fx.detectChanges();
    expect(num(fx, 'rf').disabled).toBe(true);
  });

  it('Signal Forms: reads the model and writes it back', async () => {
    const fx = await render();
    expect(num(fx, 'sf').value).toBe('(415) 555-2671');
    await type(fx, 'sf', '2125550123');
    expect(fx.componentInstance.model().phone).toBe('+12125550123');
  });

  it('the country picker lists preferred countries first, filters and picks', async () => {
    const fx = await render();
    document.body.appendChild(fx.nativeElement);
    (fx.nativeElement.querySelector('#ngm .tng-phone-input__country') as HTMLElement).click();
    fx.detectChanges();
    await fx.whenStable();
    const opts = () => Array.from(document.querySelectorAll('.tng-overlay-pane [role=option]')).map((o) => o.textContent?.trim() ?? '');
    expect(opts().length).toBeGreaterThan(200);
    expect(opts()[0]).toContain('United States');
    expect(opts()[1]).toContain('United Kingdom');
    const search = document.querySelector('.tng-overlay-pane input') as HTMLInputElement;
    search.value = 'germ';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    fx.detectChanges();
    expect(opts().length).toBe(1);
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    fx.detectChanges();
    await fx.whenStable();
    expect(fx.componentInstance.country).toBe('DE');
    expect(document.querySelector('.tng-overlay-pane')).toBeNull();
    fx.nativeElement.remove();
  });
});

describe('phone parsing with hostile input', () => {
  it('never throws on garbage, unicode, huge or prototype-like text', () => {
    const junk = ['', '+', '+++', '00', '+0', '+999999999999999999', '__proto__', 'constructor', '<img src=x onerror=alert(1)>', '١٢٣٤٥٦٧٨٩', '💩'.repeat(50), '9'.repeat(10000), '+' + '1'.repeat(10000)];
    for (const j of junk) {
      expect(() => tngParsePhone(j), j.slice(0, 20)).not.toThrow();
      expect(() => tngParsePhone(j, 'zz', [])).not.toThrow();
      expect(() => tngParsePhone(j, null)).not.toThrow();
      expect(() => tngFormatNational(j, '(###) ###')).not.toThrow();
    }
    expect(tngParsePhone('9'.repeat(10000), 'US').valid).toBe(false);
  });
});
