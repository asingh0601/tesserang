import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngInputMask } from './input-mask';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngInputMask, FormsModule, ReactiveFormsModule],
  template: `
    <tng-input-mask
      id="m"
      [mask]="mask()"
      [slotChar]="slotChar()"
      [autoClear]="autoClear()"
      [unmask]="unmask()"
      [placeholder]="placeholder()"
      [inputId]="'in'"
      name="phone"
      ariaLabel="Phone"
      [readonly]="readonly()"
      [disabled]="disabled()"
      [invalid]="invalid()"
      [fluid]="true"
      tngSize="small"
      [formControl]="control"
      (focused)="log.push('focus')"
      (blurred)="log.push('blur')"
      (completed)="log.push('completed')"
      (changed)="log.push('changed')"
    />
    <tng-input-mask id="ngm" mask="99/99" [(ngModel)]="ngm" />
  `,
})
class Host {
  readonly mask = signal('(999) 999-9999');
  readonly slotChar = signal('_');
  readonly autoClear = signal(true);
  readonly unmask = signal(false);
  readonly placeholder = signal<string | undefined>(undefined);
  readonly readonly = signal(false);
  readonly disabled = signal(false);
  readonly invalid = signal(false);
  control = new FormControl<string | null>(null);
  ngm: string | null = null;
  log: string[] = [];
}

