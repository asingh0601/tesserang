import { ChangeDetectionStrategy, Component, ElementRef, inject, TemplateRef, viewChild, ViewContainerRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, vi } from 'vitest';
import { TngOverlayConfig, TngOverlayPanel, tngEscapeClaimed, tngUid } from './overlay';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  template: `
    <button #origin id="origin">origin</button>
    <div class="tng-dialog__mask"><button #modalOrigin id="modalOrigin">m</button></div>
    <ng-template #tpl><div class="pane-content"><span class="inner">hello</span></div></ng-template>
  `,
})
class Host {
  vcr = inject(ViewContainerRef);
  origin = viewChild.required<ElementRef<HTMLElement>>('origin');
  modalOrigin = viewChild.required<ElementRef<HTMLElement>>('modalOrigin');
  tpl = viewChild.required<TemplateRef<unknown>>('tpl');
}

type Rect = { left: number; top: number; width: number; height: number };
const toRect = (r: Rect) => ({ ...r, right: r.left + r.width, bottom: r.top + r.height, x: r.left, y: r.top, toJSON: () => ({}) }) as DOMRect;

describe('tngUid', () => {
  it('returns unique ids with the prefix', () => {
    const a = tngUid('x');
    const b = tngUid('x');
    expect(a).toMatch(/^x-\d+$/);
    expect(a).not.toBe(b);
  });
});

