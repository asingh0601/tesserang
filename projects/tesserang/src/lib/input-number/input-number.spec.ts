import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngInputNumber, TngInputNumberButtonLayout, TngInputNumberChange } from './input-number';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngInputNumber, FormsModule, ReactiveFormsModule],
  template: `
    <tng-input-number
      id="n"
      [mode]="mode()"
      [currency]="currency()"
      [currencyDisplay]="currencyDisplay()"
      [locale]="locale()"
      [minFractionDigits]="minFd()"
      [maxFractionDigits]="maxFd()"
      [useGrouping]="grouping()"
      [min]="min()"
      [max]="max()"
      [step]="step()"
      [showButtons]="buttons()"
      [buttonLayout]="layout()"
      [prefix]="prefix()"
      [suffix]="suffix()"
      [readonly]="readonly()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [allowEmpty]="allowEmpty()"
      [format]="format()"
      inputId="num"
      name="amount"
      placeholder="0"
      ariaLabel="Amount"
      incrementLabel="Up"
      decrementLabel="Down"
      [formControl]="control"
      (changed)="changes.push($event)"
      (focused)="log.push('focus')"
      (blurred)="log.push('blur')"
      (keyDown)="keys.push($event.key)"
    />
    <tng-input-number id="ngm" [(ngModel)]="ngm" />
  `,
})
class Host {
  readonly mode = signal<'decimal' | 'currency'>('decimal');
  readonly currency = signal<string | undefined>(undefined);
  readonly currencyDisplay = signal<'symbol' | 'code' | 'name' | 'narrowSymbol'>('symbol');
  readonly locale = signal<string | undefined>('en-US');
  readonly minFd = signal<unknown>(undefined);
  readonly maxFd = signal<unknown>(undefined);
  readonly grouping = signal(true);
  readonly min = signal<unknown>(undefined);
  readonly max = signal<unknown>(undefined);
  readonly step = signal<unknown>(1);
  readonly buttons = signal(false);
  readonly layout = signal<TngInputNumberButtonLayout>('stacked');
  readonly prefix = signal<string | undefined>(undefined);
  readonly suffix = signal<string | undefined>(undefined);
  readonly readonly = signal(false);
  readonly disabled = signal(false);
  readonly invalid = signal(false);
  readonly allowEmpty = signal(true);
  readonly format = signal(true);
  control = new FormControl<number | null>(null);
  ngm: number | null = null;
  changes: TngInputNumberChange[] = [];
  log: string[] = [];
  keys: string[] = [];
}

