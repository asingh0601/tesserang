import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { TngTextarea } from './textarea';

@Component({
  changeDetection: ChangeDetectionStrategy.Default,
  imports: [TngTextarea, FormsModule, ReactiveFormsModule],
  template: `
    <textarea id="plain" tngTextarea [autoResize]="auto()" [tngSize]="size()" [fluid]="fluid()" [invalid]="invalid()"></textarea>
    <textarea id="ngm" tngTextarea [ngModel]="text()" (ngModelChange)="text.set($event)" [disabled]="disabled()"></textarea>
    <textarea id="rf" tngTextarea [formControl]="control"></textarea>
  `,
})
class Host {
  auto = signal(false);
  size = signal<'small' | 'large' | undefined>(undefined);
  fluid = signal(false);
  invalid = signal(false);
  disabled = signal(false);
  text = signal<string | null>('hello');
  control = new FormControl<string | null>('initial', { validators: [Validators.required] });
}

describe('TngTextarea', () => {
  async function render() {
    TestBed.configureTestingModule({ imports: [Host] });
    const fx = TestBed.createComponent(Host);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    return fx;
  }
  type Fx = Awaited<ReturnType<typeof render>>;
  const ta = (fx: Fx, id: string) => (fx.nativeElement as HTMLElement).querySelector(`#${id}`) as HTMLTextAreaElement;
  async function type(fx: Fx, id: string, v: string) {
    const el = ta(fx, id);
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    fx.detectChanges();
    await fx.whenStable();
  }

  it('applies base classes and no modifiers by default', async () => {
    const fx = await render();
    const el = ta(fx, 'plain');
    expect(el.classList.contains('tng-inputtext')).toBe(true);
    expect(el.classList.contains('tng-textarea')).toBe(true);
    expect(el.classList.contains('tng-inputtext--sm')).toBe(false);
    expect(el.classList.contains('tng-fluid')).toBe(false);
    expect(el.classList.contains('tng-invalid')).toBe(false);
    expect(el.classList.contains('tng-filled')).toBe(false);
  });

  it('size, fluid and invalid inputs toggle their classes', async () => {
    const fx = await render();
    const h = fx.componentInstance;
    h.size.set('small');
    h.fluid.set(true);
    h.invalid.set(true);
    fx.detectChanges();
    const el = ta(fx, 'plain');
    expect(el.classList.contains('tng-inputtext--sm')).toBe(true);
    expect(el.classList.contains('tng-fluid')).toBe(true);
    expect(el.classList.contains('tng-invalid')).toBe(true);
    h.size.set('large');
    fx.detectChanges();
    expect(el.classList.contains('tng-inputtext--sm')).toBe(false);
    expect(el.classList.contains('tng-inputtext--lg')).toBe(true);
  });

  it('tng-filled follows typed content', async () => {
    const fx = await render();
    await type(fx, 'plain', 'abc');
    expect(ta(fx, 'plain').classList.contains('tng-filled')).toBe(true);
    await type(fx, 'plain', '');
    expect(ta(fx, 'plain').classList.contains('tng-filled')).toBe(false);
  });

  it('autoResize sets the height from scrollHeight and hides overflow; off leaves it alone', async () => {
    const fx = await render();
    const el = ta(fx, 'plain');
    Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => 123 });
    await type(fx, 'plain', 'x');
    expect(el.style.height).toBe('');
    fx.componentInstance.auto.set(true);
    fx.detectChanges();
    await type(fx, 'plain', 'xy');
    expect(el.style.height).toBe('123px');
    expect(el.style.overflow).toBe('hidden');
  });

  it('works with ngModel: initial value, typing writes back, disabled', async () => {
    const fx = await render();
    expect(ta(fx, 'ngm').value).toBe('hello');
    expect(ta(fx, 'ngm').classList.contains('tng-filled')).toBe(true);
    await type(fx, 'ngm', 'changed');
    expect(fx.componentInstance.text()).toBe('changed');
    fx.componentInstance.disabled.set(true);
    fx.detectChanges();
    await fx.whenStable();
    expect(ta(fx, 'ngm').disabled).toBe(true);
  });

  it('ngModel set to null/undefined clears the filled state without throwing', async () => {
    const fx = await render();
    fx.componentInstance.text.set(null);
    fx.detectChanges();
    await fx.whenStable();
    fx.detectChanges();
    expect(ta(fx, 'ngm').value).toBe('');
    expect(ta(fx, 'ngm').classList.contains('tng-filled')).toBe(false);
  });

  it('works with a reactive FormControl: value, programmatic change, disable, validity', async () => {
    const fx = await render();
    const c = fx.componentInstance.control;
    expect(ta(fx, 'rf').value).toBe('initial');
    expect(ta(fx, 'rf').classList.contains('tng-filled')).toBe(true);
    c.setValue('');
    fx.detectChanges();
    expect(ta(fx, 'rf').classList.contains('tng-filled')).toBe(false);
    expect(c.valid).toBe(false);
    await type(fx, 'rf', 'typed');
    expect(c.value).toBe('typed');
    expect(c.valid).toBe(true);
    c.disable();
    fx.detectChanges();
    expect(ta(fx, 'rf').disabled).toBe(true);
    c.setValue(null);
    expect(() => fx.detectChanges()).not.toThrow();
    expect(ta(fx, 'rf').classList.contains('tng-filled')).toBe(false);
  });

  it('huge text and hostile markup are kept as plain text', async () => {
    const fx = await render();
    const big = '<script>alert(1)</script>'.repeat(5000);
    await type(fx, 'ngm', big);
    expect(fx.componentInstance.text()).toBe(big);
    expect((fx.nativeElement as HTMLElement).querySelector('script')).toBeNull();
  });

  it('destroying the component unsubscribes without error', async () => {
    const fx = await render();
    fx.destroy();
    expect(() => fx.componentInstance.control.setValue('after')).not.toThrow();
  });
});
