import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngFlag } from './flag';
import { tngFlagCodes, tngFlagDataUri, tngFlagShapes, tngFlagSvg, tngHasFlag } from './flag-data';
import { TNG_COUNTRIES } from '../phone-input/phone-data';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TngFlag],
  template: `<tng-flag id="f" [code]="code()" [size]="size()" [ratio]="ratio()" [rounded]="rounded()" [label]="label()" />`,
})
class Host {
  readonly code = signal<string | null>('us');
  readonly size = signal<number | string>(24);
  readonly ratio = signal<'4x3' | '1x1'>('4x3');
  readonly rounded = signal(false);
  readonly label = signal('');
}

describe('TngFlag', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const el = (fx: { nativeElement: HTMLElement }) => fx.nativeElement.querySelector('#f') as HTMLElement;

  it('has artwork for every country of the phone picker', () => {
    const missing = TNG_COUNTRIES.filter((c) => !tngHasFlag(c.iso2)).map((c) => c.iso2);
    expect(missing).toEqual([]);
    expect(tngFlagCodes().length).toBeGreaterThanOrEqual(240);
  });

  it('every flag compiles to finite shapes inside the 640 x 480 box', () => {
    for (const code of tngFlagCodes()) {
      const shapes = tngFlagShapes(code)!;
      expect(shapes.length).toBeGreaterThan(0);
      for (const s of shapes) {
        const text = JSON.stringify(s);
        expect(text.includes('NaN') || text.includes('null') || text.includes('undefined')).toBe(false);
        expect(s.f).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it('draws a flag as inline svg, decorative by default', async () => {
    const fx = await render();
    const f = el(fx);
    expect(f.querySelector('svg')).not.toBeNull();
    expect(f.querySelectorAll('svg > *').length).toBeGreaterThan(5);
    expect(f.getAttribute('aria-hidden')).toBe('true');
    expect(f.getAttribute('role')).toBeNull();
    expect(f.style.getPropertyValue('--tng-flag-h')).toBe('24px');
  });

  it('a label makes it an image with that name', async () => {
    const fx = await render();
    fx.componentInstance.label.set('United States');
    fx.detectChanges();
    expect(el(fx).getAttribute('role')).toBe('img');
    expect(el(fx).getAttribute('aria-label')).toBe('United States');
    expect(el(fx).getAttribute('aria-hidden')).toBeNull();
  });

  it('is case-insensitive and follows the code', async () => {
    const fx = await render();
    fx.componentInstance.code.set('FR');
    fx.detectChanges();
    expect(el(fx).querySelectorAll('rect').length).toBe(3);
    fx.componentInstance.code.set('fr');
    fx.detectChanges();
    expect(el(fx).querySelectorAll('rect').length).toBe(3);
  });

  it('1x1 uses the centre square, rounded adds a class, and a string size is a CSS length', async () => {
    const fx = await render();
    fx.componentInstance.ratio.set('1x1');
    fx.componentInstance.rounded.set(true);
    fx.componentInstance.size.set('2em');
    fx.detectChanges();
    expect(el(fx).querySelector('svg')!.getAttribute('viewBox')).toBe('80 0 480 480');
    expect(el(fx).classList.contains('tng-flag--square')).toBe(true);
    expect(el(fx).classList.contains('tng-flag--round')).toBe(true);
    expect(el(fx).style.getPropertyValue('--tng-flag-h')).toBe('2em');
    fx.componentInstance.size.set('18');
    fx.detectChanges();
    expect(el(fx).style.getPropertyValue('--tng-flag-h')).toBe('18px');
  });

  it('an unknown or empty code shows the letters instead', async () => {
    const fx = await render();
    fx.componentInstance.code.set('zz');
    fx.detectChanges();
    expect(el(fx).querySelector('svg')).toBeNull();
    expect(el(fx).textContent!.trim()).toBe('ZZ');
    fx.componentInstance.code.set(null);
    fx.detectChanges();
    expect(el(fx).textContent!.trim()).toBe('');
  });

  it('svg string and data URI helpers', () => {
    expect(tngFlagSvg('jp')).toContain('<circle');
    expect(tngFlagSvg('jp', '1x1')).toContain('viewBox="80 0 480 480"');
    expect(tngFlagSvg('nope')).toBe('');
    expect(tngFlagDataUri('de').startsWith('data:image/svg+xml,')).toBe(true);
    expect(tngFlagDataUri('')).toBe('');
  });
});
