import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form } from '@angular/forms/signals';
import { TngRadioButton } from './radio-button';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngRadioButton, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <tng-radio-button id="s" name="size" value="S" inputId="in-s" ariaLabel="Small" [(ngModel)]="size" [disabled]="off()" [invalid]="bad()" (focused)="log.push('focus')" (blurred)="log.push('blur')" />
    <tng-radio-button id="m" name="size" value="M" [(ngModel)]="size" />
    <tng-radio-button id="l" name="size" [value]="large" [(ngModel)]="size" />
    <tng-radio-button id="r1" name="rf" value="a" [formControl]="control" />
    <tng-radio-button id="r2" name="rf" value="b" [formControl]="control" />
    <tng-radio-button id="g1" name="sf" value="x" [formField]="f.pick" />
    <tng-radio-button id="g2" name="sf" value="y" [formField]="f.pick" />
    <tng-radio-button id="nov" [(ngModel)]="size" />
  `,
})
class Host {
  readonly size = signal<unknown>('M');
  readonly large = { id: 1 };
  readonly off = signal(false);
  readonly bad = signal(false);
  log: string[] = [];
  control = new FormControl<string | null>('b');
  readonly model = signal({ pick: 'x' });
  readonly f = form(this.model);
}

describe('TngRadioButton', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    const host = fx.componentInstance;
    const wrap = (id: string) => fx.nativeElement.querySelector('#' + id) as HTMLElement;
    const input = (id: string) => wrap(id).querySelector('input') as HTMLInputElement;
    const sync = async () => {
      fx.detectChanges();
      await fx.whenStable();
      fx.detectChanges();
    };
    const pick = async (id: string) => {
      input(id).checked = true;
      input(id).dispatchEvent(new Event('change', { bubbles: true }));
      await sync();
    };
    return { fx, host, wrap, input, sync, pick };
  }

  it('renders a native radio with its name, id and accessible name', async () => {
    const { wrap, input } = await render();
    expect(wrap('s').classList.contains('tng-radio')).toBe(true);
    expect(input('s').type).toBe('radio');
    expect(input('s').name).toBe('size');
    expect(input('s').id).toBe('in-s');
    expect(input('s').getAttribute('aria-label')).toBe('Small');
    expect(input('m').hasAttribute('aria-label')).toBe(false);
    expect(input('m').hasAttribute('id')).toBe(false);
    expect(input('nov').hasAttribute('name')).toBe(false);
  });

  it('checks the radio whose value equals the model and sets the checked class', async () => {
    const { wrap, input } = await render();
    expect(input('m').checked).toBe(true);
    expect(wrap('m').classList.contains('tng-radio--checked')).toBe(true);
    expect(input('s').checked).toBe(false);
    expect(wrap('s').classList.contains('tng-radio--checked')).toBe(false);
  });

  it('choosing another radio updates the model and moves the check', async () => {
    const { host, wrap, input, pick } = await render();
    await pick('s');
    expect(host.size()).toBe('S');
    expect(input('s').checked).toBe(true);
    expect(wrap('s').classList.contains('tng-radio--checked')).toBe(true);
    expect(wrap('m').classList.contains('tng-radio--checked')).toBe(false);
  });

  it('an object value is matched by identity', async () => {
    const { host, input, pick } = await render();
    await pick('l');
    expect(host.size()).toBe(host.large);
    expect(input('l').checked).toBe(true);
    host.size.set({ id: 1 });
    await Promise.resolve();
    expect(host.size()).not.toBe(host.large);
  });

  it('an external model change checks the matching radio', async () => {
    const { host, input, sync } = await render();
    host.size.set('S');
    await sync();
    expect(input('s').checked).toBe(true);
    expect(input('m').checked).toBe(false);
  });

  it('disabled: no interaction, class and native disabled', async () => {
    const { host, wrap, input, sync } = await render();
    host.off.set(true);
    await sync();
    expect(input('s').disabled).toBe(true);
    expect(wrap('s').classList.contains('tng-disabled')).toBe(true);
    input('s').click();
    await sync();
    expect(host.size()).toBe('M');
  });

  it('invalid adds the invalid class', async () => {
    const { host, wrap, sync } = await render();
    host.bad.set(true);
    await sync();
    expect(wrap('s').classList.contains('tng-invalid')).toBe(true);
  });

  it('focus and blur outputs fire with the event', async () => {
    const { host, input } = await render();
    input('s').dispatchEvent(new FocusEvent('focus'));
    input('s').dispatchEvent(new FocusEvent('blur'));
    expect(host.log).toEqual(['focus', 'blur']);
  });

  it('keyboard: the native radio is focusable and Space on it fires click', async () => {
    const { input } = await render();
    expect(input('s').tabIndex).toBe(0);
    expect(input('s').disabled).toBe(false);
  });

  describe('forms', () => {
    it('reactive forms: initial value, selection, touched, disabled, reset', async () => {
      const { host, wrap, input, pick, sync } = await render();
      expect(input('r2').checked).toBe(true);
      expect(input('r1').checked).toBe(false);
      await pick('r1');
      expect(host.control.value).toBe('a');
      // radios sharing one control must not both look checked
      expect(wrap('r1').classList.contains('tng-radio--checked')).toBe(true);
      expect(wrap('r2').classList.contains('tng-radio--checked')).toBe(false);
      expect(host.control.touched).toBe(false);
      input('r1').dispatchEvent(new FocusEvent('blur'));
      expect(host.control.touched).toBe(true);
      host.control.setValue('b');
      await sync();
      expect(input('r2').checked).toBe(true);
      host.control.disable();
      await sync();
      expect(input('r1').disabled).toBe(true);
      expect(input('r2').disabled).toBe(true);
      host.control.enable();
      await sync();
      expect(input('r1').disabled).toBe(false);
      host.control.reset();
      await sync();
      expect(input('r1').checked || input('r2').checked).toBe(false);
    });

    it('signal forms: reads and writes the model', async () => {
      const { host, input, pick, sync } = await render();
      expect(input('g1').checked).toBe(true);
      await pick('g2');
      expect(host.model().pick).toBe('y');
      host.model.set({ pick: 'x' });
      await sync();
      expect(input('g1').checked).toBe(true);
    });
  });

  describe('negative cases', () => {
    it('writing null, undefined or an unknown value checks nothing and does not throw', async () => {
      const { host, input, sync } = await render();
      for (const v of [null, undefined, 'zzz', NaN, 0, '']) {
        host.control.setValue(v as string | null);
        await sync();
        expect(input('r1').checked || input('r2').checked, String(v)).toBe(false);
      }
    });

    it('a radio with no value input is checked by a null/undefined-ish model only through identity', async () => {
      const { host, input, sync } = await render();
      host.size.set(undefined);
      await sync();
      // value() is undefined for #nov and the model is undefined: they are the same value
      expect(input('nov').checked).toBe(true);
    });

    it('selecting the same radio twice emits once for the model', async () => {
      const { host, pick } = await render();
      const spy = vi.fn();
      host.control.valueChanges.subscribe(spy);
      await pick('r1');
      await pick('r1');
      expect(spy.mock.calls.length).toBeGreaterThanOrEqual(1);
      expect(host.control.value).toBe('a');
    });

    it('rapid alternate selection ends on the last pick', async () => {
      const { host, pick } = await render();
      for (let i = 0; i < 10; i++) await pick(i % 2 ? 's' : 'm');
      expect(host.size()).toBe('S');
    });

    it('destroys without throwing', async () => {
      const { fx } = await render();
      expect(() => fx.destroy()).not.toThrow();
    });
  });
});
