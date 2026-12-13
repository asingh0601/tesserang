import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { TngImageCompare } from './image-compare';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngImageCompare],
  template: `
    <tng-image-compare
      id="c"
      [before]="before()"
      [after]="after()"
      [beforeAlt]="beforeAlt()"
      [afterAlt]="afterAlt()"
      [label]="label()"
      [orientation]="orientation()"
      [step]="step()"
      [(position)]="position"
    />
  `,
})
class Host {
  readonly before = signal('before.png');
  readonly after = signal('after.png');
  readonly beforeAlt = signal('Before');
  readonly afterAlt = signal('After');
  readonly label = signal('Comparison position');
  readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
  readonly step = signal<unknown>(2);
  readonly position = signal(50);
}

describe('TngImageCompare', () => {
  const proto = HTMLElement.prototype as unknown as Record<string, unknown>;
  let saved: unknown[];
  beforeEach(() => {
    saved = [proto['setPointerCapture'], proto['releasePointerCapture']];
    proto['setPointerCapture'] = () => undefined;
    proto['releasePointerCapture'] = () => undefined;
  });
  afterEach(() => {
    proto['setPointerCapture'] = saved[0];
    proto['releasePointerCapture'] = saved[1];
  });

  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const handle = (fx: Fx) => fx.nativeElement.querySelector('[role=slider]') as HTMLElement;
  const imgs = (fx: Fx) => Array.from(fx.nativeElement.querySelectorAll('img')) as HTMLImageElement[];
  const key = (fx: Fx, k: string, init: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true, ...init });
    handle(fx).dispatchEvent(e);
    fx.detectChanges();
    return e;
  };
  function ptr(fx: Fx, type: string, x: number, y = 0) {
    const e = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true });
    Object.defineProperty(e, 'pointerId', { value: 1 });
    handle(fx).dispatchEvent(e);
    fx.detectChanges();
  }
  /** jsdom has no layout, so give the host a 200 x 100 box. */
  function size(fx: Fx, w = 200, h = 100) {
    (fx.nativeElement.querySelector('#c') as HTMLElement).getBoundingClientRect = () =>
      ({ left: 0, top: 0, right: w, bottom: h, width: w, height: h, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  }

  it('smoke: two images, a slider with a name and range', async () => {
    const fx = await render();
    const [after, before] = imgs(fx);
    expect(after.getAttribute('src')).toBe('after.png');
    expect(before.getAttribute('src')).toBe('before.png');
    expect(after.alt).toBe('After');
    expect(before.alt).toBe('Before');
    const h = handle(fx);
    expect(h.tabIndex).toBe(0);
    expect(h.getAttribute('aria-label')).toBe('Comparison position');
    expect(h.getAttribute('aria-valuemin')).toBe('0');
    expect(h.getAttribute('aria-valuemax')).toBe('100');
    expect(h.getAttribute('aria-valuenow')).toBe('50');
    expect(h.getAttribute('aria-orientation')).toBe('horizontal');
    expect(h.style.left).toBe('50%');
    expect(before.style.clipPath).toMatch(/inset\(0px 50%( 0px 0px)?\)/);
  });

  it('labels and alt texts are inputs', async () => {
    const fx = await render();
    fx.componentInstance.label.set('Vergleich');
    fx.componentInstance.beforeAlt.set('Vorher');
    fx.componentInstance.afterAlt.set('Nachher');
    fx.detectChanges();
    expect(handle(fx).getAttribute('aria-label')).toBe('Vergleich');
    expect(imgs(fx).map((i) => i.alt)).toEqual(['Nachher', 'Vorher']);
  });

  it('keyboard horizontal: arrows step, Shift multiplies, Home/End/PageUp/PageDown jump', async () => {
    const fx = await render();
    expect(key(fx, 'ArrowRight').defaultPrevented).toBe(true);
    expect(fx.componentInstance.position()).toBe(52);
    key(fx, 'ArrowLeft');
    key(fx, 'ArrowLeft');
    expect(fx.componentInstance.position()).toBe(48);
    key(fx, 'ArrowUp');
    expect(fx.componentInstance.position()).toBe(50);
    key(fx, 'ArrowDown');
    expect(fx.componentInstance.position()).toBe(48);
    key(fx, 'ArrowRight', { shiftKey: true });
    expect(fx.componentInstance.position()).toBe(58);
    key(fx, 'PageUp');
    expect(fx.componentInstance.position()).toBe(68);
    key(fx, 'PageDown');
    key(fx, 'PageDown');
    expect(fx.componentInstance.position()).toBe(48);
    key(fx, 'Home');
    expect(fx.componentInstance.position()).toBe(0);
    key(fx, 'End');
    expect(fx.componentInstance.position()).toBe(100);
    expect(handle(fx).getAttribute('aria-valuenow')).toBe('100');
  });

  it('other keys are not handled', async () => {
    const fx = await render();
    expect(key(fx, 'a').defaultPrevented).toBe(false);
    expect(key(fx, 'Enter').defaultPrevented).toBe(false);
    expect(fx.componentInstance.position()).toBe(50);
  });

  it('position is clamped at both ends', async () => {
    const fx = await render();
    key(fx, 'Home');
    key(fx, 'ArrowLeft');
    key(fx, 'PageDown');
    expect(fx.componentInstance.position()).toBe(0);
    key(fx, 'End');
    key(fx, 'ArrowRight', { shiftKey: true });
    key(fx, 'PageUp');
    expect(fx.componentInstance.position()).toBe(100);
  });

  it('vertical orientation: Up/Down are the primary keys and the handle moves along top', async () => {
    const fx = await render();
    fx.componentInstance.orientation.set('vertical');
    fx.detectChanges();
    expect(fx.nativeElement.querySelector('#c').classList.contains('tng-compare--vertical')).toBe(true);
    expect(handle(fx).getAttribute('aria-orientation')).toBe('vertical');
    expect(handle(fx).style.top).toBe('50%');
    expect(handle(fx).style.left).toBe('');
    expect(imgs(fx)[1].style.clipPath).toMatch(/inset\(0px 0px 50%( 0px)?\)/);
    key(fx, 'ArrowDown');
    expect(fx.componentInstance.position()).toBe(52);
    key(fx, 'ArrowUp');
    key(fx, 'ArrowUp');
    expect(fx.componentInstance.position()).toBe(48);
    key(fx, 'ArrowRight');
    expect(fx.componentInstance.position()).toBe(50);
    key(fx, 'ArrowLeft');
    expect(fx.componentInstance.position()).toBe(48);
  });

  it('step input changes the keyboard increment; a junk step falls back to 2', async () => {
    const fx = await render();
    fx.componentInstance.step.set(10);
    fx.detectChanges();
    key(fx, 'ArrowRight');
    expect(fx.componentInstance.position()).toBe(60);
    fx.componentInstance.step.set('abc');
    fx.detectChanges();
    key(fx, 'ArrowRight');
    expect(fx.componentInstance.position()).toBe(62);
  });

  it('pointer drag sets the position from the pointer and stops after release', async () => {
    const fx = await render();
    size(fx);
    ptr(fx, 'pointerdown', 150);
    expect(fx.componentInstance.position()).toBe(75);
    expect(handle(fx).classList.contains('is-active')).toBe(true);
    ptr(fx, 'pointermove', 40);
    expect(fx.componentInstance.position()).toBe(20);
    ptr(fx, 'pointerup', 40);
    expect(handle(fx).classList.contains('is-active')).toBe(false);
    ptr(fx, 'pointermove', 180);
    expect(fx.componentInstance.position()).toBe(20);
  });

  it('pointer outside the box is clamped to 0 and 100', async () => {
    const fx = await render();
    size(fx);
    ptr(fx, 'pointerdown', -500);
    expect(fx.componentInstance.position()).toBe(0);
    ptr(fx, 'pointermove', 9999);
    expect(fx.componentInstance.position()).toBe(100);
    ptr(fx, 'pointercancel', 9999);
    expect(handle(fx).classList.contains('is-active')).toBe(false);
  });

  it('vertical drag uses the Y axis', async () => {
    const fx = await render();
    size(fx, 200, 100);
    fx.componentInstance.orientation.set('vertical');
    fx.detectChanges();
    ptr(fx, 'pointerdown', 0, 25);
    expect(fx.componentInstance.position()).toBe(25);
  });

  it('a zero sized (hidden) box never produces NaN', async () => {
    const fx = await render();
    size(fx, 0, 0);
    ptr(fx, 'pointerdown', 10);
    ptr(fx, 'pointermove', 20);
    expect(fx.componentInstance.position()).toBe(50);
    expect(handle(fx).getAttribute('aria-valuenow')).toBe('50');
  });

  it('a pointer that cannot be captured does not throw', async () => {
    const fx = await render();
    size(fx);
    proto['setPointerCapture'] = () => {
      throw new Error('NotFoundError');
    };
    expect(() => ptr(fx, 'pointerdown', 100)).not.toThrow();
    expect(fx.componentInstance.position()).toBe(50);
  });

  it('out of range or non finite bound positions render safely', async () => {
    const fx = await render();
    for (const [v, expectNow] of [
      [150, '100'],
      [-20, '0'],
      [NaN, '50'],
      [Infinity, '50'],
      [33.4, '33'],
    ] as [number, string][]) {
      fx.componentInstance.position.set(v);
      fx.detectChanges();
      expect(handle(fx).getAttribute('aria-valuenow'), String(v)).toBe(expectNow);
      expect(imgs(fx)[1].style.clipPath).not.toContain('NaN');
      expect(handle(fx).style.left).not.toContain('NaN');
    }
  });

  it('keyboard from an out of range bound value stays in range', async () => {
    const fx = await render();
    fx.componentInstance.position.set(250);
    fx.detectChanges();
    key(fx, 'ArrowLeft');
    expect(fx.componentInstance.position()).toBe(98);
  });

  it('rapid repeated key presses stay deterministic', async () => {
    const fx = await render();
    for (let i = 0; i < 100; i++) key(fx, 'ArrowRight');
    expect(fx.componentInstance.position()).toBe(100);
    for (let i = 0; i < 100; i++) key(fx, 'ArrowLeft');
    expect(fx.componentInstance.position()).toBe(0);
  });

  it('empty image urls and destroy are safe', async () => {
    const fx = await render();
    fx.componentInstance.before.set('');
    fx.componentInstance.after.set('');
    expect(() => fx.detectChanges()).not.toThrow();
    expect(() => fx.destroy()).not.toThrow();
  });
});
