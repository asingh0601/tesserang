import { TestBed } from '@angular/core/testing';
import { TngProgressBar } from './progress-bar';

describe('TngProgressBar', () => {
  async function render(inputs: Record<string, unknown> = {}) {
    const fx = TestBed.createComponent(TngProgressBar);
    for (const [k, v] of Object.entries(inputs)) fx.componentRef.setInput(k, v);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.nativeElement as HTMLElement;
    const fill = () => host.querySelector('.tng-progress-bar__fill') as HTMLElement;
    return { fx, host, fill };
  }

  it('renders a progressbar with default 0 of 100', async () => {
    const { host, fill } = await render();
    expect(host.getAttribute('role')).toBe('progressbar');
    expect(host.getAttribute('aria-valuemin')).toBe('0');
    expect(host.getAttribute('aria-valuemax')).toBe('100');
    expect(host.getAttribute('aria-valuenow')).toBe('0');
    expect(fill().style.width).toBe('0%');
    expect(host.classList.contains('tng-progress-bar')).toBe(true);
  });

  it('sets width and aria-valuenow from value and max', async () => {
    const { host, fill } = await render({ value: 30, max: 60 });
    expect(host.getAttribute('aria-valuemax')).toBe('60');
    expect(host.getAttribute('aria-valuenow')).toBe('30');
    expect(fill().style.width).toBe('50%');
  });

  it('accepts numeric strings like an attribute', async () => {
    const { host, fill } = await render({ value: '25' });
    expect(host.getAttribute('aria-valuenow')).toBe('25');
    expect(fill().style.width).toBe('25%');
  });

  it('shows the percentage only when showValue is set and not indeterminate', async () => {
    const { fx, host } = await render({ value: 41.6 });
    expect(host.querySelector('.tng-progress-bar__label')).toBeNull();
    fx.componentRef.setInput('showValue', true);
    fx.detectChanges();
    expect(host.querySelector('.tng-progress-bar__label')?.textContent).toBe('42%');
    fx.componentRef.setInput('indeterminate', true);
    fx.detectChanges();
    expect(host.querySelector('.tng-progress-bar__label')).toBeNull();
  });

  it('indeterminate drops aria-valuenow and the fill width, and adds its class', async () => {
    const { host, fill } = await render({ indeterminate: true, value: 50 });
    expect(host.hasAttribute('aria-valuenow')).toBe(false);
    expect(host.classList.contains('tng-progress-bar--indeterminate')).toBe(true);
    expect(fill().style.width).toBe('');
  });

  it('severity maps to one tone class and primary has none', async () => {
    const { fx, host } = await render();
    const tones = ['success', 'warning', 'danger'];
    for (const t of tones) {
      fx.componentRef.setInput('severity', t);
      fx.detectChanges();
      for (const o of tones) expect(host.classList.contains(`tng-progress-bar--${o}`)).toBe(o === t);
    }
    fx.componentRef.setInput('severity', 'primary');
    fx.detectChanges();
    expect(tones.some((o) => host.classList.contains(`tng-progress-bar--${o}`))).toBe(false);
  });

  it('height sets the CSS variable and ariaLabel names the bar', async () => {
    const { fx, host } = await render({ height: '2rem', ariaLabel: 'Upload' });
    expect(host.style.getPropertyValue('--tng-progress-height')).toBe('2rem');
    expect(host.getAttribute('aria-label')).toBe('Upload');
    fx.componentRef.setInput('ariaLabel', '');
    fx.detectChanges();
    expect(host.hasAttribute('aria-label')).toBe(false);
  });

  describe('negative cases', () => {
    it('clamps a value below 0 and above max', async () => {
      const { fx, host, fill } = await render({ value: -20 });
      expect(host.getAttribute('aria-valuenow')).toBe('0');
      expect(fill().style.width).toBe('0%');
      fx.componentRef.setInput('value', 5000);
      fx.detectChanges();
      expect(host.getAttribute('aria-valuenow')).toBe('100');
      expect(fill().style.width).toBe('100%');
    });

    it('treats Infinity as full and NaN as empty', async () => {
      const { fx, host } = await render({ value: Infinity });
      expect(host.getAttribute('aria-valuenow')).toBe('100');
      fx.componentRef.setInput('value', NaN);
      fx.detectChanges();
      expect(host.getAttribute('aria-valuenow')).toBe('0');
      fx.componentRef.setInput('value', 'abc');
      fx.detectChanges();
      expect(host.getAttribute('aria-valuenow')).toBe('0');
    });

    it('null and undefined values do not throw', async () => {
      const { fx, host } = await render();
      fx.componentRef.setInput('value', null);
      fx.detectChanges();
      expect(host.getAttribute('aria-valuenow')).toBe('0');
      fx.componentRef.setInput('value', undefined);
      fx.detectChanges();
      expect(host.getAttribute('aria-valuenow')).toBe('0');
    });

    it('a zero or negative max shows an empty bar', async () => {
      const { fx, host, fill } = await render({ value: 10, max: 0 });
      expect(fill().style.width).toBe('0%');
      expect(host.getAttribute('aria-valuenow')).toBe('0');
      fx.componentRef.setInput('max', -5);
      fx.detectChanges();
      expect(fill().style.width).toBe('0%');
      expect(host.getAttribute('aria-valuemax')).toBe('0');
    });

    it('a NaN or infinite max falls back to 100', async () => {
      const { fx, host, fill } = await render({ value: 40, max: NaN });
      expect(host.getAttribute('aria-valuemax')).toBe('100');
      expect(fill().style.width).toBe('40%');
      fx.componentRef.setInput('max', Infinity);
      fx.detectChanges();
      expect(host.getAttribute('aria-valuemax')).toBe('100');
    });

    it('rapid value changes end on the last value', async () => {
      const { fx, fill } = await render();
      for (let i = 0; i <= 100; i += 7) {
        fx.componentRef.setInput('value', i);
        fx.detectChanges();
      }
      fx.componentRef.setInput('value', 63);
      fx.detectChanges();
      expect(fill().style.width).toBe('63%');
    });

    it('destroys cleanly', async () => {
      const { fx } = await render({ value: 10 });
      expect(() => fx.destroy()).not.toThrow();
    });
  });
});
