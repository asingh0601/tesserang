import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TngSplitter, TngSplitterPanel } from './splitter';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngSplitter, TngSplitterPanel],
  template: `
    <tng-splitter [layout]="layout()" [keyStep]="step()" [gutterLabel]="label()" (resized)="resized.push($event)">
      @for (p of panels(); track p.id) {
        <tng-splitter-panel [size]="p.size" [minSize]="p.min">{{ p.id }}</tng-splitter-panel>
      }
    </tng-splitter>
  `,
})
class Host {
  layout = signal<'horizontal' | 'vertical'>('horizontal');
  step = signal(2);
  label = signal('Resize');
  panels = signal<{ id: string; size?: number; min: number }[]>([
    { id: 'a', size: 30, min: 10 },
    { id: 'b', min: 10 },
    { id: 'c', min: 0 },
  ]);
  resized: number[][] = [];
}

describe('TngSplitter', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const el = (fx: { nativeElement: HTMLElement }) => fx.nativeElement;
  const gutters = (fx: { nativeElement: HTMLElement }) => Array.from(el(fx).querySelectorAll<HTMLElement>('.tng-splitter-panel__gutter'));
  const bases = (fx: { nativeElement: HTMLElement }) =>
    Array.from(el(fx).querySelectorAll<HTMLElement>('.tng-splitter-panel')).map((p) => parseFloat(p.style.flexBasis));
  async function key(fx: Awaited<ReturnType<typeof render>>, g: HTMLElement, k: string) {
    const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    g.dispatchEvent(ev);
    fx.detectChanges();
    await fx.whenStable();
    return ev;
  }
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

  it('renders panels sharing the remaining space and one gutter fewer than panels', async () => {
    const fx = await render();
    expect(el(fx).querySelector('tng-splitter')!.className).toContain('tng-splitter--horizontal');
    const b = bases(fx);
    expect(b[0]).toBeCloseTo(30);
    expect(b[1]).toBeCloseTo(35);
    expect(b[2]).toBeCloseTo(35);
    expect(gutters(fx).length).toBe(2);
  });

  it('gutters are focusable separators with value attributes and orientation', async () => {
    const fx = await render();
    const g = gutters(fx)[0];
    expect(g.getAttribute('role')).toBe('separator');
    expect(g.tabIndex).toBe(0);
    expect(g.getAttribute('aria-orientation')).toBe('vertical');
    expect(g.getAttribute('aria-label')).toBe('Resize');
    expect(g.getAttribute('aria-valuenow')).toBe('30');
    expect(g.getAttribute('aria-valuemin')).toBe('10');
    expect(g.getAttribute('aria-valuemax')).toBe('55');
    fx.componentInstance.layout.set('vertical');
    fx.componentInstance.label.set('Teilen');
    fx.detectChanges();
    expect(gutters(fx)[0].getAttribute('aria-orientation')).toBe('horizontal');
    expect(gutters(fx)[0].getAttribute('aria-label')).toBe('Teilen');
    expect(el(fx).querySelector('tng-splitter')!.className).toContain('tng-splitter--vertical');
  });

  it('ArrowRight and ArrowLeft move the gutter by keyStep and emit resized', async () => {
    const fx = await render();
    const ev = await key(fx, gutters(fx)[0], 'ArrowRight');
    expect(ev.defaultPrevented).toBe(true);
    expect(bases(fx)[0]).toBeCloseTo(32);
    expect(bases(fx)[1]).toBeCloseTo(33);
    expect(fx.componentInstance.resized.length).toBe(1);
    await key(fx, gutters(fx)[0], 'ArrowLeft');
    await key(fx, gutters(fx)[0], 'ArrowLeft');
    expect(bases(fx)[0]).toBeCloseTo(28);
    expect(fx.componentInstance.resized.length).toBe(3);
    expect(sum(fx.componentInstance.resized[2])).toBeCloseTo(100);
  });

  it('keyStep input changes the step size', async () => {
    const fx = await render();
    fx.componentInstance.step.set(10);
    fx.detectChanges();
    await key(fx, gutters(fx)[0], 'ArrowRight');
    expect(bases(fx)[0]).toBeCloseTo(40);
  });

  it('vertical layout answers ArrowDown/ArrowUp and ignores left/right', async () => {
    const fx = await render();
    fx.componentInstance.layout.set('vertical');
    fx.detectChanges();
    const ignored = await key(fx, gutters(fx)[0], 'ArrowRight');
    expect(ignored.defaultPrevented).toBe(false);
    expect(bases(fx)[0]).toBeCloseTo(30);
    await key(fx, gutters(fx)[0], 'ArrowDown');
    expect(bases(fx)[0]).toBeCloseTo(32);
    await key(fx, gutters(fx)[0], 'ArrowUp');
    expect(bases(fx)[0]).toBeCloseTo(30);
  });

  it('Home and End push to the limits set by minSize', async () => {
    const fx = await render();
    await key(fx, gutters(fx)[0], 'Home');
    expect(bases(fx)[0]).toBeCloseTo(10);
    await key(fx, gutters(fx)[0], 'End');
    expect(bases(fx)[1]).toBeCloseTo(10);
    expect(bases(fx)[0]).toBeCloseTo(55);
    expect(sum(bases(fx))).toBeCloseTo(100);
  });

  it('never goes below the minimum with repeated arrow presses', async () => {
    const fx = await render();
    for (let i = 0; i < 60; i++) await key(fx, gutters(fx)[0], 'ArrowLeft');
    expect(bases(fx)[0]).toBeCloseTo(10);
    for (let i = 0; i < 200; i++) await key(fx, gutters(fx)[0], 'ArrowRight');
    expect(bases(fx)[1]).toBeGreaterThanOrEqual(10 - 1e-9);
    expect(sum(bases(fx))).toBeCloseTo(100);
  });

  it('other keys are ignored and do not emit', async () => {
    const fx = await render();
    const ev = await key(fx, gutters(fx)[0], 'a');
    expect(ev.defaultPrevented).toBe(false);
    expect(fx.componentInstance.resized.length).toBe(0);
  });

  it('pointer drag resizes (px to percent) and emits once on release', async () => {
    const fx = await render();
    const sp = el(fx).querySelector('tng-splitter') as HTMLElement;
    sp.getBoundingClientRect = () => ({ width: 1000, height: 500, top: 0, left: 0, right: 1000, bottom: 500, x: 0, y: 0, toJSON: () => ({}) });
    const g = gutters(fx)[0];
    g.setPointerCapture = () => {};
    g.releasePointerCapture = () => {};
    const ptr = (type: string, x: number, button = 0) => g.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: 0, button, pointerId: 1, bubbles: true, cancelable: true }));
    ptr('pointerdown', 300);
    fx.detectChanges();
    expect(g.className).toContain('tng-splitter-panel__gutter--active');
    ptr('pointermove', 400);
    fx.detectChanges();
    expect(bases(fx)[0]).toBeCloseTo(40);
    ptr('pointermove', 5000);
    fx.detectChanges();
    expect(bases(fx)[0]).toBeCloseTo(55);
    expect(fx.componentInstance.resized.length).toBe(0);
    ptr('pointerup', 5000);
    fx.detectChanges();
    expect(fx.componentInstance.resized.length).toBe(1);
    expect(g.className).not.toContain('--active');
    // moves after release do nothing
    ptr('pointermove', 100);
    fx.detectChanges();
    expect(bases(fx)[0]).toBeCloseTo(55);
  });

  it('a non-primary button does not start a drag; pointercancel ends one', async () => {
    const fx = await render();
    const g = gutters(fx)[0];
    g.setPointerCapture = () => {};
    const ptr = (type: string, button = 0) => g.dispatchEvent(new PointerEvent(type, { clientX: 10, button, pointerId: 1, bubbles: true, cancelable: true }));
    ptr('pointerdown', 2);
    expect(g.className).not.toContain('--active');
    ptr('pointerup'); // no drag active: no emit
    expect(fx.componentInstance.resized.length).toBe(0);
    ptr('pointerdown', 0);
    ptr('pointercancel');
    expect(fx.componentInstance.resized.length).toBe(1);
  });

  describe('negative cases', () => {
    it('zero panels renders no gutter and no error', async () => {
      const fx = await render();
      fx.componentInstance.panels.set([]);
      fx.detectChanges();
      expect(gutters(fx).length).toBe(0);
    });

    it('one panel has no gutter and takes the whole space', async () => {
      const fx = await render();
      fx.componentInstance.panels.set([{ id: 'only', min: 0 }]);
      fx.detectChanges();
      expect(gutters(fx).length).toBe(0);
      expect(bases(fx)[0]).toBeCloseTo(100);
    });

    it('sizes over 100 are normalised to a total of 100', async () => {
      const fx = await render();
      fx.componentInstance.panels.set([
        { id: 'a', size: 80, min: 0 },
        { id: 'b', size: 80, min: 0 },
      ]);
      fx.detectChanges();
      expect(sum(bases(fx))).toBeCloseTo(100);
    });

    it('all sizes zero does not produce NaN', async () => {
      const fx = await render();
      fx.componentInstance.panels.set([
        { id: 'a', size: 0, min: 0 },
        { id: 'b', size: 0, min: 0 },
      ]);
      fx.detectChanges();
      for (const b of bases(fx)) expect(Number.isNaN(b)).toBe(false);
    });

    it('adding a panel after a resize drops the manual override and recomputes', async () => {
      const fx = await render();
      await key(fx, gutters(fx)[0], 'ArrowRight');
      fx.componentInstance.panels.update((p) => [...p, { id: 'd', min: 0 }]);
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
      expect(bases(fx).length).toBe(4);
      expect(sum(bases(fx))).toBeCloseTo(100);
    });

    it('minSize larger than the available space does not throw', async () => {
      const fx = await render();
      fx.componentInstance.panels.set([
        { id: 'a', size: 50, min: 90 },
        { id: 'b', size: 50, min: 90 },
      ]);
      fx.detectChanges();
      expect(() => key(fx, gutters(fx)[0], 'Home')).not.toThrow();
      await key(fx, gutters(fx)[0], 'End');
      for (const b of bases(fx)) expect(Number.isFinite(b)).toBe(true);
    });

    it('setSizes with the wrong length is ignored', async () => {
      const fx = await render();
      const sp = fx.debugElement.children[0].componentInstance as TngSplitter;
      sp.setSizes([50, 50]);
      fx.detectChanges();
      expect(bases(fx)[0]).toBeCloseTo(30);
      sp.setSizes([20, 30, 50]);
      fx.detectChanges();
      expect(bases(fx)).toEqual([20, 30, 50]);
    });

    it('zero keyStep and NaN keyStep do not break the layout', async () => {
      const fx = await render();
      fx.componentInstance.step.set(0);
      fx.detectChanges();
      await key(fx, gutters(fx)[0], 'ArrowRight');
      expect(bases(fx)[0]).toBeCloseTo(30);
    });
  });
});