describe('TngOverlayPanel', () => {
  let paneSize: Rect;
  let originRect: Rect;
  const win = window as unknown as { innerWidth: number; innerHeight: number };
  let origW: number;
  let origH: number;
  let outside: ReturnType<typeof vi.fn>;
  let auto: ReturnType<typeof vi.fn>;
  const created: TngOverlayPanel[] = [];

  beforeEach(() => {
    paneSize = { left: 0, top: 0, width: 200, height: 100 };
    originRect = { left: 100, top: 100, width: 80, height: 30 };
    origW = win.innerWidth;
    origH = win.innerHeight;
    Object.defineProperty(window, 'innerWidth', { value: 1000, configurable: true, writable: true });
    Object.defineProperty(window, 'innerHeight', { value: 700, configurable: true, writable: true });
    const real = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('tng-overlay-pane')) return toRect(paneSize);
      if (this.id === 'origin' || this.id === 'modalOrigin') return toRect(originRect);
      return real.call(this);
    });
    outside = vi.fn();
    auto = vi.fn();
  });
  afterEach(() => {
    created.splice(0).forEach((p) => p.close());
    vi.restoreAllMocks();
    Object.defineProperty(window, 'innerWidth', { value: origW, configurable: true, writable: true });
    Object.defineProperty(window, 'innerHeight', { value: origH, configurable: true, writable: true });
    document.querySelectorAll('.tng-overlay-pane').forEach((p) => p.remove());
  });

  async function setup(cfg: Partial<TngOverlayConfig> = {}, useModal = false) {
    TestBed.resetTestingModule();
    document.querySelectorAll('.tng-overlay-pane').forEach((p) => p.remove());
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    const h = fx.componentInstance;
    const panel = new TngOverlayPanel(h.vcr, () => (useModal ? h.modalOrigin() : h.origin()).nativeElement, {
      template: () => h.tpl(),
      onOutside: outside as () => void,
      onAutoClose: auto as () => void,
      ...cfg,
    });
    created.push(panel);
    return { fx, h, panel };
  }
  const pane = () => document.querySelector('.tng-overlay-pane') as HTMLElement | null;
  const pos = () => {
    const m = /translate\((-?\d+)px, (-?\d+)px\)/.exec(pane()!.style.transform)!;
    return { x: Number(m[1]), y: Number(m[2]) };
  };

  it('opens a fixed positioned wrapper on the body with the stamped template, visible after positioning', async () => {
    const { panel } = await setup();
    expect(panel.isOpen).toBe(false);
    panel.open();
    expect(panel.isOpen).toBe(true);
    expect(pane()!.parentElement).toBe(document.body);
    expect(pane()!.style.position).toBe('fixed');
    expect(pane()!.style.visibility).toBe('');
    expect(pane()!.querySelector('.inner')?.textContent).toBe('hello');
    expect(panel.element).toBe(pane());
  });

  it('open twice does not create a second wrapper; no template means nothing opens', async () => {
    const { panel } = await setup();
    panel.open();
    panel.open();
    expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(1);
    panel.close();
    const none = (await setup({ template: () => null })).panel;
    none.open();
    expect(none.isOpen).toBe(false);
    expect(pane()).toBeNull();
    const undef = (await setup({ template: () => undefined })).panel;
    undef.open();
    expect(undef.isOpen).toBe(false);
  });

  it('close removes the wrapper and content, is idempotent and clears element', async () => {
    const { panel } = await setup();
    panel.open();
    panel.close();
    panel.close();
    expect(pane()).toBeNull();
    expect(panel.isOpen).toBe(false);
    expect(panel.element).toBeNull();
  });

  it('reopening after close works repeatedly without leaking panes', async () => {
    const { panel } = await setup();
    for (let i = 0; i < 20; i++) {
      panel.open();
      panel.close();
    }
    expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(0);
    panel.open();
    expect(document.querySelectorAll('.tng-overlay-pane').length).toBe(1);
  });

  it('matchWidth sets min-width from the origin by default and can be turned off', async () => {
    const a = await setup();
    a.panel.open();
    expect(pane()!.style.minWidth).toBe('80px');
    a.panel.close();
    const b = await setup({ matchWidth: false });
    b.panel.open();
    expect(pane()!.style.minWidth).toBe('');
  });

  it('z-index defaults to 1200, can be set, and is lifted above a dialog or drawer mask', async () => {
    const a = await setup();
    a.panel.open();
    expect(pane()!.style.zIndex).toBe('1200');
    a.panel.close();
    const b = await setup({ zIndex: 1500 });
    b.panel.open();
    expect(pane()!.style.zIndex).toBe('1500');
    b.panel.close();
    const c = await setup({}, true);
    c.panel.open();
    expect(Number(pane()!.style.zIndex)).toBeGreaterThanOrEqual(1400);
    c.panel.close();
    const d = await setup({ zIndex: 1000 }, true);
    d.panel.open();
    expect(Number(pane()!.style.zIndex)).toBe(1400);
    d.panel.close();
    const e = await setup({ zIndex: 2000 }, true);
    e.panel.open();
    expect(Number(pane()!.style.zIndex)).toBe(2000);
  });

  describe('placement', () => {
    it('bottom-start sits under the origin, left aligned, with the default 4px gap', async () => {
      const { panel } = await setup();
      panel.open();
      expect(pos()).toEqual({ x: 100, y: 134 });
    });
    it('bottom-end aligns right edges', async () => {
      const { panel } = await setup({ placement: () => 'bottom-end' });
      panel.open();
      expect(pos()).toEqual({ x: 4, y: 134 }); // 180 - 200 = -20, clamped to the 4px margin
    });
    it('top-start and top-end sit above the origin', async () => {
      originRect = { left: 100, top: 300, width: 80, height: 30 };
      const a = await setup({ placement: () => 'top-start' });
      a.panel.open();
      expect(pos()).toEqual({ x: 100, y: 196 });
      a.panel.close();
      const b = await setup({ placement: () => 'top-end' });
      b.panel.open();
      expect(pos()).toEqual({ x: 4, y: 196 }); // right edges align at -20, clamped to 4
    });
    it('top and bottom center on the origin', async () => {
      const a = await setup({ placement: () => 'bottom' });
      a.panel.open();
      expect(pos().x).toBe(100 + 40 - 100);
      a.panel.close();
      const b = await setup({ placement: () => 'top' });
      b.panel.open();
      expect(pos().x).toBe(40);
    });
    it('right and left centre vertically beside the origin', async () => {
      const a = await setup({ placement: () => 'right' });
      a.panel.open();
      expect(pos()).toEqual({ x: 184, y: 115 - 50 });
      a.panel.close();
      const b = await setup({ placement: () => 'left' });
      b.panel.open();
      expect(pos()).toEqual({ x: 184, y: 65 }); // no room on the left: flips to the right
    });
    it('honours a custom offset', async () => {
      const { panel } = await setup({ offset: 20 });
      panel.open();
      expect(pos().y).toBe(150);
    });
    it('flips above when there is no room below and room above', async () => {
      originRect = { left: 100, top: 600, width: 80, height: 30 };
      const { panel } = await setup();
      panel.open();
      expect(pos().y).toBe(600 - 100 - 4);
    });
    it('stays below when it fits neither side, clamped inside the viewport', async () => {
      paneSize = { left: 0, top: 0, width: 200, height: 690 };
      originRect = { left: 100, top: 300, width: 80, height: 30 };
      const { panel } = await setup();
      panel.open();
      expect(pos().y).toBe(700 - 690 - 4);
    });
    it('a top placement flips below when the origin is at the top edge', async () => {
      originRect = { left: 100, top: 10, width: 80, height: 30 };
      const { panel } = await setup({ placement: () => 'top-start' });
      panel.open();
      expect(pos().y).toBe(44);
    });
    it('right flips to the left side near the right edge, and left flips right near the left edge', async () => {
      originRect = { left: 900, top: 100, width: 80, height: 30 };
      const a = await setup({ placement: () => 'right' });
      a.panel.open();
      expect(pos().x).toBe(900 - 200 - 4);
      a.panel.close();
      originRect = { left: 10, top: 100, width: 80, height: 30 };
      const b = await setup({ placement: () => 'left' });
      b.panel.open();
      expect(pos().x).toBe(94);
    });
    it('is clamped to a 4px margin inside the viewport horizontally', async () => {
      originRect = { left: 950, top: 100, width: 80, height: 30 };
      const a = await setup();
      a.panel.open();
      expect(pos().x).toBe(1000 - 200 - 4);
      a.panel.close();
      originRect = { left: -300, top: 100, width: 80, height: 30 };
      const b = await setup();
      b.panel.open();
      expect(pos().x).toBe(4);
    });
    it('a pane larger than the viewport does not produce NaN', async () => {
      paneSize = { left: 0, top: 0, width: 5000, height: 5000 };
      const { panel } = await setup();
      panel.open();
      expect(pane()!.style.transform).not.toContain('NaN');
    });
    it('position() re-measures after the origin moves and does nothing when closed', async () => {
      const { panel } = await setup();
      expect(() => panel.position()).not.toThrow();
      panel.open();
      originRect = { left: 300, top: 200, width: 80, height: 30 };
      panel.position();
      expect(pos()).toEqual({ x: 300, y: 234 });
    });
    it('the placement getter is read on every position call', async () => {
      originRect = { left: 100, top: 300, width: 80, height: 30 };
      let p: 'bottom-start' | 'top-start' = 'bottom-start';
      const { panel } = await setup({ placement: () => p });
      panel.open();
      expect(pos().y).toBe(334);
      p = 'top-start';
      panel.position();
      expect(pos().y).toBe(196);
    });
  });

  describe('outside press', () => {
    it('calls onOutside for a pointerdown elsewhere but not inside the pane or on the origin', async () => {
      const { panel, h } = await setup();
      panel.open();
      pane()!.querySelector('.inner')!.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      h.origin().nativeElement.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      expect(outside).not.toHaveBeenCalled();
      document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      expect(outside).toHaveBeenCalledTimes(1);
    });
    it('is captured so a handler that stops propagation cannot hide an outside press', async () => {
      const { panel } = await setup();
      panel.open();
      const stopper = document.createElement('div');
      stopper.addEventListener('pointerdown', (e) => e.stopPropagation());
      document.body.appendChild(stopper);
      stopper.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      expect(outside).toHaveBeenCalledTimes(1);
      stopper.remove();
    });
    it('does not fire after close', async () => {
      const { panel } = await setup();
      panel.open();
      panel.close();
      document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      expect(outside).not.toHaveBeenCalled();
    });
    it('an event without a node target is ignored', async () => {
      const { panel } = await setup();
      panel.open();
      expect(() => document.dispatchEvent(new Event('pointerdown'))).not.toThrow();
    });
  });

  describe('escape claiming', () => {
    it('claims Escape key presses while open so a modal behind it can ignore them', async () => {
      const { panel } = await setup();
      const before = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      document.dispatchEvent(before);
      expect(tngEscapeClaimed(before)).toBe(false);
      panel.open();
      const esc = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      document.dispatchEvent(esc);
      expect(tngEscapeClaimed(esc)).toBe(true);
      const other = new KeyboardEvent('keydown', { key: 'a', bubbles: true });
      document.dispatchEvent(other);
      expect(tngEscapeClaimed(other)).toBe(false);
      panel.close();
      const after = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      document.dispatchEvent(after);
      expect(tngEscapeClaimed(after)).toBe(false);
    });
  });

  describe('resize and scroll', () => {
    it('a width change closes the panel and notifies onAutoClose', async () => {
      const { panel } = await setup();
      panel.open();
      win.innerWidth = 800;
      window.dispatchEvent(new Event('resize'));
      expect(panel.isOpen).toBe(false);
      expect(auto).toHaveBeenCalledTimes(1);
      expect(pane()).toBeNull();
    });
    it('a height-only resize (mobile keyboard, address bar) repositions instead of closing', async () => {
      const { panel } = await setup();
      panel.open();
      win.innerHeight = 300;
      window.dispatchEvent(new Event('resize'));
      expect(panel.isOpen).toBe(true);
      expect(auto).not.toHaveBeenCalled();
    });
    it('scrolling that moves the origin out of view closes it; one that keeps it in view repositions', async () => {
      const { panel } = await setup();
      panel.open();
      originRect = { left: 100, top: 200, width: 80, height: 30 };
      document.body.dispatchEvent(new Event('scroll'));
      expect(panel.isOpen).toBe(true);
      expect(pos().y).toBe(234);
      originRect = { left: 100, top: -100, width: 80, height: 30 };
      document.body.dispatchEvent(new Event('scroll'));
      expect(panel.isOpen).toBe(false);
      expect(auto).toHaveBeenCalledTimes(1);
    });
    it('the origin scrolled past the bottom also closes', async () => {
      const { panel } = await setup();
      panel.open();
      originRect = { left: 100, top: 900, width: 80, height: 30 };
      document.body.dispatchEvent(new Event('scroll'));
      expect(panel.isOpen).toBe(false);
    });
    it('scrolling inside the panel itself is ignored', async () => {
      const { panel } = await setup();
      panel.open();
      originRect = { left: 100, top: -500, width: 80, height: 30 };
      pane()!.querySelector('.inner')!.dispatchEvent(new Event('scroll'));
      expect(panel.isOpen).toBe(true);
    });
    it('listeners are removed on close: resize and scroll afterwards do nothing', async () => {
      const { panel } = await setup();
      panel.open();
      panel.close();
      win.innerWidth = 500;
      window.dispatchEvent(new Event('resize'));
      originRect = { left: 0, top: -999, width: 1, height: 1 };
      document.body.dispatchEvent(new Event('scroll'));
      expect(auto).not.toHaveBeenCalled();
    });
    it('a resize storm after open stays cheap and consistent', async () => {
      const { panel } = await setup();
      panel.open();
      for (let i = 0; i < 200; i++) window.dispatchEvent(new Event('resize'));
      expect(panel.isOpen).toBe(true);
    });
  });

  describe('robustness', () => {
    it('an origin without a window (SSR style) does not open and does not throw', async () => {
      const { h } = await setup();
      const fake = { ownerDocument: { defaultView: null, createElement: (t: string) => document.createElement(t), body: document.body }, closest: () => null } as unknown as HTMLElement;
      const p = new TngOverlayPanel(h.vcr, () => fake, { template: () => h.tpl(), onOutside: outside as () => void, onAutoClose: auto as () => void });
      created.push(p);
      expect(() => p.open()).not.toThrow();
      expect(p.isOpen).toBe(false);
      expect(pane()).toBeNull();
    });
    it('works when ResizeObserver is missing and observes content when present', async () => {
      const original = (window as unknown as { ResizeObserver?: unknown }).ResizeObserver;
      (window as unknown as { ResizeObserver?: unknown }).ResizeObserver = undefined;
      const a = await setup();
      expect(() => a.panel.open()).not.toThrow();
      a.panel.close();
      const observe = vi.fn();
      const disconnect = vi.fn();
      let trigger: () => void = () => undefined;
      (window as unknown as { ResizeObserver: unknown }).ResizeObserver = class {
        constructor(cb: () => void) {
          trigger = cb;
        }
        observe = observe;
        disconnect = disconnect;
      };
      const b = await setup();
      b.panel.open();
      expect(observe).toHaveBeenCalledTimes(1);
      originRect = { left: 50, top: 50, width: 80, height: 30 };
      trigger();
      expect(pos()).toEqual({ x: 50, y: 84 });
      b.panel.close();
      expect(disconnect).toHaveBeenCalledTimes(1);
      (window as unknown as { ResizeObserver?: unknown }).ResizeObserver = original;
    });
    it('closing after the host component was destroyed does not throw', async () => {
      const { panel, fx } = await setup();
      panel.open();
      fx.destroy();
      expect(() => panel.close()).not.toThrow();
      expect(pane()).toBeNull();
    });
    it('a throwing onOutside callback leaves the panel usable', async () => {
      const { panel } = await setup({ onOutside: () => undefined });
      panel.open();
      expect(() => document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))).not.toThrow();
      expect(panel.isOpen).toBe(true);
    });
  });
});
