import { TestBed } from '@angular/core/testing';
import { TngSkeleton } from './skeleton';

describe('TngSkeleton', () => {
  async function render(inputs: Record<string, unknown> = {}) {
    const fx = TestBed.createComponent(TngSkeleton);
    for (const [k, v] of Object.entries(inputs)) fx.componentRef.setInput(k, v);
    fx.detectChanges();
    await fx.whenStable();
    return { fx, host: fx.nativeElement as HTMLElement };
  }

  it('renders a hidden full-width 1rem block by default', async () => {
    const { host } = await render();
    expect(host.classList.contains('tng-skeleton')).toBe(true);
    expect(host.getAttribute('aria-hidden')).toBe('true');
    expect(host.style.width).toBe('100%');
    expect(host.style.height).toBe('1rem');
    expect(host.classList.contains('tng-skeleton--circle')).toBe(false);
    expect(host.classList.contains('tng-skeleton--none')).toBe(false);
    expect(host.textContent).toBe('');
  });

  it('width and height are applied', async () => {
    const { host } = await render({ width: '12rem', height: '3rem' });
    expect(host.style.width).toBe('12rem');
    expect(host.style.height).toBe('3rem');
  });

  it('circle shape adds its class, size overrides width and height', async () => {
    const { host } = await render({ shape: 'circle', size: '3rem', width: '10rem', height: '9rem' });
    expect(host.classList.contains('tng-skeleton--circle')).toBe(true);
    expect(host.style.width).toBe('3rem');
    expect(host.style.height).toBe('3rem');
  });

  it('animation none adds the still class, pulse removes it', async () => {
    const { fx, host } = await render({ animation: 'none' });
    expect(host.classList.contains('tng-skeleton--none')).toBe(true);
    fx.componentRef.setInput('animation', 'pulse');
    fx.detectChanges();
    expect(host.classList.contains('tng-skeleton--none')).toBe(false);
  });

  it('borderRadius is applied and removed again', async () => {
    const { fx, host } = await render({ borderRadius: '8px' });
    expect(host.style.borderRadius).toBe('8px');
    fx.componentRef.setInput('borderRadius', '');
    fx.detectChanges();
    expect(host.style.borderRadius).toBe('');
  });

  describe('negative cases', () => {
    it('an empty size falls back to width and height', async () => {
      const { host } = await render({ size: '', width: '5rem', height: '2rem' });
      expect(host.style.width).toBe('5rem');
      expect(host.style.height).toBe('2rem');
    });

    it('null and undefined inputs do not throw', async () => {
      const { fx, host } = await render();
      expect(() => {
        fx.componentRef.setInput('width', null);
        fx.componentRef.setInput('height', undefined);
        fx.componentRef.setInput('size', null);
        fx.detectChanges();
      }).not.toThrow();
      expect(host.style.width).toBe('');
    });

    it('an invalid CSS length is ignored by the browser and does not throw', async () => {
      const { host } = await render({ width: 'not-a-length', height: '-5' });
      expect(host.style.width).toBe('');
    });

    it('is never exposed to assistive technology and has no focusable content', async () => {
      const { host } = await render();
      expect(host.querySelector('a, button, input, [tabindex]')).toBeNull();
    });

    it('destroys cleanly', async () => {
      const { fx } = await render();
      expect(() => fx.destroy()).not.toThrow();
    });
  });
});
