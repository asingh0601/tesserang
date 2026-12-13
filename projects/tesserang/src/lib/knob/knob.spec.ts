import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngKnob, TngKnobChange } from './knob';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngKnob, FormsModule, ReactiveFormsModule],
  template: `
    <tng-knob
      id="a"
      [(ngModel)]="v"
      [min]="min()"
      [max]="max()"
      [step]="step()"
      [size]="size()"
      [showValue]="showValue()"
      [valueTemplate]="tpl()"
      [readonly]="readonly()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      valueColor="red"
      ariaLabel="Volume"
      (changed)="events.push($event)"
    />
    <tng-knob id="r" [formControl]="ctl" />
  `,
})
class Host {
  v = signal<unknown>(20);
  min = signal<number | string>(0);
  max = signal<number | string>(100);
  step = signal<number | string>(1);
  size = signal<number | string>(100);
  showValue = signal(true);
  tpl = signal('{value}%');
  readonly = signal(false);
  disabled = signal(false);
  invalid = signal(false);
  events: TngKnobChange[] = [];
  ctl = new FormControl<number | null>(5);
}

describe('TngKnob', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  const el = (fx: { nativeElement: HTMLElement }, id = 'a') => fx.nativeElement.querySelector(`#${id}`) as HTMLElement;
  const svg = (fx: { nativeElement: HTMLElement }, id = 'a') => el(fx, id).querySelector('svg') as SVGElement;
  async function settle(fx: Awaited<ReturnType<typeof render>>) {
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
  }
  function key(fx: Awaited<ReturnType<typeof render>>, k: string, id = 'a') {
    const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
    svg(fx, id).dispatchEvent(e);
    fx.detectChanges();
    return e;
  }
  function pointer(target: EventTarget, type: string, x: number, y: number) {
    target.dispatchEvent(new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true }));
  }
  function mockRect(fx: Awaited<ReturnType<typeof render>>, id = 'a') {
    svg(fx, id).getBoundingClientRect = () => ({ left: 0, top: 0, right: 100, bottom: 100, width: 100, height: 100, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
  }

  it('renders a slider with aria value, label and centre text', async () => {
    const fx = await render();
    const s = svg(fx);
    expect(s.getAttribute('role')).toBe('slider');
    expect(s.getAttribute('aria-valuemin')).toBe('0');
    expect(s.getAttribute('aria-valuemax')).toBe('100');
    expect(s.getAttribute('aria-valuenow')).toBe('20');
    expect(s.getAttribute('aria-label')).toBe('Volume');
    expect(s.getAttribute('tabindex')).toBe('0');
    expect(s.querySelector('text')?.textContent).toBe('20%');
    expect(s.querySelector('.tng-knob__value')).toBeTruthy();
    expect((s.querySelector('.tng-knob__value') as SVGElement).style.stroke).toBe('red');
  });

  it('size input drives host size and viewBox; showValue hides the text', async () => {
    const fx = await render();
    fx.componentInstance.size.set(200);
    fx.componentInstance.showValue.set(false);
    await settle(fx);
    expect(el(fx).style.width).toBe('200px');
    expect(svg(fx).getAttribute('viewBox')).toBe('0 0 200 200');
    expect(svg(fx).querySelector('text')).toBeNull();
  });

  it('hides the value arc at the minimum', async () => {
    const fx = await render();
    fx.componentInstance.ctl.setValue(0);
    await settle(fx);
    expect(svg(fx, 'r').querySelector('.tng-knob__value')).toBeNull();
  });

  it('arrow keys step by step, page keys by ten steps, Home/End jump, and emit changed', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.step.set(5);
    await settle(fx);
    expect(key(fx, 'ArrowRight').defaultPrevented).toBe(true);
    expect(h.v()).toBe(25);
    key(fx, 'ArrowUp');
    expect(h.v()).toBe(30);
    key(fx, 'ArrowLeft');
    key(fx, 'ArrowDown');
    expect(h.v()).toBe(20);
    key(fx, 'PageUp');
    expect(h.v()).toBe(70);
    key(fx, 'PageDown');
    expect(h.v()).toBe(20);
    key(fx, 'End');
    expect(h.v()).toBe(100);
    key(fx, 'Home');
    expect(h.v()).toBe(0);
    expect(h.events.at(-1)?.value).toBe(0);
    expect(h.events.at(-1)?.originalEvent).toBeInstanceOf(KeyboardEvent);
    expect(h.events.length).toBe(8);
  });

  it('clamps at the limits without emitting repeated changes', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    key(fx, 'End');
    const n = h.events.length;
    key(fx, 'ArrowRight');
    key(fx, 'PageUp');
    key(fx, 'End');
    expect(h.v()).toBe(100);
    expect(h.events.length).toBe(n);
    key(fx, 'Home');
    key(fx, 'ArrowLeft');
    expect(h.v()).toBe(0);
  });

  it('ignores unrelated keys and does not preventDefault them', async () => {
    const fx = await render();
    const e = key(fx, 'a');
    expect(e.defaultPrevented).toBe(false);
    expect(fx.componentInstance.events.length).toBe(0);
  });

  it('fractional steps do not accumulate float noise', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.step.set(0.1);
    h.v.set(0);
    await settle(fx);
    for (let i = 0; i < 3; i++) key(fx, 'ArrowRight');
    expect(h.v()).toBe(0.3);
  });

  it('a zero or negative step falls back to 1', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.step.set(0);
    await settle(fx);
    key(fx, 'ArrowRight');
    expect(h.v()).toBe(21);
    h.step.set(-5);
    await settle(fx);
    key(fx, 'ArrowRight');
    expect(h.v()).toBe(22);
  });

  it('pointer press sets the value from the angle; the gap is at the bottom', async () => {
    const fx = await render();
    mockRect(fx);
    const h = fx.componentInstance;
    const press = (x: number, y: number) => {
      pointer(svg(fx), 'pointerdown', x, y);
      pointer(document, 'pointerup', x, y);
    };
    press(50, 0); // 12 o'clock = half way
    expect(h.v()).toBe(50);
    press(0, 50); // 9 o'clock
    expect(h.v()).toBe(17);
    press(100, 50); // 3 o'clock
    expect(h.v()).toBe(83);
    press(60, 99); // bottom, right of centre: snaps to the max end
    expect(h.v()).toBe(100);
    press(40, 99); // bottom, left of centre: snaps to the min end
    expect(h.v()).toBe(0);
  });

  it('dragging updates on pointermove and stops after pointerup', async () => {
    const fx = await render();
    mockRect(fx);
    const h = fx.componentInstance;
    pointer(svg(fx), 'pointerdown', 0, 50);
    pointer(document, 'pointermove', 100, 50);
    expect(h.v()).toBe(83);
    pointer(document, 'pointerup', 100, 50);
    const n = h.events.length;
    pointer(document, 'pointermove', 0, 50);
    expect(h.events.length).toBe(n);
    expect(h.v()).toBe(83);
  });

  it('a second press while dragging does not leak a second listener', async () => {
    const fx = await render();
    mockRect(fx);
    const h = fx.componentInstance;
    pointer(svg(fx), 'pointerdown', 0, 50);
    pointer(svg(fx), 'pointerdown', 0, 50);
    pointer(document, 'pointermove', 50, 0);
    const before = h.events.length;
    pointer(document, 'pointerup', 0, 0);
    pointer(document, 'pointermove', 0, 50);
    expect(h.events.length).toBe(before);
  });

  it('destroying while dragging removes the document listeners', async () => {
    const fx = await render();
    mockRect(fx);
    const h = fx.componentInstance;
    pointer(svg(fx), 'pointerdown', 0, 50);
    const n = h.events.length;
    fx.destroy();
    expect(() => pointer(document, 'pointermove', 50, 0)).not.toThrow();
    expect(h.events.length).toBe(n);
  });

  it('readonly blocks keyboard and pointer, exposes aria-readonly', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.readonly.set(true);
    await settle(fx);
    mockRect(fx);
    expect(svg(fx).getAttribute('aria-readonly')).toBe('true');
    key(fx, 'ArrowRight');
    pointer(svg(fx), 'pointerdown', 0, 50);
    expect(h.v()).toBe(20);
    expect(h.events.length).toBe(0);
  });

  it('disabled input blocks changes, removes tab stop, adds class and aria-disabled', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.disabled.set(true);
    await settle(fx);
    mockRect(fx);
    expect(svg(fx).getAttribute('tabindex')).toBe('-1');
    expect(svg(fx).getAttribute('aria-disabled')).toBe('true');
    expect(el(fx).classList.contains('tng-disabled')).toBe(true);
    key(fx, 'End');
    pointer(svg(fx), 'pointerdown', 0, 50);
    expect(h.v()).toBe(20);
  });

  it('invalid input adds the invalid class', async () => {
    const fx = await render();
    fx.componentInstance.invalid.set(true);
    await settle(fx);
    expect(el(fx).classList.contains('tng-invalid')).toBe(true);
  });

  it('ngModel writes in and out', async () => {
    const fx = await render();
    fx.componentInstance.v.set(60);
    await settle(fx);
    expect(svg(fx).getAttribute('aria-valuenow')).toBe('60');
    key(fx, 'ArrowRight');
    expect(fx.componentInstance.v()).toBe(61);
  });

  it('reactive forms: initial value, setValue, disable and enable, touched on blur', async () => {
    const fx = await render();
    const c = fx.componentInstance.ctl;
    expect(svg(fx, 'r').getAttribute('aria-valuenow')).toBe('5');
    c.setValue(42);
    await settle(fx);
    expect(svg(fx, 'r').getAttribute('aria-valuenow')).toBe('42');
    key(fx, 'ArrowRight', 'r');
    expect(c.value).toBe(43);
    expect(c.touched).toBe(false);
    svg(fx, 'r').dispatchEvent(new Event('blur'));
    expect(c.touched).toBe(true);
    c.disable();
    await settle(fx);
    expect(el(fx, 'r').classList.contains('tng-disabled')).toBe(true);
    key(fx, 'End', 'r');
    expect(c.value).toBe(43);
    c.enable();
    await settle(fx);
    expect(el(fx, 'r').classList.contains('tng-disabled')).toBe(false);
  });

  it('writeValue with null, undefined, NaN or text falls back to min and never throws', async () => {
    const fx = await render();
    const c = fx.componentInstance.ctl;
    for (const bad of [null, undefined, NaN, 'abc' as unknown as number]) {
      c.setValue(33);
      await settle(fx);
      expect(() => c.setValue(bad as number)).not.toThrow();
      await settle(fx);
      expect(svg(fx, 'r').getAttribute('aria-valuenow')).toBe('0');
    }
  });

  it('numeric strings are accepted as values', async () => {
    const fx = await render();
    fx.componentInstance.ctl.setValue('15' as unknown as number);
    await settle(fx);
    expect(svg(fx, 'r').getAttribute('aria-valuenow')).toBe('15');
  });

  it('a value above max keeps the arc inside its sweep (fraction clamps)', async () => {
    const fx = await render();
    fx.componentInstance.ctl.setValue(1e9);
    await settle(fx);
    const full = svg(fx, 'r').querySelector('.tng-knob__value')?.getAttribute('d');
    fx.componentInstance.ctl.setValue(100);
    await settle(fx);
    expect(svg(fx, 'r').querySelector('.tng-knob__value')?.getAttribute('d')).toBe(full);
  });

  it('degenerate ranges (max <= min) draw no value arc and do not throw', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.min.set(10);
    h.max.set(10);
    h.v.set(10);
    await settle(fx);
    expect(svg(fx).querySelector('.tng-knob__value')).toBeNull();
    h.max.set(5);
    await settle(fx);
    expect(() => key(fx, 'ArrowRight')).not.toThrow();
  });

  it('non-numeric inputs (NaN) do not throw while rendering', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.min.set('x');
    h.max.set('y');
    h.size.set('z');
    await expect(settle(fx)).resolves.toBeUndefined();
  });

  it('rapid repeated key presses emit once per real change', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    for (let i = 0; i < 200; i++) key(fx, 'ArrowRight');
    expect(h.v()).toBe(100);
    expect(h.events.length).toBe(80);
  });

  it('valueTemplate with several placeholders only replaces the first (documented behaviour)', async () => {
    const fx = await render();
    fx.componentInstance.tpl.set('{value}/{value}');
    await settle(fx);
    expect(svg(fx).querySelector('text')?.textContent).toBe('20/{value}');
  });
});
