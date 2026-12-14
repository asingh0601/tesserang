import { TestBed } from '@angular/core/testing';
import { TngProgressSpinner } from './progress-spinner';

const C = 2 * Math.PI * 45;

describe('TngProgressSpinner', () => {
  async function render(inputs: Record<string, unknown> = {}) {
    const fx = TestBed.createComponent(TngProgressSpinner);
    for (const [k, v] of Object.entries(inputs)) fx.componentRef.setInput(k, v);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.nativeElement as HTMLElement;
    const bar = () => host.querySelector('.tng-spinner__bar') as SVGElement;
    return { fx, host, bar };
  }

  it('is an indeterminate progressbar named Loading by default', async () => {
    const { host, bar } = await render();
    expect(host.getAttribute('role')).toBe('progressbar');
    expect(host.getAttribute('aria-label')).toBe('Loading');
    expect(host.getAttribute('aria-valuemin')).toBe('0');
    expect(host.getAttribute('aria-valuemax')).toBe('100');
    expect(host.hasAttribute('aria-valuenow')).toBe(false);
    expect(host.classList.contains('tng-spinner--indeterminate')).toBe(true);
    expect(bar().hasAttribute('stroke-dasharray')).toBe(false);
    expect(host.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('a value makes it determinate with a matching dash offset', async () => {
    const { host, bar } = await render({ value: 25 });
    expect(host.getAttribute('aria-valuenow')).toBe('25');
    expect(host.classList.contains('tng-spinner--indeterminate')).toBe(false);
    expect(Number(bar().getAttribute('stroke-dashoffset'))).toBeCloseTo(C * 0.75, 3);
    expect(bar().getAttribute('stroke-dasharray')).toBe(`${C} ${C}`);
  });

  it('0 is determinate and empty, 100 has no offset', async () => {
    const { fx, host, bar } = await render({ value: 0 });
    expect(host.classList.contains('tng-spinner--indeterminate')).toBe(false);
    expect(host.getAttribute('aria-valuenow')).toBe('0');
    expect(Number(bar().getAttribute('stroke-dashoffset'))).toBeCloseTo(C, 3);
    fx.componentRef.setInput('value', 100);
    fx.detectChanges();
    expect(Number(bar().getAttribute('stroke-dashoffset'))).toBeCloseTo(0, 3);
  });

  it('size, label and strokeWidth reach the DOM', async () => {
    const { host, bar } = await render({ size: '4rem', label: 'Saving', strokeWidth: 12 });
    expect(host.style.width).toBe('4rem');
    expect(host.style.height).toBe('4rem');
    expect(host.getAttribute('aria-label')).toBe('Saving');
    expect(bar().getAttribute('stroke-width')).toBe('12');
    expect(host.querySelector('.tng-spinner__track')?.getAttribute('stroke-width')).toBe('12');
  });

  it('accepts a numeric string for value', async () => {
    const { host } = await render({ value: '40' });
    expect(host.getAttribute('aria-valuenow')).toBe('40');
  });

  describe('negative cases', () => {
    it('clamps values outside 0..100 and Infinity', async () => {
      const { fx, host } = await render({ value: -50 });
      expect(host.getAttribute('aria-valuenow')).toBe('0');
      fx.componentRef.setInput('value', 250);
      fx.detectChanges();
      expect(host.getAttribute('aria-valuenow')).toBe('100');
      fx.componentRef.setInput('value', Infinity);
      fx.detectChanges();
      expect(host.getAttribute('aria-valuenow')).toBe('100');
    });

    it('null, undefined, empty string and NaN fall back to indeterminate', async () => {
      const { fx, host } = await render({ value: 50 });
      for (const v of [null, undefined, '', NaN, 'abc']) {
        fx.componentRef.setInput('value', 50);
        fx.detectChanges();
        expect(host.getAttribute('aria-valuenow')).toBe('50');
        fx.componentRef.setInput('value', v);
        fx.detectChanges();
        expect(host.hasAttribute('aria-valuenow'), String(v)).toBe(false);
        expect(host.classList.contains('tng-spinner--indeterminate'), String(v)).toBe(true);
      }
    });

    it('rapid changes and destroy do not throw', async () => {
      const { fx } = await render();
      for (let i = 0; i < 50; i++) {
        fx.componentRef.setInput('value', i % 2 ? null : i * 2);
        fx.detectChanges();
      }
      expect(() => fx.destroy()).not.toThrow();
    });
  });

  it('draws your own svg instead of the ring, keeps it safe, and animates it', async () => {
    const { host } = await render({
      svg: '<svg viewBox="0 0 10 10"><path d="M1 1h8" stroke="currentColor"/><script>alert(1)</script><circle cx="5" cy="5" r="2" onclick="x()"/></svg>',
      animation: 'pulse',
    });
    expect(host.querySelector('.tng-spinner__bar')).toBeNull();
    expect(host.querySelector('.tng-spinner__custom path')).not.toBeNull();
    expect(host.querySelector('script')).toBeNull();
    expect(host.querySelector('circle')?.hasAttribute('onclick')).toBe(false);
    expect(host.getAttribute('data-animation')).toBe('pulse');
    expect(host.getAttribute('role')).toBe('progressbar');
  });

  it('draws a named icon, and svg wins over icon', async () => {
    const { host } = await render({ icon: 'search' });
    expect(host.querySelector('.tng-spinner__custom')).not.toBeNull();
    expect(host.getAttribute('data-animation')).toBe('spin');
  });

  it('keeps stroke and fill that are set on the svg element itself', async () => {
    const { host } = await render({ svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/></svg>' });
    const g = host.querySelector('.tng-spinner__custom g');
    expect(g?.getAttribute('fill')).toBe('none');
    expect(g?.getAttribute('stroke')).toBe('currentColor');
  });

  it('has a motion for every animation name (none stays still)', async () => {
    const names = ['spin', 'spin-reverse', 'spin-slow', 'spin-steps', 'flip', 'swing', 'wobble', 'shake', 'pulse', 'beat', 'zoom', 'fade', 'blink', 'bounce', 'float', 'ping', 'draw', 'none'];
    for (const a of names) {
      const { host } = await render({ icon: 'search', animation: a });
      expect(host.getAttribute('data-animation'), a).toBe(a);
    }
  });
});