describe('TngInputNumber', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const inp = (fx: Fx, id = 'n') => fx.nativeElement.querySelector(`#${id} input`) as HTMLInputElement;
  const host = (fx: Fx, id = 'n') => fx.nativeElement.querySelector('#' + id) as HTMLElement;
  const btns = (fx: Fx) => Array.from(host(fx).querySelectorAll('button')) as HTMLButtonElement[];
  const set = (fx: Fx, v: number | null) => {
    fx.componentInstance.control.setValue(v);
    fx.detectChanges();
  };
  function typeText(el: HTMLInputElement, s: string) {
    el.value = s;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function before(el: HTMLInputElement, data: string | null, inputType = 'insertText') {
    const e = new InputEvent('beforeinput', { data, inputType, cancelable: true, bubbles: true });
    el.dispatchEvent(e);
    return e;
  }
  const focus = (el: HTMLInputElement) => el.dispatchEvent(new Event('focus'));
  const blur = (el: HTMLInputElement) => el.dispatchEvent(new Event('blur'));
  const key = (el: HTMLInputElement, k: string) => {
    const e = new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true });
    el.dispatchEvent(e);
    return e;
  };

  it('smoke: spinbutton with attributes, empty by default', async () => {
    const fx = await render();
    const el = inp(fx);
    expect(el.getAttribute('role')).toBe('spinbutton');
    expect(el.value).toBe('');
    expect(el.id).toBe('num');
    expect(el.name).toBe('amount');
    expect(el.getAttribute('aria-label')).toBe('Amount');
    expect(el.getAttribute('placeholder')).toBe('0');
    expect(el.getAttribute('inputmode')).toBe('decimal');
    expect(el.hasAttribute('aria-valuenow')).toBe(false);
    expect(host(fx).classList.contains('tng-filled')).toBe(false);
    expect(btns(fx).length).toBe(0);
  });

  it('aria-valuenow, min and max reflect the state', async () => {
    const fx = await render();
    fx.componentInstance.min.set(0);
    fx.componentInstance.max.set(10);
    set(fx, 7);
    const el = inp(fx);
    expect(el.getAttribute('aria-valuenow')).toBe('7');
    expect(el.getAttribute('aria-valuemin')).toBe('0');
    expect(el.getAttribute('aria-valuemax')).toBe('10');
    expect(host(fx).classList.contains('tng-filled')).toBe(true);
  });

  it('formats values with grouping and locale', async () => {
    const fx = await render();
    set(fx, 1234567.891);
    expect(inp(fx).value).toBe('1,234,567.891');
    fx.componentInstance.locale.set('de-DE');
    fx.detectChanges();
    set(fx, 1234.5);
    expect(inp(fx).value).toBe('1.234,5');
    fx.componentInstance.grouping.set(false);
    fx.detectChanges();
    set(fx, 98765.5);
    expect(inp(fx).value).toBe('98765,5');
  });

  it('fraction digit options and min greater than max fraction digits', async () => {
    const fx = await render();
    fx.componentInstance.minFd.set(2);
    fx.componentInstance.maxFd.set(2);
    fx.detectChanges();
    set(fx, 3);
    expect(inp(fx).value).toBe('3.00');
    fx.componentInstance.minFd.set(5);
    fx.componentInstance.maxFd.set(1);
    fx.detectChanges();
    expect(() => set(fx, 3.14159)).not.toThrow();
    expect(inp(fx).value).toBe('3.1');
  });

  it('currency mode with symbol, code and default currency', async () => {
    const fx = await render();
    fx.componentInstance.mode.set('currency');
    fx.componentInstance.currency.set('EUR');
    fx.detectChanges();
    set(fx, 1234.5);
    expect(inp(fx).value).toBe('€1,234.50');
    fx.componentInstance.currencyDisplay.set('code');
    fx.detectChanges();
    set(fx, 1);
    expect(inp(fx).value).toContain('EUR');
    fx.componentInstance.currency.set(undefined);
    fx.detectChanges();
    set(fx, 5);
    expect(inp(fx).value).toContain('USD');
  });

  it('prefix, suffix and format=false', async () => {
    const fx = await render();
    fx.componentInstance.prefix.set('~');
    fx.componentInstance.suffix.set(' kg');
    fx.detectChanges();
    set(fx, 1500);
    expect(inp(fx).value).toBe('~1,500 kg');
    fx.componentInstance.format.set(false);
    fx.detectChanges();
    set(fx, 1500);
    expect(inp(fx).value).toBe('1500');
  });

  it('invalid locale or currency falls back instead of throwing', async () => {
    const fx = await render();
    fx.componentInstance.locale.set('not a locale!!');
    fx.detectChanges();
    expect(() => set(fx, 1234.5)).not.toThrow();
    expect(inp(fx).value).toBe('1,234.5');
    fx.componentInstance.mode.set('currency');
    fx.componentInstance.currency.set('NOTACURRENCY');
    fx.detectChanges();
    expect(() => set(fx, 2)).not.toThrow();
    expect(inp(fx).value.length).toBeGreaterThan(0);
  });

  it('writeValue null, undefined, empty, NaN, Infinity and text give an empty box', async () => {
    const fx = await render();
    for (const v of [null, undefined, '', NaN, Infinity, -Infinity, 'abc'] as unknown[]) {
      set(fx, 5);
      fx.componentInstance.control.setValue(v as number);
      fx.detectChanges();
      expect(inp(fx).value, String(v)).toBe('');
    }
  });

  it('writeValue converts numeric strings and handles zero, negatives and huge numbers', async () => {
    const fx = await render();
    fx.componentInstance.control.setValue('42' as unknown as number);
    fx.detectChanges();
    expect(inp(fx).value).toBe('42');
    set(fx, 0);
    expect(inp(fx).value).toBe('0');
    set(fx, -12.5);
    expect(inp(fx).value).toBe('-12.5');
    expect(() => set(fx, Number.MAX_SAFE_INTEGER)).not.toThrow();
    expect(() => set(fx, 1e300)).not.toThrow();
    expect(() => set(fx, Number.MIN_VALUE)).not.toThrow();
  });

  it('typing: allows digits, blocks letters and symbols', async () => {
    const fx = await render();
    const el = inp(fx);
    expect(before(el, '5').defaultPrevented).toBe(false);
    expect(before(el, 'e').defaultPrevented).toBe(true);
    expect(before(el, '+').defaultPrevented).toBe(true);
    expect(before(el, ' ').defaultPrevented).toBe(true);
    expect(before(el, '.').defaultPrevented).toBe(false);
  });

  it('minus is blocked when min is 0 or more and allowed otherwise, but only once', async () => {
    const fx = await render();
    const el = inp(fx);
    expect(before(el, '-').defaultPrevented).toBe(false);
    el.value = '-5';
    expect(before(el, '-').defaultPrevented).toBe(true);
    fx.componentInstance.min.set(0);
    fx.detectChanges();
    el.value = '5';
    expect(before(el, '-').defaultPrevented).toBe(true);
  });

  it('decimal separator: once only, locale aware, blocked with zero fraction digits', async () => {
    const fx = await render();
    const el = inp(fx);
    el.value = '1.5';
    el.setSelectionRange(3, 3);
    expect(before(el, '.').defaultPrevented).toBe(true);
    fx.componentInstance.locale.set('de-DE');
    fx.detectChanges();
    el.value = '1';
    el.setSelectionRange(1, 1);
    expect(before(el, ',').defaultPrevented).toBe(false);
    expect(before(el, '.').defaultPrevented).toBe(true);
    fx.componentInstance.maxFd.set(0);
    fx.detectChanges();
    expect(before(el, ',').defaultPrevented).toBe(true);
  });

  it('input event parses the value, updates the control and emits changed', async () => {
    const fx = await render();
    const el = inp(fx);
    focus(el);
    typeText(el, '1234.5');
    expect(fx.componentInstance.control.value).toBe(1234.5);
    expect(fx.componentInstance.changes.at(-1)?.value).toBe(1234.5);
    typeText(el, '');
    expect(fx.componentInstance.control.value).toBeNull();
    typeText(el, '-');
    expect(fx.componentInstance.control.value).toBeNull();
    typeText(el, '.');
    expect(fx.componentInstance.control.value).toBeNull();
    typeText(el, '1.2.3');
    expect(fx.componentInstance.control.value).toBeNull();
  });

  it('blur formats the number and marks touched', async () => {
    const fx = await render();
    const el = inp(fx);
    focus(el);
    typeText(el, '1234567');
    expect(el.value).toBe('1234567');
    blur(el);
    fx.detectChanges();
    expect(el.value).toBe('1,234,567');
    expect(fx.componentInstance.control.touched).toBe(true);
    expect(fx.componentInstance.log).toEqual(['focus', 'blur']);
  });

  it('blur clamps to max and min', async () => {
    const fx = await render();
    fx.componentInstance.min.set(0);
    fx.componentInstance.max.set(100);
    fx.detectChanges();
    const el = inp(fx);
    typeText(el, '500');
    blur(el);
    expect(fx.componentInstance.control.value).toBe(100);
    expect(el.value).toBe('100');
    typeText(el, '-5');
    blur(el);
    expect(fx.componentInstance.control.value).toBe(0);
  });

  it('min greater than max is deterministic and does not throw', async () => {
    const fx = await render();
    fx.componentInstance.min.set(10);
    fx.componentInstance.max.set(5);
    fx.detectChanges();
    const el = inp(fx);
    expect(() => {
      typeText(el, '7');
      blur(el);
      key(el, 'ArrowUp');
      key(el, 'ArrowDown');
    }).not.toThrow();
    expect(fx.componentInstance.control.value).toBe(10);
  });

  it('non numeric min, max, step and fraction digit inputs are ignored', async () => {
    const fx = await render();
    fx.componentInstance.min.set('abc');
    fx.componentInstance.max.set(NaN);
    fx.componentInstance.step.set('nope');
    fx.componentInstance.minFd.set('x');
    fx.detectChanges();
    const el = inp(fx);
    typeText(el, '5');
    key(el, 'ArrowUp');
    expect(fx.componentInstance.control.value).toBe(6);
    expect(el.hasAttribute('aria-valuemin')).toBe(false);
  });

  it('allowEmpty=false turns an emptied box into 0 on blur; allowEmpty=true leaves null', async () => {
    const fx = await render();
    const el = inp(fx);
    typeText(el, '');
    blur(el);
    expect(fx.componentInstance.control.value).toBeNull();
    fx.componentInstance.allowEmpty.set(false);
    fx.detectChanges();
    typeText(el, '');
    blur(el);
    expect(fx.componentInstance.control.value).toBe(0);
    expect(el.value).toBe('0');
  });

  it('ArrowUp and ArrowDown spin by step and are prevented; start from empty is 0', async () => {
    const fx = await render();
    fx.componentInstance.step.set(5);
    fx.detectChanges();
    const el = inp(fx);
    expect(key(el, 'ArrowUp').defaultPrevented).toBe(true);
    expect(fx.componentInstance.control.value).toBe(5);
    key(el, 'ArrowUp');
    key(el, 'ArrowDown');
    key(el, 'ArrowDown');
    key(el, 'ArrowDown');
    expect(fx.componentInstance.control.value).toBe(-5);
    expect(fx.componentInstance.keys.length).toBe(5);
  });

  it('spin respects min/max and avoids float drift', async () => {
    const fx = await render();
    fx.componentInstance.step.set(0.1);
    fx.componentInstance.max.set(0.3);
    fx.detectChanges();
    const el = inp(fx);
    for (let i = 0; i < 10; i++) key(el, 'ArrowUp');
    expect(fx.componentInstance.control.value).toBe(0.3);
    fx.componentInstance.max.set(undefined);
    fx.detectChanges();
    set(fx, 0.1);
    key(el, 'ArrowUp');
    key(el, 'ArrowUp');
    expect(fx.componentInstance.control.value).toBe(0.3);
  });

  it('step 0 or negative falls back safely', async () => {
    const fx = await render();
    fx.componentInstance.step.set(0);
    fx.detectChanges();
    key(inp(fx), 'ArrowUp');
    expect(fx.componentInstance.control.value).toBe(1);
  });

  it('rapid repeated spinning is exact', async () => {
    const fx = await render();
    const el = inp(fx);
    for (let i = 0; i < 500; i++) key(el, 'ArrowUp');
    expect(fx.componentInstance.control.value).toBe(500);
    for (let i = 0; i < 500; i++) key(el, 'ArrowDown');
    expect(fx.componentInstance.control.value).toBe(0);
  });

  it('Enter commits (clamps and formats)', async () => {
    const fx = await render();
    fx.componentInstance.max.set(50);
    fx.detectChanges();
    const el = inp(fx);
    typeText(el, '9999');
    key(el, 'Enter');
    expect(fx.componentInstance.control.value).toBe(50);
    expect(el.value).toBe('50');
  });

  it('readonly: keys and buttons do nothing', async () => {
    const fx = await render();
    fx.componentInstance.buttons.set(true);
    fx.componentInstance.readonly.set(true);
    set(fx, 3);
    const el = inp(fx);
    expect(el.readOnly).toBe(true);
    key(el, 'ArrowUp');
    expect(fx.componentInstance.control.value).toBe(3);
    expect(btns(fx).every((b) => b.disabled)).toBe(true);
  });

  it('disabled: input and buttons are disabled, class is set, keys do nothing', async () => {
    const fx = await render();
    fx.componentInstance.buttons.set(true);
    fx.componentInstance.disabled.set(true);
    fx.detectChanges();
    expect(inp(fx).disabled).toBe(true);
    expect(host(fx).classList.contains('tng-disabled')).toBe(true);
    expect(btns(fx).every((b) => b.disabled)).toBe(true);
    fx.componentInstance.disabled.set(false);
    fx.componentInstance.control.disable();
    fx.detectChanges();
    expect(inp(fx).disabled).toBe(true);
    key(inp(fx), 'ArrowUp');
    expect(fx.componentInstance.control.value).toBeNull();
    fx.componentInstance.control.enable();
    fx.detectChanges();
    expect(inp(fx).disabled).toBe(false);
  });

  it('buttons: stacked layout renders two labelled buttons that spin', async () => {
    const fx = await render();
    fx.componentInstance.buttons.set(true);
    fx.detectChanges();
    expect(host(fx).classList.contains('tng-input-number--stacked')).toBe(true);
    const [inc, dec] = btns(fx);
    expect(inc.getAttribute('aria-label')).toBe('Up');
    expect(dec.getAttribute('aria-label')).toBe('Down');
    expect(inc.type).toBe('button');
    expect(inc.tabIndex).toBe(-1);
    inc.click();
    inc.click();
    dec.click();
    expect(fx.componentInstance.control.value).toBe(1);
    expect(fx.componentInstance.changes.at(-1)?.originalEvent).toBeNull();
  });

  it('buttons: horizontal and vertical layouts render both buttons with the layout class', async () => {
    const fx = await render();
    fx.componentInstance.buttons.set(true);
    for (const l of ['horizontal', 'vertical'] as const) {
      fx.componentInstance.layout.set(l);
      fx.detectChanges();
      expect(host(fx).classList.contains('tng-input-number--' + l), l).toBe(true);
      expect(btns(fx).length).toBe(2);
      btns(fx).find((b) => b.getAttribute('aria-label') === 'Up')!.click();
      expect(fx.componentInstance.control.value).toBeGreaterThan(0);
      fx.componentInstance.control.setValue(null);
    }
  });

  it('mousedown on a button is prevented so focus stays in the input', async () => {
    const fx = await render();
    fx.componentInstance.buttons.set(true);
    fx.detectChanges();
    const e = new MouseEvent('mousedown', { cancelable: true, bubbles: true });
    btns(fx)[0].dispatchEvent(e);
    expect(e.defaultPrevented).toBe(true);
  });

  it('paste through beforeinput keeps digits and the separator, drops the rest', async () => {
    const fx = await render();
    const el = inp(fx);
    const e = before(el, '1,234.56abc', 'insertFromPaste');
    expect(e.defaultPrevented).toBe(true);
    expect(fx.componentInstance.control.value).toBe(1234.56);
  });

  it('paste of garbage inserts nothing', async () => {
    const fx = await render();
    const el = inp(fx);
    const e = before(el, 'abc!?', 'insertFromPaste');
    expect(e.defaultPrevented).toBe(true);
    expect(el.value).toBe('');
    expect(fx.componentInstance.control.value).toBeNull();
  });

  it('paste keeps a leading minus only when negatives are allowed, and cuts decimals when none are', async () => {
    const fx = await render();
    const el = inp(fx);
    before(el, '-7', 'insertFromPaste');
    expect(fx.componentInstance.control.value).toBe(-7);
    typeText(el, '');
    fx.componentInstance.min.set(0);
    fx.componentInstance.maxFd.set(0);
    fx.detectChanges();
    before(el, '-7.9', 'insertFromPaste');
    expect(fx.componentInstance.control.value).toBe(7);
  });

  it('paste of an absurdly long number becomes null instead of Infinity', async () => {
    const fx = await render();
    const el = inp(fx);
    before(el, '9'.repeat(400), 'insertFromPaste');
    expect(fx.componentInstance.control.value).toBeNull();
  });

  it('deletions and undo are not intercepted', async () => {
    const fx = await render();
    const el = inp(fx);
    expect(before(el, null, 'deleteContentBackward').defaultPrevented).toBe(false);
    expect(before(el, null, 'historyUndo').defaultPrevented).toBe(false);
  });

  it('writeValue while typing does not rewrite the box when it equals the parsed text', async () => {
    const fx = await render();
    const el = inp(fx);
    focus(el);
    typeText(el, '1234');
    expect(el.value).toBe('1234');
    fx.detectChanges();
    expect(el.value).toBe('1234');
    typeText(el, '');
    expect(el.value).toBe('');
  });

  it('ngModel contract: writes the initial value, propagates edits', async () => {
    const fx = await render();
    fx.componentInstance.ngm = 2500;
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    const el = inp(fx, 'ngm');
    expect(el.value).toBe('2,500');
    typeText(el, '99');
    expect(fx.componentInstance.ngm).toBe(99);
  });

  it('onChange fires only when the value actually changes', async () => {
    const fx = await render();
    const spy: (number | null)[] = [];
    fx.componentInstance.control.valueChanges.subscribe((v) => spy.push(v));
    const el = inp(fx);
    typeText(el, '5');
    typeText(el, '5');
    blur(el);
    expect(spy).toEqual([5]);
  });

  it('size and invalid flags set classes', async () => {
    const fx = await render();
    fx.componentInstance.invalid.set(true);
    fx.detectChanges();
    expect(host(fx).classList.contains('tng-invalid')).toBe(true);
    expect(inp(fx).classList.contains('tng-invalid')).toBe(true);
  });

  it('inputmode is numeric for non negative integers', async () => {
    const fx = await render();
    fx.componentInstance.min.set(0);
    fx.componentInstance.maxFd.set(0);
    fx.detectChanges();
    expect(inp(fx).getAttribute('inputmode')).toBe('numeric');
  });

  it('focus() focuses the inner input and destroy is safe', async () => {
    const fx = await render();
    const cmp = fx.debugElement.children[0].componentInstance as TngInputNumber;
    expect(() => cmp.focus()).not.toThrow();
    expect(() => fx.destroy()).not.toThrow();
  });
});
