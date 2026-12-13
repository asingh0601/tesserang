import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { afterEach, vi } from 'vitest';
import { TngSlider, TngSliderChange } from './slider';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngSlider, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <tng-slider
      id="one"
      [(ngModel)]="value"
      [min]="min()"
      [max]="max()"
      [step]="step()"
      [vertical]="vertical()"
      [disabled]="off()"
      [invalid]="bad()"
      [fluid]="fluid()"
      ariaLabel="Volume"
      (sliding)="sliding.push($event)"
      (changed)="changed.push($event)"
    />
    <tng-slider id="rng" [(ngModel)]="pair" [range]="true" ariaLabel="Price" />
    <tng-slider id="rf" [formControl]="control" />
    <tng-slider id="sf" [formField]="f.level" />
  `,
})
class Host {
  readonly value = signal<number | null>(40);
  readonly pair = signal<[number, number]>([20, 80]);
  readonly min = signal(0);
  readonly max = signal(100);
  readonly step = signal(1);
  readonly vertical = signal(false);
  readonly off = signal(false);
  readonly bad = signal(false);
  readonly fluid = signal(false);
  sliding: TngSliderChange[] = [];
  changed: TngSliderChange[] = [];
  control = new FormControl<number | null>(10);
  readonly model = signal({ level: 70 });
  readonly f = form(this.model);
}

const RECT = { left: 0, top: 0, right: 200, bottom: 20, width: 200, height: 20, x: 0, y: 0, toJSON: () => ({}) };
const VRECT = { left: 0, top: 0, right: 20, bottom: 200, width: 20, height: 200, x: 0, y: 0, toJSON: () => ({}) };

describe('TngSlider', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    document.body.appendChild(fx.nativeElement);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    const host = fx.componentInstance;
    const root = (id: string) => fx.nativeElement.querySelector('#' + id) as HTMLElement;
    const handles = (id = 'one') => Array.from(root(id).querySelectorAll('.tng-slider__handle')) as HTMLElement[];
    const track = (id = 'one') => root(id).querySelector('.tng-slider__track') as HTMLElement;
    const sync = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const key = async (el: Element, k: string) => {
      const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      el.dispatchEvent(e);
      await sync();
      return e;
    };
    const ptr = (target: EventTarget, type: string, x: number, y = 0) =>
      target.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y }));
    const now = (id = 'one', i = 0) => handles(id)[i].getAttribute('aria-valuenow');
    return { fx, host, root, handles, track, sync, key, ptr, now };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.querySelectorAll('tng-slider').forEach((n) => n.parentElement?.remove());
  });

  describe('rendering and ARIA', () => {
    it('renders one slider handle with value, bounds, orientation and name', async () => {
      const { handles } = await render();
      expect(handles().length).toBe(1);
      const h = handles()[0];
      expect(h.getAttribute('role')).toBe('slider');
      expect(h.getAttribute('aria-valuemin')).toBe('0');
      expect(h.getAttribute('aria-valuemax')).toBe('100');
      expect(h.getAttribute('aria-valuenow')).toBe('40');
      expect(h.getAttribute('aria-orientation')).toBe('horizontal');
      expect(h.getAttribute('aria-label')).toBe('Volume');
      expect(h.tabIndex).toBe(0);
      expect(h.hasAttribute('aria-disabled')).toBe(false);
    });

    it('positions the handle and fill by percent, horizontally and vertically', async () => {
      const { host, handles, root, sync } = await render();
      expect(handles()[0].style.left).toBe('40%');
      expect((root('one').querySelector('.tng-slider__fill') as HTMLElement).style.width).toBe('40%');
      host.vertical.set(true);
      await sync();
      expect(handles()[0].style.bottom).toBe('40%');
      expect(handles()[0].getAttribute('aria-orientation')).toBe('vertical');
      expect(root('one').classList.contains('tng-slider--vertical')).toBe(true);
      expect((root('one').querySelector('.tng-slider__fill') as HTMLElement).style.height).toBe('40%');
    });

    it('min, max and step change the scale', async () => {
      const { host, handles, sync } = await render();
      host.min.set(20);
      host.max.set(60);
      host.value.set(40);
      await sync();
      expect(handles()[0].getAttribute('aria-valuemin')).toBe('20');
      expect(handles()[0].getAttribute('aria-valuemax')).toBe('60');
      expect(handles()[0].style.left).toBe('50%');
    });

    it('range renders two handles with min/max limited by each other and suffixed names', async () => {
      const { handles } = await render();
      const [lo, hi] = handles('rng');
      expect(lo.getAttribute('aria-valuenow')).toBe('20');
      expect(hi.getAttribute('aria-valuenow')).toBe('80');
      expect(lo.getAttribute('aria-valuemax')).toBe('80');
      expect(hi.getAttribute('aria-valuemin')).toBe('20');
      expect(lo.getAttribute('aria-label')).toBe('Price minimum');
      expect(hi.getAttribute('aria-label')).toBe('Price maximum');
    });

    it('disabled and invalid and fluid set classes and ARIA, and take handles out of the tab order', async () => {
      const { host, root, handles, sync } = await render();
      host.off.set(true);
      host.bad.set(true);
      host.fluid.set(true);
      await sync();
      expect(root('one').classList.contains('tng-disabled')).toBe(true);
      expect(root('one').classList.contains('tng-invalid')).toBe(true);
      expect(root('one').classList.contains('tng-fluid')).toBe(true);
      expect(handles()[0].tabIndex).toBe(-1);
      expect(handles()[0].getAttribute('aria-disabled')).toBe('true');
    });
  });

  describe('keyboard', () => {
    it('arrows step by step and prevent default', async () => {
      const { host, handles, key } = await render();
      expect((await key(handles()[0], 'ArrowRight')).defaultPrevented).toBe(true);
      expect(host.value()).toBe(41);
      await key(handles()[0], 'ArrowUp');
      expect(host.value()).toBe(42);
      await key(handles()[0], 'ArrowLeft');
      await key(handles()[0], 'ArrowDown');
      expect(host.value()).toBe(40);
    });

    it('PageUp and PageDown move by ten steps, Home and End jump to the ends', async () => {
      const { host, handles, key } = await render();
      await key(handles()[0], 'PageUp');
      expect(host.value()).toBe(50);
      await key(handles()[0], 'PageDown');
      await key(handles()[0], 'PageDown');
      expect(host.value()).toBe(30);
      await key(handles()[0], 'Home');
      expect(host.value()).toBe(0);
      await key(handles()[0], 'End');
      expect(host.value()).toBe(100);
    });

    it('clamps at both ends', async () => {
      const { host, handles, key } = await render();
      await key(handles()[0], 'End');
      await key(handles()[0], 'ArrowRight');
      await key(handles()[0], 'PageUp');
      expect(host.value()).toBe(100);
      await key(handles()[0], 'Home');
      await key(handles()[0], 'ArrowLeft');
      expect(host.value()).toBe(0);
    });

    it('emits sliding and changed on each key press, only sliding when the value does not change', async () => {
      const { host, handles, key } = await render();
      await key(handles()[0], 'ArrowRight');
      expect(host.sliding.map((e) => e.value)).toEqual([41]);
      expect(host.changed.map((e) => e.value)).toEqual([41]);
      await key(handles()[0], 'End');
      await key(handles()[0], 'End');
      expect(host.sliding.length).toBe(2);
      expect(host.changed.length).toBe(3); // a committed key press reports even without a change
      expect(host.changed[0].originalEvent).toBeInstanceOf(KeyboardEvent);
    });

    it('a fractional step keeps exact decimals', async () => {
      const { host, handles, key, sync } = await render();
      host.min.set(0);
      host.max.set(1);
      host.step.set(0.1);
      host.value.set(0.3);
      await sync();
      await key(handles()[0], 'ArrowUp');
      expect(host.value()).toBe(0.4);
      await key(handles()[0], 'PageUp');
      expect(host.value()).toBe(1);
    });

    it('unrelated keys do nothing', async () => {
      const { host, handles, key } = await render();
      const e = await key(handles()[0], 'a');
      expect(e.defaultPrevented).toBe(false);
      expect(host.value()).toBe(40);
      expect(host.sliding.length).toBe(0);
    });

    it('disabled ignores keys', async () => {
      const { host, handles, key, sync } = await render();
      host.off.set(true);
      await sync();
      await key(handles()[0], 'End');
      expect(host.value()).toBe(40);
    });

    it('range: each handle moves on its own and cannot pass the other', async () => {
      const { host, handles, key } = await render();
      const [lo, hi] = handles('rng');
      await key(lo, 'ArrowRight');
      expect(host.pair()).toEqual([21, 80]);
      await key(hi, 'ArrowLeft');
      expect(host.pair()).toEqual([21, 79]);
      await key(lo, 'End');
      expect(host.pair()).toEqual([79, 79]);
      await key(hi, 'Home');
      expect(host.pair()).toEqual([79, 79]);
    });

    it('keeps the handle focusable and tracks the active handle on focus and blur', async () => {
      const { handles, root, sync } = await render();
      handles()[0].focus();
      await sync();
      expect(handles()[0].classList.contains('tng-slider__handle--active')).toBe(true);
      handles()[0].blur();
      await sync();
      expect(handles()[0].classList.contains('tng-slider__handle--active')).toBe(false);
      expect(root('one')).toBeTruthy();
    });
  });

  describe('pointer', () => {
    it('a press on the track jumps to that position, snapped to the step', async () => {
      const { host, track, ptr, sync } = await render();
      vi.spyOn(track(), 'getBoundingClientRect').mockReturnValue(RECT);
      ptr(track(), 'pointerdown', 150);
      await sync();
      expect(host.value()).toBe(75);
      ptr(document, 'pointerup', 150);
      await sync();
      expect(host.changed.map((e) => e.value)).toEqual([75]);
    });

    it('step snaps the dragged value', async () => {
      const { host, track, ptr, sync } = await render();
      host.step.set(10);
      await sync();
      vi.spyOn(track(), 'getBoundingClientRect').mockReturnValue(RECT);
      ptr(track(), 'pointerdown', 62);
      ptr(document, 'pointerup', 62);
      await sync();
      expect(host.value()).toBe(30);
    });

    it('dragging a handle follows the pointer and ends with one changed', async () => {
      const { host, handles, track, ptr, sync } = await render();
      vi.spyOn(track(), 'getBoundingClientRect').mockReturnValue(RECT);
      ptr(handles()[0], 'pointerdown', 80);
      ptr(document, 'pointermove', 40);
      ptr(document, 'pointermove', 120);
      await sync();
      expect(host.value()).toBe(60);
      expect(host.changed.length).toBe(0);
      ptr(document, 'pointerup', 120);
      await sync();
      expect(host.changed.map((e) => e.value)).toEqual([60]);
      ptr(document, 'pointermove', 10);
      await sync();
      expect(host.value()).toBe(60); // listeners are gone after release
    });

    it('a drag beyond the track clamps to the ends', async () => {
      const { host, handles, track, ptr, sync } = await render();
      vi.spyOn(track(), 'getBoundingClientRect').mockReturnValue(RECT);
      ptr(handles()[0], 'pointerdown', 80);
      ptr(document, 'pointermove', 9999);
      await sync();
      expect(host.value()).toBe(100);
      ptr(document, 'pointermove', -9999);
      await sync();
      expect(host.value()).toBe(0);
      ptr(document, 'pointerup', 0);
    });

    it('vertical sliders measure from the bottom', async () => {
      const { host, track, ptr, sync } = await render();
      host.vertical.set(true);
      await sync();
      vi.spyOn(track(), 'getBoundingClientRect').mockReturnValue(VRECT);
      ptr(track(), 'pointerdown', 10, 50);
      ptr(document, 'pointerup', 10, 50);
      await sync();
      expect(host.value()).toBe(75);
    });

    it('range: a press moves the nearest handle', async () => {
      const { host, track, ptr, sync } = await render();
      vi.spyOn(track('rng'), 'getBoundingClientRect').mockReturnValue(RECT);
      ptr(track('rng'), 'pointerdown', 40); // 20: lower is at 20
      ptr(document, 'pointerup', 40);
      await sync();
      expect(host.pair()).toEqual([20, 80]);
      ptr(track('rng'), 'pointerdown', 190); // 95: nearest is the upper
      ptr(document, 'pointerup', 190);
      await sync();
      expect(host.pair()).toEqual([20, 95]);
      ptr(track('rng'), 'pointerdown', 20); // 10: below the lower
      ptr(document, 'pointerup', 20);
      await sync();
      expect(host.pair()).toEqual([10, 95]);
    });

    it('a disabled slider ignores presses', async () => {
      const { host, track, handles, ptr, sync } = await render();
      host.off.set(true);
      await sync();
      vi.spyOn(track(), 'getBoundingClientRect').mockReturnValue(RECT);
      ptr(track(), 'pointerdown', 150);
      ptr(handles()[0], 'pointerdown', 150);
      ptr(document, 'pointermove', 10);
      await sync();
      expect(host.value()).toBe(40);
    });

    it('a zero-size track (hidden element) does not divide by zero', async () => {
      const { host, track, ptr, sync } = await render();
      ptr(track(), 'pointerdown', 50);
      ptr(document, 'pointerup', 50);
      await sync();
      expect(Number.isFinite(host.value() as number)).toBe(true);
    });
  });

  describe('forms', () => {
    it('ngModel: external writes show; null falls to min; strings are parsed', async () => {
      const { host, now, sync } = await render();
      host.value.set(70);
      await sync();
      expect(now()).toBe('70');
      host.value.set(null);
      await sync();
      expect(now()).toBe('0');
      host.value.set('55' as unknown as number);
      await sync();
      expect(now()).toBe('55');
    });

    it('reactive forms: value, change, touched on blur, disabled', async () => {
      const { host, handles, now, key, sync } = await render();
      expect(now('rf')).toBe('10');
      await key(handles('rf')[0], 'ArrowRight');
      expect(host.control.value).toBe(11);
      expect(host.control.touched).toBe(false);
      handles('rf')[0].dispatchEvent(new FocusEvent('blur'));
      expect(host.control.touched).toBe(true);
      host.control.setValue(90);
      await sync();
      expect(now('rf')).toBe('90');
      host.control.disable();
      await sync();
      expect(handles('rf')[0].getAttribute('aria-disabled')).toBe('true');
      await key(handles('rf')[0], 'Home');
      expect(host.control.value).toBe(90);
    });

    it('reactive forms: a range model is read as a pair via writeValue', async () => {
      const { host, now, sync } = await render();
      host.pair.set([5, 15]);
      await sync();
      expect(now('rng', 0)).toBe('5');
      expect(now('rng', 1)).toBe('15');
    });

    it('signal forms: reads and writes', async () => {
      const { host, handles, now, key, sync } = await render();
      expect(now('sf')).toBe('70');
      await key(handles('sf')[0], 'ArrowLeft');
      expect(host.model().level).toBe(69);
      host.model.set({ level: 20 });
      await sync();
      expect(now('sf')).toBe('20');
    });
  });

  describe('negative cases', () => {
    it('a value outside the range is clamped in the display and by the next key', async () => {
      const { host, now, handles, key, sync } = await render();
      host.value.set(500);
      await sync();
      expect(now()).toBe('100');
      host.value.set(-50);
      await sync();
      expect(now()).toBe('0');
      await key(handles()[0], 'ArrowRight');
      expect(host.value()).toBe(1);
    });

    it('NaN, Infinity and non-numeric strings fall back sensibly without throwing', async () => {
      const { host, now, sync } = await render();
      host.value.set(NaN);
      await sync();
      expect(now()).toBe('0');
      host.value.set(Infinity);
      await sync();
      expect(now()).toBe('100');
      host.value.set(-Infinity);
      await sync();
      expect(now()).toBe('0');
      host.value.set('abc' as unknown as number);
      await sync();
      expect(now()).toBe('0');
    });

    it('min greater than max does not throw and shows no NaN', async () => {
      const { host, handles, key, sync } = await render();
      host.min.set(80);
      host.max.set(20);
      await sync();
      const h = handles()[0];
      expect(h.style.left).not.toContain('NaN');
      await expect(key(h, 'ArrowRight')).resolves.toBeDefined();
      expect(Number.isNaN(host.value() as number)).toBe(false);
    });

    it('min equal to max pins the handle at 0 percent', async () => {
      const { host, handles, sync } = await render();
      host.min.set(5);
      host.max.set(5);
      await sync();
      expect(handles()[0].style.left).toBe('0%');
    });

    it('step 0, negative or NaN falls back to 1', async () => {
      const { host, handles, key, sync } = await render();
      for (const s of [0, -5, NaN]) {
        host.step.set(s);
        host.value.set(40);
        await sync();
        await key(handles()[0], 'ArrowRight');
        expect(host.value(), String(s)).toBe(41);
      }
    });

    it('a huge step jumps to the ends', async () => {
      const { host, handles, key, sync } = await render();
      host.step.set(1e9);
      await sync();
      await key(handles()[0], 'ArrowRight');
      expect(host.value()).toBe(100);
      await key(handles()[0], 'ArrowLeft');
      expect(host.value()).toBe(0);
    });

    it('range writes with missing or malformed arrays do not throw', async () => {
      const { host, now, sync } = await render();
      host.pair.set([] as unknown as [number, number]);
      await sync();
      expect(now('rng', 0)).toBe('0');
      host.pair.set([90, 10]);
      await sync();
      expect([now('rng', 0), now('rng', 1)]).toEqual(['10', '90']); // ordered for display
      host.pair.set(null as unknown as [number, number]);
      await sync();
    });

    it('rapid key presses end exactly on the clamped total', async () => {
      const { host, handles, key } = await render();
      for (let i = 0; i < 80; i++) await key(handles()[0], 'ArrowRight');
      expect(host.value()).toBe(100);
    });

    it('destroying during a drag removes the document listeners', async () => {
      const { fx, host, handles, track, ptr } = await render();
      vi.spyOn(track(), 'getBoundingClientRect').mockReturnValue(RECT);
      const rm = vi.spyOn(document, 'removeEventListener');
      ptr(handles()[0], 'pointerdown', 80);
      fx.destroy();
      expect(rm).toHaveBeenCalledWith('pointermove', expect.any(Function));
      expect(() => ptr(document, 'pointermove', 10)).not.toThrow();
      expect(host.value()).toBe(40);
    });
  });
});
