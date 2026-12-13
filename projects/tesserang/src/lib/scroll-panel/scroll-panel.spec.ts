import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { TngScrollPanel } from './scroll-panel';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngScrollPanel],
  template: `
    @if (alive()) {
      <tng-scroll-panel [autoHide]="auto()" [ariaLabel]="label()"><p id="inner">Long content</p></tng-scroll-panel>
    }
  `,
})
class Host {
  readonly panel = viewChild(TngScrollPanel);
  readonly alive = signal(true);
  readonly auto = signal(false);
  readonly label = signal<string | undefined>(undefined);
}

interface Metrics {
  clientHeight?: number;
  scrollHeight?: number;
  clientWidth?: number;
  scrollWidth?: number;
  scrollTop?: number;
  scrollLeft?: number;
}

/** jsdom does no layout, so the measurements are faked on the viewport element. */
function setMetrics(el: HTMLElement, m: Metrics) {
  for (const [k, v] of Object.entries(m)) Object.defineProperty(el, k, { value: v, configurable: true, writable: true });
}

describe('TngScrollPanel', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    const host = fx.componentInstance;
    const root = () => fx.nativeElement.querySelector('tng-scroll-panel') as HTMLElement;
    const viewport = () => root().querySelector('.tng-scroll-panel__viewport') as HTMLElement;
    const thumb = (axis: 'y' | 'x') => root().querySelector(`.tng-scroll-panel__track--${axis} .tng-scroll-panel__thumb`) as HTMLElement | null;
    const track = (axis: 'y' | 'x') => root().querySelector(`.tng-scroll-panel__track--${axis}`) as HTMLElement | null;
    const measure = async (m: Metrics) => {
      setMetrics(viewport(), m);
      host.panel()!.update();
      fx.detectChanges();
      await fx.whenStable();
    };
    const sync = async () => {
      fx.detectChanges();
      await fx.whenStable();
    };
    const ptr = (target: EventTarget, type: string, x = 0, y = 0) => {
      const e = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
      Object.defineProperty(e, 'pointerId', { value: 1 });
      target.dispatchEvent(e);
    };
    return { fx, host, root, viewport, thumb, track, measure, sync, ptr };
  }

  afterEach(() => vi.restoreAllMocks());

  it('renders a focusable viewport with projected content and no bars when nothing overflows', async () => {
    const { root, viewport, thumb } = await render();
    expect(root().classList.contains('tng-scroll-panel')).toBe(true);
    expect(viewport().tabIndex).toBe(0);
    expect(viewport().querySelector('#inner')?.textContent).toBe('Long content');
    expect(thumb('y')).toBeNull();
    expect(thumb('x')).toBeNull();
  });

  it('ariaLabel turns the viewport into a named region, without it there is no role', async () => {
    const { host, viewport, sync } = await render();
    expect(viewport().hasAttribute('role')).toBe(false);
    expect(viewport().hasAttribute('aria-label')).toBe(false);
    host.label.set('Terms');
    await sync();
    expect(viewport().getAttribute('role')).toBe('region');
    expect(viewport().getAttribute('aria-label')).toBe('Terms');
  });

  it('autoHide toggles its class', async () => {
    const { host, root, sync } = await render();
    expect(root().classList.contains('tng-scroll-panel--auto-hide')).toBe(false);
    host.auto.set(true);
    await sync();
    expect(root().classList.contains('tng-scroll-panel--auto-hide')).toBe(true);
  });

  it('the bars are aria-hidden (scrolling stays native)', async () => {
    const { measure, track } = await render();
    await measure({ clientHeight: 100, scrollHeight: 400, scrollTop: 0, clientWidth: 100, scrollWidth: 100 });
    expect(track('y')!.getAttribute('aria-hidden')).toBe('true');
  });

  describe('thumb geometry', () => {
    it('shows a vertical thumb sized by the visible fraction and placed by scroll position', async () => {
      const { measure, thumb } = await render();
      await measure({ clientHeight: 100, scrollHeight: 400, scrollTop: 0, clientWidth: 100, scrollWidth: 100 });
      expect(thumb('y')).not.toBeNull();
      expect(thumb('x')).toBeNull();
      expect(thumb('y')!.style.height).toBe('28px'); // 25 px, raised to the 28 px minimum
      expect(thumb('y')!.style.transform).toBe('translateY(0px)');
      await measure({ scrollTop: 300 }); // scrolled to the end
      expect(thumb('y')!.style.transform).toBe('translateY(72px)'); // track 100 minus thumb 28
    });

    it('a larger visible fraction gives a larger thumb and a midpoint offset', async () => {
      const { measure, thumb } = await render();
      await measure({ clientHeight: 200, scrollHeight: 400, scrollTop: 100, clientWidth: 100, scrollWidth: 100 });
      expect(thumb('y')!.style.height).toBe('100px');
      expect(thumb('y')!.style.transform).toBe('translateY(50px)');
    });

    it('shows the horizontal thumb for sideways overflow', async () => {
      const { measure, thumb } = await render();
      await measure({ clientHeight: 100, scrollHeight: 100, clientWidth: 100, scrollWidth: 300, scrollLeft: 100 });
      expect(thumb('y')).toBeNull();
      expect(thumb('x')!.style.width).toBe('33px');
      expect(thumb('x')!.style.transform).toBe('translateX(34px)');
    });

    it('leaves a corner free when both bars show', async () => {
      const { measure, thumb } = await render();
      await measure({ clientHeight: 100, scrollHeight: 400, scrollTop: 300, clientWidth: 100, scrollWidth: 400, scrollLeft: 0 });
      // the track is 90 px long, thumb 28 px -> end offset 62
      expect(thumb('y')!.style.transform).toBe('translateY(62px)');
    });

    it('content that overflows by one pixel or less shows no bar', async () => {
      const { measure, thumb } = await render();
      await measure({ clientHeight: 100, scrollHeight: 101, clientWidth: 100, scrollWidth: 100 });
      expect(thumb('y')).toBeNull();
    });

    it('the bar disappears again when the content shrinks', async () => {
      const { measure, thumb } = await render();
      await measure({ clientHeight: 100, scrollHeight: 400, clientWidth: 100, scrollWidth: 100 });
      expect(thumb('y')).not.toBeNull();
      await measure({ scrollHeight: 100 });
      expect(thumb('y')).toBeNull();
    });

    it('a native scroll event re-measures', async () => {
      const { viewport, fx, thumb, measure } = await render();
      await measure({ clientHeight: 100, scrollHeight: 400, scrollTop: 0, clientWidth: 100, scrollWidth: 100 });
      setMetrics(viewport(), { scrollTop: 150 });
      viewport().dispatchEvent(new Event('scroll'));
      fx.detectChanges();
      expect(thumb('y')!.style.transform).toBe('translateY(36px)');
    });
  });

  describe('interaction', () => {
    it('dragging the thumb scrolls proportionally and ends on pointerup', async () => {
      const { measure, thumb, viewport, ptr, sync } = await render();
      await measure({ clientHeight: 100, scrollHeight: 400, scrollTop: 0, clientWidth: 100, scrollWidth: 100 });
      const t = thumb('y')!;
      (t as unknown as { setPointerCapture: () => void }).setPointerCapture = () => undefined;
      (t as unknown as { releasePointerCapture: () => void }).releasePointerCapture = () => undefined;
      ptr(t, 'pointerdown', 0, 10);
      await sync();
      expect(t.classList.contains('tng-scroll-panel__thumb--drag')).toBe(true);
      ptr(t, 'pointermove', 0, 20); // 10 px of thumb travel
      // ratio: scrollable 300 over free track 72
      expect(viewport().scrollTop).toBeCloseTo(10 * (300 / 72), 3);
      ptr(t, 'pointerup', 0, 20);
      await sync();
      expect(t.classList.contains('tng-scroll-panel__thumb--drag')).toBe(false);
      const after = viewport().scrollTop;
      ptr(t, 'pointermove', 0, 60);
      expect(viewport().scrollTop).toBe(after);
    });

    it('a move without a drag does nothing, and pointerup without a drag is ignored', async () => {
      const { measure, thumb, viewport, ptr } = await render();
      await measure({ clientHeight: 100, scrollHeight: 400, scrollTop: 0, clientWidth: 100, scrollWidth: 100 });
      ptr(thumb('y')!, 'pointermove', 0, 50);
      ptr(thumb('y')!, 'pointerup', 0, 50);
      expect(viewport().scrollTop).toBe(0);
    });

    it('a press on the empty track pages toward it, a press on the thumb does not', async () => {
      const { measure, track, thumb, viewport, ptr } = await render();
      await measure({ clientHeight: 100, scrollHeight: 400, scrollTop: 0, clientWidth: 100, scrollWidth: 100 });
      const scrollBy = vi.fn();
      (viewport() as unknown as { scrollBy: unknown }).scrollBy = scrollBy;
      vi.spyOn(track('y')!, 'getBoundingClientRect').mockReturnValue({ top: 0, left: 0, bottom: 100, right: 8, width: 8, height: 100, x: 0, y: 0, toJSON: () => ({}) });
      ptr(track('y')!, 'pointerdown', 0, 90);
      expect(scrollBy).toHaveBeenCalledWith({ top: 90, behavior: 'smooth' });
      scrollBy.mockClear();
      ptr(thumb('y')!, 'pointerdown', 0, 5); // bubbles to the track but the target is the thumb
      expect(scrollBy).not.toHaveBeenCalled();
    });

    it('scrollTo forwards to the viewport', async () => {
      const { host, viewport } = await render();
      const spy = vi.fn();
      (viewport() as unknown as { scrollTo: unknown }).scrollTo = spy;
      host.panel()!.scrollTo({ top: 120 });
      expect(spy).toHaveBeenCalledWith({ top: 120 });
    });
  });

  describe('negative cases', () => {
    it('a zero-size viewport (hidden) shows no bar and does not throw', async () => {
      const { measure, thumb } = await render();
      await measure({ clientHeight: 0, scrollHeight: 500, clientWidth: 0, scrollWidth: 500 });
      expect(thumb('y')).toBeNull();
      expect(thumb('x')).toBeNull();
    });

    it('a scroll position past the end or below zero is clamped inside the track', async () => {
      const { measure, thumb } = await render();
      await measure({ clientHeight: 100, scrollHeight: 400, scrollTop: 9999, clientWidth: 100, scrollWidth: 100 });
      expect(thumb('y')!.style.transform).toBe('translateY(72px)');
      await measure({ scrollTop: -500 });
      expect(thumb('y')!.style.transform).toBe('translateY(0px)');
    });

    it('NaN or undefined metrics do not throw or render NaN', async () => {
      const { measure, root } = await render();
      await measure({ clientHeight: NaN, scrollHeight: NaN, clientWidth: NaN, scrollWidth: NaN, scrollTop: NaN });
      expect(root().innerHTML).not.toContain('NaN');
    });

    it('huge content sizes keep the minimum thumb size', async () => {
      const { measure, thumb } = await render();
      await measure({ clientHeight: 100, scrollHeight: 1e9, scrollTop: 0, clientWidth: 100, scrollWidth: 100 });
      expect(thumb('y')!.style.height).toBe('28px');
    });

    it('works without ResizeObserver (jsdom has none) and update is repeatable', async () => {
      const { host, measure } = await render();
      expect(typeof ResizeObserver).toBe('undefined');
      await measure({ clientHeight: 100, scrollHeight: 400, clientWidth: 100, scrollWidth: 100 });
      for (let i = 0; i < 50; i++) host.panel()!.update();
    });

    it('a ResizeObserver, when present, is connected on destroy and re-measures on resize', async () => {
      const observe = vi.fn();
      const disconnect = vi.fn();
      let cb: () => void = () => undefined;
      vi.stubGlobal(
        'ResizeObserver',
        class {
          constructor(c: () => void) {
            cb = c;
          }
          observe = observe;
          disconnect = disconnect;
        },
      );
      try {
        const { fx, measure, thumb, sync } = await render();
        expect(observe).toHaveBeenCalledTimes(2);
        await measure({ clientHeight: 100, scrollHeight: 100, clientWidth: 100, scrollWidth: 100 });
        expect(thumb('y')).toBeNull();
        setMetrics(fx.nativeElement.querySelector('.tng-scroll-panel__viewport'), { scrollHeight: 400 });
        cb();
        await sync();
        expect(thumb('y')).not.toBeNull();
        fx.destroy();
        expect(disconnect).toHaveBeenCalled();
      } finally {
        vi.unstubAllGlobals();
      }
    });

    it('destroying while a drag is in progress does not throw', async () => {
      const { fx, measure, thumb, ptr } = await render();
      await measure({ clientHeight: 100, scrollHeight: 400, clientWidth: 100, scrollWidth: 100 });
      const t = thumb('y')!;
      (t as unknown as { setPointerCapture: () => void }).setPointerCapture = () => undefined;
      ptr(t, 'pointerdown', 0, 10);
      expect(() => fx.destroy()).not.toThrow();
    });
  });
});
