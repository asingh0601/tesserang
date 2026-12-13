import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { TngScrollTop } from './scroll-top';

function setScroll(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true, writable: true });
  window.dispatchEvent(new Event('scroll'));
}

describe('TngScrollTop', () => {
  async function render(inputs: Record<string, unknown> = {}) {
    const fx = TestBed.createComponent(TngScrollTop);
    for (const [k, v] of Object.entries(inputs)) fx.componentRef.setInput(k, v);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.nativeElement as HTMLElement;
    const btn = () => host.querySelector('button.tng-scroll-top') as HTMLButtonElement | null;
    const scroll = async (y: number) => {
      setScroll(y);
      fx.detectChanges();
      await fx.whenStable();
    };
    return { fx, host, btn, scroll };
  }

  beforeEach(() => {
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true, writable: true });
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is hidden at the top of the page', async () => {
    const { btn, host } = await render();
    expect(btn()).toBeNull();
    expect(host.classList.contains('tng-scroll-top-host')).toBe(true);
  });

  it('shows after the threshold (default 400) and hides when scrolled back', async () => {
    const { btn, scroll } = await render();
    await scroll(400);
    expect(btn()).toBeNull(); // the threshold itself is not past it
    await scroll(401);
    expect(btn()).not.toBeNull();
    await scroll(10);
    expect(btn()).toBeNull();
  });

  it('shows at once when the page is already scrolled when it renders', async () => {
    Object.defineProperty(window, 'scrollY', { value: 900, configurable: true, writable: true });
    const { btn } = await render();
    expect(btn()).not.toBeNull();
  });

  it('threshold input moves the point', async () => {
    const { btn, scroll } = await render({ threshold: 50 });
    await scroll(60);
    expect(btn()).not.toBeNull();
  });

  it('button has type button, the default label and an icon', async () => {
    const { btn, scroll } = await render();
    await scroll(1000);
    expect(btn()!.type).toBe('button');
    expect(btn()!.getAttribute('aria-label')).toBe('Scroll to top');
    expect(btn()!.querySelector('tng-icon svg, tng-icon')).not.toBeNull();
  });

  it('ariaLabel is translatable and position start adds its class', async () => {
    const { btn, scroll } = await render({ ariaLabel: 'Nach oben', position: 'start' });
    await scroll(1000);
    expect(btn()!.getAttribute('aria-label')).toBe('Nach oben');
    expect(btn()!.classList.contains('tng-scroll-top--start')).toBe(true);
  });

  it('a click scrolls to the top with the chosen behaviour', async () => {
    const { btn, scroll } = await render();
    await scroll(1000);
    btn()!.click();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('behavior auto is passed through', async () => {
    const { btn, scroll } = await render({ behavior: 'auto' });
    await scroll(1000);
    btn()!.click();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });

  it('falls back to auto behaviour under prefers-reduced-motion', async () => {
    const orig = window.matchMedia;
    window.matchMedia = ((q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    try {
      const { btn, scroll } = await render();
      await scroll(1000);
      btn()!.click();
      expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    } finally {
      window.matchMedia = orig;
    }
  });

  it('is keyboard operable: it is a native button, so Enter and Space click it', async () => {
    const { btn, scroll } = await render();
    await scroll(1000);
    expect(btn()!.tagName).toBe('BUTTON');
    expect(btn()!.tabIndex).toBe(0);
  });

  describe('negative cases', () => {
    it('a NaN, negative or huge threshold does not throw', async () => {
      const a = await render({ threshold: NaN });
      await a.scroll(5000);
      expect(a.btn()).toBeNull(); // nothing is greater than NaN
      a.fx.destroy();
      const b = await render({ threshold: -10 });
      await b.scroll(1);
      expect(b.btn()).not.toBeNull();
      b.fx.destroy();
      const c = await render({ threshold: Infinity });
      await c.scroll(1e12);
      expect(c.btn()).toBeNull();
    });

    it('falls back to documentElement.scrollTop when scrollY is 0', async () => {
      const { fx, btn } = await render();
      document.documentElement.scrollTop = 800;
      window.dispatchEvent(new Event('scroll'));
      fx.detectChanges();
      expect(btn()).not.toBeNull();
      document.documentElement.scrollTop = 0;
    });

    it('rapid scroll events do not throw and end in the right state', async () => {
      const { btn, scroll } = await render();
      for (let i = 0; i < 200; i++) setScroll(i % 2 ? 0 : 5000);
      await scroll(0);
      expect(btn()).toBeNull();
    });

    it('stops listening after destroy', async () => {
      const { fx, scroll } = await render();
      const spy = vi.spyOn(window, 'removeEventListener');
      fx.destroy();
      expect(spy).toHaveBeenCalledWith('scroll', expect.any(Function));
      await expect(scroll(1000)).resolves.toBeUndefined();
    });

    it('does nothing when the document has no window (server)', async () => {
      Object.defineProperty(document, 'defaultView', { get: () => null, configurable: true });
      try {
        const fx = TestBed.createComponent(TngScrollTop);
        expect(() => fx.detectChanges()).not.toThrow();
        await fx.whenStable();
        expect(fx.nativeElement.querySelector('button')).toBeNull();
        expect(() => fx.destroy()).not.toThrow();
      } finally {
        delete (document as unknown as Record<string, unknown>)['defaultView'];
      }
    });
  });
});
