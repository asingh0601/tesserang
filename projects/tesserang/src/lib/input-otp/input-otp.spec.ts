import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngInputOtp, TngInputOtpChange } from './input-otp';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngInputOtp, FormsModule, ReactiveFormsModule],
  template: `
    <tng-input-otp
      id="o"
      [length]="length()"
      [integerOnly]="integerOnly()"
      [readonly]="readonly()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [tngSize]="size()"
      [boxLabel]="boxLabel()"
      [formControl]="control"
      (changed)="changes.push($event)"
      (focused)="log.push('focus')"
      (blurred)="log.push('blur')"
    />
    <tng-input-otp id="ngm" [length]="3" [(ngModel)]="ngm" />
    <button id="outside">x</button>
  `,
})
class Host {
  readonly length = signal<unknown>(4);
  readonly integerOnly = signal(false);
  readonly readonly = signal(false);
  readonly disabled = signal(false);
  readonly invalid = signal(false);
  readonly size = signal<'small' | 'large' | null | undefined>(undefined);
  readonly boxLabel = signal('Code');
  control = new FormControl<string | null>(null);
  ngm: string | null = null;
  changes: TngInputOtpChange[] = [];
  log: string[] = [];
}

describe('TngInputOtp', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const boxes = (fx: Fx, id = 'o') => Array.from(fx.nativeElement.querySelectorAll(`#${id} input`)) as HTMLInputElement[];
  const values = (fx: Fx, id = 'o') => {
    fx.detectChanges();
    return boxes(fx, id).map((b) => b.value);
  };
  const key = (el: HTMLElement, k: string, init: KeyboardEventInit = {}) => {
    const e = new KeyboardEvent('keydown', { key: k, cancelable: true, bubbles: true, ...init });
    el.dispatchEvent(e);
    return e;
  };
  function paste(el: HTMLElement, text: string | undefined) {
    const e = new Event('paste', { cancelable: true, bubbles: true });
    Object.defineProperty(e, 'clipboardData', { value: text === undefined ? null : { getData: () => text } });
    el.dispatchEvent(e);
    return e;
  }
  function typeInto(el: HTMLInputElement, v: string) {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  it('smoke: group of boxes with accessible names and one-time-code autocomplete', async () => {
    const fx = await render();
    const b = boxes(fx);
    expect(b.length).toBe(4);
    expect(fx.nativeElement.querySelector('#o').getAttribute('role')).toBe('group');
    expect(b.map((x) => x.getAttribute('aria-label'))).toEqual(['Code 1 / 4', 'Code 2 / 4', 'Code 3 / 4', 'Code 4 / 4']);
    expect(b[0].getAttribute('autocomplete')).toBe('one-time-code');
    expect(b[1].getAttribute('autocomplete')).toBe('off');
    expect(b[0].getAttribute('inputmode')).toBe('text');
    expect(values(fx)).toEqual(['', '', '', '']);
  });

  it('length, boxLabel, integerOnly, size and invalid inputs', async () => {
    const fx = await render();
    fx.componentInstance.length.set(6);
    fx.componentInstance.boxLabel.set('Digit');
    fx.componentInstance.integerOnly.set(true);
    fx.componentInstance.size.set('large');
    fx.componentInstance.invalid.set(true);
    fx.detectChanges();
    const b = boxes(fx);
    expect(b.length).toBe(6);
    expect(b[5].getAttribute('aria-label')).toBe('Digit 6 / 6');
    expect(b[0].getAttribute('inputmode')).toBe('numeric');
    expect(b[0].classList.contains('tng-inputtext--lg')).toBe(true);
    expect(b[0].classList.contains('tng-invalid')).toBe(true);
    expect(fx.nativeElement.querySelector('#o').classList.contains('tng-invalid')).toBe(true);
    fx.componentInstance.size.set('small');
    fx.detectChanges();
    expect(boxes(fx)[0].classList.contains('tng-inputtext--sm')).toBe(true);
  });

  it('invalid lengths (0, negative, NaN, text, fraction) still render at least one box', async () => {
    const fx = await render();
    const cases: [unknown, number][] = [
      [0, 1],
      [-5, 1],
      [NaN, 1],
      ['abc', 1],
      [2.7, 2],
    ];
    for (const [l, expected] of cases) {
      fx.componentInstance.length.set(l);
      fx.detectChanges();
      expect(boxes(fx).length, String(l)).toBeGreaterThanOrEqual(1);
      expect(boxes(fx).length, String(l)).toBeLessThanOrEqual(Math.max(expected, 4));
    }
  });

  it('typing a character fills the box, moves focus on and updates the model', async () => {
    const fx = await render();
    const b = boxes(fx);
    b[0].focus();
    const e = key(b[0], '7');
    expect(e.defaultPrevented).toBe(true);
    expect(b[0].value).toBe('7');
    expect(document.activeElement).toBe(b[1]);
    key(b[1], 'x');
    expect(fx.componentInstance.control.value).toBe('7x');
    expect(fx.componentInstance.changes.at(-1)?.value).toBe('7x');
    expect(fx.componentInstance.changes.at(-1)?.originalEvent).toBeTruthy();
  });

  it('integerOnly ignores letters and symbols', async () => {
    const fx = await render();
    fx.componentInstance.integerOnly.set(true);
    fx.detectChanges();
    const b = boxes(fx);
    b[0].focus();
    key(b[0], 'a');
    key(b[0], '-');
    key(b[0], ' ');
    expect(fx.componentInstance.control.value).toBeNull();
    key(b[0], '5');
    expect(fx.componentInstance.control.value).toBe('5');
  });

  it('keys with modifiers and named keys do not type', async () => {
    const fx = await render();
    const b = boxes(fx);
    key(b[0], 'v', { ctrlKey: true });
    key(b[0], 'a', { metaKey: true });
    key(b[0], 'Enter');
    key(b[0], 'Tab');
    key(b[0], 'Shift');
    expect(fx.componentInstance.control.value).toBeNull();
  });

  it('typing in the last box keeps focus there and does not overflow', async () => {
    const fx = await render();
    const b = boxes(fx);
    b[3].focus();
    key(b[3], '9');
    expect(document.activeElement).toBe(b[3]);
    expect(values(fx)).toEqual(['', '', '', '9']);
  });

  it('input event (mobile keyboards): fills and keeps only the new character in a filled box', async () => {
    const fx = await render();
    const b = boxes(fx);
    typeInto(b[0], '4');
    expect(values(fx)[0]).toBe('4');
    typeInto(b[0], '45');
    expect(values(fx).slice(0, 2)).toEqual(['5', '']);
    typeInto(b[0], '');
    expect(values(fx)[0]).toBe('');
    expect(fx.componentInstance.control.value).toBe('');
  });

  it('input event with only junk in integer mode restores the box', async () => {
    const fx = await render();
    fx.componentInstance.integerOnly.set(true);
    fx.detectChanges();
    const b = boxes(fx);
    typeInto(b[0], '3');
    typeInto(b[0], 'x');
    expect(b[0].value).toBe('3');
    expect(fx.componentInstance.control.value).toBe('3');
  });

  it('Backspace in an empty box clears the previous box and moves back', async () => {
    const fx = await render();
    const b = boxes(fx);
    fx.componentInstance.control.setValue('12');
    fx.detectChanges();
    b[2].focus();
    const e = key(b[2], 'Backspace');
    expect(e.defaultPrevented).toBe(true);
    expect(values(fx)).toEqual(['1', '', '', '']);
    expect(document.activeElement).toBe(b[1]);
  });

  it('Backspace in the first empty box or in a filled box is left to the browser', async () => {
    const fx = await render();
    const b = boxes(fx);
    expect(key(b[0], 'Backspace').defaultPrevented).toBe(false);
    fx.componentInstance.control.setValue('1234');
    fx.detectChanges();
    expect(key(b[1], 'Backspace').defaultPrevented).toBe(false);
  });

  it('arrow keys, Home and End move focus and stop at the ends', async () => {
    const fx = await render();
    const b = boxes(fx);
    b[1].focus();
    expect(key(b[1], 'ArrowRight').defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(b[2]);
    key(b[2], 'ArrowLeft');
    key(b[1], 'ArrowLeft');
    key(b[0], 'ArrowLeft');
    expect(document.activeElement).toBe(b[0]);
    key(b[0], 'End');
    expect(document.activeElement).toBe(b[3]);
    key(b[3], 'ArrowRight');
    expect(document.activeElement).toBe(b[3]);
    key(b[3], 'Home');
    expect(document.activeElement).toBe(b[0]);
  });

  it('paste of a full code fills every box from the start, wherever it lands', async () => {
    const fx = await render();
    const b = boxes(fx);
    const e = paste(b[2], '1 2 3 4');
    expect(e.defaultPrevented).toBe(true);
    expect(values(fx)).toEqual(['1', '2', '3', '4']);
    expect(fx.componentInstance.control.value).toBe('1234');
    expect(document.activeElement).toBe(b[3]);
  });

  it('paste of a partial code fills from the current box', async () => {
    const fx = await render();
    const b = boxes(fx);
    paste(b[1], '98');
    expect(values(fx)).toEqual(['', '9', '8', '']);
    expect(document.activeElement).toBe(b[3]);
  });

  it('paste longer than the field is cut; garbage, empty and missing data change nothing', async () => {
    const fx = await render();
    const b = boxes(fx);
    paste(b[0], '1234567890'.repeat(1000));
    expect(values(fx)).toEqual(['1', '2', '3', '4']);
    fx.componentInstance.control.setValue('');
    fx.componentInstance.integerOnly.set(true);
    fx.detectChanges();
    const n = fx.componentInstance.changes.length;
    expect(paste(b[0], 'abc-!?').defaultPrevented).toBe(true);
    expect(paste(b[0], '').defaultPrevented).toBe(true);
    expect(paste(b[0], undefined).defaultPrevented).toBe(true);
    expect(values(fx)).toEqual(['', '', '', '']);
    expect(fx.componentInstance.changes.length).toBe(n);
  });

  it('paste in integerOnly mode strips non digits', async () => {
    const fx = await render();
    fx.componentInstance.integerOnly.set(true);
    fx.detectChanges();
    paste(boxes(fx)[0], 'A1-B2 c3d4');
    expect(values(fx)).toEqual(['1', '2', '3', '4']);
  });

  it('pasting the same code twice emits one change only', async () => {
    const fx = await render();
    const b = boxes(fx);
    paste(b[0], '1234');
    const n = fx.componentInstance.changes.length;
    paste(b[0], '1234');
    expect(fx.componentInstance.changes.length).toBe(n);
  });

  it('readonly blocks typing and paste but still allows navigation', async () => {
    const fx = await render();
    fx.componentInstance.control.setValue('12');
    fx.componentInstance.readonly.set(true);
    fx.detectChanges();
    const b = boxes(fx);
    expect(b[0].readOnly).toBe(true);
    key(b[0], '9');
    paste(b[0], '9999');
    expect(values(fx)).toEqual(['1', '2', '', '']);
    b[0].focus();
    key(b[0], 'ArrowRight');
    expect(document.activeElement).toBe(b[1]);
  });

  it('disabled (input and forms API) disables every box', async () => {
    const fx = await render();
    fx.componentInstance.disabled.set(true);
    fx.detectChanges();
    expect(boxes(fx).every((b) => b.disabled)).toBe(true);
    expect(fx.nativeElement.querySelector('#o').classList.contains('tng-disabled')).toBe(true);
    fx.componentInstance.disabled.set(false);
    fx.componentInstance.control.disable();
    fx.detectChanges();
    expect(boxes(fx).every((b) => b.disabled)).toBe(true);
    fx.componentInstance.control.enable();
    fx.detectChanges();
    expect(boxes(fx).some((b) => b.disabled)).toBe(false);
  });

  it('writeValue: text, numbers, null, spaces, too long, integer filter', async () => {
    const fx = await render();
    const c = fx.componentInstance.control;
    c.setValue('12');
    fx.detectChanges();
    expect(values(fx)).toEqual(['1', '2', '', '']);
    c.setValue(5678 as unknown as string);
    fx.detectChanges();
    expect(values(fx)).toEqual(['5', '6', '7', '8']);
    c.setValue(null);
    fx.detectChanges();
    expect(values(fx)).toEqual(['', '', '', '']);
    c.setValue('1 2 3');
    fx.detectChanges();
    expect(values(fx)).toEqual(['1', '2', '3', '']);
    c.setValue('1234567');
    fx.detectChanges();
    expect(values(fx)).toEqual(['1', '2', '3', '4']);
    fx.componentInstance.integerOnly.set(true);
    fx.detectChanges();
    c.setValue('a1b2');
    fx.detectChanges();
    expect(values(fx)).toEqual(['1', '2', '', '']);
  });

  it('writeValue does not call onChange', async () => {
    const fx = await render();
    let n = 0;
    fx.componentInstance.control.valueChanges.subscribe(() => n++);
    fx.componentInstance.control.setValue('12', { emitEvent: false });
    expect(n).toBe(0);
    expect(fx.componentInstance.changes.length).toBe(0);
  });

  it('onTouched fires when focus leaves the field but not between boxes', async () => {
    const fx = await render();
    const b = boxes(fx);
    b[0].dispatchEvent(new FocusEvent('blur', { relatedTarget: b[1] }));
    expect(fx.componentInstance.control.touched).toBe(false);
    expect(fx.componentInstance.log).not.toContain('blur');
    b[1].dispatchEvent(new FocusEvent('blur', { relatedTarget: fx.nativeElement.querySelector('#outside') }));
    expect(fx.componentInstance.control.touched).toBe(true);
    expect(fx.componentInstance.log).toContain('blur');
    fx.componentInstance.control.markAsUntouched();
    b[1].dispatchEvent(new FocusEvent('blur'));
    expect(fx.componentInstance.control.touched).toBe(true);
  });

  it('focus selects the box content and emits focused', async () => {
    const fx = await render();
    fx.componentInstance.control.setValue('1234');
    fx.detectChanges();
    const b = boxes(fx);
    b[1].focus();
    expect(fx.componentInstance.log).toContain('focus');
    expect(b[1].selectionStart).toBe(0);
    expect(b[1].selectionEnd).toBe(1);
  });

  it('ngModel contract', async () => {
    const fx = await render();
    fx.componentInstance.ngm = '987';
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    expect(values(fx, 'ngm')).toEqual(['9', '8', '7']);
    paste(boxes(fx, 'ngm')[0], '123');
    expect(fx.componentInstance.ngm).toBe('123');
  });

  it('shrinking length drops the extra characters from the display', async () => {
    const fx = await render();
    fx.componentInstance.control.setValue('1234');
    fx.detectChanges();
    fx.componentInstance.length.set(2);
    fx.detectChanges();
    expect(values(fx)).toEqual(['1', '2']);
  });

  it('rapid repeated typing and deleting never throws and stays within the length', async () => {
    const fx = await render();
    const b = boxes(fx);
    expect(() => {
      for (let i = 0; i < 300; i++) {
        key(b[i % 4], String(i % 10));
        key(b[(i + 1) % 4], 'Backspace');
        key(b[i % 4], i % 2 ? 'ArrowLeft' : 'ArrowRight');
      }
    }).not.toThrow();
    expect((fx.componentInstance.control.value ?? '').length).toBeLessThanOrEqual(4);
  });

  it('destroy is safe', async () => {
    const fx = await render();
    expect(() => fx.destroy()).not.toThrow();
  });
});