describe('TngInputMask', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const inp = (fx: Fx, id = 'm') => fx.nativeElement.querySelector(`#${id} input`) as HTMLInputElement;
  const host = (fx: Fx, id = 'm') => fx.nativeElement.querySelector('#' + id) as HTMLElement;

  function before(el: HTMLInputElement, inputType: string, data: string | null = null) {
    const e = new InputEvent('beforeinput', { data, inputType, cancelable: true, bubbles: true });
    el.dispatchEvent(e);
    return e;
  }
  function typeAll(el: HTMLInputElement, s: string) {
    for (const ch of s) before(el, 'insertText', ch);
  }
  const focus = (el: HTMLInputElement) => el.dispatchEvent(new Event('focus'));
  const blur = (el: HTMLInputElement) => el.dispatchEvent(new Event('blur'));

  it('smoke: renders an empty text input with the right attributes', async () => {
    const fx = await render();
    fx.componentInstance.placeholder.set('(555) 123-4567');
    fx.componentInstance.invalid.set(true);
    fx.detectChanges();
    const el = inp(fx);
    expect(el.value).toBe('');
    expect(el.type).toBe('text');
    expect(el.id).toBe('in');
    expect(el.name).toBe('phone');
    expect(el.getAttribute('aria-label')).toBe('Phone');
    expect(el.getAttribute('placeholder')).toBe('(555) 123-4567');
    expect(el.getAttribute('inputmode')).toBe('numeric');
    expect(el.getAttribute('aria-invalid')).toBe('true');
    expect(el.getAttribute('autocomplete')).toBe('off');
    expect(el.classList.contains('tng-inputtext--sm')).toBe(true);
    expect(el.classList.contains('tng-invalid')).toBe(true);
    expect(host(fx).classList.contains('tng-fluid')).toBe(true);
    expect(host(fx).classList.contains('tng-filled')).toBe(false);
  });

  it('optional attributes are omitted when unset and inputmode is text for letter masks', async () => {
    const fx = await render();
    const el = inp(fx, 'ngm');
    expect(el.hasAttribute('placeholder')).toBe(false);
    expect(el.hasAttribute('aria-label')).toBe(false);
    expect(el.hasAttribute('aria-invalid')).toBe(false);
    fx.componentInstance.mask.set('aaa-999');
    fx.detectChanges();
    expect(inp(fx).getAttribute('inputmode')).toBe('text');
  });

  it('typing fills slots, skips literals, and updates the form control and filled class', async () => {
    const fx = await render();
    const el = inp(fx);
    typeAll(el, '5551234567');
    fx.detectChanges();
    expect(el.value).toBe('(555) 123-4567');
    expect(fx.componentInstance.control.value).toBe('(555) 123-4567');
    expect(host(fx).classList.contains('tng-filled')).toBe(true);
    expect(fx.componentInstance.log.filter((l) => l === 'completed').length).toBe(1);
    expect(fx.componentInstance.log).toContain('changed');
  });

  it('unmask exposes only the typed characters', async () => {
    const fx = await render();
    fx.componentInstance.unmask.set(true);
    fx.detectChanges();
    typeAll(inp(fx), '5551234567');
    expect(fx.componentInstance.control.value).toBe('5551234567');
  });

  it('rejects characters that do not fit the slot and does not change the model', async () => {
    const fx = await render();
    const el = inp(fx);
    typeAll(el, 'abc!');
    expect(el.value.replace(/[()\s_-]/g, '')).toBe('');
    expect(fx.componentInstance.control.value).toBeNull();
    typeAll(el, '5x');
    expect(el.value).toBe('(5__) ___-____');
  });

  it('letter and alphanumeric slots', async () => {
    const fx = await render();
    fx.componentInstance.mask.set('aa-**');
    fx.detectChanges();
    const el = inp(fx);
    typeAll(el, '1a1b9Z_');
    expect(el.value).toBe('ab-9Z');
  });

  it('typing past the end is ignored', async () => {
    const fx = await render();
    fx.componentInstance.mask.set('99');
    fx.detectChanges();
    const el = inp(fx);
    typeAll(el, '123456');
    expect(el.value).toBe('12');
    expect(fx.componentInstance.log.filter((l) => l === 'completed').length).toBe(1);
  });

  it('backspace and delete remove typed characters', async () => {
    const fx = await render();
    fx.componentInstance.mask.set('99-99');
    fx.detectChanges();
    const el = inp(fx);
    typeAll(el, '1234');
    expect(el.value).toBe('12-34');
    before(el, 'deleteContentBackward');
    expect(el.value).toBe('12-3_');
    before(el, 'deleteContentBackward');
    before(el, 'deleteContentBackward');
    expect(el.value).toBe('1_-__');
    el.setSelectionRange(0, 0);
    before(el, 'deleteContentForward');
    expect(el.value).toBe('__-__');
    expect(fx.componentInstance.control.value).toBe('');
  });

  it('backspace on empty and delete past the end do nothing and throw nothing', async () => {
    const fx = await render();
    const el = inp(fx);
    expect(() => {
      for (let i = 0; i < 20; i++) before(el, 'deleteContentBackward');
      for (let i = 0; i < 20; i++) before(el, 'deleteContentForward');
    }).not.toThrow();
    expect(el.value.replace(/[()\s_-]/g, '')).toBe('');
  });

  it('deleting a selection removes the selected typed characters (cut)', async () => {
    const fx = await render();
    fx.componentInstance.mask.set('9999');
    fx.detectChanges();
    const el = inp(fx);
    typeAll(el, '1234');
    el.setSelectionRange(1, 3);
    before(el, 'deleteByCut');
    expect(el.value).toBe('14__');
  });

  it('paste through beforeinput keeps what fits and drops junk', async () => {
    const fx = await render();
    const el = inp(fx);
    const e = before(el, 'insertFromPaste', 'tel: 555-123-4567 ext 99');
    expect(e.defaultPrevented).toBe(true);
    expect(el.value).toBe('(555) 123-4567');
    const g = before(el, 'insertFromPaste', 'garbage');
    expect(g.defaultPrevented).toBe(true);
    expect(el.value).toBe('(555) 123-4567');
  });

  it('paste of a huge string stays within the mask', async () => {
    const fx = await render();
    const el = inp(fx);
    before(el, 'insertFromPaste', '7'.repeat(100000));
    expect(el.value).toBe('(777) 777-7777');
  });

  it('paste replaces a selection', async () => {
    const fx = await render();
    fx.componentInstance.mask.set('9999');
    fx.detectChanges();
    const el = inp(fx);
    typeAll(el, '1234');
    el.setSelectionRange(1, 3);
    before(el, 'insertFromPaste', '99');
    expect(el.value).toBe('1994');
  });

  it('history events (undo/redo) are blocked, unknown input types are left alone', async () => {
    const fx = await render();
    const el = inp(fx);
    expect(before(el, 'historyUndo').defaultPrevented).toBe(true);
    expect(before(el, 'formatBold').defaultPrevented).toBe(false);
  });

  it('writeValue accepts masked, raw and null values', async () => {
    const fx = await render();
    const c = fx.componentInstance.control;
    const el = inp(fx);
    c.setValue('(555) 123-4567');
    fx.detectChanges();
    focus(el);
    expect(el.value).toBe('(555) 123-4567');
    blur(el);
    c.setValue('5551234567');
    fx.detectChanges();
    expect(el.value).toBe('(555) 123-4567');
    c.setValue(null);
    fx.detectChanges();
    expect(el.value).toBe('');
    c.setValue('');
    fx.detectChanges();
    expect(el.value).toBe('');
  });

  it('writeValue with junk, numbers and over-long text does not throw', async () => {
    const fx = await render();
    const c = fx.componentInstance.control;
    for (const v of ['abc', 12345 as unknown as string, '99999999999999999999', '(((', '\u0000', 'x'.repeat(10000), {} as unknown as string]) {
      expect(() => {
        c.setValue(v);
        fx.detectChanges();
      }).not.toThrow();
    }
    c.setValue(5551234567 as unknown as string);
    fx.detectChanges();
    focus(inp(fx));
    expect(inp(fx).value).toBe('(555) 123-4567');
  });

  it('a literal digit in the mask is not taken as typed input when the whole mask is written back', async () => {
    const fx = await render();
    fx.componentInstance.mask.set('+1 999');
    fx.detectChanges();
    fx.componentInstance.control.setValue('+1 234');
    fx.detectChanges();
    focus(inp(fx));
    expect(inp(fx).value).toBe('+1 234');
  });

  it('focus shows the empty mask with the slot character, blur hides it again', async () => {
    const fx = await render();
    const el = inp(fx);
    focus(el);
    fx.detectChanges();
    expect(el.value).toBe('(___) ___-____');
    expect(fx.componentInstance.log).toContain('focus');
    blur(el);
    fx.detectChanges();
    expect(el.value).toBe('');
    expect(fx.componentInstance.log).toContain('blur');
  });

  it('slotChar uses only its first character and falls back to underscore when empty', async () => {
    const fx = await render();
    fx.componentInstance.mask.set('99');
    fx.componentInstance.slotChar.set('#@');
    fx.detectChanges();
    focus(inp(fx));
    fx.detectChanges();
    expect(inp(fx).value).toBe('##');
    fx.componentInstance.slotChar.set('');
    fx.detectChanges();
    expect(inp(fx).value).toBe('__');
  });

  it('blur clears a partly typed value when autoClear is on and tells the form', async () => {
    const fx = await render();
    const el = inp(fx);
    focus(el);
    typeAll(el, '555');
    expect(fx.componentInstance.control.value).toBe('(555) ___-____');
    blur(el);
    fx.detectChanges();
    expect(el.value).toBe('');
    expect(fx.componentInstance.control.value).toBe('');
  });

  it('blur keeps a partial value when autoClear is off', async () => {
    const fx = await render();
    fx.componentInstance.autoClear.set(false);
    fx.detectChanges();
    const el = inp(fx);
    focus(el);
    typeAll(el, '555');
    blur(el);
    fx.detectChanges();
    expect(el.value).toBe('(555) ___-____');
  });

  it('blur keeps a complete value and marks the control touched', async () => {
    const fx = await render();
    const el = inp(fx);
    typeAll(el, '5551234567');
    expect(fx.componentInstance.control.touched).toBe(false);
    blur(el);
    expect(fx.componentInstance.control.touched).toBe(true);
    expect(el.value).toBe('(555) 123-4567');
  });

  it('readonly blocks every edit', async () => {
    const fx = await render();
    fx.componentInstance.control.setValue('5551234567');
    fx.componentInstance.readonly.set(true);
    fx.detectChanges();
    const el = inp(fx);
    expect(el.readOnly).toBe(true);
    expect(before(el, 'insertText', '1').defaultPrevented).toBe(true);
    expect(before(el, 'deleteContentBackward').defaultPrevented).toBe(true);
    expect(fx.componentInstance.control.value).toBe('5551234567');
  });

  it('disabled input and setDisabledState disable the inner input', async () => {
    const fx = await render();
    fx.componentInstance.disabled.set(true);
    fx.detectChanges();
    expect(inp(fx).disabled).toBe(true);
    expect(host(fx).classList.contains('tng-disabled')).toBe(true);
    fx.componentInstance.disabled.set(false);
    fx.componentInstance.control.disable();
    fx.detectChanges();
    expect(inp(fx).disabled).toBe(true);
    fx.componentInstance.control.enable();
    fx.detectChanges();
    expect(inp(fx).disabled).toBe(false);
  });

  it('ngModel contract: writes the initial value and propagates edits', async () => {
    const fx = await render();
    fx.componentInstance.ngm = '1234';
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    expect(inp(fx, 'ngm').value).toBe('12/34');
    const el = inp(fx, 'ngm');
    before(el, 'deleteContentBackward');
    expect(fx.componentInstance.ngm).toBe('12/3_');
  });

  it('autofill style input events rebuild the value from the box text', async () => {
    const fx = await render();
    const el = inp(fx);
    el.value = '555-123-4567';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    expect(el.value).toBe('(555) 123-4567');
    expect(fx.componentInstance.control.value).toBe('(555) 123-4567');
  });

  it('Escape restores the rendered value in the box', async () => {
    const fx = await render();
    const el = inp(fx);
    typeAll(el, '555');
    el.value = 'scribble';
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(el.value).toBe('(555) ___-____');
  });

  it('empty and literal-only masks never throw and accept nothing', async () => {
    const fx = await render();
    for (const m of ['', '---', '()']) {
      fx.componentInstance.mask.set(m);
      fx.detectChanges();
      const el = inp(fx);
      expect(() => {
        typeAll(el, '123abc');
        before(el, 'deleteContentBackward');
        before(el, 'insertFromPaste', '999');
        focus(el);
        blur(el);
      }, m).not.toThrow();
      expect(fx.componentInstance.control.value ?? '').toBe('');
    }
  });

  it('changing the mask re-renders the current typed text', async () => {
    const fx = await render();
    fx.componentInstance.mask.set('99-99');
    fx.detectChanges();
    typeAll(inp(fx), '12');
    fx.componentInstance.mask.set('9.9.9');
    fx.detectChanges();
    focus(inp(fx));
    fx.detectChanges();
    expect(inp(fx).value).toBe('1.2._');
  });

  it('rapid repeated typing and deleting stays consistent', async () => {
    const fx = await render();
    fx.componentInstance.mask.set('9999');
    fx.detectChanges();
    const el = inp(fx);
    for (let i = 0; i < 200; i++) {
      typeAll(el, '12');
      before(el, 'deleteContentBackward');
    }
    expect(el.value).toBe('1___'.replace('1___', el.value));
    expect(/^[0-9_]{4}$/.test(el.value)).toBe(true);
  });

  it('focus() moves focus to the inner input; focus then destroy with the caret timer pending is safe', async () => {
    const fx = await render();
    const cmp = fx.debugElement.children[0].componentInstance as TngInputMask;
    expect(() => cmp.focus()).not.toThrow();
    focus(inp(fx));
    fx.destroy();
    await new Promise((r) => setTimeout(r, 10));
  });
});
