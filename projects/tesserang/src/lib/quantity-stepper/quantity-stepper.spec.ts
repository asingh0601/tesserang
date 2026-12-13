import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, vi } from 'vitest';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { tngClampQuantity, tngFormatQuantity, tngParseQuantity, tngQuantityDecimals, tngStepQuantity } from './quantity-math';
import { TngQuantityStepper } from './quantity-stepper';

describe('quantity math', () => {
  it('steps decimals without floating point noise', () => {
    expect(tngStepQuantity(0.1, 2, { step: 0.1 })).toBe(0.3);
    expect(tngStepQuantity(0.3, -1, { step: 0.1, min: 0 })).toBe(0.2);
    expect(tngStepQuantity(1.1, 1, { step: 0.05 })).toBe(1.15);
  });
  it('clamps to limits and handles missing values', () => {
    expect(tngStepQuantity(9, 5, { max: 10 })).toBe(10);
    expect(tngStepQuantity(1, -5, { min: 0 })).toBe(0);
    expect(tngStepQuantity(null, 1, { min: 1 })).toBe(1);
    expect(tngStepQuantity(null, -1, { min: null })).toBe(-1);
    expect(tngClampQuantity(NaN, { min: 2 })).toBe(2);
    expect(tngClampQuantity(Infinity, { max: 5 })).toBe(0);
    expect(tngClampQuantity(-3, { min: null })).toBe(-3);
  });
  it('allows negative quantities when the minimum is lifted', () => {
    expect(tngStepQuantity(0, -1, { min: null })).toBe(-1);
    expect(tngStepQuantity(-5, -1, { min: -5 })).toBe(-5);
  });
  it('handles huge values', () => {
    expect(tngStepQuantity(Number.MAX_SAFE_INTEGER - 1, 1, {})).toBe(Number.MAX_SAFE_INTEGER);
    expect(tngClampQuantity(1e300, { max: 99 })).toBe(99);
    expect(tngFormatQuantity(1e21)).toBe('1e+21');
  });
  it('reads and writes text', () => {
    expect(tngParseQuantity('12')).toBe(12);
    expect(tngParseQuantity('1,5')).toBe(1.5);
    expect(tngParseQuantity(' -3 ')).toBe(-3);
    expect(tngParseQuantity('')).toBeNull();
    expect(tngParseQuantity('-')).toBeNull();
    expect(tngParseQuantity('1.')).toBeNull();
    expect(tngParseQuantity('1e3')).toBeNull();
    expect(tngParseQuantity('abc')).toBeNull();
    expect(tngFormatQuantity(2.5)).toBe('2.5');
    expect(tngFormatQuantity(3)).toBe('3');
    expect(tngFormatQuantity(null)).toBe('');
    expect(tngQuantityDecimals(0.25)).toBe(2);
    expect(tngQuantityDecimals(1e-7)).toBe(7);
  });
});

