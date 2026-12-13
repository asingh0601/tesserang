import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngCarousel, TngCarouselBreakpoint } from './carousel';

const ITEMS = ['A', 'B', 'C', 'D', 'E'].map((t) => ({ t }));

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngCarousel],
  template: `
    <tng-carousel
      id="c"
      [value]="items()"
      [numVisible]="visible()"
      [numScroll]="scroll()"
      [responsiveOptions]="responsive()"
      [circular]="circular()"
      [autoplayInterval]="auto()"
      [showNavigators]="nav()"
      [showIndicators]="dots()"
      [(index)]="index"
      [ariaLabel]="label()"
      prevLabel="Back"
      nextLabel="Forward"
      pagesLabel="Pages"
      pageLabel="Slide"
    >
      <ng-template #item let-it let-i="index"><span class="s" [attr.data-i]="i">{{ it.t }}</span></ng-template>
    </tng-carousel>
    <tng-carousel id="plain" [value]="items()"></tng-carousel>
  `,
})
class Host {
  items = signal<unknown[]>(ITEMS);
  visible = signal<number | string>(1);
  scroll = signal<number | string>(1);
  responsive = signal<TngCarouselBreakpoint[]>([]);
  circular = signal(false);
  auto = signal<number | string>(0);
  nav = signal(true);
  dots = signal(true);
  index = signal(0);
  label = signal('Gallery');
}

let width = 600;
let roCallbacks: (() => void)[] = [];
let mqListeners: (() => void)[] = [];
let reducedMatches = false;
let activeIntervals = new Set<unknown>();

/** Counts the intervals that are set and not yet cleared (the fake timer count also includes Angular's own timers). */
function trackIntervals() {
  activeIntervals = new Set();
  const set = globalThis.setInterval;
  const clear = globalThis.clearInterval;
  globalThis.setInterval = ((...a: Parameters<typeof setInterval>) => {
    const id = set(...a);
    activeIntervals.add(id);
    return id;
  }) as typeof setInterval;
  globalThis.clearInterval = ((id: Parameters<typeof clearInterval>[0]) => {
    activeIntervals.delete(id);
    clear(id);
  }) as typeof clearInterval;
}

