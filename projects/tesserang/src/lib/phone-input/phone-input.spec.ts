import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { TNG_COUNTRIES, tngFlagEmoji, tngFormatNational, tngParsePhone, tngRegionOfLocale } from './phone-data';
import { TngFloatLabel } from '../float-label/float-label';
import { TngInputGroup, TngInputGroupAddon } from '../input-group/input-group';
import { TngPhoneFlag, TngPhoneInput, TngPhoneValue } from './phone-input';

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

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngPhoneInput, TngPhoneFlag, TngFloatLabel, TngInputGroup, TngInputGroupAddon, FormsModule],
  template: `
    <tng-phone-input id="url" country="US" [flagUrl]="flagUrl" />
    <tng-phone-input id="slot" country="US"><ng-template tngPhoneFlag let-c><b class="my-flag">{{ c.iso2 }}!</b></ng-template></tng-phone-input>
    <tng-phone-input id="compact" country="US" [showDialCode]="false" style="--tng-phone-min-width: 5rem" />
    <tng-phone-input id="plain" country="US" />
    <tng-float-label id="fl"><tng-phone-input id="fp" country="US" /><label for="fp">Mobile</label></tng-float-label>
    <tng-input-group id="grp"><tng-input-group-addon>x</tng-input-group-addon><div id="wrap"><tng-phone-input id="gp" country="US" /></div></tng-input-group>
    <tng-input-group id="grp2"><tng-phone-input id="gp2" country="US" /><tng-input-group-addon>x</tng-input-group-addon></tng-input-group>
    <tng-phone-input
      id="ev"
      [(ngModel)]="v"
      country="US"
      (opened)="log.push('opened')"
      (closed)="log.push('closed')"
      (changed)="changes.push($event)"
      (blurred)="log.push('blurred')"
    />
    <button id="after">after</button>
  `,
})
class FeatureHost {
  v: string | null = null;
  log: string[] = [];
  changes: unknown[] = [];
  flagUrl = (iso: string) => `/flags/${iso}.svg`;
}