@Component({
  imports: [TngQuantityStepper, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<tng-quantity-stepper [formControl]="ctrl" [min]="min()" [max]="max()" [step]="step()" [readonly]="ro()" [allowEmpty]="empty()" [holdDelay]="100" [repeatInterval]="50" />`,
})
class Host {
  ctrl = new FormControl<number | null>(5);
  min = signal<number | null>(0);
  max = signal<number | null>(10);
  step = signal(1);
  ro = signal(false);
  empty = signal(false);
}

function setup() {
  const f = TestBed.createComponent(Host);
  f.detectChanges();
  const el: HTMLElement = f.nativeElement;
  const input = el.querySelector('input') as HTMLInputElement;
  const minus = el.querySelector('.tng-quantity__btn--minus') as HTMLButtonElement;
  const plus = el.querySelector('.tng-quantity__btn--plus') as HTMLButtonElement;
  const key = (k: string) => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    f.detectChanges();
  };
  const press = (b: HTMLElement) => b.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerType: 'mouse', bubbles: true }));
  const up = (b: HTMLElement, type = 'pointerup') => b.dispatchEvent(new PointerEvent(type, { bubbles: true }));
  return { f, el, input, minus, plus, key, press, up };
}

const tick = (ms: number) => vi.advanceTimersByTime(ms);

describe('tng-quantity-stepper', () => {
  afterEach(() => vi.useRealTimers());

  it('shows the value and has spinbutton semantics', () => {
    const { input } = setup();
    expect(input.value).toBe('5');
    expect(input.getAttribute('role')).toBe('spinbutton');
    expect(input.getAttribute('aria-valuenow')).toBe('5');
    expect(input.getAttribute('aria-valuemin')).toBe('0');
    expect(input.getAttribute('aria-valuemax')).toBe('10');
  });

  it('steps with the keyboard and jumps with Page, Home and End', () => {
    const { f, key } = setup();
    key('ArrowUp');
    expect(f.componentInstance.ctrl.value).toBe(6);
    key('ArrowDown');
    key('ArrowDown');
    expect(f.componentInstance.ctrl.value).toBe(4);
    key('PageUp');
    expect(f.componentInstance.ctrl.value).toBe(10); // 4 + 10 clamped
    key('Home');
    expect(f.componentInstance.ctrl.value).toBe(0);
    key('End');
    expect(f.componentInstance.ctrl.value).toBe(10);
    key('PageDown');
    expect(f.componentInstance.ctrl.value).toBe(0);
  });

  it('steps once per click and per keyboard activation of the buttons', () => {
    const { f, plus, minus } = setup();
    plus.click(); // keyboard style click: detail 0
    f.detectChanges();
    expect(f.componentInstance.ctrl.value).toBe(6);
    minus.click();
    minus.click();
    expect(f.componentInstance.ctrl.value).toBe(4);
  });

  it('does not go past min or max and marks the button off', () => {
    const { f, plus, key } = setup();
    key('End');
    plus.click();
    f.detectChanges();
    expect(f.componentInstance.ctrl.value).toBe(10);
    expect(plus.getAttribute('aria-disabled')).toBe('true');
  });

  it('repeats on long press, accelerates, and stops on pointerup, leave and blur', () => {
    vi.useFakeTimers();
    const { f, plus, press, up } = setup();
    press(plus);
    expect(f.componentInstance.ctrl.value).toBe(6);
    tick(99);
    expect(f.componentInstance.ctrl.value).toBe(6);
    tick(1);
    expect(f.componentInstance.ctrl.value).toBe(7);
    tick(200);
    expect(f.componentInstance.ctrl.value).toBeGreaterThanOrEqual(9);
    up(plus);
    const stopped = f.componentInstance.ctrl.value;
    tick(1000);
    expect(f.componentInstance.ctrl.value).toBe(stopped);

    f.componentInstance.ctrl.setValue(0);
    f.detectChanges();
    press(plus);
    tick(100);
    up(plus, 'pointerleave');
    const afterLeave = f.componentInstance.ctrl.value;
    tick(1000);
    expect(f.componentInstance.ctrl.value).toBe(afterLeave);

    press(plus);
    tick(100);
    plus.dispatchEvent(new FocusEvent('blur'));
    const afterBlur = f.componentInstance.ctrl.value;
    tick(1000);
    expect(f.componentInstance.ctrl.value).toBe(afterBlur);
  });

  it('stops repeating at the limit', () => {
    vi.useFakeTimers();
    const { f, plus, press, up } = setup();
    press(plus);
    tick(3000);
    expect(f.componentInstance.ctrl.value).toBe(10);
    up(plus);
  });

  it('clamps typed text when the field is left', () => {
    const { f, input } = setup();
    input.value = '99';
    input.dispatchEvent(new Event('input'));
    expect(f.componentInstance.ctrl.value).toBe(5); // out of range: not applied while typing
    input.dispatchEvent(new Event('blur'));
    f.detectChanges();
    expect(f.componentInstance.ctrl.value).toBe(10);
    expect(input.value).toBe('10');
    input.value = '-4';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    expect(f.componentInstance.ctrl.value).toBe(0);
  });

  it('ignores letters and returns an empty field to the minimum, unless empty is allowed', () => {
    const { f, input } = setup();
    input.value = 'abc';
    input.dispatchEvent(new Event('input'));
    expect(input.value).toBe('');
    input.dispatchEvent(new Event('blur'));
    f.detectChanges();
    expect(f.componentInstance.ctrl.value).toBe(5);
    f.componentInstance.empty.set(true);
    f.detectChanges();
    input.value = '';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
    expect(f.componentInstance.ctrl.value).toBeNull();
  });

  it('works with decimal steps', () => {
    const { f, key } = setup();
    f.componentInstance.step.set(0.1);
    f.componentInstance.ctrl.setValue(0.1);
    f.detectChanges();
    key('ArrowUp');
    key('ArrowUp');
    expect(f.componentInstance.ctrl.value).toBe(0.3);
  });

  it('allows negative quantities when min is null', () => {
    const { f, key } = setup();
    f.componentInstance.min.set(null);
    f.componentInstance.ctrl.setValue(0);
    f.detectChanges();
    key('ArrowDown');
    expect(f.componentInstance.ctrl.value).toBe(-1);
  });

  it('does nothing when read-only or disabled', () => {
    const { f, key, plus } = setup();
    f.componentInstance.ro.set(true);
    f.detectChanges();
    key('ArrowUp');
    plus.click();
    expect(f.componentInstance.ctrl.value).toBe(5);
    f.componentInstance.ro.set(false);
    f.componentInstance.ctrl.disable();
    f.detectChanges();
    expect(plus.disabled).toBe(true);
    expect((f.nativeElement as HTMLElement).querySelector('input')!.disabled).toBe(true);
  });
});