describe('TngCarousel', () => {
  let clientWidth: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    width = 600;
    roCallbacks = [];
    mqListeners = [];
    reducedMatches = false;
    clientWidth = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          roCallbacks.push(cb);
        }
        observe() {}
        disconnect() {}
        unobserve() {}
      },
    );
    window.matchMedia = ((q: string) => ({
      get matches() {
        return reducedMatches;
      },
      media: q,
      addEventListener: (_: string, l: () => void) => mqListeners.push(l),
      removeEventListener: (_: string, l: () => void) => (mqListeners = mqListeners.filter((x) => x !== l)),
    })) as unknown as typeof window.matchMedia;
    (HTMLElement.prototype as unknown as Record<string, unknown>)['setPointerCapture'] = () => undefined;
    (HTMLElement.prototype as unknown as Record<string, unknown>)['releasePointerCapture'] = () => undefined;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    clientWidth.mockRestore();
    delete (window as unknown as Record<string, unknown>)['matchMedia'];
  });

  async function render(setup?: (h: Host) => void, fake = false) {
    if (fake) {
      vi.useFakeTimers();
      trackIntervals();
    }
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    setup?.(fx.componentInstance);
    fx.detectChanges();
    if (!fake) await fx.whenStable();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const root = (fx: Fx, id = 'c') => fx.nativeElement.querySelector(`#${id}`) as HTMLElement;
  const slides = (fx: Fx) => Array.from(root(fx).querySelectorAll<HTMLElement>('.tng-carousel__item'));
  const visibleSlides = (fx: Fx) => slides(fx).filter((s) => !s.hasAttribute('aria-hidden')).map((s) => s.textContent!.trim());
  const prev = (fx: Fx) => root(fx).querySelector('.tng-carousel__prev') as HTMLButtonElement | null;
  const next = (fx: Fx) => root(fx).querySelector('.tng-carousel__next') as HTMLButtonElement | null;
  const dots = (fx: Fx) => Array.from(root(fx).querySelectorAll<HTMLButtonElement>('.tng-carousel__dot'));
  const viewport = (fx: Fx) => root(fx).querySelector('.tng-carousel__viewport') as HTMLElement;
  const track = (fx: Fx) => root(fx).querySelector('.tng-carousel__track') as HTMLElement;
  async function settle(fx: Fx) {
    fx.detectChanges();
    await fx.whenStable();
  }
  async function set(fx: Fx, fn: (h: Host) => void) {
    fn(fx.componentInstance);
    await settle(fx);
  }
  async function press(fx: Fx, k: string) {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    viewport(fx).dispatchEvent(ev);
    await settle(fx);
    return ev;
  }
  function pointer(el: HTMLElement, type: string, x: number, init: { button?: number; pointerType?: string } = {}) {
    const ev = new MouseEvent(type, { clientX: x, button: init.button ?? 0, bubbles: true, cancelable: true });
    Object.defineProperty(ev, 'pointerId', { value: 1 });
    Object.defineProperty(ev, 'pointerType', { value: init.pointerType ?? 'mouse' });
    el.dispatchEvent(ev);
    return ev;
  }
  async function swipe(fx: Fx, from: number, to: number, init?: { button?: number; pointerType?: string }) {
    pointer(viewport(fx), 'pointerdown', from, init);
    pointer(viewport(fx), 'pointermove', to, init);
    fx.detectChanges();
    pointer(viewport(fx), 'pointerup', to, init);
    await settle(fx);
  }

  describe('rendering and a11y', () => {
    it('renders a labelled carousel region with one group per slide through the item template', async () => {
      const fx = await render();
      expect(root(fx).getAttribute('role')).toBe('region');
      expect(root(fx).getAttribute('aria-roledescription')).toBe('carousel');
      expect(root(fx).getAttribute('aria-label')).toBe('Gallery');
      expect(slides(fx).length).toBe(5);
      expect(slides(fx).map((s) => s.textContent!.trim())).toEqual(['A', 'B', 'C', 'D', 'E']);
      expect(slides(fx)[0].getAttribute('role')).toBe('group');
      expect(slides(fx)[0].getAttribute('aria-roledescription')).toBe('slide');
      expect(slides(fx)[2].getAttribute('aria-label')).toBe('3 / 5');
      expect(root(fx).querySelector('.s[data-i="4"]')!.textContent).toBe('E');
    });

    it('omits aria-label when none is given', async () => {
      const fx = await render();
      expect(root(fx, 'plain').hasAttribute('aria-label')).toBe(false);
    });

    it('only visible slides are exposed; hidden ones get aria-hidden and inert', async () => {
      const fx = await render();
      expect(visibleSlides(fx)).toEqual(['A']);
      expect(slides(fx)[1].getAttribute('aria-hidden')).toBe('true');
      expect(slides(fx)[1].hasAttribute('inert')).toBe(true);
      expect(slides(fx)[0].hasAttribute('inert')).toBe(false);
    });

    it('the viewport is focusable and navigators have accessible, translatable names', async () => {
      const fx = await render();
      expect(viewport(fx).getAttribute('tabindex')).toBe('0');
      expect(prev(fx)!.getAttribute('aria-label')).toBe('Back');
      expect(next(fx)!.getAttribute('aria-label')).toBe('Forward');
      expect(prev(fx)!.getAttribute('type')).toBe('button');
    });

    it('the viewport is a polite live region when not autoplaying', async () => {
      const fx = await render();
      expect(viewport(fx).getAttribute('aria-live')).toBe('polite');
    });

    it('the indicators are a labelled tablist of tabs with aria-selected and names', async () => {
      const fx = await render();
      const list = root(fx).querySelector('.tng-carousel__dots')!;
      expect(list.getAttribute('role')).toBe('tablist');
      expect(list.getAttribute('aria-label')).toBe('Pages');
      expect(dots(fx).length).toBe(5);
      expect(dots(fx)[0].getAttribute('role')).toBe('tab');
      expect(dots(fx)[0].getAttribute('aria-selected')).toBe('true');
      expect(dots(fx)[1].getAttribute('aria-selected')).toBe('false');
      expect(dots(fx)[2].getAttribute('aria-label')).toBe('Slide 3');
    });

    it('renders without an item template and with an empty list without throwing', async () => {
      const fx = await render();
      expect(slides(fx).length).toBe(5);
      expect(root(fx, 'plain').querySelectorAll('.tng-carousel__item').length).toBe(5);
      expect(root(fx, 'plain').querySelector('.s')).toBeNull();
      await set(fx, (h) => h.items.set([]));
      expect(slides(fx).length).toBe(0);
      expect(dots(fx).length).toBe(0);
      expect(prev(fx)!.disabled).toBe(true);
      expect(next(fx)!.disabled).toBe(true);
    });
  });

  describe('navigation', () => {
    it('next and prev move one slide, update the transform, the dots and the index model', async () => {
      const fx = await render();
      next(fx)!.click();
      await settle(fx);
      expect(fx.componentInstance.index()).toBe(1);
      expect(visibleSlides(fx)).toEqual(['B']);
      expect(track(fx).style.transform).toBe('translateX(-100%)');
      expect(dots(fx)[1].getAttribute('aria-selected')).toBe('true');
      expect(dots(fx)[0].getAttribute('aria-selected')).toBe('false');
      prev(fx)!.click();
      await settle(fx);
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('buttons are disabled at the ends when not circular', async () => {
      const fx = await render();
      expect(prev(fx)!.disabled).toBe(true);
      expect(next(fx)!.disabled).toBe(false);
      await set(fx, (h) => h.index.set(4));
      expect(prev(fx)!.disabled).toBe(false);
      expect(next(fx)!.disabled).toBe(true);
    });

    it('circular wraps in both directions and never disables the buttons', async () => {
      const fx = await render((h) => h.circular.set(true));
      expect(prev(fx)!.disabled).toBe(false);
      prev(fx)!.click();
      await settle(fx);
      expect(fx.componentInstance.index()).toBe(4);
      expect(next(fx)!.disabled).toBe(false);
      next(fx)!.click();
      await settle(fx);
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('programmatic next() and prev() at the ends are no-ops when not circular', async () => {
      const fx = await render();
      const c = fx.debugElement.children[0].componentInstance as TngCarousel;
      c.prev();
      expect(fx.componentInstance.index()).toBe(0);
      fx.componentInstance.index.set(4);
      fx.detectChanges();
      c.next();
      expect(fx.componentInstance.index()).toBe(4);
    });

    it('an out of range index is clamped for display (too large and negative)', async () => {
      const fx = await render();
      await set(fx, (h) => h.index.set(99));
      expect(visibleSlides(fx)).toEqual(['E']);
      await set(fx, (h) => h.index.set(-7));
      expect(visibleSlides(fx)).toEqual(['A']);
    });

    it('clicking an indicator goes to that page', async () => {
      const fx = await render();
      dots(fx)[3].click();
      await settle(fx);
      expect(fx.componentInstance.index()).toBe(3);
      expect(visibleSlides(fx)).toEqual(['D']);
    });

    it('rapid repeated next clicks stop at the last slide', async () => {
      const fx = await render();
      for (let i = 0; i < 30; i++) next(fx)!.click();
      await settle(fx);
      expect(fx.componentInstance.index()).toBe(4);
    });

    it('showNavigators=false and showIndicators=false remove them', async () => {
      const fx = await render((h) => {
        h.nav.set(false);
        h.dots.set(false);
      });
      expect(prev(fx)).toBeNull();
      expect(next(fx)).toBeNull();
      expect(dots(fx).length).toBe(0);
    });

    it('indicators are hidden when there is only one page', async () => {
      const fx = await render((h) => h.items.set([{ t: 'only' }]));
      expect(dots(fx).length).toBe(0);
    });
  });

  describe('several slides at once', () => {
    it('numVisible shows that many slides with matching flex-basis', async () => {
      const fx = await render((h) => h.visible.set(2));
      expect(visibleSlides(fx)).toEqual(['A', 'B']);
      expect(slides(fx)[0].style.flexBasis).toBe('50%');
      expect(dots(fx).length).toBe(4);
    });

    it('numScroll moves in steps, pages are computed from it, and the last step is clamped', async () => {
      const fx = await render((h) => {
        h.visible.set(2);
        h.scroll.set(2);
      });
      expect(dots(fx).length).toBe(3);
      next(fx)!.click();
      await settle(fx);
      expect(fx.componentInstance.index()).toBe(2);
      next(fx)!.click();
      await settle(fx);
      expect(fx.componentInstance.index()).toBe(3);
      expect(visibleSlides(fx)).toEqual(['D', 'E']);
      expect(dots(fx)[2].getAttribute('aria-selected')).toBe('true');
      dots(fx)[2].click();
      await settle(fx);
      expect(fx.componentInstance.index()).toBe(3);
    });

    it('numVisible larger than the item count leaves a single page and no overflow', async () => {
      const fx = await render((h) => h.visible.set(10));
      expect(visibleSlides(fx).length).toBe(5);
      expect(dots(fx).length).toBe(0);
      expect(next(fx)!.disabled).toBe(true);
    });

    it('numVisible 0, negative and numeric strings behave sensibly', async () => {
      const fx = await render((h) => h.visible.set(0));
      expect(visibleSlides(fx)).toEqual(['A']);
      await set(fx, (h) => h.visible.set(-2));
      expect(visibleSlides(fx)).toEqual(['A']);
      await set(fx, (h) => h.visible.set('3'));
      expect(visibleSlides(fx).length).toBe(3);
    });

    it('a non-numeric numVisible or numScroll falls back to one', async () => {
      const fx = await render((h) => {
        h.visible.set('abc');
        h.scroll.set('xyz');
      });
      expect(visibleSlides(fx)).toEqual(['A']);
      expect(slides(fx)[0].style.flexBasis).toBe('100%');
      next(fx)!.click();
      await settle(fx);
      expect(fx.componentInstance.index()).toBe(1);
    });

    it('responsiveOptions override by width, and the smallest matching maxWidth wins', async () => {
      const bps: TngCarouselBreakpoint[] = [
        { maxWidth: 900, numVisible: 2 },
        { maxWidth: 600, numVisible: 3, numScroll: 3 },
      ];
      width = 500;
      const fx = await render((h) => h.responsive.set(bps));
      expect(visibleSlides(fx).length).toBe(3);
      width = 700;
      roCallbacks.forEach((cb) => cb());
      await settle(fx);
      expect(visibleSlides(fx).length).toBe(2);
      width = 1200;
      roCallbacks.forEach((cb) => cb());
      await settle(fx);
      expect(visibleSlides(fx).length).toBe(1);
    });

    it('a zero width (not laid out) ignores the responsive options', async () => {
      width = 0;
      const fx = await render((h) => h.responsive.set([{ maxWidth: 600, numVisible: 3 }]));
      expect(visibleSlides(fx).length).toBe(1);
    });
  });

  describe('keyboard', () => {
    it('ArrowRight and ArrowLeft move and prevent the default', async () => {
      const fx = await render();
      expect((await press(fx, 'ArrowRight')).defaultPrevented).toBe(true);
      expect(fx.componentInstance.index()).toBe(1);
      expect((await press(fx, 'ArrowLeft')).defaultPrevented).toBe(true);
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('Home and End jump to the first and last slide', async () => {
      const fx = await render();
      await press(fx, 'End');
      expect(fx.componentInstance.index()).toBe(4);
      await press(fx, 'Home');
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('End with several visible stops at the last full view', async () => {
      const fx = await render((h) => h.visible.set(2));
      await press(fx, 'End');
      expect(fx.componentInstance.index()).toBe(3);
    });

    it('other keys are ignored and not prevented', async () => {
      const fx = await render();
      for (const k of ['ArrowUp', 'ArrowDown', 'Enter', ' ', 'Tab', 'a', 'PageDown']) expect((await press(fx, k)).defaultPrevented, k).toBe(false);
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('ArrowLeft at the start wraps only when circular', async () => {
      const fx = await render();
      await press(fx, 'ArrowLeft');
      expect(fx.componentInstance.index()).toBe(0);
      await set(fx, (h) => h.circular.set(true));
      await press(fx, 'ArrowLeft');
      expect(fx.componentInstance.index()).toBe(4);
    });
  });

  describe('autoplay', () => {
    it('advances on the interval, loops back to the start and turns the live region off', async () => {
      const fx = await render((h) => h.auto.set(1000), true);
      expect(viewport(fx).getAttribute('aria-live')).toBe('off');
      vi.advanceTimersByTime(1000);
      fx.detectChanges();
      expect(fx.componentInstance.index()).toBe(1);
      vi.advanceTimersByTime(3000);
      fx.detectChanges();
      expect(fx.componentInstance.index()).toBe(4);
      vi.advanceTimersByTime(1000);
      fx.detectChanges();
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('does nothing at 0 and with a negative or non-numeric interval', async () => {
      const fx = await render((h) => h.auto.set(0), true);
      vi.advanceTimersByTime(10000);
      expect(fx.componentInstance.index()).toBe(0);
      fx.componentInstance.auto.set(-5);
      fx.detectChanges();
      fx.componentInstance.auto.set('abc');
      fx.detectChanges();
      vi.advanceTimersByTime(10000);
      expect(fx.componentInstance.index()).toBe(0);
      expect(activeIntervals.size).toBe(0);
    });

    it('pauses while hovered and resumes afterwards', async () => {
      const fx = await render((h) => h.auto.set(1000), true);
      root(fx).dispatchEvent(new Event('mouseenter'));
      fx.detectChanges();
      vi.advanceTimersByTime(5000);
      expect(fx.componentInstance.index()).toBe(0);
      expect(viewport(fx).getAttribute('aria-live')).toBe('polite');
      root(fx).dispatchEvent(new Event('mouseleave'));
      fx.detectChanges();
      vi.advanceTimersByTime(1000);
      expect(fx.componentInstance.index()).toBe(1);
    });

    it('pauses while focus is inside and resumes when it leaves', async () => {
      const fx = await render((h) => h.auto.set(1000), true);
      root(fx).dispatchEvent(new Event('focusin'));
      fx.detectChanges();
      vi.advanceTimersByTime(3000);
      expect(fx.componentInstance.index()).toBe(0);
      root(fx).dispatchEvent(new Event('focusout'));
      fx.detectChanges();
      vi.advanceTimersByTime(1000);
      expect(fx.componentInstance.index()).toBe(1);
    });

    it('stays off under prefers-reduced-motion, and reacts when the preference changes', async () => {
      reducedMatches = true;
      const fx = await render((h) => h.auto.set(500), true);
      vi.advanceTimersByTime(3000);
      expect(fx.componentInstance.index()).toBe(0);
      reducedMatches = false;
      mqListeners.forEach((l) => l());
      fx.detectChanges();
      vi.advanceTimersByTime(500);
      expect(fx.componentInstance.index()).toBe(1);
    });

    it('does not start with a single page', async () => {
      const fx = await render((h) => {
        h.auto.set(500);
        h.items.set([{ t: 'x' }]);
      }, true);
      expect(activeIntervals.size).toBe(0);
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('changing the interval restarts the timer without leaking intervals', async () => {
      const fx = await render((h) => h.auto.set(1000), true);
      for (const n of [800, 600, 400, 1000]) {
        fx.componentInstance.auto.set(n);
        fx.detectChanges();
      }
      expect(activeIntervals.size).toBe(1);
    });

    it('destroying the carousel clears the interval and the listeners', async () => {
      const fx = await render((h) => h.auto.set(500), true);
      expect(activeIntervals.size).toBe(1);
      fx.destroy();
      expect(activeIntervals.size).toBe(0);
      expect(mqListeners.length).toBe(0);
      expect(() => vi.advanceTimersByTime(5000)).not.toThrow();
    });

    it('with a non-circular end, autoplay loops back; with circular it still wraps', async () => {
      const fx = await render((h) => {
        h.auto.set(100);
        h.circular.set(true);
        h.items.set(ITEMS.slice(0, 2));
      }, true);
      vi.advanceTimersByTime(100);
      fx.detectChanges();
      expect(fx.componentInstance.index()).toBe(1);
      vi.advanceTimersByTime(100);
      fx.detectChanges();
      expect(fx.componentInstance.index()).toBe(0);
    });
  });

  describe('swipe and drag', () => {
    it('a long drag left goes to the next slide, a long drag right to the previous', async () => {
      const fx = await render();
      await swipe(fx, 400, 200);
      expect(fx.componentInstance.index()).toBe(1);
      await swipe(fx, 200, 400);
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('a short drag snaps back and the offset is cleared', async () => {
      const fx = await render();
      await set(fx, (h) => h.index.set(2));
      await swipe(fx, 300, 270);
      expect(fx.componentInstance.index()).toBe(2);
      expect(track(fx).classList.contains('is-dragging')).toBe(false);
      expect(track(fx).style.transform).toBe('translateX(-200%)');
    });

    it('moves under 6px do not count as a drag and do not capture the pointer', async () => {
      const fx = await render();
      const spy = vi.spyOn(HTMLElement.prototype as unknown as { setPointerCapture: () => void }, 'setPointerCapture');
      pointer(viewport(fx), 'pointerdown', 100);
      pointer(viewport(fx), 'pointermove', 104);
      expect(spy).not.toHaveBeenCalled();
      pointer(viewport(fx), 'pointerup', 104);
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('while dragging the track follows the pointer and gets the dragging class', async () => {
      const fx = await render();
      pointer(viewport(fx), 'pointerdown', 300);
      pointer(viewport(fx), 'pointermove', 250);
      fx.detectChanges();
      expect(track(fx).classList.contains('is-dragging')).toBe(true);
      expect(track(fx).style.transform).toContain('- 50px');
      pointer(viewport(fx), 'pointerup', 250);
    });

    it('dragging past the first slide is resisted (quarter distance)', async () => {
      const fx = await render();
      pointer(viewport(fx), 'pointerdown', 100);
      pointer(viewport(fx), 'pointermove', 300);
      fx.detectChanges();
      expect(track(fx).style.transform).toContain('50px');
      pointer(viewport(fx), 'pointerup', 300);
    });

    it('a swipe on the first slide to the right does not change the index (non-circular)', async () => {
      const fx = await render();
      await swipe(fx, 100, 400);
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('the secondary mouse button does not start a drag, touch does', async () => {
      const fx = await render();
      await swipe(fx, 400, 100, { button: 2 });
      expect(fx.componentInstance.index()).toBe(0);
      await swipe(fx, 400, 100, { pointerType: 'touch', button: 0 });
      expect(fx.componentInstance.index()).toBe(1);
    });

    it('a move or release without a press is ignored', async () => {
      const fx = await render();
      pointer(viewport(fx), 'pointermove', 50);
      pointer(viewport(fx), 'pointerup', 50);
      pointer(viewport(fx), 'pointercancel', 50);
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('pointercancel ends the drag without navigating a short distance', async () => {
      const fx = await render();
      pointer(viewport(fx), 'pointerdown', 300);
      pointer(viewport(fx), 'pointermove', 280);
      pointer(viewport(fx), 'pointercancel', 280);
      fx.detectChanges();
      expect(track(fx).classList.contains('is-dragging')).toBe(false);
      expect(fx.componentInstance.index()).toBe(0);
    });

    it('the click that ends a drag is swallowed once; later clicks pass', async () => {
      const fx = await render();
      await swipe(fx, 400, 200);
      const first = new MouseEvent('click', { bubbles: true, cancelable: true });
      viewport(fx).dispatchEvent(first);
      expect(first.defaultPrevented).toBe(true);
      const second = new MouseEvent('click', { bubbles: true, cancelable: true });
      viewport(fx).dispatchEvent(second);
      expect(second.defaultPrevented).toBe(false);
    });

    it('a plain click without dragging is not swallowed', async () => {
      const fx = await render();
      const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
      viewport(fx).dispatchEvent(ev);
      expect(ev.defaultPrevented).toBe(false);
    });

    it('the swipe threshold scales down on a narrow carousel', async () => {
      width = 240;
      const fx = await render();
      await swipe(fx, 200, 150);
      expect(fx.componentInstance.index()).toBe(1);
    });
  });

  describe('lifecycle', () => {
    it('destroying disconnects and removes the media query listener', async () => {
      const fx = await render();
      expect(mqListeners.length).toBe(2); // the host holds two carousels
      fx.destroy();
      expect(mqListeners.length).toBe(0);
    });

    it('the value list can shrink below the current index', async () => {
      const fx = await render();
      await set(fx, (h) => h.index.set(4));
      await set(fx, (h) => h.items.set(ITEMS.slice(0, 2)));
      expect(visibleSlides(fx)).toEqual(['B']);
      expect(fx.componentInstance.index()).toBe(4);
      next(fx)!.click();
      await settle(fx);
      expect(fx.componentInstance.index()).toBe(4);
    });

    it('a large list renders every slide', async () => {
      const fx = await render((h) => h.items.set(Array.from({ length: 500 }, (_, i) => ({ t: `i${i}` }))));
      expect(slides(fx).length).toBe(500);
      await press(fx, 'End');
      expect(visibleSlides(fx)).toEqual(['i499']);
    });
  });
});