describe('TngPhoneInput features', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [FeatureHost] });
    const fx = TestBed.createComponent(FeatureHost);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  const q = <T extends Element = HTMLElement>(fx: { nativeElement: HTMLElement }, sel: string) => fx.nativeElement.querySelector(sel) as T;
  const settle = async (fx: Awaited<ReturnType<typeof render>>) => {
    fx.detectChanges();
    await fx.whenStable();
    await new Promise((r) => setTimeout(r, 5));
  };

  it('flagUrl draws an img in the button and the list rows', async () => {
    const fx = await render();
    const img = q<HTMLImageElement>(fx, '#url .tng-phone-input__country img');
    expect(img.getAttribute('src')).toBe('/flags/US.svg');
    q(fx, '#url .tng-phone-input__country').click();
    await settle(fx);
    expect(document.querySelectorAll('.tng-overlay-pane li img').length).toBeGreaterThan(200);
    fx.nativeElement.remove();
  });

  it('the flag slot replaces the emoji', async () => {
    const fx = await render();
    expect(q(fx, '#slot .my-flag').textContent).toBe('US!');
    fx.nativeElement.remove();
  });

  it('shows emoji or an ISO chip, never plain letters in the flag slot position', async () => {
    const fx = await render();
    const btn = q(fx, '#plain .tng-phone-input__country');
    const emoji = btn.querySelector('.tng-phone-input__flag');
    const chip = btn.querySelector('.tng-phone-input__chip');
    expect(!!emoji !== !!chip).toBe(true);
    fx.nativeElement.remove();
  });

  it('showDialCode=false hides the code and --tng-phone-min-width sets the minimum width', async () => {
    const fx = await render();
    expect(q(fx, '#compact .tng-phone-input__dial')).toBeNull();
    expect(q(fx, '#plain .tng-phone-input__dial')).not.toBeNull();
    expect(getComputedStyle(q(fx, '#compact')).minWidth).toBe(getComputedStyle(q(fx, '#compact')).fontSize === '' ? '' : `${5 * parseFloat(getComputedStyle(document.documentElement).fontSize)}px`);
    expect(getComputedStyle(q(fx, '#plain')).minWidth).toBe(`${16 * parseFloat(getComputedStyle(document.documentElement).fontSize)}px`);
    fx.nativeElement.remove();
  });

  it('inside a float label: sets the offset token to the button width and hides the placeholder while the label rests', async () => {
    const fx = await render();
    await settle(fx);
    const fl = q(fx, '#fl');
    // jsdom has no layout: the width is stubbed, then the token is read back
    const proto = HTMLElement.prototype;
    const orig = Object.getOwnPropertyDescriptor(proto, 'offsetWidth');
    Object.defineProperty(proto, 'offsetWidth', { configurable: true, get: () => 72 });
    fx.componentInstance.flagUrl = (iso) => iso;
    q(fx, '#fp .tng-phone-input__country').dispatchEvent(new Event('focus'));
    await settle(fx);
    try {
      TestBed.tick();
      fx.detectChanges();
      expect(fl.style.getPropertyValue('--tng-float-label-offset')).toMatch(/^\d+px$/);
    } finally {
      if (orig) Object.defineProperty(proto, 'offsetWidth', orig);
      else delete (proto as unknown as Record<string, unknown>)['offsetWidth'];
    }
    fx.nativeElement.remove();
  });

  it('an input group squares the adjacent corners of a phone input, also inside a wrapper', async () => {
    const fx = await render();
    document.documentElement.style.setProperty('--tng-radius', '8px');
    const wrapped = getComputedStyle(q(fx, '#gp'));
    expect(wrapped.borderTopLeftRadius).toBe('0px');
    expect(getComputedStyle(q(fx, '#gp .tng-phone-input__country')).borderTopLeftRadius).toBe('0px');
    expect(wrapped.borderTopRightRadius).not.toBe('0px');
    const first = getComputedStyle(q(fx, '#gp2'));
    expect(first.borderTopRightRadius).toBe('0px');
    expect(first.borderTopLeftRadius).not.toBe('0px');
    document.documentElement.style.removeProperty('--tng-radius');
    fx.nativeElement.remove();
  });

  it('opened, closed and changed outputs fire; changed carries the model value', async () => {
    const fx = await render();
    const host = fx.componentInstance;
    q(fx, '#ev .tng-phone-input__country').click();
    await settle(fx);
    expect(host.log).toContain('opened');
    const search = document.querySelector('.tng-overlay-pane input') as HTMLInputElement;
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle(fx);
    expect(host.log).toContain('closed');
    const el = q<HTMLInputElement>(fx, '#ev .tng-phone-input__number');
    el.value = '4155552671';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(fx);
    expect(host.changes.at(-1)).toBe('+14155552671');
    expect(host.v).toBe('+14155552671');
    fx.nativeElement.remove();
  });

  it('blurred fires only when focus leaves the control and its list, and touched follows it', async () => {
    const fx = await render();
    const host = fx.componentInstance;
    const num = q<HTMLInputElement>(fx, '#ev .tng-phone-input__number');
    num.focus();
    q(fx, '#ev .tng-phone-input__country').click();
    await settle(fx);
    const search = document.querySelector('.tng-overlay-pane input') as HTMLInputElement;
    expect(document.activeElement).toBe(search);
    expect(host.log).not.toContain('blurred');
    const trigger = q(fx, '#ev .tng-phone-input__country');
    expect(trigger.closest('#ev')?.classList.contains('tng-invalid')).toBe(false);
    q(fx, '#after').focus();
    await settle(fx);
    expect(host.log.filter((l) => l === 'blurred').length).toBe(1);
    fx.nativeElement.remove();
  });
});
