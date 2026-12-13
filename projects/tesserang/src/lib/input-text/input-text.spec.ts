import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TngControlSize, TngInputText } from './input-text';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngInputText, FormsModule, ReactiveFormsModule],
  template: `
    <input id="plain" tngInputText />
    <input id="opts" tngInputText [tngSize]="size()" [fluid]="fluid()" [invalid]="invalid()" />
    <input id="attrs" tngInputText fluid invalid />
    <input id="ngm" tngInputText [(ngModel)]="model" />
    <input id="rf" tngInputText [formControl]="control" />
    <input id="prefilled" tngInputText value="hello" />
  `,
})
class Host {
  readonly size = signal<TngControlSize>(undefined);
  readonly fluid = signal(false);
  readonly invalid = signal(false);
  model: string | null = 'abc';
  control = new FormControl<string | null>('');
}

describe('TngInputText', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    return fx;
  }
  const q = (fx: { nativeElement: HTMLElement }, id: string) => fx.nativeElement.querySelector('#' + id) as HTMLInputElement;
  const type = (el: HTMLInputElement, v: string) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  };

  it('has the base class and no modifier classes by default', async () => {
    const fx = await render();
    const c = q(fx, 'plain').classList;
    expect(c.contains('tng-inputtext')).toBe(true);
    for (const x of ['tng-inputtext--sm', 'tng-inputtext--lg', 'tng-fluid', 'tng-invalid', 'tng-filled']) expect(c.contains(x), x).toBe(false);
  });

  it('size, fluid and invalid inputs toggle their classes', async () => {
    const fx = await render();
    const c = q(fx, 'opts').classList;
    fx.componentInstance.size.set('small');
    fx.componentInstance.fluid.set(true);
    fx.componentInstance.invalid.set(true);
    fx.detectChanges();
    expect(c.contains('tng-inputtext--sm')).toBe(true);
    expect(c.contains('tng-inputtext--lg')).toBe(false);
    expect(c.contains('tng-fluid')).toBe(true);
    expect(c.contains('tng-invalid')).toBe(true);
    fx.componentInstance.size.set('large');
    fx.detectChanges();
    expect(c.contains('tng-inputtext--lg')).toBe(true);
    expect(c.contains('tng-inputtext--sm')).toBe(false);
    fx.componentInstance.size.set(null);
    fx.detectChanges();
    expect(c.contains('tng-inputtext--lg') || c.contains('tng-inputtext--sm')).toBe(false);
  });

  it('boolean attributes without a value turn flags on', async () => {
    const fx = await render();
    const c = q(fx, 'attrs').classList;
    expect(c.contains('tng-fluid')).toBe(true);
    expect(c.contains('tng-invalid')).toBe(true);
  });

  it('tng-filled follows typing, including clearing', async () => {
    const fx = await render();
    const el = q(fx, 'plain');
    type(el, 'x');
    expect(el.classList.contains('tng-filled')).toBe(true);
    type(el, '');
    expect(el.classList.contains('tng-filled')).toBe(false);
  });

  it('tng-filled is set for an initial native value', async () => {
    const fx = await render();
    expect(q(fx, 'prefilled').classList.contains('tng-filled')).toBe(true);
  });

  it('tng-filled follows ngModel initial value and typing', async () => {
    const fx = await render();
    await new Promise((r) => setTimeout(r, 10));
    const el = q(fx, 'ngm');
    expect(el.classList.contains('tng-filled')).toBe(true);
    type(el, '');
    expect(el.classList.contains('tng-filled')).toBe(false);
    expect(fx.componentInstance.model).toBe('');
  });

  it('tng-filled follows programmatic reactive-forms changes', async () => {
    const fx = await render();
    const el = q(fx, 'rf');
    expect(el.classList.contains('tng-filled')).toBe(false);
    fx.componentInstance.control.setValue('set from code');
    expect(el.classList.contains('tng-filled')).toBe(true);
    fx.componentInstance.control.setValue(null);
    expect(el.classList.contains('tng-filled')).toBe(false);
    fx.componentInstance.control.setValue('0');
    expect(el.classList.contains('tng-filled')).toBe(true);
  });

  it('a change event also refreshes and destroy does not throw', async () => {
    const fx = await render();
    const el = q(fx, 'plain');
    el.value = 'q';
    el.dispatchEvent(new Event('change', { bubbles: true }));
    expect(el.classList.contains('tng-filled')).toBe(true);
    expect(() => fx.destroy()).not.toThrow();
  });

  it('destroy before the deferred refresh runs does not throw', async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    fx.destroy();
    await new Promise((r) => setTimeout(r, 10));
  });
});
